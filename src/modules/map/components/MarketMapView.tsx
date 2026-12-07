import { useState, type FormEvent } from 'react';
import {
  Archive,
  BellRing,
  CheckCircle2,
  MapPin,
  Megaphone,
  PhoneCall,
  Send,
  Star,
  Store,
  Truck,
  UserPlus,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { usePersistedState } from '../../../core/draftPersistence.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { calculateDistanceKm } from '../../../services/mobilityService.ts';
import {
  MARKET_STORES,
  addPersonalCourier,
  advanceMaterialOrderStatus,
  cancelCourierCallout,
  createCourierCallout,
  createMarketPromotion,
  dispatchMaterialOrderToCourier,
  getTodayMarketAcceptedCount,
  loadPersonalCouriers,
  rejectMaterialOrder,
  sendMaterialOrderMessage,
  toggleMarketPromotion,
  type CourierCallout,
  type JobListing,
  type MarketPromotion,
  type MaterialOrder,
} from '../../../services/worklifeStore.ts';
import { ShareReceiptButton } from '../../../shared/components/ShareReceiptButton.tsx';
import { buildSafeTelHref } from '../../../shared/utils/contactLinks.ts';
import { MarketArchiveView } from '../../market/components/MarketArchiveView.tsx';
import { CourierTrackingModal } from '../../market/components/CourierTrackingModal.tsx';
import { MarketWorkerRequestsModal } from '../../market/components/MarketWorkerRequestsModal.tsx';

interface MarketMapViewProps {
  accountUid?: string;
  accountMarketName?: string;
  accountMarketAddress?: string;
  contactPhone: string;
  dailyOrderLimit: number | null;
  marketLayer: 'promos' | 'deliveries' | 'demand';
  onChangeMarketLayer: (layer: 'promos' | 'deliveries' | 'demand') => void;
  selectedStoreId: string;
  selectedMarketWorkerOrderId: string | null;
  onSelectWorkerOrder?: (orderId: string) => void;
  onCloseSelectedWorkerOrder: () => void;
  jobs: JobListing[];
  marketPromos: MarketPromotion[];
  onPromosUpdated: (next: MarketPromotion[]) => void;
  marketOrders: MaterialOrder[];
  onOrdersUpdated: (next: MaterialOrder[]) => void;
  courierCallouts: CourierCallout[];
  onCalloutsUpdated: (next: CourierCallout[]) => void;
  onOpenTrackingInMenu?: () => void;
  onOpenArchiveInMenu?: () => void;
  onOpenRequestsInMenu?: () => void;
  onOpenMenuArrivedCouriers?: () => void;
  onShowToast: (msg: string) => void;
  renderMapCanvas: () => React.ReactNode;
}

export function MarketMapView({
  accountUid = 'demo_market_01',
  accountMarketName,
  accountMarketAddress,
  contactPhone,
  dailyOrderLimit,
  marketLayer,
  onChangeMarketLayer,
  selectedStoreId,
  selectedMarketWorkerOrderId,
  onSelectWorkerOrder,
  onCloseSelectedWorkerOrder,
  jobs,
  marketPromos,
  onPromosUpdated,
  marketOrders,
  onOrdersUpdated,
  courierCallouts,
  onCalloutsUpdated,
  onOpenTrackingInMenu,
  onOpenArchiveInMenu,
  onOpenRequestsInMenu,
  onOpenMenuArrivedCouriers,
  onShowToast,
  renderMapCanvas,
}: MarketMapViewProps) {
  const { t } = useI18n();
  const [showQuickMapPromoForm, setShowQuickMapPromoForm] = useState(false);
  const [quickPromoTitle, setQuickPromoTitle] = useState('');
  const [quickPromoBadge, setQuickPromoBadge] = useState('-15% Endirim');
  const [workerChatDraft, setWorkerChatDraft] = useState('');
  const [showRequestsModal, setShowRequestsModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  const [dismissedNotifIds, setDismissedNotifIds] = usePersistedState<string[]>(
    'market_dismissed_notif_ids',
    []
  );
  const [dismissedCalloutIds, setDismissedCalloutIds] = usePersistedState<string[]>(
    'market_dismissed_callout_ids',
    []
  );
  const [dismissedDemandJobIds, setDismissedDemandJobIds] = usePersistedState<string[]>(
    'market_dismissed_demand_job_ids',
    []
  );
  const [personalCouriers, setPersonalCouriers] = useState(() => loadPersonalCouriers(accountUid));

  const handleAddCalloutPersonalCourier = (call: CourierCallout) => {
    const next = addPersonalCourier({
      ownerUid: accountUid,
      courierName: call.courierName,
      courierPhone: call.courierPhone,
      courierPlate: call.courierPlate,
      courierVehicleBrand: call.courierVehicleBrand,
      courierAvatarUrl: call.courierAvatarUrl,
      courierRating: call.courierRating,
      courierQrCode: call.courierQrCode,
    });
    setPersonalCouriers(next);
    onShowToast(t('mkt.personalCourierAddedToast'));
  };

  const isCalloutSavedPersonal = (call: CourierCallout) =>
    personalCouriers.some(
      (pc) =>
        pc.courierName.trim().toLowerCase() === call.courierName.trim().toLowerCase() &&
        pc.courierPlate.trim().toUpperCase() === call.courierPlate.trim().toUpperCase()
    );

  const selectedStore =
    MARKET_STORES.find((s) => s.id === selectedStoreId) ?? MARKET_STORES[0];

  const todayMarketAccepted = getTodayMarketAcceptedCount(marketOrders);
  const marketLimitReached =
    dailyOrderLimit !== null && todayMarketAccepted >= dailyOrderLimit;

  const selectedWorkerOrder = selectedMarketWorkerOrderId
    ? marketOrders.find((o) => o.id === selectedMarketWorkerOrderId)
    : null;

  const openJobs = jobs.filter((j) => j.status === 'open');
  const requestedOrders = marketOrders.filter((o) => o.status === 'requested');
  const activeCallouts = courierCallouts.filter(
    (c) => c.storeId === selectedStore.id && c.status !== 'arrived'
  );
  const arrivedMapCallouts = courierCallouts.filter(
    (c) => c.status === 'arrived' && !dismissedCalloutIds.includes(c.id)
  );
  const allStoreCallouts = courierCallouts.filter(
    (c) => c.storeId === selectedStore.id && c.status !== 'arrived' && !dismissedCalloutIds.includes(c.id)
  );
  const activeCourierTrackingOrders = marketOrders.filter(
    (o) =>
      o.deliveryMethod !== 'pickup' &&
      (o.status === 'dispatched' || o.status === 'courier_delivered') &&
      Boolean(o.courierPickedUpAtIso)
  );
  const canTrackLiveCourier =
    activeCourierTrackingOrders.length > 0 ||
    courierCallouts.some((c) => c.status === 'arrived' && c.handoverStage === 'handed_over');
  const deliveredWorkerConfirmedOrders = marketOrders.filter(
    (o) =>
      o.status === 'delivered' &&
      Boolean(o.workerReceivedAtIso) &&
      !dismissedNotifIds.includes(`delivered-banner-${o.id}`)
  );

  const handlePublishQuickPromo = (e: FormEvent) => {
    e.preventDefault();
    if (!quickPromoTitle.trim()) {
      onShowToast('Reklam başlığını yazın');
      return;
    }
    const next = createMarketPromotion({
      storeId: selectedStore.id,
      storeName: selectedStore.name,
      title: quickPromoTitle.trim(),
      badgeText: quickPromoBadge,
      description: `${selectedStore.address} · Xəritədən canlı kampaniya`,
      coords: selectedStore.coords,
      address: selectedStore.address,
    });
    onPromosUpdated(next);
    setQuickPromoTitle('');
    setShowQuickMapPromoForm(false);
    onShowToast('Reklam canlı xəritədə yayımlandı!');
  };

  return (
    <div className="space-y-3 pb-4">
      {requestedOrders.length > 0 && (
        <button
          type="button"
          data-testid="market-map-flashing-alert"
          onClick={() => {
            if (onOpenRequestsInMenu) {
              onOpenRequestsInMenu();
              onSelectWorkerOrder?.(requestedOrders[0].id);
              return;
            }
            setShowRequestsModal(true);
            onSelectWorkerOrder?.(requestedOrders[0].id);
          }}
          className="mx-3 w-[calc(100%-1.5rem)] p-2.5 rounded-2xl bg-rose-600 text-white shadow-md flex items-center justify-between gap-2 wl-alert-blink cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0 text-xs font-extrabold">
            <BellRing className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {requestedOrders.length > 1
                ? `${requestedOrders.length} ustanın əlaqə sorğusu gözləyir!`
                : `Yeni əlaqə sorğusu: ${requestedOrders[0].workerName} (#${requestedOrders[0].jobNumber})`}
            </span>
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-white/20 text-[10.5px] font-bold shrink-0">
            Bax ({requestedOrders.length})
          </span>
        </button>
      )}

      {deliveredWorkerConfirmedOrders.slice(0, 2).map((ord) => (
        <div
          key={`deliv-banner-${ord.id}`}
          data-testid="market-handover-completed-banner"
          className="mx-3 p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 flex items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate">
                #{ord.jobNumber} · Kuryer təhvil verdi və Usta malı təhvil aldı!
              </span>
            </p>
            <p className="text-[10.5px] text-emerald-700 dark:text-emerald-300 truncate">
              {ord.courierName || 'Kuryer'} → {ord.workerName}
            </p>
          </div>
          <button
            type="button"
            data-testid={`dismiss-market-delivered-${ord.id}`}
            aria-label="Bildirişi bağla"
            onClick={() =>
              setDismissedNotifIds((prev) =>
                prev.includes(`delivered-banner-${ord.id}`)
                  ? prev
                  : [...prev, `delivered-banner-${ord.id}`]
              )
            }
            className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}

      <div className="mx-3 p-2.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs font-extrabold text-amber-900 dark:text-amber-200 flex items-center gap-1.5 min-w-0">
            <Store className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="truncate">Market</span>
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {canTrackLiveCourier && (
              <button
                type="button"
                data-testid="market-live-tracking-btn"
                onClick={() => {
                  if (onOpenTrackingInMenu) onOpenTrackingInMenu();
                  else setShowTrackingModal(true);
                }}
                className="min-h-9 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[10.5px] font-extrabold inline-flex items-center gap-1 shadow-none cursor-pointer"
              >
                <Truck className="w-3 h-3" />
                <span>
                  {t('map.liveCourierTracking')}
                  {activeCourierTrackingOrders.length > 0
                    ? ` (${activeCourierTrackingOrders.length})`
                    : ''}
                </span>
              </button>
            )}
            <button
              type="button"
              data-testid="market-archive-btn"
              onClick={() => {
                if (onOpenArchiveInMenu) onOpenArchiveInMenu();
                else setShowArchiveModal(true);
              }}
              className="min-h-8 px-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <Archive className="w-3 h-3" />
              <span>{t('map.archiveBtn')}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowQuickMapPromoForm((v) => !v)}
              className="min-h-8 px-2 rounded-lg bg-amber-500 text-slate-950 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <Megaphone className="w-3 h-3" />
              <span>{t('map.promoBtn')}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {[
            { id: 'promos' as const, label: `Reklam (${marketPromos.filter((p) => p.active).length})` },
            {
              id: 'deliveries' as const,
              label: `Kuryerlər (${
                marketOrders.filter(
                  (o) => o.status === 'dispatched' || o.status === 'courier_delivered'
                ).length
              })`,
            },
            { id: 'demand' as const, label: `Tələb (${openJobs.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeMarketLayer(tab.id)}
              className={`min-h-8 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                marketLayer === tab.id
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-500 dark:text-slate-950 dark:border-amber-500'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-amber-200 dark:border-amber-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {showQuickMapPromoForm && (
          <form
            onSubmit={handlePublishQuickPromo}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 space-y-2"
          >
            <input
              type="text"
              maxLength={90}
              value={quickPromoTitle}
              onChange={(e) => setQuickPromoTitle(e.target.value)}
              placeholder={`${selectedStore.name} kampaniya başlığı...`}
              className="w-full min-h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none"
            />
            <div className="flex gap-1.5">
              <select
                aria-label="Reklam nişanı"
                value={quickPromoBadge}
                onChange={(e) => setQuickPromoBadge(e.target.value)}
                className="min-h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-900 dark:text-white outline-none"
              >
                <option value="-15% Endirim">-15% Endirim</option>
                <option value="Pulsuz Çatdırılma">Pulsuz Çatdırılma</option>
                <option value="Təcili Stok">Təcili Stok</option>
              </select>
              <button
                type="submit"
                className="flex-1 min-h-9 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Xəritəyə Çıxar
              </button>
            </div>
          </form>
        )}
      </div>

      {renderMapCanvas()}

      {arrivedMapCallouts.length > 0 && (
        <div className="px-3 space-y-2" data-testid="market-map-arrived-callouts">
          {arrivedMapCallouts.map((call, idx) => {
            const callTel = buildSafeTelHref(call.courierPhone);
            const isSaved = isCalloutSavedPersonal(call);
            return (
              <div
                key={`arrived-map-${call.id}`}
                data-testid={`market-map-arrived-card-${call.id}`}
                className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border-2 border-sky-400 dark:border-sky-600 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="text-[11px] font-extrabold text-sky-900 dark:text-sky-100 truncate">
                      Çağırış #{call.callNumber ?? idx + 1} · {call.storeName}
                    </span>
                    <span
                      data-testid={`market-map-arrived-blink-${call.id}`}
                      className="wl-arrived-blink px-2 py-0.5 rounded-full text-[10px] font-black"
                    >
                      Çatdı
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid={`dismiss-market-callout-${call.id}`}
                    aria-label="Kuryer kartını bağla"
                    onClick={() =>
                      setDismissedCalloutIds((prev) =>
                        prev.includes(call.id) ? prev : [...prev, call.id]
                      )
                    }
                    className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-slate-900 dark:text-white truncate">
                    {call.courierName} ·{' '}
                    <span className="text-amber-600 inline-flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {(call.courierRating ?? 4.9).toFixed(1)}
                    </span>{' '}
                    · {call.courierVehicleBrand || 'Avto'} ({call.courierPlate})
                  </span>
                  {callTel && (
                    <a
                      href={callTel}
                      className="text-teal-700 dark:text-teal-300 font-bold inline-flex items-center gap-1 shrink-0"
                    >
                      <PhoneCall className="w-3 h-3" />
                      <span>{call.courierPhone}</span>
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {onOpenMenuArrivedCouriers && (
                    <button
                      type="button"
                      data-testid={`market-map-open-menu-handover-${call.id}`}
                      onClick={onOpenMenuArrivedCouriers}
                      className="flex-1 min-h-8 px-2.5 rounded-lg bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>{t('mkt.openInMenuBtn')}</span>
                    </button>
                  )}
                  {call.handoverStage === 'handed_over' && (
                    <button
                      type="button"
                      data-testid={`market-card-live-tracking-${call.id}`}
                      onClick={() => {
                        if (onOpenTrackingInMenu) onOpenTrackingInMenu();
                        else setShowTrackingModal(true);
                      }}
                      className="min-h-9 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-none cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>{t('map.liveCourierTracking')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid={`map-add-personal-courier-${call.id}`}
                    disabled={isSaved}
                    onClick={() => handleAddCalloutPersonalCourier(call)}
                    className={`min-h-8 px-2.5 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 border shrink-0 ${
                      isSaved
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 text-emerald-700 dark:text-emerald-300 cursor-default'
                        : 'bg-white dark:bg-slate-900 border-sky-300 text-sky-800 dark:text-sky-200 hover:bg-sky-100 cursor-pointer'
                    }`}
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>
                      {isSaved ? t('mkt.personalCourierAddedBadge') : t('mkt.addPersonalCourierBtn')}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="px-3 space-y-2.5">
        {selectedWorkerOrder && (
          <div
            data-testid="market-selected-worker-card"
            className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border-2 border-indigo-400 dark:border-indigo-600 shadow-md space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-indigo-600 shrink-0" />
                  <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white truncate">
                    {selectedWorkerOrder.workerName} · Sifariş #{selectedWorkerOrder.jobNumber}
                  </p>
                </div>
                {selectedWorkerOrder.workerProfession && (
                  <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                    Peşə: {t(`prof.${selectedWorkerOrder.workerProfession}`)}
                    {selectedWorkerOrder.jobCoords &&
                      ` · Məsafə: ${calculateDistanceKm(
                        selectedStore.coords,
                        selectedWorkerOrder.jobCoords
                      )} km`}
                  </p>
                )}
                {selectedWorkerOrder.workerPhone && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    Telefon: {selectedWorkerOrder.workerPhone}
                  </p>
                )}
                {selectedWorkerOrder.jobAddress && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                    <span>Ünvan: {selectedWorkerOrder.jobAddress}</span>
                  </p>
                )}
                {selectedWorkerOrder.workerRating && (
                  <p className="text-[11px] font-bold text-amber-600 dark:text-amber-300 flex items-center gap-1 mt-0.5">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>Reytinq: {selectedWorkerOrder.workerRating.toFixed(1)}</span>
                  </p>
                )}
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {selectedWorkerOrder.itemsSummary}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <ShareReceiptButton
                  receipt={{
                    id: `mkt_sel_${selectedWorkerOrder.id}`,
                    kind: 'worker',
                    title: `Market Məlumatı #${selectedWorkerOrder.jobNumber}`,
                    subtitle: selectedWorkerOrder.storeName,
                    lines: [
                      { label: 'Usta', value: selectedWorkerOrder.workerName },
                      { label: 'Telefon', value: selectedWorkerOrder.workerPhone || '-' },
                      { label: 'Mallar', value: selectedWorkerOrder.itemsSummary },
                    ],
                    timestampIso: selectedWorkerOrder.createdAtIso,
                  }}
                  onSent={onShowToast}
                />
                <button
                  type="button"
                  onClick={onCloseSelectedWorkerOrder}
                  aria-label={t('common.close')}
                  className="min-w-8 min-h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {selectedWorkerOrder.messages.length > 0 && (
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1 max-h-24 overflow-y-auto">
                {selectedWorkerOrder.messages.map((m, idx) => (
                  <p key={idx} className="text-[10.5px] text-slate-700 dark:text-slate-300">
                    <strong className="uppercase">[{m.sender}]</strong> {m.text}{' '}
                    <span className="text-slate-400">{m.time}</span>
                  </p>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const text = workerChatDraft.trim();
                if (!text) return;
                const updated = sendMaterialOrderMessage(selectedWorkerOrder.id, 'market', text);
                onOrdersUpdated(updated);
                setWorkerChatDraft('');
                onShowToast('Mesaj ustaya göndərildi');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                data-testid="market-worker-chat-input"
                maxLength={180}
                value={workerChatDraft}
                onChange={(e) => setWorkerChatDraft(e.target.value)}
                placeholder="Ustaya mesaj yazın..."
                className="flex-1 min-h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                data-testid="market-worker-chat-send-btn"
                className="min-h-9 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3 h-3" />
                <span>{t('common.send')}</span>
              </button>
            </form>

            {selectedWorkerOrder.status === 'requested' && (
              <div className="flex items-center justify-end gap-2 flex-wrap">
                <button
                  type="button"
                  data-testid="market-reject-worker-order-btn"
                  onClick={() => {
                    const rejectedId = selectedWorkerOrder.id;
                    const updated = rejectMaterialOrder(
                      rejectedId,
                      'market',
                      'Market əlaqədən imtina etdi.'
                    );
                    setDismissedNotifIds((prev) =>
                      prev.includes(rejectedId) ? prev : [...prev, rejectedId]
                    );
                    onOrdersUpdated(updated);
                    onCloseSelectedWorkerOrder();
                    onShowToast(t('mkt.contactRejectedToast'));
                  }}
                  className="min-h-10 px-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 hover:bg-rose-100 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>{t('mkt.rejectContactBtn')}</span>
                </button>
                <button
                  type="button"
                  data-testid="market-approve-worker-order-btn"
                  onClick={() => {
                    const updated = advanceMaterialOrderStatus(
                      selectedWorkerOrder.id,
                      'employer_approved',
                      'market',
                      'Market əlaqəni qəbul etdi! Lazım olan malları yazın.'
                    );
                    onOrdersUpdated(updated);
                    onShowToast(
                      `${selectedWorkerOrder.workerName} ustasının əlaqəsi qəbul edildi!`
                    );
                  }}
                  className="min-h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Əlaqəni qəbul et</span>
                </button>
              </div>
            )}
          </div>
        )}

        {marketLayer === 'promos' && (
          <div className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-200 dark:border-amber-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                  {selectedStore.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{selectedStore.address}</p>
              </div>
              <span className="text-xs font-bold text-amber-600 shrink-0">
                {selectedStore.rating} ★ · {selectedStore.deliveryMinutes} {t('map.etaMin')}
              </span>
            </div>
            {marketPromos
              .filter((p) => p.storeId === selectedStore.id || marketPromos.length > 0)
              .slice(0, 3)
              .map((promo) => (
                <div
                  key={promo.id}
                  className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold text-amber-800 dark:text-amber-300">
                      {promo.badgeText}
                    </span>
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {promo.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPromosUpdated(toggleMarketPromotion(promo.id))}
                    className="min-h-7 px-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-[10px] font-bold cursor-pointer"
                  >
                    {promo.active ? 'Dayandır' : 'Aktivləşdir'}
                  </button>
                </div>
              ))}
          </div>
        )}

        {marketLayer === 'deliveries' && (
          <div className="space-y-2">
            <div className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Kuryer Çağırışı · {selectedStore.name}
                  </p>
                  <p className="text-[10.5px] text-slate-500">
                    {activeCallouts.length > 0
                      ? `${activeCallouts.length} aktiv çağırış var`
                      : 'Xəritədə yaxın kuryeri çağırın'}
                  </p>
                </div>

                {activeCallouts.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      const next = createCourierCallout({
                        storeId: selectedStore.id,
                        storeName: accountMarketName || selectedStore.name,
                        storeAddress: accountMarketAddress || selectedStore.address,
                        storeCoords: selectedStore.coords,
                        storePhone: contactPhone,
                      });
                      onCalloutsUpdated(next);
                      onShowToast('Kuryer çağırışı xəritədə yayımlandı!');
                    }}
                    className="min-h-8 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    <span>{t('mkt.callCourier')}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const target = activeCallouts[0];
                        if (target) {
                          onCalloutsUpdated(cancelCourierCallout(target.id));
                          onShowToast('Kuryer çağırışı ləğv edildi');
                        }
                      }}
                      className="min-h-8 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Ləğv Et</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = createCourierCallout({
                          storeId: selectedStore.id,
                          storeName: accountMarketName || selectedStore.name,
                          storeAddress: accountMarketAddress || selectedStore.address,
                          storeCoords: selectedStore.coords,
                          storePhone: contactPhone,
                        });
                        onCalloutsUpdated(next);
                        onShowToast('Əlavə kuryer çağırışı göndərildi!');
                      }}
                      className="min-h-8 px-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      <span>Əlavə Çağır</span>
                    </button>
                  </div>
                )}
              </div>

              {allStoreCallouts.map((call, idx) => {
                const callTel = buildSafeTelHref(call.courierPhone);
                return (
                  <div
                    key={call.id}
                    className="p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-extrabold text-sky-900 dark:text-sky-200">
                          Çağırış #{call.callNumber ?? idx + 1} · {call.storeName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                            call.status === 'arrived'
                              ? 'wl-arrived-blink'
                              : call.status === 'en_route'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : call.status === 'accepted_viewing'
                                  ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {call.status === 'arrived'
                            ? 'Çatdı'
                            : call.status === 'en_route'
                              ? 'Yoldadır'
                              : call.status === 'accepted_viewing'
                                ? 'Qəbul edildi'
                                : 'Kuryer gözlənilir...'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={isCalloutSavedPersonal(call)}
                          onClick={() => handleAddCalloutPersonalCourier(call)}
                          className="min-h-7 px-2 rounded-lg bg-white dark:bg-slate-800 border border-sky-200 dark:border-sky-700 text-sky-800 dark:text-sky-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>
                            {isCalloutSavedPersonal(call)
                              ? t('mkt.personalCourierAddedBadge')
                              : t('mkt.addPersonalCourierBtn')}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onCalloutsUpdated(cancelCourierCallout(call.id));
                            onShowToast('Çağırış dayandırıldı');
                          }}
                          className="min-h-7 px-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[10px] font-bold cursor-pointer"
                        >
                          Dayandır
                        </button>
                        <button
                          type="button"
                          data-testid={`dismiss-market-callout-${call.id}`}
                          aria-label="Kuryer kartını bağla"
                          onClick={() =>
                            setDismissedCalloutIds((prev) =>
                              prev.includes(call.id) ? prev : [...prev, call.id]
                            )
                          }
                          className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {(call.status === 'accepted_viewing' ||
                      call.status === 'en_route' ||
                      call.status === 'arrived') && (
                      <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                        <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                          {call.courierName} ·{' '}
                          <span className="text-amber-600 inline-flex items-center gap-0.5">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {(call.courierRating ?? 4.9).toFixed(1)}
                          </span>{' '}
                          · {call.courierVehicleBrand || 'Avto'} ({call.courierPlate})
                        </span>
                        {callTel && (
                          <a
                            href={callTel}
                            className="text-teal-700 dark:text-teal-300 font-bold inline-flex items-center gap-1 shrink-0"
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span>{call.courierPhone}</span>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {marketOrders.filter((ord) => !dismissedNotifIds.includes(ord.id)).length === 0 ? (
              <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                Aktiv material çatdırılması yoxdur.
              </div>
            ) : (
              marketOrders
                .filter((ord) => !dismissedNotifIds.includes(ord.id))
                .map((ord) => {
                  const isFinishedNotif =
                    ord.status === 'delivered' ||
                    ord.status === 'courier_delivered' ||
                    ord.status === 'rejected';
                  return (
                    <div
                      key={ord.id}
                      data-testid={`market-order-notif-card-${ord.id}`}
                      className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          #{ord.jobNumber} · {ord.workerName}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <ShareReceiptButton
                            receipt={{
                              id: `mkt_ord_${ord.id}`,
                              kind: 'order',
                              title: `Market Qəbzi #${ord.jobNumber}`,
                              subtitle: ord.storeName,
                              lines: [
                                { label: 'Usta', value: ord.workerName },
                                { label: 'Mallar', value: ord.itemsSummary },
                                { label: 'Məbləğ', value: `${ord.totalAmount} ₼` },
                                { label: 'Status', value: ord.status },
                              ],
                              timestampIso: ord.createdAtIso,
                            }}
                            onSent={onShowToast}
                          />
                          {isFinishedNotif && (
                            <button
                              type="button"
                              data-testid={`dismiss-market-notif-${ord.id}`}
                              aria-label="Bildirişi bağla"
                              onClick={() =>
                                setDismissedNotifIds((prev) =>
                                  prev.includes(ord.id) ? prev : [...prev, ord.id]
                                )
                              }
                              className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        {ord.status === 'requested' || ord.status === 'employer_approved' ? (
                          ord.deliveryMethod === 'pickup' ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (marketLimitReached) {
                                  onShowToast('Günlük market sifariş limitinə çatdınız.');
                                  return;
                                }
                                const next = advanceMaterialOrderStatus(
                                  ord.id,
                                  'dispatched',
                                  'market',
                                  'Material hazırdır. Usta özü götürəcək.'
                                );
                                onOrdersUpdated(next);
                                onShowToast('Ustaya bildiriş göndərildi');
                              }}
                              className={`min-h-9 px-2.5 rounded-lg text-white text-[10.5px] font-bold shrink-0 shadow-none cursor-pointer ${
                                marketLimitReached ? 'bg-slate-400' : 'bg-teal-600'
                              }`}
                            >
                              Ustaya Göndər
                            </button>
                          ) : (() => {
                            const arrivedCourier = courierCallouts.find(
                              (c) => c.storeId === ord.storeId && c.status === 'arrived'
                            );
                            if (!arrivedCourier) {
                              return (
                                <span
                                  data-testid={`awaiting-courier-callout-${ord.id}`}
                                  className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400"
                                >
                                  Əvvəlcə Kuryer Çağır elanından kuryerin gəlməsi gözlənilir
                                </span>
                              );
                            }
                            return (
                              <button
                                type="button"
                                data-testid={`market-dispatch-arrived-btn-${ord.id}`}
                                onClick={() => {
                                  if (marketLimitReached) {
                                    onShowToast('Günlük market sifariş limitinə çatdınız.');
                                    return;
                                  }
                                  const res = dispatchMaterialOrderToCourier(
                                    ord.id,
                                    arrivedCourier.courierName,
                                    arrivedCourier.courierQrCode
                                  );
                                  if (res.ok) {
                                    onOrdersUpdated(res.orders);
                                    onShowToast('Mal kuryerə təhvil verildi!');
                                  } else {
                                    onShowToast(res.error || 'Xəta baş verdi');
                                  }
                                }}
                                className={`min-h-9 px-2.5 rounded-lg text-white text-[10.5px] font-bold shrink-0 shadow-none cursor-pointer ${
                                  marketLimitReached ? 'bg-slate-400' : 'bg-sky-600'
                                }`}
                              >
                                Kuryerə Ver · {arrivedCourier.courierName}
                              </button>
                            );
                          })()
                        ) : (
                          <span className="text-[11px] font-bold text-teal-600 shrink-0">
                            {ord.status === 'delivered'
                              ? 'Çatdırıldı'
                              : ord.status === 'courier_delivered'
                                ? 'Kuryer təhvil verdi'
                                : ord.status === 'rejected'
                                  ? 'Ləğv edildi'
                                  : 'Yoldadır'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {ord.itemsSummary}
                      </p>
                      {ord.jobAddress && (
                        <p className="text-[10.5px] text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                          <span>{ord.jobAddress}</span>
                        </p>
                      )}
                    </div>
                  );
                })
            )}
          </div>
        )}

        {marketLayer === 'demand' && (
          <div className="space-y-2">
            {openJobs.filter((j) => !dismissedDemandJobIds.includes(j.id)).length === 0 ? (
              <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                Hazırda yaxınlıqda açıq iş elanı yoxdur.
              </div>
            ) : (
              openJobs
                .filter((j) => !dismissedDemandJobIds.includes(j.id))
                .slice(0, 6)
                .map((job) => (
                  <div
                    key={job.id}
                    className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400">
                        #{job.jobNumber} · {t(`prof.${job.professionId}`)}
                      </p>
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {job.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const relatedOrder = marketOrders.find((o) => o.jobId === job.id);
                          if (relatedOrder) {
                            onOrdersUpdated(
                              sendMaterialOrderMessage(
                                relatedOrder.id,
                                'market',
                                `${selectedStore.name} tərəfindən xüsusi material təklifi göndərildi.`
                              )
                            );
                          }
                          onShowToast(`${selectedStore.name} təklifi #${job.jobNumber} üzrə göndərildi!`);
                        }}
                        className="min-h-8 px-2.5 rounded-lg bg-amber-500 text-slate-950 text-[10.5px] font-extrabold shrink-0 cursor-pointer"
                      >
                        <Truck className="w-3 h-3 inline mr-1" />
                        Təklif Göndər
                      </button>
                      <button
                        type="button"
                        data-testid={`dismiss-market-demand-${job.id}`}
                        aria-label="Elan kartını bağla"
                        onClick={() =>
                          setDismissedDemandJobIds((prev) =>
                            prev.includes(job.id) ? prev : [...prev, job.id]
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>
        )}
      </div>

      {showRequestsModal && (
        <MarketWorkerRequestsModal
          requestedOrders={requestedOrders}
          selectedStoreId={selectedStoreId}
          onOrdersUpdated={onOrdersUpdated}
          onShowToast={onShowToast}
          onClose={() => setShowRequestsModal(false)}
        />
      )}

      {showTrackingModal && (
        <CourierTrackingModal
          orders={activeCourierTrackingOrders}
          onClose={() => setShowTrackingModal(false)}
          onProceedToMap={() => onChangeMarketLayer('deliveries')}
        />
      )}

      {showArchiveModal && (
        <MarketArchiveView
          orders={marketOrders}
          onShowToast={onShowToast}
          onClose={() => setShowArchiveModal(false)}
        />
      )}
    </div>
  );
}
