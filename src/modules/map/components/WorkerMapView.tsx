import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  Search,
  SlidersHorizontal,
  Store,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  type Coordinates,
  type SubscriptionTierId,
} from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  estimateRideMinutes,
  estimateRoadDistanceKm,
  fetchRoadRoute,
  type RoadRouteResult,
  type TravelMode,
} from '../../../services/mobilityService.ts';
import { formatMarketCategoriesSummary } from '../../../core/registrationCatalogs.ts';
import {
  createMaterialOrder,
  formatJobPrice,
  isWorkerBlockedByMarket,
  loadAllMarketStores,
  loadRegisteredMarketStores,
  type JobListing,
  type MarketStoreItem,
  type MaterialDeliveryMethod,
  type MaterialOrder,
  type ProfessionId,
} from '../../../services/worklifeStore.ts';
import { MarketOrderChatModal } from '../../../shared/components/MarketOrderChatModal.tsx';
import { WorkerMarketPrivateOrderPanel } from '../../worker/components/WorkerMarketPrivateOrderPanel.tsx';
import { buildSafeTelHref, buildSafeWhatsAppHref } from '../../../shared/utils/contactLinks.ts';
import { PROFESSIONS_LIST } from '../../professions/ProfessionsModule.tsx';
import { ALLOWED_CREATE_PROFESSIONS } from '../../employer/components/CreateJobWizard.tsx';
import { WorkerJobSheet } from '../../worker/WorkerJobSheet.tsx';

export interface WorkerVisibleJobEntry {
  job: JobListing;
  displayCoords: Coordinates;
  distanceKm: number;
  isAssignedToMe: boolean;
}

interface WorkerMapViewProps {
  currentUid: string;
  currentName: string;
  avatarUrl?: string;
  workerRating?: number;
  contactPhone: string;
  whatsappPhone: string;
  email: string;
  userPos: Coordinates;
  isOnline: boolean;
  onToggleOnline: () => void;
  currentTier: SubscriptionTierId;
  onSelectTier: (tier: SubscriptionTierId) => void;
  radiusKm: number;
  onChangeRadius: (km: number) => void;
  selectedProfession: ProfessionId | 'all';
  selectedProfessions?: ProfessionId[];
  onSelectProfession: (p: ProfessionId | 'all') => void;
  onChangeSelectedProfessions?: (profs: ProfessionId[]) => void;
  allOpenJobsCount: number;
  workerVisibleEntries: WorkerVisibleJobEntry[];
  activeEntry: WorkerVisibleJobEntry | null;
  activeRoadRoute: RoadRouteResult | null;
  selectedMarketRoadRoute?: RoadRouteResult | null;
  jobToMarketRoadRoute?: RoadRouteResult | null;
  travelMode?: TravelMode;
  onChangeTravelMode?: (mode: TravelMode) => void;
  onSelectJobId: (jobId: string | null) => void;
  onFocusMapCoords?: (coords?: Coordinates | null, zoom?: number) => void;
  workerApprovedMarketJobs: JobListing[];
  selectedWorkerMarketId: string | null;
  onCloseSelectedMarket: () => void;
  marketOrders: MaterialOrder[];
  onOrdersUpdated: (next: MaterialOrder[]) => void;
  onReserveJob: (job: JobListing, etaMin: number) => void;
  onSendMaterialOrder: (
    job: JobListing,
    storeId: string,
    storeName: string,
    itemsSummary: string,
    totalAmount: number,
    deliveryMethod: MaterialDeliveryMethod,
    paymentMethod: 'wallet' | 'm10' | 'gpay' | 'card' | 'cash'
  ) => void;
  onCompleteWithPin: (jobId: string, pin: string) => boolean;
  onVerifyPin?: (jobId: string, pin: string) => boolean;
  onMarkArrived?: (jobId: string) => void;
  onOpenMaterialOrderInMenu?: (job: JobListing) => void;
  onOpenInProgressInMenu?: () => void;
  workerInProgressCount?: number;
  onNavigateToAddress?: (job: JobListing) => void;
  onWithdrawJob?: (jobId: string) => void;
  showMap?: boolean;
  showOperations?: boolean;
  isDesktopSplit?: boolean;
  onOpenMapTab?: () => void;
  onOpenOperationsTab?: () => void;
  nearestMarkets?: Array<{ store: MarketStoreItem; roadKm: number; roadMin: number }>;
  onSelectWorkerMarketId?: (storeId: string) => void;
  onShowToast: (msg: string) => void;
  renderMapCanvas: () => React.ReactNode;
}

