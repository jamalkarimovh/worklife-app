import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Flag,
  History,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  MessageSquareQuote,
  Navigation,
  Package,
  PhoneCall,
  QrCode,
  Star,
  Store,
  Trash2,
  Truck,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { QrScannerModal } from '../../components/ui/QrTools.tsx';
import { MenuBlueprintArt } from '../../components/desktop/DesktopCardIllustrations.tsx';
import { getActiveCountry, type Coordinates, type PortalId } from '../../core/countryConfig.ts';
import { usePersistedState } from '../../core/draftPersistence.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import {
  estimateRideMinutes,
  estimateRoadDistanceKm,
  fetchRoadRoute,
  type RoadRouteResult,
} from '../../services/mobilityService.ts';
import {
  MARKET_STORES,
  addPersonalCourier,
  completeCalloutQrHandover,
  confirmMaterialReceivedByWorker,
  createCourierCallout,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  formatJobPrice,
  getAvailableCourierCatalog,
  initiateCalloutHandover,
  isWorkerBlockedByMarket,
  loadAllMarketStores,
  loadAllWorkerReviews,
  loadCourierCallouts,
  loadMarketOrders,
  loadPersonalCouriers,
  removePersonalCourier,
  subscribeWorkLifeState,
  type CourierCallout,
  type JobListing,
  type MaterialDeliveryMethod,
  type MaterialOrder,
  type PersonalCourierItem,
  type ProfessionId,
} from '../../services/worklifeStore.ts';
import { EmptyState } from '../../shared/components/EmptyState.tsx';
import { JobChatModal } from '../../shared/components/JobChatModal.tsx';
import { MarketOrderChatModal } from '../../shared/components/MarketOrderChatModal.tsx';
import { useAuth } from '../auth/AuthModule.tsx';
import { CreateJobWizard, type DraftJobPayload } from '../employer/components/CreateJobWizard.tsx';
import { InProgressJobsModal } from '../employer/components/InProgressJobsModal.tsx';
import { OpenJobCard } from '../employer/components/OpenJobCard.tsx';
import { CourierTrackingModal } from '../market/components/CourierTrackingModal.tsx';
import { MarketArchiveView } from '../market/components/MarketArchiveView.tsx';
import { MarketWorkerRequestsModal } from '../market/components/MarketWorkerRequestsModal.tsx';
import { MarketModule } from '../market/MarketModule.tsx';
import { ProfessionsModule } from '../professions/ProfessionsModule.tsx';
import { WorkerMaterialOrderPicker } from '../worker/components/WorkerMaterialOrderPicker.tsx';
import { WorkerMaterialOrdersList } from '../worker/components/WorkerMaterialOrdersList.tsx';
import { WorkerHandoverPinForm } from '../worker/components/WorkerHandoverPinForm.tsx';
import { CompanyMapView } from '../map/components/CompanyMapView.tsx';
import { WorkerReviewsSection } from './WorkerReviewsSection.tsx';
import { FileText } from 'lucide-react';
import { CourierVehicleBadge } from '../../shared/components/CourierVehicleIcon.tsx';

export type MenuSubView =
  | 'hub'
  | 'markets'
  | 'professions'
  | 'company'
  | 'market_archive'
  | 'personal_couriers'
  | 'published_jobs'
  | 'in_progress_jobs'
  | 'create_job'
  | 'worker_materials'
  | 'market_requests'
  | 'courier_tracking'
  | 'reviews'
  | 'receipts_invoices'
  | 'history';

interface MenuScreenProps {
  subView: MenuSubView;
  onChangeSubView: (v: MenuSubView) => void;
  activePortal: PortalId;
  jobs: JobListing[];
  orders: MaterialOrder[];
  callouts?: CourierCallout[];
  userCoords?: Coordinates;
  selectedProfession: ProfessionId | 'all';
  openCountsByProfession: Record<string, number>;
  draftPersistenceKey?: string;
  focusedJobId?: string | null;
  onClearFocusedJobId?: () => void;
  onSelectProfession: (prof: ProfessionId | 'all') => void;
  onOrdersChanged: (next: MaterialOrder[]) => void;
  onCalloutsChanged?: (next: CourierCallout[]) => void;
  onStartBoltMapPick?: (draft: DraftJobPayload) => void;
  onConfirmAndPublishJob?: (draft: DraftJobPayload, coords: Coordinates) => void;
  onUpdateJob?: (jobId: string, draft: DraftJobPayload, coords: Coordinates) => void;
  onCancelJob?: (jobId: string) => void;
  onToggleShowMarkets?: (jobId: string, show: boolean) => void;
  onAcknowledgeWorkerArrival?: (jobId: string) => void;
  onSendWorkerMaterialOrder?: (
    job: JobListing,
    storeId: string,
    storeName: string,
    itemsSummary: string,
    totalAmount: number,
    deliveryMethod: MaterialDeliveryMethod,
    paymentMethod: 'wallet' | 'm10' | 'gpay' | 'card' | 'cash'
  ) => void;
  unreadChatCount?: number;
  onOpenMessages?: () => void;
  onRateWorker?: (jobId: string, stars: number, comment: string, workerId?: string) => void;
  onFocusJobOnMap?: (jobId: string) => void;
  onMarkWorkerArrived?: (jobId: string) => void;
  onVerifyJobPin?: (jobId: string, pin: string) => boolean;
  onCompleteJobWithPin?: (jobId: string, pin: string) => boolean;
  onProceedToMap: () => void;
  onOpenOperations?: (opts?: { focusOrderId?: string; focusCalloutId?: string }) => void;
  onShowToast: (msg: string) => void;
}

function formatCalloutStatusAz(status: string): string {
  if (status === 'calling') return 'Kuryer axtarılır';
  if (status === 'accepted_viewing') return 'Kuryer qəbul etdi';
  if (status === 'en_route') return 'Kuryer yoldadır';
  if (status === 'arrived') return 'Marketə çatdı';
  return status;
}

function formatOrderStatusAz(status: string): string {
  if (status === 'requested') return 'Gözləyir';
  if (status === 'employer_approved') return 'Qəbul edildi';
  if (status === 'dispatched') return 'Yoldadır';
  if (status === 'courier_delivered') return 'Çatdırıldı';
  if (status === 'delivered') return 'Təhvil verildi';
  if (status === 'rejected') return 'İmtina';
  return status;
}

