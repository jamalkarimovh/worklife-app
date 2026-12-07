import { useState, type FormEvent } from 'react';
import {
  Check,
  Clock,
  Crown,
  MapPin,
  MessageCircle,
  PhoneCall,
  Send,
  SlidersHorizontal,
  Store,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  SUBSCRIPTION_TIERS,
  type Coordinates,
  type SubscriptionTierId,
} from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { RoadRouteResult, TravelMode } from '../../../services/mobilityService.ts';
import { calculateDistanceKm } from '../../../services/mobilityService.ts';
import {
  MARKET_STORES,
  createMaterialOrder,
  formatJobPrice,
  sendMaterialOrderMessage,
  type JobListing,
  type MaterialDeliveryMethod,
  type MaterialOrder,
  type ProfessionId,
} from '../../../services/worklifeStore.ts';
import { buildSafeTelHref, buildSafeWhatsAppHref } from '../../../shared/utils/contactLinks.ts';
import { PROFESSIONS_LIST } from '../../professions/ProfessionsModule.tsx';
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
  travelMode?: TravelMode;
  onChangeTravelMode?: (mode: TravelMode) => void;
  onSelectJobId: (jobId: string | null) => void;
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
  onNavigateToAddress?: (job: JobListing) => void;
  onWithdrawJob?: (jobId: string) => void;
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
  currentTier,
  onSelectTier,
  radiusKm,
  onChangeRadius,
  selectedProfession,
  selectedProfessions = [],
  onSelectProfession,
  onChangeSelectedProfessions,
  allOpenJobsCount,
  workerVisibleEntries,
  activeEntry,
  activeRoadRoute,
  travelMode = 'driving',
  onChangeTravelMode,
  onSelectJobId,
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
  onNavigateToAddress,
  onWithdrawJob,
  onShowToast,
  renderMapCanvas,
}: WorkerMapViewProps) {
  const { t } = useI18n();
  const [workerMaterialListDraft, setWorkerMaterialListDraft] = useState('');
  const [closedRouteKey, setClosedRouteKey] = useState<string | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [localSelectedProfessions, setLocalSelectedProfessions] = useState<ProfessionId[]>(
    () =>
      selectedProfessions.length > 0
        ? selectedProfessions
        : selectedProfession !== 'all'
          ? [selectedProfession]
          : []
  );
  const tierConfig = SUBSCRIPTION_TIERS[currentTier] ?? SUBSCRIPTION_TIERS.standart;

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
    ? MARKET_STORES.find((s) => s.id === selectedWorkerMarketId)
    : null;
  const approvedJob = workerApprovedMarketJobs[0];
  const canSeeMarkets = Boolean(approvedJob && approvedJob.showMarketsToWorker !== false);

  const existingMarketOrder =
    selectedMarket && approvedJob
      ? marketOrders.find((o) => o.jobId === approvedJob.id && o.storeId === selectedMarket.id)
      : undefined;

  const handleSendMaterialDraft = (e: FormEvent) => {
    e.preventDefault();
    if (!existingMarketOrder || !workerMaterialListDraft.trim()) return;
    const next = sendMaterialOrderMessage(
      existingMarketOrder.id,
      'worker',
      `[Mal Siyahısı] ${workerMaterialListDraft.trim()}`
    );
    onOrdersUpdated(next);
    setWorkerMaterialListDraft('');
    onShowToast('Mal siyahısı marketə göndərildi!');
  };

  return (
    <div className="space-y-3 pb-4">
      {/* Single Filter Button + Expandable Multi-Profession Filter Section */}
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
              {PROFESSIONS_LIST.map((p) => {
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

      {/* Worker Online / Tier / Radius Control Card */}
      <div className="mx-3 p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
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

          <div className="flex items-center gap-1">
            {(['standart', 'pro', 'ultra'] as SubscriptionTierId[]).map((tierId) => (
              <button
                key={tierId}
                type="button"
                onClick={() => onSelectTier(tierId)}
                className={`min-h-7 px-2 rounded-lg text-[10px] font-bold uppercase border cursor-pointer ${
                  currentTier === tierId
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'
                }`}
              >
                {tierId}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1">
              <Crown className="w-3 h-3 text-amber-500" />
              <span>
                {t('map.radius')}: {tierConfig.isFullCity ? t('sub.fullCity') : `${radiusKm} km`}
              </span>
            </span>
            <span className="text-teal-600 dark:text-teal-400">
              {workerVisibleEntries.length} {t('map.jobsInArea')}
            </span>
          </div>
          <input
            type="range"
            aria-label={t('map.radius')}
            min={1}
            max={tierConfig.radiusKm}
            step={tierConfig.radiusKm > 100 ? 10 : 1}
            value={Math.min(radiusKm, tierConfig.radiusKm)}
            onChange={(e) => onChangeRadius(Number(e.target.value))}
            className="w-full accent-teal-600 cursor-pointer"
          />
        </div>
      </div>

      {renderMapCanvas()}

      {/* Selected Market Card on Worker Map */}
      {selectedMarket && canSeeMarkets && approvedJob && (
        <div
          data-testid="worker-selected-market-card"
          className="mx-3 p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border-2 border-amber-400 dark:border-amber-600 shadow-md space-y-2.5"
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
              <p className="text-[10.5px] font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                İş ünvanına məsafə:{' '}
                {calculateDistanceKm(approvedJob.exactCoords, selectedMarket.coords)} km · ~
                {selectedMarket.deliveryMinutes} dəq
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
            const marketTel = buildSafeTelHref(selectedMarket.phone || '+994 50 555 00 11');
            const marketWa = buildSafeWhatsAppHref(
              selectedMarket.whatsapp || selectedMarket.phone || '+994 50 555 00 11'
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

          {!existingMarketOrder ? (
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
            <div className="space-y-2 p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <p className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">
                ✓ Market sorğunu təsdiqlədi! Lazım olan malları yazın:
              </p>

              {existingMarketOrder.messages.length > 0 && (
                <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200/70 dark:border-emerald-800 space-y-1 max-h-24 overflow-y-auto">
                  {existingMarketOrder.messages.map((m, idx) => (
                    <p key={idx} className="text-[10.5px] text-slate-700 dark:text-slate-300">
                      <strong className="uppercase">[{m.sender}]</strong> {m.text}{' '}
                      <span className="text-slate-400">{m.time}</span>
                    </p>
                  ))}
                </div>
              )}

              <form onSubmit={handleSendMaterialDraft} className="flex gap-1.5">
                <input
                  type="text"
                  maxLength={200}
                  value={workerMaterialListDraft}
                  onChange={(e) => setWorkerMaterialListDraft(e.target.value)}
                  placeholder="Məs: 3 ədəd Schneider 25A avtomat, 15m mis kabel..."
                  className="flex-1 min-h-9 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
                <button
                  type="submit"
                  data-testid="worker-send-material-list-btn"
                  className="min-h-9 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                  <span>{t('common.send')}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* AZ Traffic Law Route Mode Bar (Avtomobil / Piyada) + Selected WorkerJobSheet */}
      {activeEntry && isOnline && (
        <div className="px-3 space-y-2.5">
          {activeRoadRoute &&
            !activeEntry.job.workerArrivedAtIso &&
            closedRouteKey !== `${activeEntry.job.id}:${travelMode}` && (
            <div
              data-testid="worker-az-route-panel"
              className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-teal-300 dark:border-teal-700 shadow-xs space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-teal-800 dark:text-teal-200">
                  AZ YHQ Marşrut ({activeRoadRoute.distanceKm} km · ~
                  {activeRoadRoute.durationMinutes} {t('map.etaMin')})
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="route-mode-driving"
                    onClick={() => onChangeTravelMode?.('driving')}
                    className={`min-h-7 px-2 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                      travelMode === 'driving'
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    🚗 Avto
                  </button>
                  <button
                    type="button"
                    data-testid="route-mode-walking"
                    onClick={() => onChangeTravelMode?.('walking')}
                    className={`min-h-7 px-2 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                      travelMode === 'walking'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    🚶 Piyada
                  </button>
                  <button
                    type="button"
                    data-testid="close-route-panel-btn"
                    aria-label="Marşrut panelini bağla"
                    onClick={() =>
                      setClosedRouteKey(`${activeEntry.job.id}:${travelMode}`)
                    }
                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {activeRoadRoute.maneuvers.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                  {activeRoadRoute.maneuvers.slice(0, 3).map((m, idx) => (
                    <p
                      key={idx}
                      className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2"
                    >
                      <span>• {m.instruction}</span>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                        {m.distanceM} m
                      </span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          <WorkerJobSheet
            key={activeEntry.job.id}
            job={activeEntry.job}
            workerOrigin={userPos}
            distanceKm={activeRoadRoute ? activeRoadRoute.distanceKm : activeEntry.distanceKm}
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

      {/* Compact Open Jobs List when no job is selected */}
      {!activeEntry && isOnline && (
        <div className="px-3 space-y-2">
          {workerVisibleEntries.length === 0 ? (
            <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('map.noJobsInRadius')}
            </div>
          ) : (
            workerVisibleEntries.map((entry) => (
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
      )}

      {!isOnline && (
        <div className="mx-3 p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
          {t('map.workerOfflineHint')}
        </div>
      )}
    </div>
  );
}