export function WorkerMapView({
  currentUid,
  currentName,
  avatarUrl,
  workerRating,
  contactPhone,
  userPos,
  isOnline,
  onToggleOnline,
  currentTier: _currentTier,
  onSelectTier: _onSelectTier,
  radiusKm: _radiusKm,
  onChangeRadius: _onChangeRadius,
  selectedProfession,
  selectedProfessions = [],
  onSelectProfession,
  onChangeSelectedProfessions,
  allOpenJobsCount,
  workerVisibleEntries,
  activeEntry,
  activeRoadRoute,
  selectedMarketRoadRoute = null,
  jobToMarketRoadRoute = null,
  travelMode: _travelMode = 'driving',
  onChangeTravelMode: _onChangeTravelMode,
  onSelectJobId,
  onFocusMapCoords,
  workerApprovedMarketJobs,
  selectedWorkerMarketId,
  onCloseSelectedMarket,
  marketOrders,
  onOrdersUpdated,
  onReserveJob,
  onSendMaterialOrder,
  onCompleteWithPin,
  onVerifyPin,
  onMarkArrived,
  onOpenMaterialOrderInMenu,
  onOpenInProgressInMenu,
  workerInProgressCount = 0,
  onNavigateToAddress,
  onWithdrawJob,
  showMap = true,
  showOperations = true,
  isDesktopSplit = false,
  onOpenMapTab,
  onOpenOperationsTab,
  nearestMarkets = [],
  onSelectWorkerMarketId,
  onShowToast,
  renderMapCanvas,
}: WorkerMapViewProps) {
  void _currentTier;
  void _onSelectTier;
  void _radiusKm;
  void _onChangeRadius;
  void _travelMode;
  void _onChangeTravelMode;
  const { t, locale } = useI18n();
  const inProgressBtnLabel =
    locale === 'en'
      ? 'In Progress'
      : locale === 'ru'
        ? 'В работе'
        : locale === 'tr'
          ? 'Devam eden işler'
          : 'İcra olunan işlər';
  const [activeMarketChatOrder, setActiveMarketChatOrder] = useState<MaterialOrder | null>(null);
  const [localMarketRoadRoute, setLocalMarketRoadRoute] = useState<{
    key: string;
    route: RoadRouteResult;
  } | null>(null);
  const fetchedMarketRouteKeyRef = useRef<string | null>(null);
  const prevRequestedOrderIdsRef = useRef<Set<string>>(new Set());
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showNearestMarketsDrawer, setShowNearestMarketsDrawer] = useState(false);
  const [jobSearchQuery, setJobSearchQuery] = useState('');
  const [localSelectedProfessions, setLocalSelectedProfessions] = useState<ProfessionId[]>(
    () =>
      selectedProfessions.length > 0
        ? selectedProfessions
        : selectedProfession !== 'all'
          ? [selectedProfession]
          : []
  );

  const activeFilterList = onChangeSelectedProfessions
    ? selectedProfessions
    : localSelectedProfessions;

  const toggleFilterProfession = (profId: ProfessionId) => {
    const base = showFilterPanel ? localSelectedProfessions : activeFilterList;
    const next = base.includes(profId)
      ? base.filter((id) => id !== profId)
      : [...base, profId];
    setLocalSelectedProfessions(next);
  };

  const applyFilterAndReturn = () => {
    onChangeSelectedProfessions?.(localSelectedProfessions);
    if (localSelectedProfessions.length === 1) {
      onSelectProfession(localSelectedProfessions[0]);
    } else {
      onSelectProfession('all');
    }
    setShowFilterPanel(false);
  };

  const selectedMarket = selectedWorkerMarketId
    ? [...loadRegisteredMarketStores(), ...loadAllMarketStores()].find(
        (s) => s.id === selectedWorkerMarketId
      ) ?? null
    : null;
  const approvedJob = workerApprovedMarketJobs[0];
  const isSelectedMarketBlocked =
    Boolean(selectedMarket && approvedJob) &&
    isWorkerBlockedByMarket(approvedJob!.id, selectedMarket!.id, currentUid);
  const canSeeMarkets =
    Boolean(approvedJob && approvedJob.showMarketsToWorker !== false) && !isSelectedMarketBlocked;

  const approvedMarketContactOrders = marketOrders.filter(
    (o) =>
      (o.status === 'employer_approved' || o.status === 'dispatched') &&
      (!o.workerId ||
        o.workerId === currentUid ||
        workerApprovedMarketJobs.some((j) => j.id === o.jobId))
  );

  // Instant Worker reaction: notify & open private panel the moment a Market approves a pending contact request
  useEffect(() => {
    const prevRequested = prevRequestedOrderIdsRef.current;
    const nextRequested = new Set<string>();
    let newlyApproved: MaterialOrder | null = null;

    for (const o of marketOrders) {
      const isMine =
        !o.workerId ||
        o.workerId === currentUid ||
        workerApprovedMarketJobs.some((j) => j.id === o.jobId);
      if (!isMine) continue;
      if (o.status === 'requested') {
        nextRequested.add(o.id);
      } else if (o.status === 'employer_approved' && prevRequested.has(o.id)) {
        newlyApproved = o;
      }
    }
    prevRequestedOrderIdsRef.current = nextRequested;

    if (newlyApproved) {
      const approvedTarget = newlyApproved;
      onShowToast(`${approvedTarget.storeName} əlaqəni təsdiqlədi!`);
      if (selectedWorkerMarketId !== approvedTarget.storeId && onSelectWorkerMarketId) {
        onSelectWorkerMarketId(approvedTarget.storeId);
      }
    }
  }, [
    currentUid,
    marketOrders,
    onSelectWorkerMarketId,
    onShowToast,
    selectedWorkerMarketId,
    workerApprovedMarketJobs,
  ]);

  const marketDistanceOrigin = approvedJob?.exactCoords ?? userPos;
  const originLat = marketDistanceOrigin.lat;
  const originLng = marketDistanceOrigin.lng;
  const mktLat = selectedMarket?.coords.lat;
  const mktLng = selectedMarket?.coords.lng;
  const hasParentMarketRoute = Boolean(
    approvedJob ? jobToMarketRoadRoute : selectedMarketRoadRoute
  );
  const localMarketRouteKey =
    selectedMarket && mktLat !== undefined && mktLng !== undefined
      ? `driving:${originLat.toFixed(4)},${originLng.toFixed(4)}->${mktLat.toFixed(4)},${mktLng.toFixed(4)}`
      : null;

  useEffect(() => {
    if (!localMarketRouteKey || hasParentMarketRoute || mktLat === undefined || mktLng === undefined) {
      return;
    }
    if (fetchedMarketRouteKeyRef.current === localMarketRouteKey) {
      return;
    }
    fetchedMarketRouteKeyRef.current = localMarketRouteKey;
    const controller = new AbortController();
    void fetchRoadRoute(
      { lat: originLat, lng: originLng },
      { lat: mktLat, lng: mktLng },
      controller.signal,
      'driving'
    ).then((route) => {
      if (!controller.signal.aborted) {
        setLocalMarketRoadRoute((prev) =>
          prev?.key === localMarketRouteKey && prev.route === route
            ? prev
            : { key: localMarketRouteKey, route }
        );
      }
    });
    return () => {
      controller.abort();
      if (fetchedMarketRouteKeyRef.current === localMarketRouteKey) {
        fetchedMarketRouteKeyRef.current = null;
      }
    };
  }, [localMarketRouteKey, hasParentMarketRoute, originLat, originLng, mktLat, mktLng]);

  const effectiveMarketRoadRoute = selectedMarket
    ? (approvedJob ? jobToMarketRoadRoute : selectedMarketRoadRoute) ??
      (localMarketRoadRoute?.key === localMarketRouteKey ? localMarketRoadRoute.route : null)
    : null;

  const existingMarketOrder =
    selectedMarket && approvedJob
      ? marketOrders.find(
          (o) =>
            o.jobId === approvedJob.id &&
            o.storeId === selectedMarket.id &&
            o.status !== 'rejected'
        )
      : undefined;

  return (
    <div
      data-testid={
        isDesktopSplit
          ? 'desktop-map-split-view'
          : !showMap && showOperations
            ? 'desktop-operations-standalone'
            : undefined
      }
      className={
        isDesktopSplit
          ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(390px,1fr)] xl:grid-cols-[minmax(0,1.5fr)_minmax(420px,1fr)] gap-0 lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden'
          : !showMap && showOperations
            ? 'space-y-4 pb-8 lg:max-w-6xl lg:mx-auto lg:p-6'
            : 'space-y-3 pb-4'
      }
    >
      <div className={isDesktopSplit ? 'flex flex-col gap-2.5 lg:h-full lg:min-h-0' : showMap ? 'space-y-3' : 'hidden'}>
      {/* Single Filter Button + Expandable Multi-Profession Filter Section (shown on Map/Full, hidden on clean Operations-only tab) */}
      {(showMap || !onOpenMapTab) && (
      <div className="px-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="worker-map-filter-btn"
            onClick={() => {
              setLocalSelectedProfessions(activeFilterList);
              setShowFilterPanel((v) => !v);
            }}
            className="min-h-10 px-3.5 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-none cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-teal-600" />
            <span>{t('worker.filterBtn')}</span>
            {activeFilterList.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-black">
                {activeFilterList.length}
              </span>
            )}
          </button>

          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {t('common.all')}: {allOpenJobsCount}
          </span>
        </div>

        {showFilterPanel && (
          <div
            data-testid="worker-filter-panel"
            className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-teal-300 dark:border-teal-700 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                {t('worker.filterBtn')} · Peşə seçimi
              </span>
              <button
                type="button"
                data-testid="worker-filter-select-all-btn"
                onClick={() => setLocalSelectedProfessions([])}
                className={`min-h-9 px-3 rounded-lg text-[11px] font-bold border shadow-none cursor-pointer ${
                  localSelectedProfessions.length === 0
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {t('common.all')}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
              {PROFESSIONS_LIST.filter((p) => ALLOWED_CREATE_PROFESSIONS.includes(p.id)).map((p) => {
                const picked = localSelectedProfessions.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`worker-filter-prof-${p.id}`}
                    aria-pressed={picked}
                    onClick={() => toggleFilterProfession(p.id)}
                    className={`min-h-9 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center justify-between gap-1 text-left shadow-none cursor-pointer ${
                      picked
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span className="truncate">{t(p.titleKey)}</span>
                    {picked && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-testid="worker-filter-back-btn"
              onClick={applyFilterAndReturn}
              className="w-full min-h-10 rounded-xl bg-slate-900 dark:bg-teal-600 text-white text-xs font-extrabold shadow-none cursor-pointer"
            >
              {t('worker.filterBackBtn')}
            </button>
          </div>
        )}
      </div>
      )}

      {/* Worker Online / Full-City Open Visibility Card (hidden on clean Operations-only tab) */}
      {(showMap || !onOpenMapTab) && (
      <div className="mx-3 p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={onToggleOnline}
            className={`min-h-8 px-3 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              isOnline
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? t('map.online') : t('map.offline')}</span>
          </button>

          {showMap && showOperations && (
            <span
              data-testid="worker-subscription-disabled-badge"
              className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-[10px] font-extrabold text-amber-800 dark:text-amber-200 inline-flex items-center gap-1"
            >
              <Lock className="w-3 h-3" />
              <span>Abunəlik: Gələcəkdə aktiv olacaq</span>
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span>Bütün şəhər üzrə bütün elanlar açıqdır</span>
          <span className="text-teal-600 dark:text-teal-400 shrink-0">
            {workerVisibleEntries.length} {t('map.jobsInArea')}
          </span>
        </div>

        {onOpenInProgressInMenu && (
          <button
            type="button"
            data-testid="worker-map-inprogress-btn"
            onClick={onOpenInProgressInMenu}
            className="w-full min-h-9 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer"
          >
            <span>{inProgressBtnLabel}</span>
            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
              {workerInProgressCount}
            </span>
          </button>
        )}
      </div>
      )}

      <div className={showMap ? (isDesktopSplit ? 'flex-1 min-h-[480px] lg:min-h-0' : 'block') : 'hidden'}>{renderMapCanvas()}</div>
      </div>

      <div className={isDesktopSplit ? 'lg:h-full lg:min-h-0 lg:overflow-y-auto wl-desktop-scroll pr-1 space-y-3' : 'space-y-3'}>

      {!showOperations && onOpenOperationsTab && (
        <div className="px-3 space-y-2">
          {nearestMarkets.length > 0 && (
            <div className="space-y-1.5">
              <button
                type="button"
                data-testid="worker-nearest-markets-drawer-btn"
                aria-expanded={showNearestMarketsDrawer}
                onClick={() => setShowNearestMarketsDrawer((v) => !v)}
                className="w-full min-h-10 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-100 text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-1.5 min-w-0 truncate">
                  <Store className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="truncate">
                    Ən yaxın marketlər ({nearestMarkets.length}) · {nearestMarkets[0].store.name}
                  </span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black shrink-0">
                  {nearestMarkets[0].roadKm} km
                </span>
              </button>
              {showNearestMarketsDrawer && (
                <div
                  data-testid="worker-nearest-markets-drawer"
                  className="p-2 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-300 dark:border-amber-700 space-y-1.5 shadow-sm"
                >
                  {nearestMarkets.map((item) => (
                    <button
                      key={item.store.id}
                      type="button"
                      data-testid={`worker-nearest-market-item-${item.store.id}`}
                      onClick={() => {
                        onSelectWorkerMarketId?.(item.store.id);
                        setShowNearestMarketsDrawer(false);
                        onOpenOperationsTab();
                      }}
                      className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:border-amber-400 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            {item.store.name}
                          </p>
                          {approvedMarketContactOrders.some((o) => o.storeId === item.store.id) && (
                            <span
                              data-testid={`worker-nearest-market-approved-badge-${item.store.id}`}
                              className="px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-400 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-[9px] font-extrabold shrink-0"
                            >
                              ✓ Əlaqə təsdiqləndi
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                          {item.store.address}
                        </p>
                        {(formatMarketCategoriesSummary(item.store.categories) ||
                          item.store.specialtyAz) && (
                          <p className="text-[9.5px] font-semibold text-emerald-700 dark:text-emerald-300 truncate">
                            {formatMarketCategoriesSummary(item.store.categories) ||
                              item.store.specialtyAz}
                          </p>
                        )}
                      </div>
                      <span className="px-2 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 text-[10px] font-extrabold shrink-0">
                        🚗 {item.roadKm} km · ~{item.roadMin} dəq
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            data-testid="worker-open-operations-btn"
            onClick={onOpenOperationsTab}
            className="w-full min-h-10 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-extrabold flex items-center justify-between px-3 cursor-pointer"
          >
            <span>Əməliyyatlar</span>
            <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-black">
              {workerVisibleEntries.length + approvedMarketContactOrders.length}
            </span>
          </button>
        </div>
      )}

      {showOperations && !showMap && onOpenMapTab && (
        <div className="px-3 pt-1 flex flex-col gap-2">
          <div className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Əsas səhifə</span>
            <span className="text-slate-400 dark:text-slate-600">/</span>
            <span className="text-slate-700 dark:text-slate-200">Əməliyyatlar</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="font-display text-xs lg:text-2xl font-extrabold text-slate-900 dark:text-white block truncate">
                Əməliyyatlar · Usta
              </span>
              <span className="hidden lg:block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                İş təklifləri, market əlaqələri və material sifarişlərinin xəritəsiz idarəetməsi.
              </span>
            </div>
            <button
              type="button"
              data-testid="operations-open-map-btn"
              onClick={onOpenMapTab}
              className="min-h-9 px-3.5 rounded-xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-700 hover:border-teal-500/60 text-slate-700 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-teal-500" />
              <span>Xəritəyə bax</span>
            </button>
          </div>
        </div>
      )}

      {/* Selected Market Card on Worker Map (always inspectable even before job approval) */}
      {showOperations && selectedMarket && (!approvedJob || !isSelectedMarketBlocked) && (
        <div
          data-testid="worker-selected-market-card"
          onClick={
            onFocusMapCoords
              ? (e) => {
                  const target = e.target as HTMLElement | null;
                  if (target?.closest('button, a, input, textarea, select')) return;
                  onFocusMapCoords(selectedMarket.coords, 16);
                }
              : undefined
          }
          className={`mx-3 p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border-2 border-amber-400 dark:border-amber-600 shadow-md space-y-2.5 ${
            onFocusMapCoords ? 'cursor-pointer' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Store className="w-4 h-4 text-amber-600 shrink-0" />
                <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {selectedMarket.name}
                </p>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                <span>{selectedMarket.address}</span>
              </p>
              {(formatMarketCategoriesSummary(selectedMarket.categories) ||
                selectedMarket.specialtyAz) && (
                <p
                  data-testid="worker-selected-market-categories"
                  className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 mt-0.5"
                >
                  {formatMarketCategoriesSummary(selectedMarket.categories) ||
                    selectedMarket.specialtyAz}
                </p>
              )}
              <p
                data-testid="worker-market-road-distance"
                className="text-[10.5px] font-bold text-amber-700 dark:text-amber-300 mt-0.5"
              >
                {(() => {
                  const roadKm =
                    effectiveMarketRoadRoute?.distanceKm ??
                    estimateRoadDistanceKm(marketDistanceOrigin, selectedMarket.coords, 'driving');
                  const roadMin =
                    effectiveMarketRoadRoute?.durationMinutes ?? estimateRideMinutes(roadKm);
                  return (
                    <>
                      {approvedJob ? 'İş ünvanına yol' : 'Sizə yol'}: 🚗 {roadKm} km · ~{roadMin} dəq
                    </>
                  );
                })()}
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseSelectedMarket}
              aria-label={t('common.close')}
              className="min-w-8 min-h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {(() => {
            const marketTel = buildSafeTelHref(selectedMarket.phone || '');
            const marketWa = buildSafeWhatsAppHref(
              selectedMarket.whatsapp || selectedMarket.phone || ''
            );
            return (
              <div className="grid grid-cols-2 gap-1.5">
                {marketTel && (
                  <a
                    href={marketTel}
                    className="min-h-8 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                  >
                    <PhoneCall className="w-3 h-3" />
                    <span>{t('common.call')}</span>
                  </a>
                )}
                {marketWa && (
                  <a
                    href={marketWa}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span>{t('common.whatsapp')}</span>
                  </a>
                )}
              </div>
            );
          })()}

          {!approvedJob || !canSeeMarkets ? (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-200">
              Material sifarişi üçün aktiv iş qəbul edin.
            </div>
          ) : !existingMarketOrder ? (
            <button
              type="button"
              data-testid="worker-contact-market-btn"
              aria-label="Marketlə Əlaqə"
              onClick={() => {
                const updated = createMaterialOrder({
                  jobId: approvedJob.id,
                  jobNumber: approvedJob.jobNumber,
                  storeId: selectedMarket.id,
                  storeName: selectedMarket.name,
                  workerName: currentName,
                  workerPhone: contactPhone,
                  workerProfession: approvedJob.professionId,
                  workerRating,
                  workerAvatarUrl: avatarUrl,
                  employerName: approvedJob.employerName,
                  jobAddress: approvedJob.exactAddressNote,
                  jobCoords: approvedJob.exactCoords,
                  itemsSummary: 'Usta ilə ilkin əlaqə — material siyahısı hazırlanır',
                  totalAmount: 25,
                  deliveryMethod: 'delivery',
                  paymentMethod: 'cash',
                  workerConfirmed: true,
                  actorUid: currentUid,
                });
                onOrdersUpdated(updated);
                onShowToast(
                  `${selectedMarket.name} marketinə əlaqə sorğusu göndərildi! Marketin təsdiqi gözlənilir.`
                );
              }}
              className="w-full min-h-10 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Store className="w-4 h-4" />
              <span>Əlaqəyə gir</span>
            </button>
          ) : existingMarketOrder.status === 'requested' ? (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0 animate-pulse" />
              <span>Marketin təsdiqi gözlənilir...</span>
            </div>
          ) : (
            <div className="space-y-2">
              {existingMarketOrder.status !== 'rejected' && (
                <div
                  data-testid={`worker-market-contact-approved-banner-${existingMarketOrder.id}`}
                  className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400 dark:border-emerald-700 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="truncate">{selectedMarket.name} əlaqəni təsdiqlədi!</span>
                    </p>
                    <p className="text-[10.5px] text-emerald-700 dark:text-emerald-300 truncate">
                      Market əlaqə sorğunuzu qəbul etdi — bütün yazışma və sifariş bu bölmədədir.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid={`worker-approved-banner-chat-btn-${existingMarketOrder.id}`}
                    onClick={() => setActiveMarketChatOrder(existingMarketOrder)}
                    className="min-h-8 px-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                    <span>Marketlə chat</span>
                  </button>
                </div>
              )}
              <WorkerMarketPrivateOrderPanel
                order={existingMarketOrder}
                storeName={selectedMarket.name}
                storeAddress={selectedMarket.address}
                onOrdersUpdated={onOrdersUpdated}
                onBack={onCloseSelectedMarket}
                onShowToast={onShowToast}
              />
            </div>
          )}
        </div>
      )}

      {/* Selected WorkerJobSheet (Avto/Piyada route panel removed per Item #18) */}
      {showOperations && activeEntry && isOnline && (
        <div className="px-3 space-y-2.5">
          <WorkerJobSheet
            key={activeEntry.job.id}
            job={activeEntry.job}
            workerOrigin={userPos}
            distanceKm={
              activeRoadRoute
                ? activeRoadRoute.distanceKm
                : estimateRoadDistanceKm(userPos, activeEntry.displayCoords, 'driving')
            }
            durationMinutes={activeRoadRoute?.durationMinutes}
            currentWorkerUid={currentUid}
            isEmployerView={false}
            onReserve={onReserveJob}
            onSendMaterialOrder={onSendMaterialOrder}
            onVerifyPin={onVerifyPin}
            onWithdrawJob={onWithdrawJob}
            onCompleteWithPin={onCompleteWithPin}
            onMarkArrived={onMarkArrived}
            onOpenMaterialOrderInMenu={onOpenMaterialOrderInMenu}
            onNavigateToAddress={onNavigateToAddress}
            onClose={() => onSelectJobId(null)}
          />
        </div>
      )}

      {activeMarketChatOrder && (
        <MarketOrderChatModal
          order={activeMarketChatOrder}
          senderRole="worker"
          onOrdersUpdated={onOrdersUpdated}
          onClose={() => setActiveMarketChatOrder(null)}
        />
      )}

      {/* On clean Operations-only tab, hide general browse list — show ONLY real active/assigned/reserved operations! */}
      {showOperations && !activeEntry && isOnline && (() => {
        const q = jobSearchQuery.trim().toLowerCase();
        const filteredEntries = workerVisibleEntries
          .filter((entry) => {
            if (entry.job.status === 'cancelled') return false;
            if (!showMap) {
              const hasMyReservation = entry.job.reservations.some(
                (r) => r.workerId === currentUid && r.status !== 'rejected'
              );
              if (!entry.isAssignedToMe && !hasMyReservation) return false;
            }
            if (!q) return true;
            return (
              entry.job.title.toLowerCase().includes(q) ||
              entry.job.exactAddressNote.toLowerCase().includes(q) ||
              String(entry.job.jobNumber).includes(q) ||
              t(`prof.${entry.job.professionId}`).toLowerCase().includes(q)
            );
          })
          .sort((a, b) => a.distanceKm - b.distanceKm);

        if (
          !showMap &&
          filteredEntries.length === 0 &&
          !selectedMarket &&
          approvedMarketContactOrders.length === 0
        ) {
          return (
            <div
              data-testid="worker-operations-empty"
              className="mx-3 p-6 rounded-2xl bg-white dark:bg-[#1E293B] border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-1"
            >
              <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                Hazırda görülən aktiv əməliyyat yoxdur
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Rezerv etdiyiniz və ya təsdiqlənmiş işlər və market əlaqələri burada görünəcək.
              </p>
            </div>
          );
        }

        return (
          <div className="px-3 space-y-2">
            {showMap && workerVisibleEntries.length > 0 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  data-testid="worker-jobs-search-input"
                  value={jobSearchQuery}
                  onChange={(e) => setJobSearchQuery(e.target.value)}
                  placeholder="Elan, peşə və ya ünvan axtar..."
                  className="w-full min-h-9 pl-8 pr-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
              </div>
            )}

            {filteredEntries.length === 0 ? (
              <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                {t('map.noJobsInRadius')}
              </div>
            ) : (
              filteredEntries.map((entry) => (
                <button
                  key={entry.job.id}
                  type="button"
                  onClick={() => onSelectJobId(entry.job.id)}
                  className="w-full text-left p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 hover:border-teal-500 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10.5px] font-bold text-teal-700 dark:text-teal-300">
                        #{entry.job.jobNumber} · {t(`prof.${entry.job.professionId}`)}
                      </span>
                      {entry.job.urgent && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-bold">
                          {t('map.urgent')}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 font-mono">
                        {entry.distanceKm} km
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate mt-0.5">
                      {entry.job.title}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-extrabold text-teal-600 dark:text-teal-400 shrink-0">
                    {formatJobPrice(entry.job, t('emp.priceNegotiable'))}
                  </span>
                </button>
              ))
            )}
          </div>
        );
      })()}

      {showOperations && !isOnline && (
        <div className="mx-3 p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
          {t('map.workerOfflineHint')}
        </div>
      )}
      </div>
    </div>
  );
}