export function MenuScreen({
  subView,
  onChangeSubView,
  activePortal,
  jobs,
  orders,
  callouts,
  userCoords,
  selectedProfession,
  openCountsByProfession,
  draftPersistenceKey,
  focusedJobId,
  onClearFocusedJobId,
  onSelectProfession,
  onOrdersChanged,
  onCalloutsChanged,
  onStartBoltMapPick,
  onConfirmAndPublishJob,
  onUpdateJob,
  onCancelJob,
  onToggleShowMarkets,
  onAcknowledgeWorkerArrival,
  onSendWorkerMaterialOrder,
  unreadChatCount: _unreadChatCount = 0,
  onOpenMessages: _onOpenMessages,
  onRateWorker,
  onFocusJobOnMap,
  onMarkWorkerArrived,
  onVerifyJobPin,
  onCompleteJobWithPin,
  onProceedToMap,
  onOpenOperations,
  onShowToast,
}: MenuScreenProps) {
  void _unreadChatCount;
  void _onOpenMessages;
  const { t, locale } = useI18n();
  const comingSoonText =
    locale === 'en'
      ? 'Available in the future'
      : locale === 'ru'
        ? 'Будет доступно в будущем'
        : locale === 'tr'
          ? 'Gelecekte mümkün olacak'
          : 'Gələcəkdə mümkün olacaq';
  const receiptsLockedDesc =
    locale === 'en'
      ? 'Invoices, receipts, and PDF export are currently disabled.'
      : locale === 'ru'
        ? 'Чеки, накладные и выгрузка в PDF сейчас отключены.'
        : locale === 'tr'
          ? 'Fatura, fiş ve PDF indirme şu an devre dışıdır.'
          : 'Təhvil qaimələri, ödəniş çekləri və PDF yükləmə hazırda deaktivdir.';
  const inProgressLabel =
    locale === 'en'
      ? 'In Progress'
      : locale === 'ru'
        ? 'В работе'
        : locale === 'tr'
          ? 'Devam eden işler'
          : 'İcra olunan işlər';
  const publishedAdsLabel =
    locale === 'en'
      ? 'Published Listings'
      : locale === 'ru'
        ? 'Опубликованные объявления'
        : locale === 'tr'
          ? 'Paylaşılan ilanlar'
          : 'Paylaşılan elanlar';
  const { account, contactPhone } = useAuth();
  const currentUid = account?.uid ?? 'demo_worker_01';
  const currentName = account?.displayName ?? 'Usta';
  const marketOwnerUid = account?.uid ?? 'demo_market_01';

  const [storeCallouts, setStoreCallouts] = useState<CourierCallout[]>(() =>
    callouts ?? loadCourierCallouts()
  );
  const [personalCouriers, setPersonalCouriers] = useState<PersonalCourierItem[]>(() =>
    loadPersonalCouriers(marketOwnerUid)
  );
  const [qrScannerCallout, setQrScannerCallout] = useState<CourierCallout | null>(null);
  const [activeMarketChatOrder, setActiveMarketChatOrder] = useState<MaterialOrder | null>(null);
  const [storeVersion, setStoreVersion] = useState(0);
  const [dismissedAcceptedOrderIds, setDismissedAcceptedOrderIds] = usePersistedState<string[]>(
    'market_menu_dismissed_accepted_order_ids',
    []
  );
  const [dismissedMenuArrivedCalloutIds, setDismissedMenuArrivedCalloutIds] = usePersistedState<
    string[]
  >('market_menu_dismissed_arrived_callout_ids', []);
  const [dismissedHistoryIds, setDismissedHistoryIds] = usePersistedState<string[]>(
    'worklife_dismissed_history_ids_v1',
    []
  );
  const dismissHistoryItem = (itemKey: string) =>
    setDismissedHistoryIds((prev) => (prev.includes(itemKey) ? prev : [...prev, itemKey]));

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setStoreCallouts(loadCourierCallouts());
      setPersonalCouriers(loadPersonalCouriers(marketOwnerUid));
      setStoreVersion((v) => v + 1);
    });
  }, [marketOwnerUid]);

  const effectiveCallouts = callouts ?? storeCallouts;
  const courierCatalog = useMemo(() => getAvailableCourierCatalog(), []);
  const allMarketStores = useMemo(() => {
    void storeVersion;
    return loadAllMarketStores();
  }, [storeVersion]);
  const managedStore = allMarketStores[0] ?? MARKET_STORES[0];
  const [nearbyMarketRoadRoutes, setNearbyMarketRoadRoutes] = useState<
    Record<string, RoadRouteResult>
  >({});

  const approvedMarketJobForRoute = useMemo(
    () =>
      activePortal === 'worker'
        ? jobs.find(
            (j) =>
              j.status === 'assigned' &&
              j.showMarketsToWorker !== false &&
              (j.selectedWorkerId === currentUid ||
                j.approvedWorkerIds?.includes(currentUid) ||
                j.reservations.some((r) => r.workerId === currentUid && r.status === 'approved'))
          )
        : undefined,
    [activePortal, currentUid, jobs]
  );

  const routeOriginCoords =
    approvedMarketJobForRoute?.exactCoords ?? userCoords ?? getActiveCountry().defaultCenter;
  const routeOriginLat = routeOriginCoords.lat;
  const routeOriginLng = routeOriginCoords.lng;

  const nearbyMarketsRouteKey = useMemo(() => {
    if (activePortal !== 'worker' || !approvedMarketJobForRoute || allMarketStores.length === 0) {
      return '';
    }
    return `${approvedMarketJobForRoute.id}|${routeOriginLat.toFixed(4)},${routeOriginLng.toFixed(4)}|${allMarketStores
      .map((s) => `${s.id}:${s.coords.lat.toFixed(4)},${s.coords.lng.toFixed(4)}`)
      .join(';')}`;
  }, [activePortal, allMarketStores, approvedMarketJobForRoute, routeOriginLat, routeOriginLng]);

  useEffect(() => {
    if (!nearbyMarketsRouteKey) return;
    const [, originPart, storesPart] = nearbyMarketsRouteKey.split('|');
    if (!originPart || !storesPart) return;
    const [oLat, oLng] = originPart.split(',').map(Number);
    if (!Number.isFinite(oLat) || !Number.isFinite(oLng)) return;
    const controller = new AbortController();
    storesPart.split(';').forEach((entry) => {
      const colonIdx = entry.indexOf(':');
      if (colonIdx === -1) return;
      const storeId = entry.slice(0, colonIdx);
      const [sLat, sLng] = entry.slice(colonIdx + 1).split(',').map(Number);
      if (!Number.isFinite(sLat) || !Number.isFinite(sLng)) return;
      void fetchRoadRoute(
        { lat: oLat, lng: oLng },
        { lat: sLat, lng: sLng },
        controller.signal,
        'driving'
      ).then((route) => {
        if (!controller.signal.aborted) {
          setNearbyMarketRoadRoutes((prev) =>
            prev[storeId] === route ? prev : { ...prev, [storeId]: route }
          );
        }
      });
    });
    return () => controller.abort();
  }, [nearbyMarketsRouteKey]);

  const syncCallouts = (next: CourierCallout[]) => {
    setStoreCallouts(next);
    onCalloutsChanged?.(next);
  };

  const isSavedAsPersonalCourier = (name: string, plate?: string) =>
    personalCouriers.some(
      (pc) =>
        (pc.courierName || '').trim().toLowerCase() === (name || '').trim().toLowerCase() &&
        (!plate || (pc.courierPlate || '').trim().toUpperCase() === plate.trim().toUpperCase())
    );

  const handleSavePersonalCourier = (params: {
    courierName: string;
    courierPhone?: string;
    courierPlate: string;
    courierVehicleBrand?: string;
    courierVehicleColor?: string;
    courierAvatarUrl?: string;
    courierRating?: number;
    courierQrCode?: string;
  }) => {
    const next = addPersonalCourier({
      ownerUid: marketOwnerUid,
      ...params,
    });
    setPersonalCouriers(next);
    onShowToast(t('mkt.personalCourierAddedToast'));
  };

  const handleCallPersonalCourier = (pc: PersonalCourierItem) => {
    const next = createCourierCallout({
      storeId: managedStore.id,
      storeName: account?.marketName || managedStore.name,
      storeAddress: account?.marketAddress || managedStore.address,
      storeCoords: managedStore.coords,
      storePhone: contactPhone,
      targetCourier: {
        name: pc.courierName,
        phone: pc.courierPhone,
        plate: pc.courierPlate,
        brand: pc.courierVehicleBrand,
        avatar: pc.courierAvatarUrl,
        rating: pc.courierRating,
        qrCode: pc.courierQrCode,
        isPersonalCourier: true,
      },
    });
    syncCallouts(next);
    onShowToast(t('mkt.personalCourierCalledToast'));
  };

  const [confirmCancelPublishedId, setConfirmCancelPublishedId] = useState<string | null>(null);
  const [editingPublishedJob, setEditingPublishedJob] = useState<JobListing | null>(null);
  const [expandedWorkerJobId, setExpandedWorkerJobId] = useState<string | null>(null);
  const [workerChatJob, setWorkerChatJob] = useState<JobListing | null>(null);

  const accountUid = account?.uid;
  const employerOpenJobs = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.status === 'open' &&
          (!accountUid || j.employerId === accountUid)
      ),
    [jobs, accountUid]
  );
  const employerInProgressJobs = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.status === 'assigned' &&
          (!accountUid || j.employerId === accountUid)
      ),
    [jobs, accountUid]
  );
  const workerOpenJobs = useMemo(
    () => jobs.filter((j) => j.status === 'open'),
    [jobs]
  );
  const workerInProgressJobs = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.status === 'assigned' &&
          (!accountUid ||
            !j.selectedWorkerId ||
            j.selectedWorkerId === accountUid ||
            Boolean(j.approvedWorkerIds?.includes(accountUid)) ||
            (j.reservations ?? []).some(
              (r) => r.workerId === accountUid && r.status === 'approved'
            ))
      ),
    [jobs, accountUid]
  );
  const workerPendingReservations = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.status === 'open' &&
          Boolean(accountUid) &&
          (j.reservations ?? []).some(
            (r) => r.workerId === accountUid && r.status === 'pending'
          )
      ),
    [jobs, accountUid]
  );
  const workerTotalActiveCount = workerInProgressJobs.length + workerPendingReservations.length;
  const marketInProgressOrders = useMemo(
    () => orders.filter((o) => o.status !== 'delivered' && o.status !== 'rejected'),
    [orders]
  );
  const marketInProgressCallouts = useMemo(
    () =>
      effectiveCallouts.filter(
        (c) => c.status !== 'arrived' || c.handoverStage !== 'handed_over'
      ),
    [effectiveCallouts]
  );
  const marketInProgressCount = marketInProgressOrders.length + marketInProgressCallouts.length;
  const courierActiveCallouts = useMemo(
    () =>
      effectiveCallouts.filter(
        (c) =>
          c.status === 'calling' ||
          c.status === 'accepted_viewing' ||
          c.status === 'en_route' ||
          (c.status === 'arrived' && c.handoverStage !== 'handed_over')
      ),
    [effectiveCallouts]
  );
  const courierActiveDeliveries = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.deliveryMethod !== 'pickup' &&
          (o.status === 'dispatched' || o.status === 'courier_delivered')
      ),
    [orders]
  );
  const courierInProgressCount = courierActiveCallouts.length + courierActiveDeliveries.length;

  const ordersByJobId = useMemo(() => {
    const grouped: Record<string, MaterialOrder[]> = {};
    for (const ord of orders) {
      if (!grouped[ord.jobId]) grouped[ord.jobId] = [];
      grouped[ord.jobId].push(ord);
    }
    return grouped;
  }, [orders]);

  const totalReviewsCount = useMemo(() => {
    void storeVersion;
    void jobs;
    return loadAllWorkerReviews().length;
  }, [storeVersion, jobs]);

  const backToHub = () => {
    onClearFocusedJobId?.();
    onChangeSubView('hub');
  };

  const completedDeliveryCallouts = useMemo(
    () => effectiveCallouts.filter((c) => c.status === 'arrived' && c.handoverStage === 'handed_over'),
    [effectiveCallouts]
  );
  const completedDeliveryOrders = useMemo(
    () => orders.filter((o) => o.deliveryMethod !== 'pickup' && o.status === 'delivered'),
    [orders]
  );
  const completedWorkerJobs = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.status === 'completed' &&
          (!accountUid ||
            j.selectedWorkerId === accountUid ||
            j.approvedWorkerIds?.includes(accountUid) ||
            (j.reservations ?? []).some((r) => r.workerId === accountUid && r.status === 'approved'))
      ),
    [jobs, accountUid]
  );
  const completedWorkerOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'delivered' && (!accountUid || !o.workerId || o.workerId === accountUid)
      ),
    [orders, accountUid]
  );
  const completedEmployerJobs = useMemo(
    () =>
      jobs.filter(
        (j) => j.status === 'completed' && (!accountUid || j.employerId === accountUid)
      ),
    [jobs, accountUid]
  );

  const portalHistoryCount =
    activePortal === 'delivery'
      ? completedDeliveryCallouts.length + completedDeliveryOrders.length
      : activePortal === 'employer'
        ? completedEmployerJobs.length
        : activePortal === 'worker'
          ? completedWorkerJobs.length + completedWorkerOrders.length
          : orders.filter((o) => o.status === 'delivered').length;

  if (subView === 'history') {
    if (activePortal === 'market') {
      return (
        <div data-testid="menu-history-view" className="p-4 space-y-3">
          <button
            type="button"
            onClick={backToHub}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
          <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
            Market Tarixçə / Arxiv
          </h1>
          <MarketArchiveView inline orders={orders} onShowToast={onShowToast} />
        </div>
      );
    }

    return (
      <div data-testid="menu-history-view" className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>

        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-600" />
            <span>Tarixçə</span>
          </h1>
          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
            {portalHistoryCount}
          </span>
        </div>

        {activePortal === 'delivery' && (
          <div className="space-y-2" data-testid="history-delivery-list">
            {(() => {
              const visCalls = completedDeliveryCallouts.filter(
                (c) => !dismissedHistoryIds.includes(`hist-call-${c.id}`)
              );
              const visOrders = completedDeliveryOrders.filter(
                (o) => !dismissedHistoryIds.includes(`hist-ord-${o.id}`)
              );
              if (visCalls.length === 0 && visOrders.length === 0) {
                return (
                  <EmptyState icon={<History className="w-5 h-5" />} title={t('courier.menuNoHistory')} />
                );
              }
              return (
                <>
                  {visCalls.map((c) => {
                    const key = `hist-call-${c.id}`;
                    return (
                      <div
                        key={key}
                        className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-extrabold text-emerald-900 dark:text-emerald-200">
                            {c.storeName} · QR təhvil təsdiqləndi ({c.courierQrCode})
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">{c.storeAddress}</p>
                        </div>
                        <button
                          type="button"
                          data-testid={`dismiss-history-item-${key}`}
                          aria-label="Tarixçədən sil"
                          onClick={() => dismissHistoryItem(key)}
                          className="w-7 h-7 rounded-lg bg-white/80 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                  {visOrders.map((ord) => {
                    const key = `hist-ord-${ord.id}`;
                    return (
                      <div
                        key={key}
                        className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-extrabold text-emerald-900 dark:text-emerald-200">
                            #{ord.jobNumber} · {ord.storeName} → {ord.workerName}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            {ord.itemsSummary} · {ord.totalAmount} ₼
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid={`dismiss-history-item-${key}`}
                          aria-label="Tarixçədən sil"
                          onClick={() => dismissHistoryItem(key)}
                          className="w-7 h-7 rounded-lg bg-white/80 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </>
              );
            })()}
          </div>
        )}

        {activePortal === 'worker' && (
          <div className="space-y-2" data-testid="history-worker-list">
            {(() => {
              const visJobs = completedWorkerJobs.filter(
                (j) => !dismissedHistoryIds.includes(`hist-wjob-${j.id}`)
              );
              const visOrders = completedWorkerOrders.filter(
                (o) => !dismissedHistoryIds.includes(`hist-word-${o.id}`)
              );
              if (visJobs.length === 0 && visOrders.length === 0) {
                return (
                  <EmptyState
                    icon={<History className="w-5 h-5" />}
                    title="Tamamlanmış iş və ya sifariş tarixçəsi yoxdur"
                  />
                );
              }
              return (
                <>
                  {visJobs.map((job) => {
                    const key = `hist-wjob-${job.id}`;
                    return (
                      <div
                        key={key}
                        className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-extrabold text-emerald-900 dark:text-emerald-200">
                            #{job.jobNumber} · {job.title}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            {job.exactAddressNote} · {formatJobPrice(job, t('emp.priceNegotiable'))}
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid={`dismiss-history-item-${key}`}
                          aria-label="Tarixçədən sil"
                          onClick={() => dismissHistoryItem(key)}
                          className="w-7 h-7 rounded-lg bg-white/80 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                  {visOrders.map((ord) => {
                    const key = `hist-word-${ord.id}`;
                    return (
                      <div
                        key={key}
                        className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-extrabold text-amber-900 dark:text-amber-200">
                            Market Sifarişi #{ord.jobNumber} · {ord.storeName}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            {ord.itemsSummary} · {ord.totalAmount} ₼
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid={`dismiss-history-item-${key}`}
                          aria-label="Tarixçədən sil"
                          onClick={() => dismissHistoryItem(key)}
                          className="w-7 h-7 rounded-lg bg-white/80 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </>
              );
            })()}
          </div>
        )}

        {activePortal === 'employer' && (
          <div className="space-y-2" data-testid="history-employer-list">
            {(() => {
              const visJobs = completedEmployerJobs.filter(
                (j) => !dismissedHistoryIds.includes(`hist-ejob-${j.id}`)
              );
              if (visJobs.length === 0) {
                return (
                  <EmptyState
                    icon={<History className="w-5 h-5" />}
                    title="Tamamlanmış elan tarixçəsi yoxdur"
                  />
                );
              }
              return visJobs.map((job) => {
                const key = `hist-ejob-${job.id}`;
                return (
                  <div
                    key={key}
                    className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-extrabold text-emerald-900 dark:text-emerald-200">
                        #{job.jobNumber} · {job.title}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {job.exactAddressNote} · {formatJobPrice(job, t('emp.priceNegotiable'))}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid={`dismiss-history-item-${key}`}
                      aria-label="Tarixçədən sil"
                      onClick={() => dismissHistoryItem(key)}
                      className="w-7 h-7 rounded-lg bg-white/80 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              });
            })()}
          </div>
        )}
      </div>
    );
  }

  if (subView === 'receipts_invoices') {
    return (
      <div
        data-testid="menu-receipts-invoices-view"
        data-locked="true"
        className="p-4 space-y-3"
      >
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <div className="p-5 rounded-2xl bg-slate-100/90 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2.5 text-center">
          <div className="w-11 h-11 mx-auto rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
            Qaimə və Çeklər
          </h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-700/70 text-[10.5px] font-extrabold text-amber-800 dark:text-amber-200">
            <Lock className="w-3 h-3" />
            <span>{comingSoonText}</span>
          </span>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            {receiptsLockedDesc}
          </p>
        </div>
      </div>
    );
  }

  if (subView === 'reviews') {
    return (
      <div data-testid="menu-reviews-view" className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <WorkerReviewsSection
          activePortal={activePortal}
          currentUid={account?.uid}
          completedJobs={jobs.filter((j) => j.status === 'completed')}
          onRateWorker={onRateWorker}
          onShowToast={onShowToast}
        />
      </div>
    );
  }

  if (subView === 'published_jobs') {
    if (activePortal === 'worker') {
      return (
        <div data-testid="menu-published-jobs-view" className="p-4 space-y-3">
          <button
            type="button"
            onClick={backToHub}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline shadow-none cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
          <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <BriefcaseBusiness className="w-4 h-4 text-emerald-700" />
            <span>
              {publishedAdsLabel} ({workerOpenJobs.length})
            </span>
          </h1>
          {workerOpenJobs.length === 0 ? (
            <EmptyState
              icon={<BriefcaseBusiness className="w-5 h-5" />}
              title="Hazırda paylaşılan açıq elan yoxdur"
              description="Yeni elanlar paylaşıldıqda burada görünəcək."
            />
          ) : (
            <div className="space-y-2.5" data-testid="menu-worker-published-jobs-list">
              {workerOpenJobs.map((job) => (
                <div
                  key={job.id}
                  data-testid={`worker-published-job-${job.id}`}
                  className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-emerald-200 dark:border-emerald-800 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        #{job.jobNumber} · {job.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {job.employerName}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-extrabold shrink-0">
                      {formatJobPrice(job)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{job.exactAddressNote}</span>
                    </p>
                    <button
                      type="button"
                      data-testid={`worker-published-job-map-btn-${job.id}`}
                      onClick={() => (onFocusJobOnMap ? onFocusJobOnMap(job.id) : onProceedToMap())}
                      className="min-h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>Xəritədə bax</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    return (
      <div data-testid="menu-published-jobs-view" className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline shadow-none cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <BriefcaseBusiness className="w-4 h-4 text-emerald-700" />
          <span>
            {t('menu.publishedJobsCard')} ({employerOpenJobs.length})
          </span>
        </h1>
        {editingPublishedJob ? (
          <CreateJobWizard
            inline
            editingJob={editingPublishedJob}
            draftKey={`edit_menu_job_${editingPublishedJob.id}`}
            currentCoords={editingPublishedJob.exactCoords}
            defaultProfession={editingPublishedJob.professionId}
            onClose={() => setEditingPublishedJob(null)}
            onStartBoltMapPick={(draft) => {
              setEditingPublishedJob(null);
              onStartBoltMapPick?.(draft);
            }}
            onConfirmAndPublish={(draft, coords) => {
              onUpdateJob?.(editingPublishedJob.id, draft, coords);
              setEditingPublishedJob(null);
            }}
          />
        ) : employerOpenJobs.length === 0 ? (
          <EmptyState
            icon={<BriefcaseBusiness className="w-5 h-5" />}
            title="Hazırda paylaşılan açıq elan yoxdur"
            description="Elan icraya başladıqda avtomatik İcra olunan işlər bölməsinə köçürülür."
          />
        ) : (
          <div className="space-y-2.5" data-testid="menu-published-jobs-list">
            {employerOpenJobs.map((job) => (
              <OpenJobCard
                key={job.id}
                job={job}
                isConfirmingCancel={confirmCancelPublishedId === job.id}
                onEditJob={onUpdateJob ? (target) => setEditingPublishedJob(target) : undefined}
                onRequestCancel={() => setConfirmCancelPublishedId(job.id)}
                onConfirmCancel={() => {
                  setConfirmCancelPublishedId(null);
                  onCancelJob?.(job.id);
                }}
                onAbortCancel={() => setConfirmCancelPublishedId(null)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (subView === 'in_progress_jobs') {
    if (activePortal === 'worker') {
      const effectiveExpandedId =
        expandedWorkerJobId ?? focusedJobId ?? workerInProgressJobs[0]?.id ?? null;

      return (
        <div data-testid="menu-in-progress-jobs-view" className="p-4 space-y-3">
          <button
            type="button"
            onClick={backToHub}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
          <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Wrench className="w-4 h-4 text-amber-600" />
            <span>
              {inProgressLabel} ({workerTotalActiveCount})
            </span>
          </h1>
          {workerInProgressJobs.length === 0 && workerPendingReservations.length === 0 ? (
            <EmptyState
              icon={<BriefcaseBusiness className="w-5 h-5" />}
              title="Hazırda icra etdiyiniz iş yoxdur"
              description="Qəbul etdiyiniz və ya təyin olunduğunuz işlər burada görünəcək."
            />
          ) : (
            <div className="space-y-3">
              {workerInProgressJobs.length > 0 && (
                <div className="space-y-2.5" data-testid="menu-worker-inprogress-list">
                  {workerInProgressJobs.map((job) => {
                    const jobOrders = ordersByJobId[job.id] ?? [];
                    const isExpanded = effectiveExpandedId === job.id;
                    return (
                      <div
                        key={job.id}
                        data-testid={`worker-inprogress-job-${job.id}`}
                        className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-700 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedWorkerJobId(isExpanded ? null : job.id)
                          }
                          className="w-full text-left p-3.5 space-y-1.5 cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                #{job.jobNumber} · {job.title}
                              </p>
                              <p className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300 truncate">
                                {t(`prof.${job.professionId}`)} · {formatJobPrice(job, t('emp.priceNegotiable'))}
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                                job.workerArrivedAtIso
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-amber-500 text-slate-950'
                              }`}
                            >
                              {job.workerArrivedAtIso ? 'Çatdınız' : 'İcradadır'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1 truncate">
                            <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="truncate">{job.exactAddressNote}</span>
                          </p>
                        </button>

                        {isExpanded && (
                          <div
                            data-testid={`worker-inprogress-details-${job.id}`}
                            className="px-3.5 pb-3.5 pt-2.5 border-t border-amber-200 dark:border-amber-800 bg-white/90 dark:bg-[#0F172A]/80 space-y-2.5 text-xs"
                          >
                            <div className="grid grid-cols-1 gap-1.5 text-[11px]">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-slate-500 dark:text-slate-400">
                                  İşsahibi:
                                </span>
                                <span className="font-extrabold text-slate-900 dark:text-white truncate">
                                  {job.employerName}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-slate-500 dark:text-slate-400">
                                  Əlaqə kodu:
                                </span>
                                <span className="font-mono font-bold text-teal-700 dark:text-teal-300">
                                  {job.employerMaskedProxy}
                                </span>
                              </div>
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-bold text-slate-500 dark:text-slate-400 shrink-0">
                                  Dəqiq ünvan:
                                </span>
                                <span className="font-bold text-slate-800 dark:text-slate-100 text-right">
                                  {job.exactAddressNote}
                                </span>
                              </div>
                            </div>

                            {jobOrders.length > 0 && (
                              <div className="space-y-1.5">
                                <p className="text-[10.5px] font-extrabold text-teal-700 dark:text-teal-300">
                                  Material sifarişləri ({jobOrders.length}):
                                </p>
                                {jobOrders.map((ord) => (
                                  <div
                                    key={ord.id}
                                    className="p-2 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 flex items-center justify-between gap-2 text-[10.5px]"
                                  >
                                    <div className="min-w-0">
                                      <p className="font-extrabold text-slate-900 dark:text-white truncate">
                                        {ord.storeName}
                                      </p>
                                      <p className="text-slate-600 dark:text-slate-300 truncate">
                                        {ord.itemsSummary}
                                      </p>
                                    </div>
                                    <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[9.5px] font-extrabold shrink-0">
                                      {ord.status}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                data-testid={`worker-inprogress-map-btn-${job.id}`}
                                onClick={() =>
                                  onFocusJobOnMap ? onFocusJobOnMap(job.id) : onProceedToMap()
                                }
                                className="min-h-9 px-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Navigation className="w-3.5 h-3.5 shrink-0" />
                                <span>Xəritədə göstər</span>
                              </button>
                              <button
                                type="button"
                                data-testid={`worker-inprogress-chat-btn-${job.id}`}
                                onClick={() => setWorkerChatJob(job)}
                                className="min-h-9 px-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                                <span>İşsahibi ilə mesaj</span>
                              </button>
                              {onMarkWorkerArrived && !job.workerArrivedAtIso && (
                                <button
                                  type="button"
                                  data-testid={`worker-inprogress-arrived-btn-${job.id}`}
                                  onClick={() => onMarkWorkerArrived(job.id)}
                                  className="min-h-9 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Flag className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t('worker.arrivedBtn')}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                data-testid={`worker-inprogress-materials-btn-${job.id}`}
                                onClick={() => onChangeSubView('worker_materials')}
                                className="min-h-9 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Package className="w-3.5 h-3.5 shrink-0" />
                                <span>Material sifariş et</span>
                              </button>
                            </div>

                            {onCompleteJobWithPin && (
                              <WorkerHandoverPinForm
                                key={job.id}
                                jobId={job.id}
                                demoPinHint={job.handoverPin}
                                onVerifyPin={onVerifyJobPin}
                                onCompleteWithPin={onCompleteJobWithPin}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {workerPendingReservations.length > 0 && (
                <div className="space-y-2" data-testid="menu-worker-pending-reservations">
                  <h2 className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                    Təsdiq gözləyən rezervasiyalar ({workerPendingReservations.length})
                  </h2>
                  {workerPendingReservations.map((job) => (
                    <button
                      key={job.id}
                      type="button"
                      data-testid={`worker-pending-job-${job.id}`}
                      onClick={() =>
                        onFocusJobOnMap ? onFocusJobOnMap(job.id) : onProceedToMap()
                      }
                      className="w-full text-left p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 hover:border-indigo-400 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          #{job.jobNumber} · {job.title}
                        </p>
                        <p className="text-[10.5px] text-slate-600 dark:text-slate-300 truncate">
                          {job.employerName} · {formatJobPrice(job, t('emp.priceNegotiable'))}
                        </p>
                      </div>
                      <span className="min-h-8 px-2.5 rounded-lg bg-indigo-600 text-white text-[10.5px] font-extrabold inline-flex items-center shrink-0">
                        Xəritədə göstər
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {workerChatJob && (
            <JobChatModal
              threadId={`job_chat_${workerChatJob.id}`}
              title={`#${workerChatJob.jobNumber}`}
              senderId={currentUid}
              senderName={currentName}
              senderRole="worker"
              onClose={() => setWorkerChatJob(null)}
            />
          )}
        </div>
      );
    }

    if (activePortal === 'market') {
      return (
        <div data-testid="menu-in-progress-jobs-view" className="p-4 space-y-3">
          <button
            type="button"
            onClick={backToHub}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
          <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Store className="w-4 h-4 text-amber-600" />
            <span>
              {inProgressLabel} ({marketInProgressCount})
            </span>
          </h1>
          {marketInProgressCount === 0 ? (
            <EmptyState
              icon={<Package className="w-5 h-5" />}
              title="Hazırda icra olunan sifariş yoxdur"
              description="Aktiv material sifarişləri və kuryer çağırışları burada görünəcək."
            />
          ) : (
            <div className="space-y-2.5" data-testid="menu-market-inprogress-list">
              {marketInProgressCallouts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`market-inprogress-callout-${c.id}`}
                  onClick={() =>
                    onOpenOperations
                      ? onOpenOperations({ focusCalloutId: c.id })
                      : onChangeSubView('courier_tracking')
                  }
                  className="w-full text-left p-3 rounded-2xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 hover:border-sky-500 space-y-1 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {c.storeName} · {c.courierName || 'Kuryer'}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <CourierVehicleBadge
                        type={c.vehicleType}
                        locale={locale}
                        testId={`market-inprogress-vehicle-${c.id}`}
                        compact
                      />
                      <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[9.5px] font-bold">
                        {formatCalloutStatusAz(c.status)}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {c.storeAddress}
                  </p>
                </button>
              ))}
              {marketInProgressOrders.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  data-testid={`market-inprogress-order-${ord.id}`}
                  onClick={() =>
                    onOpenOperations
                      ? onOpenOperations({ focusOrderId: ord.id })
                      : onProceedToMap()
                  }
                  className="w-full text-left p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-200 dark:border-amber-800 hover:border-amber-500 space-y-1 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      Sifariş #{ord.jobNumber} · {ord.workerName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black shrink-0">
                        {formatOrderStatusAz(ord.status)}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {ord.itemsSummary}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (activePortal === 'delivery') {
      return (
        <div data-testid="menu-in-progress-jobs-view" className="p-4 space-y-3">
          <button
            type="button"
            onClick={backToHub}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
          <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Truck className="w-4 h-4 text-sky-600" />
            <span>
              {inProgressLabel} ({courierInProgressCount})
            </span>
          </h1>
          {courierInProgressCount === 0 ? (
            <EmptyState
              icon={<Truck className="w-5 h-5" />}
              title={t('courier.menuNoActive')}
            />
          ) : (
            <div className="space-y-2.5" data-testid="menu-courier-inprogress-list">
              {courierActiveCallouts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`courier-inprogress-callout-${c.id}`}
                  onClick={() =>
                    onOpenOperations
                      ? onOpenOperations({ focusCalloutId: c.id })
                      : onProceedToMap()
                  }
                  className="w-full text-left p-3 rounded-2xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 hover:border-sky-500 space-y-1 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {c.storeName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <CourierVehicleBadge
                        type={c.vehicleType}
                        locale={locale}
                        testId={`courier-inprogress-vehicle-${c.id}`}
                        compact
                      />
                      <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold shrink-0">
                        {formatCalloutStatusAz(c.status)}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {c.storeAddress}
                  </p>
                </button>
              ))}
              {courierActiveDeliveries.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  data-testid={`courier-inprogress-order-${ord.id}`}
                  onClick={() =>
                    onOpenOperations
                      ? onOpenOperations({ focusOrderId: ord.id })
                      : onProceedToMap()
                  }
                  className="w-full text-left p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-200 dark:border-amber-800 hover:border-amber-500 space-y-1 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      Sifariş #{ord.jobNumber} · {ord.storeName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <CourierVehicleBadge
                        type={
                          ord.vehicleType ??
                          effectiveCallouts.find((c) => c.storeId === ord.storeId)?.vehicleType
                        }
                        locale={locale}
                        testId={`courier-inprogress-order-vehicle-${ord.id}`}
                        compact
                      />
                      <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold shrink-0">
                        {ord.status === 'courier_delivered' ? 'Təhvil verilib' : 'Yoldadır'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    Usta: {ord.workerName} · {ord.jobAddress || ord.itemsSummary}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    return (
      <div data-testid="menu-in-progress-jobs-view" className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <InProgressJobsModal
          inline
          selectedJobId={focusedJobId}
          inProgressJobs={employerInProgressJobs}
          ordersByJobId={ordersByJobId}
          onToggleShowMarkets={(jobId, show) => onToggleShowMarkets?.(jobId, show)}
          onAcknowledgeWorkerArrival={onAcknowledgeWorkerArrival}
          onCancelJob={(jobId) => onCancelJob?.(jobId)}
          onClose={backToHub}
        />
      </div>
    );
  }

  if (subView === 'create_job') {
    return (
      <div data-testid="menu-create-job-view" className="py-3 space-y-3">
        <div className="px-4">
          <button
            type="button"
            onClick={backToHub}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
        </div>
        <CreateJobWizard
          inline
          draftKey={draftPersistenceKey ?? 'employer_create_wizard'}
          currentCoords={userCoords ?? getActiveCountry().defaultCenter}
          defaultProfession={selectedProfession === 'all' ? 'electrician' : selectedProfession}
          onClose={backToHub}
          onStartBoltMapPick={(draft) => {
            onStartBoltMapPick?.(draft);
          }}
          onConfirmAndPublish={(draft, coords) => {
            onConfirmAndPublishJob?.(draft, coords);
            onChangeSubView('hub');
            onProceedToMap();
          }}
        />
      </div>
    );
  }

  if (subView === 'worker_materials') {
    const approvedWorkerJobs = jobs.filter(
      (j) =>
        j.status === 'assigned' &&
        (j.selectedWorkerId === currentUid ||
          j.approvedWorkerIds?.includes(currentUid) ||
          (j.reservations ?? []).some((r) => r.workerId === currentUid && r.status === 'approved'))
    );
    const targetJob =
      (focusedJobId ? jobs.find((j) => j.id === focusedJobId) : undefined) ??
      approvedWorkerJobs[0] ??
      jobs.find((j) => j.status === 'assigned') ??
      jobs[0];

    const targetOrders = targetJob ? orders.filter((o) => o.jobId === targetJob.id) : [];

    return (
      <div data-testid="menu-worker-materials-view" className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
          {t('menu.workerMaterialsTitle')}
        </h1>
        {!targetJob ? (
          <EmptyState
            icon={<Package className="w-5 h-5" />}
            title="Aktiv iş tapılmadı"
            description="Material sifarişi göndərmək üçün əvvəlcə aktiv iş seçin."
          />
        ) : (
          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
              <p className="font-extrabold text-slate-900 dark:text-white">
                #{targetJob.jobNumber} · {targetJob.title}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {targetJob.exactAddressNote} · {formatJobPrice(targetJob, t('emp.priceNegotiable'))}
              </p>
            </div>
            <WorkerMaterialOrderPicker
              job={targetJob}
              defaultOpen
              onSendMaterialOrder={(job, storeId, storeName, itemsSummary, totalAmount, deliveryMethod, paymentMethod) => {
                if (onSendWorkerMaterialOrder) {
                  onSendWorkerMaterialOrder(
                    job,
                    storeId,
                    storeName,
                    itemsSummary,
                    totalAmount,
                    deliveryMethod,
                    paymentMethod
                  );
                } else {
                  const next = createMaterialOrder({
                    jobId: job.id,
                    jobNumber: job.jobNumber,
                    storeId,
                    storeName,
                    workerName: currentName,
                    workerPhone: contactPhone,
                    workerProfession: job.professionId,
                    workerRating: account?.rating,
                    workerAvatarUrl: account?.avatarUrl,
                    employerName: job.employerName,
                    jobAddress: job.exactAddressNote,
                    jobCoords: job.exactCoords,
                    itemsSummary,
                    totalAmount,
                    deliveryMethod,
                    paymentMethod,
                    workerConfirmed: true,
                    actorUid: currentUid,
                  });
                  onOrdersChanged(next);
                  onShowToast(`${storeName} mağazasına sifariş göndərildi`);
                }
              }}
            />
            {targetOrders.length > 0 && (
              <WorkerMaterialOrdersList
                jobOrders={targetOrders}
                onOpenCargoModal={onProceedToMap}
                onConfirmReceived={(orderId) => {
                  confirmMaterialReceivedByWorker(orderId, currentUid);
                  onOrdersChanged(loadMarketOrders());
                  onShowToast(t('map.receivedNotifiedToast'));
                }}
              />
            )}
          </div>
        )}
      </div>
    );
  }

  if (subView === 'courier_tracking') {
    const activeCourierOrders = orders.filter(
      (o) =>
        o.deliveryMethod !== 'pickup' &&
        (o.status === 'dispatched' || o.status === 'courier_delivered')
    );
    return (
      <div data-testid="menu-courier-tracking-view" className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <CourierTrackingModal
          inline
          orders={activeCourierOrders}
          onProceedToMap={onProceedToMap}
          onClose={backToHub}
        />
      </div>
    );
  }

  const marketArrivedCallouts =
    activePortal === 'market'
      ? effectiveCallouts.filter(
          (c) => c.status === 'arrived' && !dismissedMenuArrivedCalloutIds.includes(c.id)
        )
      : [];
  const marketAcceptedContacts =
    activePortal === 'market'
      ? orders.filter(
          (o) =>
            o.status !== 'requested' &&
            o.status !== 'rejected' &&
            !dismissedAcceptedOrderIds.includes(o.id)
        )
      : [];

  if (subView === 'market_requests') {
    const requestedOrders = orders.filter((o) => o.status === 'requested');
    return (
      <div data-testid="menu-market-requests-view" className="p-4 space-y-4">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline shadow-none cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <MarketWorkerRequestsModal
          inline
          requestedOrders={requestedOrders}
          selectedStoreId={MARKET_STORES[0].id}
          onOrdersUpdated={onOrdersChanged}
          onShowToast={onShowToast}
          onClose={backToHub}
        />
        {marketAcceptedContacts.length > 0 && (
          <div
            data-testid="market-requests-accepted-persisted"
            className="p-3.5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/30 border-2 border-emerald-300 dark:border-emerald-700 space-y-2.5"
          >
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xs font-extrabold text-emerald-950 dark:text-emerald-100 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-emerald-600" />
                  <span>{t('mkt.acceptedContactsTitle')}</span>
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                  {marketAcceptedContacts.length}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-slate-300">
                {t('mkt.acceptedContactsDesc')}
              </p>
            </div>
            <div className="space-y-2">
              {marketAcceptedContacts.map((ord) => (
                <div
                  key={`req-accepted-${ord.id}`}
                  data-testid={`market-menu-accepted-contact-${ord.id}`}
                  className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-emerald-200 dark:border-emerald-800 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {ord.workerName} · #{ord.jobNumber}
                      </p>
                      {ord.workerPhone && (
                        <p className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
                          <PhoneCall className="w-3 h-3 text-teal-600 shrink-0" />
                          <span>{ord.workerPhone}</span>
                        </p>
                      )}
                      {ord.jobAddress && (
                        <p className="text-[10.5px] text-slate-700 dark:text-slate-200 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                          <span>{ord.jobAddress}</span>
                        </p>
                      )}
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {ord.itemsSummary}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid={`dismiss-market-menu-contact-${ord.id}`}
                      aria-label={t('common.close')}
                      onClick={() =>
                        setDismissedAcceptedOrderIds((prev) =>
                          prev.includes(ord.id) ? prev : [...prev, ord.id]
                        )
                      }
                      className="min-w-9 min-h-9 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 shadow-none cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (subView === 'personal_couriers' && activePortal === 'market') {
    return (
      <div data-testid="menu-personal-couriers-view" className="p-4 space-y-4">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>

        <div className="space-y-1">
          <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-sky-600" />
            <span>{t('mkt.personalCouriersTitle')}</span>
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t('mkt.personalCouriersDesc')}
          </p>
        </div>

        {personalCouriers.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title={t('mkt.personalCourierEmpty')}
            description={t('mkt.personalCouriersDesc')}
          />
        ) : (
          <div className="space-y-2.5" data-testid="personal-couriers-saved-list">
            {personalCouriers.map((pc) => (
              <div
                key={pc.id}
                data-testid={`personal-courier-row-${pc.id}`}
                className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-800 space-y-2 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {pc.courierName}
                    </p>
                    <p className="text-[10.5px] text-slate-600 dark:text-slate-300 truncate">
                      {pc.courierVehicleBrand || 'Avtomobil'} · {pc.courierPlate} ·{' '}
                      <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {(typeof pc.courierRating === 'number' && Number.isFinite(pc.courierRating)
                          ? pc.courierRating
                          : 4.9
                        ).toFixed(1)}
                      </span>
                    </p>
                    <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      QR: {pc.courierQrCode}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid={`personal-courier-remove-btn-${pc.id}`}
                    aria-label="Şəxsi kuryeri sil"
                    onClick={() => {
                      setPersonalCouriers(removePersonalCourier(marketOwnerUid, pc.id));
                      onShowToast('Kuryer şəxsi siyahıdan çıxarıldı');
                    }}
                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  data-testid={`personal-courier-call-btn-${pc.id}`}
                  onClick={() => handleCallPersonalCourier(pc)}
                  className="w-full min-h-9 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{t('mkt.personalCourierCallBtn')}</span>
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Əlçatan Kuryer Kataloqu
          </p>
          <div className="space-y-2">
            {courierCatalog.map((item, idx) => {
              const saved = isSavedAsPersonalCourier(item.name, item.plate);
              return (
                <div
                  key={`${item.name}-${item.plate}`}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {item.name}
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                      {item.brand} · {item.plate} · {item.phone}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid={`catalog-add-personal-courier-${idx}`}
                    disabled={saved}
                    onClick={() =>
                      handleSavePersonalCourier({
                        courierName: item.name,
                        courierPhone: item.phone,
                        courierPlate: item.plate,
                        courierVehicleBrand: item.brand,
                        courierVehicleColor: item.color,
                        courierAvatarUrl: item.avatar,
                        courierRating: item.rating,
                        courierQrCode: item.qrCode,
                      })
                    }
                    className={`min-h-8 px-2.5 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 border ${
                      saved
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-300 cursor-default'
                        : 'bg-white dark:bg-slate-800 border-sky-300 text-sky-700 dark:text-sky-300 hover:bg-sky-50 cursor-pointer'
                    }`}
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>{saved ? t('mkt.personalCourierAddedBadge') : t('mkt.addPersonalCourierBtn')}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (subView === 'markets' && activePortal !== 'delivery') {
    return (
      <div className="space-y-1">
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={backToHub}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
        </div>
        <MarketModule
          activePortal={activePortal}
          jobs={jobs}
          orders={orders}
          onOrdersChanged={onOrdersChanged}
          onProceedToMap={onProceedToMap}
          onShowToast={onShowToast}
        />
      </div>
    );
  }

  if (subView === 'professions' && activePortal !== 'worker') {
    return (
      <div className="space-y-1">
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={backToHub}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
        </div>
        <ProfessionsModule
          selectedProfession={selectedProfession}
          openCountsByProfession={openCountsByProfession}
          onSelectProfession={onSelectProfession}
          onProceedToMap={onProceedToMap}
        />
      </div>
    );
  }

  if (subView === 'market_archive') {
    return (
      <div className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
          Market Tarixçə / Arxiv
        </h1>
        <MarketArchiveView inline orders={orders} onShowToast={onShowToast} />
      </div>
    );
  }

  if (subView === 'company') {
    return (
      <div className="space-y-2 p-2">
        <button
          type="button"
          onClick={backToHub}
          className="px-2 pt-2 text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <CompanyMapView onShowToast={onShowToast} />
      </div>
    );
  }

  if (activePortal === 'delivery') {
    return (
      <div className="p-4 space-y-4" data-testid="courier-menu-section">
        <div className="space-y-1">
          <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
            {t('menu.heading')}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {t('courier.menuActiveTitle')}
          </p>
        </div>

        <button
          type="button"
          data-testid="menu-courier-inprogress-card"
          onClick={() => {
            onClearFocusedJobId?.();
            onChangeSubView('in_progress_jobs');
          }}
          className="w-full text-left p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-700 hover:border-amber-500 transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl border bg-amber-500 text-slate-950 border-amber-400 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  {inProgressLabel}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-black">
                  {courierInProgressCount}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Aktiv çağırışlar və icra olunan çatdırılmalar
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
        </button>

        <div className="space-y-2" data-testid="courier-menu-active-list">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" />
              <span>{t('courier.menuActiveTitle')}</span>
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-black">
              {courierInProgressCount}
            </span>
          </div>

          {courierActiveCallouts.length === 0 && courierActiveDeliveries.length === 0 ? (
            <EmptyState
              icon={<Truck className="w-5 h-5" />}
              title={t('courier.menuNoActive')}
            />
          ) : (
            <div className="space-y-2">
              {courierActiveCallouts.map((c) => (
                <div
                  key={c.id}
                  data-testid={`courier-menu-callout-${c.id}`}
                  className="p-3 rounded-2xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {c.storeName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <CourierVehicleBadge
                        type={c.vehicleType}
                        locale={locale}
                        testId={`courier-menu-callout-vehicle-${c.id}`}
                        compact
                      />
                      <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold shrink-0">
                        {c.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {c.storeAddress}
                  </p>
                </div>
              ))}
              {courierActiveDeliveries.map((ord) => (
                <div
                  key={ord.id}
                  data-testid={`courier-menu-order-${ord.id}`}
                  className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-200 dark:border-amber-800 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      Sifariş #{ord.jobNumber} · {ord.storeName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <CourierVehicleBadge
                        type={
                          ord.vehicleType ??
                          effectiveCallouts.find((c) => c.storeId === ord.storeId)?.vehicleType
                        }
                        locale={locale}
                        testId={`courier-inprogress-order-vehicle-${ord.id}`}
                        compact
                      />
                      <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold shrink-0">
                        {ord.status === 'courier_delivered' ? 'Təhvil verilib' : 'Yoldadır'}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    Usta: {ord.workerName} · {ord.jobAddress || ord.itemsSummary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dedicated History Section Card (completed deliveries & QR handovers moved cleanly out of main Menu) */}
        <button
          type="button"
          data-testid="menu-history-card"
          onClick={() => onChangeSubView('history')}
          className="w-full text-left p-4 rounded-2xl bg-teal-50/90 dark:bg-teal-950/30 border-2 border-teal-300 dark:border-teal-700 hover:border-teal-500 transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl border bg-teal-600 text-white border-teal-500 flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  Tarixçə
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-black">
                  {portalHistoryCount}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Tamamlanmış çatdırılmalar və QR təhvil tarixçəsi
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" />
        </button>

        <button
          type="button"
          data-testid="menu-reviews-card"
          onClick={() => onChangeSubView('reviews')}
          className="w-full text-left p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-700 hover:border-amber-500 transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl border bg-amber-500 text-slate-950 border-amber-400 flex items-center justify-center shrink-0">
              <MessageSquareQuote className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  Rəylər
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-black">
                  {totalReviewsCount}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Bütün ustalar haqqında yazılmış rəylər və qiymətləndirmələr
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
        </button>

        {/* Locked Receipts & Invoices card at bottom for delivery role */}
        <button
          type="button"
          disabled
          aria-disabled="true"
          data-locked="true"
          data-testid="menu-receipts-invoices-card"
          className="w-full text-left p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 opacity-80 flex items-center justify-between gap-3 cursor-not-allowed"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl border bg-slate-200 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-sm font-bold text-slate-800 dark:text-slate-200">
                  Qaimə və Çeklər
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300/70 dark:border-amber-700/60 text-amber-800 dark:text-amber-300 text-[9.5px] font-extrabold inline-flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5" />
                  <span>{comingSoonText}</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {receiptsLockedDesc}
              </p>
            </div>
          </div>
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
        </button>
      </div>
    );
  }

  const allCards: Array<{
    id: 'markets' | 'professions' | 'company';
    title: string;
    desc: string;
    icon: typeof Store;
    tone: string;
    badge?: number;
  }> = [
    {
      id: 'markets',
      title: t('menu.marketsCard'),
      desc: t('menu.marketsCardDesc'),
      icon: Store,
      tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
      badge: orders.filter((o) => o.status === 'requested' || o.status === 'employer_approved')
        .length,
    },
    {
      id: 'professions',
      title: t('menu.professionsCard'),
      desc: t('menu.professionsCardDesc'),
      icon: Wrench,
      tone: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    },
    {
      id: 'company',
      title: t('menu.companyCard'),
      desc: t('menu.companyCardDesc'),
      icon: Building2,
      tone: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    },
  ];

  // Role-based Menyu isolation: each portal sees only cards meant for that role
  const cards = allCards.filter((c) => {
    if (activePortal === 'market') return c.id === 'markets';
    if (activePortal === 'worker') return c.id === 'professions' || c.id === 'company';
    if (activePortal === 'employer') return c.id === 'company';
    return false;
  });

  const marketInFlightCallouts =
    activePortal === 'market'
      ? effectiveCallouts.filter((c) => c.status !== 'arrived')
      : [];

  const dispatchableOrderForStore = (storeId: string) =>
    orders.find(
      (o) =>
        o.storeId === storeId &&
        o.deliveryMethod !== 'pickup' &&
        (o.status === 'requested' || o.status === 'employer_approved')
    );

  const approvedMarketJob = jobs.find(
    (j) =>
      j.status === 'assigned' &&
      j.showMarketsToWorker !== false &&
      (j.selectedWorkerId === currentUid ||
        j.approvedWorkerIds?.includes(currentUid) ||
        j.reservations.some((r) => r.workerId === currentUid && r.status === 'approved'))
  );
  const originCoords =
    approvedMarketJob?.exactCoords ?? userCoords ?? getActiveCountry().defaultCenter;
  const nearbyMarkets = allMarketStores.filter((store) => {
    if (!approvedMarketJob) return true;
    return !isWorkerBlockedByMarket(approvedMarketJob.id, store.id, currentUid);
  })
    .map((store) => {
      const road = nearbyMarketRoadRoutes[store.id];
      const distKm = road?.distanceKm ?? estimateRoadDistanceKm(originCoords, store.coords, 'driving');
      const etaMin = road?.durationMinutes ?? estimateRideMinutes(distKm);
      return {
        store,
        distKm,
        etaMin,
      };
    })
    .sort((a, b) => a.distKm - b.distKm);

  return (
    <div className="p-4 lg:p-7 xl:p-8 space-y-4 lg:space-y-5">
      <div className="space-y-1.5">
        <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
          <span>{locale === 'en' ? 'Home' : locale === 'ru' ? 'Главная' : locale === 'tr' ? 'Ana sayfa' : 'Əsas səhifə'}</span>
          <span className="text-slate-400 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200">{t('menu.heading')}</span>
        </div>
        <h1 className="font-display text-lg lg:text-[26px] font-extrabold tracking-tight text-slate-900 dark:text-white">
          {t('menu.heading')}
        </h1>
        <p className="text-xs lg:text-sm text-slate-600 dark:text-slate-400">{t('menu.subheading')}</p>
      </div>

      {activePortal === 'worker' && approvedMarketJob && nearbyMarkets.length > 0 && (
        <div
          data-testid="menu-nearby-markets"
          className="p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Store className="w-4 h-4 text-amber-600 shrink-0" />
              <h2 className="font-display text-xs font-extrabold text-amber-950 dark:text-amber-200 truncate">
                Yaxınlıqdakı Marketlər (#{approvedMarketJob.jobNumber})
              </h2>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold shrink-0">
              {nearbyMarkets.length}
            </span>
          </div>

          <div className="space-y-2">
            {nearbyMarkets.map(({ store, distKm, etaMin }) => {
              const formattedDist =
                distKm < 1 ? `${Math.round(distKm * 1000)} m` : `${distKm.toFixed(1)} km`;
              const existingOrder = orders.find(
                (o) =>
                  o.jobId === approvedMarketJob.id &&
                  o.storeId === store.id &&
                  o.status !== 'rejected'
              );
              return (
                <div
                  key={store.id}
                  data-testid={`menu-market-item-${store.id}`}
                  className="p-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-amber-200/80 dark:border-slate-700 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {store.name}
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                      <span className="truncate">{store.address}</span>
                    </p>
                    <p
                      data-testid={`menu-market-road-dist-${store.id}`}
                      className="text-[10.5px] font-bold text-amber-700 dark:text-amber-300 mt-0.5"
                    >
                      Yol: 🚗 {formattedDist} · ~{etaMin} dəq
                    </p>
                  </div>

                  {existingOrder ? (
                    existingOrder.status === 'requested' ? (
                      <span className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-[10.5px] font-bold shrink-0">
                        Gözlənilir
                      </span>
                    ) : (
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          data-testid={`menu-worker-market-approved-badge-${existingOrder.id}`}
                          className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-[9.5px] font-extrabold"
                        >
                          ✓ Əlaqə təsdiqləndi
                        </span>
                        <button
                          type="button"
                          data-testid={`menu-worker-market-chat-${existingOrder.id}`}
                          onClick={() => setActiveMarketChatOrder(existingOrder)}
                          className="min-h-8 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Marketlə chat</span>
                        </button>
                      </div>
                    )
                  ) : (
                    <button
                      type="button"
                      data-testid={`menu-market-contact-${store.id}`}
                      onClick={() => {
                        const next = createMaterialOrder({
                          jobId: approvedMarketJob.id,
                          jobNumber: approvedMarketJob.jobNumber,
                          storeId: store.id,
                          storeName: store.name,
                          workerName: currentName,
                          workerPhone: contactPhone,
                          workerProfession: approvedMarketJob.professionId,
                          workerRating: account?.rating,
                          workerAvatarUrl: account?.avatarUrl,
                          employerName: approvedMarketJob.employerName,
                          jobAddress: approvedMarketJob.exactAddressNote,
                          jobCoords: approvedMarketJob.exactCoords,
                          itemsSummary: 'Usta ilə ilkin əlaqə — material siyahısı hazırlanır',
                          totalAmount: 25,
                          deliveryMethod: 'delivery',
                          paymentMethod: 'cash',
                          workerConfirmed: true,
                          actorUid: currentUid,
                        });
                        onOrdersChanged(next);
                        onShowToast(`${store.name} marketinə əlaqə bildirişi göndərildi!`);
                      }}
                      className="min-h-9 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Əlaqəyə gir</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div data-wl-zone={`app:menu_hub_${activePortal}`} className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:gap-4">
        {activePortal === 'employer' && (
          <>
            <button
              type="button"
              data-testid="menu-employer-published-jobs-card"
              onClick={() => onChangeSubView('published_jobs')}
              className="relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl bg-emerald-50/90 dark:bg-[#0F1E25] dark:bg-gradient-to-br dark:from-emerald-950/55 dark:via-[#0F2024] dark:to-[#0F1926] border border-emerald-300/90 dark:border-emerald-500/45 hover:border-emerald-500 transition-[border-color] flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
                <MenuBlueprintArt kind="published" />
              </div>
              <div className="relative z-10 flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl border bg-emerald-500/15 text-emerald-700 border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/40 flex items-center justify-center shrink-0">
                  <BriefcaseBusiness className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm md:text-[15px] font-extrabold text-slate-900 dark:text-white">
                      {t('menu.publishedJobsCard')}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600/20 dark:bg-emerald-500/25 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-[10.5px] font-black">
                      {employerOpenJobs.length}
                    </span>
                  </div>
                  <p className="text-[11px] md:text-xs text-slate-600 dark:text-slate-300/85 leading-relaxed">
                    {t('menu.publishedJobsDesc')}
                  </p>
                  <div className="hidden md:flex flex-wrap gap-1.5 pt-0.5">
                    <span className="px-2 py-0.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 text-[10px] font-bold">
                      Yeni elan
                    </span>
                    <span className="px-2 py-0.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 text-[10px] font-bold">
                      Aktiv status
                    </span>
                  </div>
                </div>
              </div>
              <span className="relative z-10 w-8 h-8 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              data-testid="menu-employer-inprogress-card"
              onClick={() => {
                onClearFocusedJobId?.();
                onChangeSubView('in_progress_jobs');
              }}
              className="relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl bg-amber-50/90 dark:bg-[#1B1915] dark:bg-gradient-to-br dark:from-amber-950/45 dark:via-[#1C1A16] dark:to-[#111926] border border-amber-300/90 dark:border-amber-500/45 hover:border-amber-500 transition-[border-color] flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
                <MenuBlueprintArt kind="in_progress" />
              </div>
              <div className="relative z-10 flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl border bg-amber-500/15 text-amber-700 border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/40 flex items-center justify-center shrink-0">
                  <BriefcaseBusiness className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm md:text-[15px] font-extrabold text-slate-900 dark:text-white">
                      {t('menu.inProgressJobsCard')}
                    </h2>
                    {employerInProgressJobs.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/45 text-amber-800 dark:text-amber-200 text-[10.5px] font-black">
                        {employerInProgressJobs.length} · {t('emp.jobInProgressBtn')}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] md:text-xs text-slate-600 dark:text-slate-300/85 leading-relaxed">
                    {t('menu.inProgressJobsDesc')}
                  </p>
                  <div className="hidden md:flex flex-wrap gap-1.5 pt-0.5">
                    <span className="px-2 py-0.5 rounded-full border border-amber-400/35 bg-amber-500/10 text-amber-700 dark:text-amber-200 text-[10px] font-bold">
                      Usta ilə əlaqə
                    </span>
                    <span className="px-2 py-0.5 rounded-full border border-amber-400/35 bg-amber-500/10 text-amber-700 dark:text-amber-200 text-[10px] font-bold">
                      PIN nəzarəti
                    </span>
                  </div>
                </div>
              </div>
              <span className="relative z-10 w-8 h-8 rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </>
        )}

        {activePortal === 'worker' && (
          <>
            <button
              type="button"
              data-testid="menu-worker-published-jobs-card"
              onClick={() => onChangeSubView('published_jobs')}
              className="relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl bg-emerald-50/90 dark:bg-[#0F1E25] dark:bg-gradient-to-br dark:from-emerald-950/55 dark:via-[#0F2024] dark:to-[#0F1926] border border-emerald-300/90 dark:border-emerald-500/45 hover:border-emerald-500 transition-[border-color] flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
                <MenuBlueprintArt kind="published" />
              </div>
              <div className="relative z-10 flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl border bg-emerald-500/15 text-emerald-700 border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/40 flex items-center justify-center shrink-0">
                  <BriefcaseBusiness className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm md:text-[15px] font-extrabold text-slate-900 dark:text-white">
                      {publishedAdsLabel}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600/20 dark:bg-emerald-500/25 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-[10.5px] font-black">
                      {workerOpenJobs.length}
                    </span>
                  </div>
                  <p className="text-[11px] md:text-xs text-slate-600 dark:text-slate-300/85">
                    Paylaşılan açıq iş elanlarına baxın
                  </p>
                </div>
              </div>
              <span className="relative z-10 w-8 h-8 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              data-testid="menu-worker-inprogress-card"
              onClick={() => {
                onClearFocusedJobId?.();
                onChangeSubView('in_progress_jobs');
              }}
              className="relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl bg-amber-50/90 dark:bg-[#1B1915] dark:bg-gradient-to-br dark:from-amber-950/45 dark:via-[#1C1A16] dark:to-[#111926] border border-amber-300/90 dark:border-amber-500/45 hover:border-amber-500 transition-[border-color] flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
                <MenuBlueprintArt kind="in_progress" />
              </div>
              <div className="relative z-10 flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl border bg-amber-500/15 text-amber-700 border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/40 flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm md:text-[15px] font-extrabold text-slate-900 dark:text-white">
                      {inProgressLabel}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/45 text-amber-800 dark:text-amber-200 text-[10.5px] font-black">
                      {workerTotalActiveCount}
                    </span>
                  </div>
                  <p className="text-[11px] md:text-xs text-slate-600 dark:text-slate-300/85">
                    Hazırda icra etdiyiniz işlər və sifarişlər
                  </p>
                </div>
              </div>
              <span className="relative z-10 w-8 h-8 rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </>
        )}

        {activePortal === 'market' && (
          <button
            type="button"
            data-testid="menu-market-inprogress-card"
            onClick={() => {
              onClearFocusedJobId?.();
              onChangeSubView('in_progress_jobs');
            }}
            className="relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl bg-amber-50/90 dark:bg-[#1B1915] dark:bg-gradient-to-br dark:from-amber-950/45 dark:via-[#1C1A16] dark:to-[#111926] border border-amber-300/90 dark:border-amber-500/45 hover:border-amber-500 transition-[border-color] flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
              <MenuBlueprintArt kind="in_progress" />
            </div>
            <div className="relative z-10 flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl border bg-amber-500/15 text-amber-700 border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/40 flex items-center justify-center shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-sm md:text-[15px] font-extrabold text-slate-900 dark:text-white">
                    {inProgressLabel}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/45 text-amber-800 dark:text-amber-200 text-[10.5px] font-black">
                    {marketInProgressCount}
                  </span>
                </div>
                <p className="text-[11px] md:text-xs text-slate-600 dark:text-slate-300/85">
                  Aktiv sifarişlər və kuryer çağırışları
                </p>
              </div>
            </div>
            <span className="relative z-10 w-8 h-8 rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        )}

        {activePortal === 'market' && marketAcceptedContacts.length > 0 && (
          <div
            data-testid="market-menu-accepted-contacts"
            className="p-3.5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/30 border-2 border-emerald-300 dark:border-emerald-700 space-y-2.5"
          >
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xs font-extrabold text-emerald-950 dark:text-emerald-100 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-emerald-600" />
                  <span>{t('mkt.acceptedContactsTitle')}</span>
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                  {marketAcceptedContacts.length}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-slate-300">
                {t('mkt.acceptedContactsDesc')}
              </p>
            </div>

            <div className="space-y-2">
              {marketAcceptedContacts.map((ord) => (
                <div
                  key={`accepted-contact-${ord.id}`}
                  data-testid={`market-menu-accepted-contact-${ord.id}`}
                  className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-emerald-200 dark:border-emerald-800 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {ord.workerName} · #{ord.jobNumber}
                      </p>
                      {ord.workerPhone && (
                        <p className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
                          <PhoneCall className="w-3 h-3 text-teal-600 shrink-0" />
                          <span>{ord.workerPhone}</span>
                        </p>
                      )}
                      {ord.jobAddress && (
                        <p className="text-[10.5px] text-slate-700 dark:text-slate-200 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                          <span>{ord.jobAddress}</span>
                        </p>
                      )}
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {ord.itemsSummary}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid={`dismiss-market-menu-contact-${ord.id}`}
                      aria-label={t('common.close')}
                      onClick={() =>
                        setDismissedAcceptedOrderIds((prev) =>
                          prev.includes(ord.id) ? prev : [...prev, ord.id]
                        )
                      }
                      className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    data-testid={`menu-market-open-chat-${ord.id}`}
                    onClick={() => setActiveMarketChatOrder(ord)}
                    className="w-full min-h-8 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Usta ilə chat</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activePortal === 'market' && marketArrivedCallouts.length > 0 && (
          <div
            data-testid="market-menu-arrived-couriers"
            className="p-3.5 rounded-2xl bg-sky-50/90 dark:bg-sky-950/30 border-2 border-sky-400 dark:border-sky-600 space-y-2.5"
          >
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xs font-extrabold text-sky-950 dark:text-sky-100 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-sky-600" />
                  <span>{t('mkt.arrivedCouriersTitle')}</span>
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-black">
                  {marketArrivedCallouts.length}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-slate-300">
                {t('mkt.arrivedCouriersDesc')}
              </p>
            </div>

            <div className="space-y-2.5">
              {marketArrivedCallouts.map((call, idx) => {
                const stage = call.handoverStage ?? 'none';
                const isSaved = isSavedAsPersonalCourier(call.courierName, call.courierPlate);
                return (
                  <div
                    key={call.id}
                    data-testid={`market-menu-arrived-card-${call.id}`}
                    className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {call.courierName}
                          </span>
                          {stage !== 'handed_over' ? (
                            <span className="wl-arrived-blink px-2 py-0.5 rounded-full text-[9.5px] font-black">
                              Çatdı
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-extrabold">
                              Təhvil verildi ✓
                            </span>
                          )}
                          {call.isPersonalCourier && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[9.5px] font-bold">
                              Şəxsi kuryer
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          Çağırış #{call.callNumber ?? idx + 1} · {call.storeName} ·{' '}
                          {call.courierVehicleBrand || 'Avto'} ({call.courierPlate})
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-testid={`menu-add-personal-courier-${call.id}`}
                          disabled={isSaved}
                          onClick={() =>
                            handleSavePersonalCourier({
                              courierName: call.courierName,
                              courierPhone: call.courierPhone,
                              courierPlate: call.courierPlate,
                              courierVehicleBrand: call.courierVehicleBrand,
                              courierAvatarUrl: call.courierAvatarUrl,
                              courierRating: call.courierRating,
                              courierQrCode: call.courierQrCode,
                            })
                          }
                          className={`min-h-7 px-2 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0 border ${
                            isSaved
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-300 cursor-default'
                              : 'bg-sky-50 dark:bg-sky-950/50 border-sky-300 text-sky-800 dark:text-sky-200 hover:bg-sky-100 cursor-pointer'
                          }`}
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>
                            {isSaved
                              ? t('mkt.personalCourierAddedBadge')
                              : t('mkt.addPersonalCourierBtn')}
                          </span>
                        </button>
                        <button
                          type="button"
                          data-testid={`dismiss-market-menu-arrived-${call.id}`}
                          aria-label={t('common.close')}
                          onClick={() =>
                            setDismissedMenuArrivedCalloutIds((prev) =>
                              prev.includes(call.id) ? prev : [...prev, call.id]
                            )
                          }
                          className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {stage === 'none' && (
                      <button
                        type="button"
                        data-testid={`handover-step1-btn-${call.id}`}
                        onClick={() => {
                          const next = initiateCalloutHandover(call.id, marketOwnerUid);
                          syncCallouts(next);
                          onShowToast('Addım 1: İndi kuryerin QR kodunu skan edin');
                        }}
                        className="w-full min-h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>{t('mkt.handoverStep1Btn')}</span>
                      </button>
                    )}

                    {stage === 'ready_for_qr' && (
                      <button
                        type="button"
                        data-testid={`handover-step2-qr-btn-${call.id}`}
                        onClick={() => setQrScannerCallout(call)}
                        className="w-full min-h-9 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>{t('mkt.handoverStep2QrBtn')}</span>
                      </button>
                    )}

                    {stage === 'handed_over' && (
                      <div
                        data-testid={`handover-step3-done-${call.id}`}
                        className="w-full min-h-9 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-between gap-2"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{t('mkt.handoverStep3DoneBtn')}</span>
                        </span>
                        {call.courierQrCode && (
                          <span className="font-mono text-[10px] bg-white/20 px-2 py-0.5 rounded">
                            {call.courierQrCode}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activePortal === 'market' && marketInFlightCallouts.length > 0 && (
          <div
            data-testid="market-menu-inflight-callouts"
            className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-800 space-y-2"
          >
            <button
              type="button"
              data-testid="market-menu-inflight-header-btn"
              onClick={() =>
                onOpenOperations
                  ? onOpenOperations({ focusCalloutId: marketInFlightCallouts[0]?.id })
                  : onChangeSubView('courier_tracking')
              }
              className="w-full flex items-center justify-between gap-2 text-[11px] font-extrabold text-sky-800 dark:text-sky-200 cursor-pointer"
            >
              <span>Aktiv Kuryer Çağırışları ({marketInFlightCallouts.length})</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
            {marketInFlightCallouts.map((call) => {
              const courierDisplay = `${call.courierName || 'Kuryer'}${
                call.courierPlate ? ` (${call.courierPlate})` : ''
              }${call.isPersonalCourier ? ' · Şəxsi kuryer' : ''}`;
              return (
                <button
                  key={`inflight-${call.id}`}
                  type="button"
                  data-testid={`market-menu-inflight-callout-btn-${call.id}`}
                  onClick={() =>
                    onOpenOperations
                      ? onOpenOperations({ focusCalloutId: call.id })
                      : onChangeSubView('courier_tracking')
                  }
                  className="w-full text-left p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 hover:border-sky-500 text-[11px] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span className="font-bold text-slate-900 dark:text-white truncate">
                    {courierDisplay}
                  </span>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-bold">
                      {formatCalloutStatusAz(call.status)}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {activePortal === 'market' && (
          <>
            <button
              type="button"
              data-testid="menu-market-personal-couriers-card"
              onClick={() => onChangeSubView('personal_couriers')}
              className="relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl bg-sky-50/90 dark:bg-[#0F1B2B] dark:bg-gradient-to-br dark:from-sky-950/50 dark:via-[#0F1B2B] dark:to-[#101827] border border-sky-300/90 dark:border-sky-500/45 hover:border-sky-500 transition-[border-color] flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
                <MenuBlueprintArt kind="couriers" />
              </div>
              <div className="relative z-10 flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl border bg-sky-500/15 text-sky-700 border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-400/40 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm md:text-[15px] font-extrabold text-slate-900 dark:text-white">
                      {t('mkt.personalCouriersTitle')}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-sky-500/25 border border-sky-400/45 text-sky-800 dark:text-sky-200 text-[10.5px] font-black">
                      {personalCouriers.length}
                    </span>
                  </div>
                  <p className="text-[11px] md:text-xs text-slate-600 dark:text-slate-300/85">
                    {t('mkt.personalCouriersDesc')}
                  </p>
                </div>
              </div>
              <span className="relative z-10 w-8 h-8 rounded-full border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              data-testid="menu-market-archive-card"
              onClick={() => onChangeSubView('market_archive')}
              className="relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl bg-amber-50/90 dark:bg-[#1B1915] dark:bg-gradient-to-br dark:from-amber-950/45 dark:via-[#1C1A16] dark:to-[#111926] border border-amber-300/90 dark:border-amber-500/45 hover:border-amber-500 transition-[border-color] flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
                <MenuBlueprintArt kind="archive" />
              </div>
              <div className="relative z-10 flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl border bg-amber-500/15 text-amber-700 border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/40 flex items-center justify-center shrink-0">
                  <Archive className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h2 className="font-display text-sm md:text-[15px] font-extrabold text-slate-900 dark:text-white">
                    Tarixçə / Arxiv (Yalnız Market)
                  </h2>
                  <p className="text-[11px] md:text-xs text-slate-600 dark:text-slate-300/85">
                    Sifarişlər, göndərilən mallar, kuryerlər, ustalar və tarix/saat filtri.
                  </p>
                </div>
              </div>
              <span className="relative z-10 w-8 h-8 rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </>
        )}

        {qrScannerCallout && (
          <QrScannerModal
            orderNumber={qrScannerCallout.callNumber ?? 1}
            workerName={qrScannerCallout.storeName}
            jobAddress={qrScannerCallout.storeAddress}
            courierNameOverride={qrScannerCallout.courierName}
            onClose={() => setQrScannerCallout(null)}
            onScanned={(qrCode) => {
              const dispatchable = dispatchableOrderForStore(qrScannerCallout.storeId);
              const res = completeCalloutQrHandover(
                qrScannerCallout.id,
                qrCode,
                marketOwnerUid,
                dispatchable?.id
              );
              if (!res.ok) {
                onShowToast(res.error || 'QR skan xətası');
                return;
              }
              syncCallouts(res.callouts);
              if (dispatchable) {
                const disp = dispatchMaterialOrderToCourier(
                  dispatchable.id,
                  qrScannerCallout.courierName,
                  qrCode
                );
                if (disp.ok) onOrdersChanged(disp.orders);
              }
              setQrScannerCallout(null);
              onShowToast(t('mkt.handoverStep3DoneBtn'));
            }}
          />
        )}

        {/* Dedicated Reviews Section Card visible to ALL portals (Item #25) */}
        <button
          type="button"
          data-testid="menu-reviews-card"
          onClick={() => onChangeSubView('reviews')}
          className="relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl bg-orange-50/90 dark:bg-[#1C1615] dark:bg-gradient-to-br dark:from-orange-950/45 dark:via-[#1D1615] dark:to-[#111926] border border-orange-300/90 dark:border-orange-500/45 hover:border-orange-500 transition-[border-color] flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
            <MenuBlueprintArt kind="reviews" />
          </div>
          <div className="relative z-10 flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl border bg-orange-500/15 text-orange-700 border-orange-400/50 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-400/40 flex items-center justify-center shrink-0">
              <MessageSquareQuote className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-sm md:text-[15px] font-extrabold text-slate-900 dark:text-white">
                  Rəylər
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-orange-500/25 border border-orange-400/45 text-orange-800 dark:text-orange-200 text-[10.5px] font-black">
                  {totalReviewsCount}
                </span>
              </div>
              <p className="text-[11px] md:text-xs text-slate-600 dark:text-slate-300/85 leading-relaxed">
                Bütün ustalar haqqında iş sahiblərinin yazdığı rəylərə baxın
              </p>
              <div className="hidden md:flex flex-wrap gap-1.5 pt-0.5">
                <span className="px-2 py-0.5 rounded-full border border-orange-400/35 bg-orange-500/10 text-orange-700 dark:text-orange-200 text-[10px] font-bold">
                  Reytinqlər
                </span>
                <span className="px-2 py-0.5 rounded-full border border-orange-400/35 bg-orange-500/10 text-orange-700 dark:text-orange-200 text-[10px] font-bold">
                  Usta rəyləri
                </span>
              </div>
            </div>
          </div>
          <span className="relative z-10 w-8 h-8 rounded-full border border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300 flex items-center justify-center shrink-0">
            <ArrowRight className="w-4 h-4" />
          </span>
        </button>

        {/* Dedicated History Section Card for Worker & Employer (Market has Tarixçə / Arxiv above) */}
        {(activePortal === 'worker' || activePortal === 'employer') && (
          <button
            type="button"
            data-testid="menu-history-card"
            onClick={() => onChangeSubView('history')}
            className="relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl bg-sky-50/90 dark:bg-[#0F1B2B] dark:bg-gradient-to-br dark:from-sky-950/50 dark:via-[#0F1B2B] dark:to-[#101827] border border-sky-300/90 dark:border-sky-500/45 hover:border-sky-500 transition-[border-color] flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
              <MenuBlueprintArt kind="history" />
            </div>
            <div className="relative z-10 flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl border bg-sky-500/15 text-sky-700 border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-400/40 flex items-center justify-center shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-sm md:text-[15px] font-extrabold text-slate-900 dark:text-white">
                    Tarixçə
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/25 border border-sky-400/45 text-sky-800 dark:text-sky-200 text-[10.5px] font-black">
                    {portalHistoryCount}
                  </span>
                </div>
                <p className="text-[11px] md:text-xs text-slate-600 dark:text-slate-300/85 leading-relaxed">
                  {activePortal === 'worker'
                    ? 'Tamamlanmış işlər və təhvil alınmış material sifarişləri'
                    : 'Tamamlanmış iş elanlarınızın tarixçəsi'}
                </p>
                <div className="hidden md:flex flex-wrap gap-1.5 pt-0.5">
                  <span className="px-2 py-0.5 rounded-full border border-sky-400/35 bg-sky-500/10 text-sky-700 dark:text-sky-200 text-[10px] font-bold">
                    Arxiv
                  </span>
                  <span className="px-2 py-0.5 rounded-full border border-sky-400/35 bg-sky-500/10 text-sky-700 dark:text-sky-200 text-[10px] font-bold">
                    Bitmiş işlər
                  </span>
                </div>
              </div>
            </div>
            <span className="relative z-10 w-8 h-8 rounded-full border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        )}

        {cards.map((c) => {
          const Icon = c.icon;
          const isCompanyDeactivated = c.id === 'company';
          const isWorkerProfessionsDeactivated =
            activePortal === 'worker' && c.id === 'professions';

          // Item #17: Worker Menu -> Peşə və Xidmət Kateqoriyaları deactivated (planned for future)
          if (isWorkerProfessionsDeactivated) {
            return (
              <button
                key={c.id}
                type="button"
                disabled
                data-testid="menu-worker-professions-disabled"
                className="w-full text-left p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 opacity-80 flex items-center justify-between gap-3 shadow-none cursor-not-allowed"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl border bg-slate-200 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-display text-sm font-bold text-slate-800 dark:text-slate-200">
                        {c.title}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9.5px] font-extrabold inline-flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" />
                        <span>Tezliklə</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Gələcəkdə açılması planlanır.
                    </p>
                  </div>
                </div>
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              </button>
            );
          }

          return (
            <button
              key={c.id}
              type="button"
              data-testid={`menu-card-${c.id}`}
              onClick={() => {
                if (isCompanyDeactivated) {
                  onShowToast(t('company.comingSoonBadge'));
                  onChangeSubView(c.id);
                  return;
                }
                onChangeSubView(c.id);
              }}
              className={`relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl border transition-[border-color] flex items-center justify-between gap-3 cursor-pointer ${
                isCompanyDeactivated
                  ? 'bg-indigo-50/40 dark:bg-[#12192B] dark:bg-gradient-to-br dark:from-indigo-950/40 dark:via-[#12192B] dark:to-[#101827] border-indigo-200/80 dark:border-indigo-500/30 opacity-95'
                  : 'bg-white dark:bg-[#111A2B] border-slate-200/90 dark:border-slate-800/90 hover:border-teal-400/70'
              }`}
            >
              {isCompanyDeactivated && (
                <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
                  <MenuBlueprintArt kind="company" />
                </div>
              )}
              <div className="relative z-10 flex items-start gap-3.5 min-w-0">
                <div className={`w-10 h-10 md:w-11 md:h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                  isCompanyDeactivated
                    ? 'bg-indigo-500/15 text-indigo-600 border-indigo-300/60 dark:text-indigo-300 dark:border-indigo-400/35'
                    : c.tone
                }`}>
                  {isCompanyDeactivated ? <Lock className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                </div>
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm md:text-[15px] font-bold text-slate-900 dark:text-white">
                      {c.title}
                    </h2>
                    {!isCompanyDeactivated && c.badge !== undefined && c.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                        {c.badge}
                      </span>
                    )}
                  </div>
                  {isCompanyDeactivated && (
                    <span
                      data-testid="menu-company-coming-soon-badge"
                      className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-500/35 text-amber-800 dark:text-amber-300 text-[9.5px] font-extrabold inline-flex items-center gap-1"
                    >
                      <Lock className="w-2.5 h-2.5" />
                      <span>{t('company.comingSoonBadge')}</span>
                    </span>
                  )}
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {isCompanyDeactivated ? t('company.menuSoonDesc') : c.desc}
                  </p>
                </div>
              </div>
              {isCompanyDeactivated ? (
                <Lock className="relative z-10 w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              ) : (
                <ArrowRight className="relative z-10 w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>
          );
        })}

        {activePortal === 'employer' && (
          <button
            type="button"
            disabled
            data-testid="menu-employer-professions-disabled"
            className="relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl bg-slate-100/80 dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800/90 opacity-90 flex items-center justify-between gap-3 shadow-none cursor-not-allowed"
          >
            <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
              <MenuBlueprintArt kind="professions" />
            </div>
            <div className="relative z-10 flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl border bg-slate-200 text-slate-600 border-slate-300 dark:bg-slate-800/90 dark:text-slate-400 dark:border-slate-700 flex items-center justify-center shrink-0">
                <Wrench className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-sm md:text-[15px] font-bold text-slate-800 dark:text-slate-100">
                    {t('menu.professionsCard')}
                  </h2>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-500/35 text-amber-800 dark:text-amber-300 text-[9.5px] font-extrabold inline-flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5" />
                  <span>{t('company.comingSoonBadge')}</span>
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('emp.professionsComingSoonDesc')}
                </p>
              </div>
            </div>
            <Lock className="relative z-10 w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          </button>
        )}

        {/* Locked Receipts & Invoices card placed at the very bottom for every role */}
        <button
          type="button"
          disabled
          aria-disabled="true"
          data-locked="true"
          data-testid="menu-receipts-invoices-card"
          className="relative overflow-hidden w-full text-left p-4 md:p-5 rounded-2xl bg-slate-100/80 dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800/90 opacity-90 flex items-center justify-between gap-3 cursor-not-allowed"
        >
          <div className="hidden md:block absolute inset-y-0 right-0 w-[56%] z-0 pointer-events-none select-none">
            <MenuBlueprintArt kind="receipts" />
          </div>
          <div className="relative z-10 flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl border bg-slate-200 text-slate-600 border-slate-300 dark:bg-slate-800/90 dark:text-slate-400 dark:border-slate-700 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-sm md:text-[15px] font-bold text-slate-800 dark:text-slate-100">
                  Qaimə və Çeklər
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-500/35 text-amber-800 dark:text-amber-300 text-[9.5px] font-extrabold inline-flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" />
                <span>{comingSoonText}</span>
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {receiptsLockedDesc}
              </p>
            </div>
          </div>
          <Lock className="relative z-10 w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        </button>
      </div>

      {activeMarketChatOrder && (
        <MarketOrderChatModal
          order={activeMarketChatOrder}
          senderRole={activePortal === 'market' ? 'market' : 'worker'}
          onOrdersUpdated={onOrdersChanged}
          onClose={() => setActiveMarketChatOrder(null)}
        />
      )}
    </div>
  );
}
