import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Archive,
  BellRing,
  Camera,
  CheckCircle2,
  ImagePlus,
  MapPin,
  Maximize2,
  Megaphone,
  MessageSquare,
  Minimize2,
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
import type { Coordinates } from '../../../core/countryConfig.ts';
import { usePersistedState } from '../../../core/draftPersistence.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../../core/security.ts';
import { processUploadedImage } from '../../../shared/utils/imageUpload.ts';
import {
  estimateRideMinutes,
  estimateRoadDistanceKm,
  fetchRoadRoute,
  type RoadRouteResult,
} from '../../../services/mobilityService.ts';
import {
  MARKET_STORES,
  addPersonalCourier,
  advanceMaterialOrderStatus,
  cancelCourierCallout,
  createCourierCallout,
  createMarketPromotion,
  dispatchMaterialOrderToCourier,
  getTodayMarketAcceptedCount,
  loadAllMarketStores,
  loadPersonalCouriers,
  rejectMaterialOrder,
  sendMaterialOrderMessage,
  toggleMarketPromotion,
  type CourierCallout,
  type JobListing,
  type MarketPromotion,
  type MaterialOrder,
} from '../../../services/worklifeStore.ts';
import { buildSafeTelHref } from '../../../shared/utils/contactLinks.ts';
import {
  COURIER_VEHICLE_OPTIONS,
  CourierVehicleBadge,
  CourierVehicleIcon,
  type CourierVehicleType,
} from '../../../shared/components/CourierVehicleIcon.tsx';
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
  selectedOrderRoadRoute?: RoadRouteResult | null;
  onSelectWorkerOrder?: (orderId: string) => void;
  onFocusMapCoords?: (coords?: Coordinates | null, zoom?: number) => void;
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
  showMap?: boolean;
  showOperations?: boolean;
  isDesktopSplit?: boolean;
  onOpenMapTab?: () => void;
  onOpenOperationsTab?: () => void;
  pickingMarketLocation?: boolean;
  marketPickedAddress?: string;
  onStartPickMarketLocation?: () => void;
  onConfirmPickMarketLocation?: () => void;
  onCancelPickMarketLocation?: () => void;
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
  selectedOrderRoadRoute = null,
  onSelectWorkerOrder,
  onFocusMapCoords,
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
  showMap = true,
  showOperations = true,
  isDesktopSplit = false,
  onOpenMapTab,
  onOpenOperationsTab,
  pickingMarketLocation = false,
  marketPickedAddress = '',
  onStartPickMarketLocation,
  onConfirmPickMarketLocation,
  onCancelPickMarketLocation,
  onShowToast,
  renderMapCanvas,
}: MarketMapViewProps) {
  const { t, locale } = useI18n();
  const [selectedVehicleType, setSelectedVehicleType] = useState<CourierVehicleType>('sedan');
  const [orderVehicleTypes, setOrderVehicleTypes] = useState<Record<string, CourierVehicleType>>({});
  const [orderChatDrafts, setOrderChatDrafts] = useState<Record<string, string>>({});
  const [showQuickMapPromoForm, setShowQuickMapPromoForm] = useState(false);
  const [quickPromoTitle, setQuickPromoTitle] = useState('');
  const [quickPromoBadge, setQuickPromoBadge] = useState('-15% Endirim');
  const [quickPromoDesc, setQuickPromoDesc] = useState('');
  const [quickPromoPhoto, setQuickPromoPhoto] = useState<string | null>(null);
  const quickPromoCameraRef = useRef<HTMLInputElement | null>(null);
  const quickPromoGalleryRef = useRef<HTMLInputElement | null>(null);
  const [workerChatDraft, setWorkerChatDraft] = useState('');
  const [showRequestsModal, setShowRequestsModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  const [showGeneralCalloutPanel, setShowGeneralCalloutPanel] = useState(false);
  const [expandedCard, setExpandedCard] = useState<{
    kind: 'arrived' | 'callout' | 'order' | 'callout_panel';
    id: string;
  } | null>(null);
  const [orderChatDraft, setOrderChatDraft] = useState('');
  const [localSelectedOrderRoute, setLocalSelectedOrderRoute] = useState<{
    key: string;
    route: RoadRouteResult;
  } | null>(null);
  const fetchedOrderRouteKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!expandedCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedCard(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedCard]);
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
        (pc.courierName || '').trim().toLowerCase() === (call.courierName || '').trim().toLowerCase() &&
        (pc.courierPlate || '').trim().toUpperCase() === (call.courierPlate || '').trim().toUpperCase()
    );

  const allStores = loadAllMarketStores();
  const selectedStore =
    allStores.find((s) => s.id === selectedStoreId) ?? allStores[0] ?? MARKET_STORES[0];

  // Item #1: Subscriptions disabled — no daily market order limit cap
  void dailyOrderLimit;
  void getTodayMarketAcceptedCount;

  const selectedWorkerOrder = selectedMarketWorkerOrderId
    ? marketOrders.find((o) => o.id === selectedMarketWorkerOrderId)
    : null;

  const storeLat = selectedStore.coords.lat;
  const storeLng = selectedStore.coords.lng;
  const jobLat = selectedWorkerOrder?.jobCoords?.lat;
  const jobLng = selectedWorkerOrder?.jobCoords?.lng;
  const hasParentOrderRoute = Boolean(selectedOrderRoadRoute);
  const selectedOrderRouteKey =
    jobLat !== undefined && jobLng !== undefined
      ? `driving:${storeLat.toFixed(4)},${storeLng.toFixed(4)}->${jobLat.toFixed(4)},${jobLng.toFixed(4)}`
      : null;

  useEffect(() => {
    if (!selectedOrderRouteKey || hasParentOrderRoute || jobLat === undefined || jobLng === undefined) {
      return;
    }
    if (fetchedOrderRouteKeyRef.current === selectedOrderRouteKey) {
      return;
    }
    fetchedOrderRouteKeyRef.current = selectedOrderRouteKey;
    const controller = new AbortController();
    void fetchRoadRoute(
      { lat: storeLat, lng: storeLng },
      { lat: jobLat, lng: jobLng },
      controller.signal,
      'driving'
    ).then((route) => {
      if (!controller.signal.aborted) {
        setLocalSelectedOrderRoute((prev) =>
          prev?.key === selectedOrderRouteKey && prev.route === route
            ? prev
            : { key: selectedOrderRouteKey, route }
        );
      }
    });
    return () => {
      controller.abort();
      if (fetchedOrderRouteKeyRef.current === selectedOrderRouteKey) {
        fetchedOrderRouteKeyRef.current = null;
      }
    };
  }, [selectedOrderRouteKey, hasParentOrderRoute, storeLat, storeLng, jobLat, jobLng]);

  const effectiveSelectedOrderRoute =
    selectedOrderRoadRoute ??
    (localSelectedOrderRoute?.key === selectedOrderRouteKey
      ? localSelectedOrderRoute.route
      : null);

  const openJobs = jobs.filter((j) => j.status === 'open');
  const requestedOrders = marketOrders.filter((o) => o.status === 'requested');
  const acceptedMarketOrders = marketOrders.filter(
    (o) => o.status !== 'requested' && !dismissedNotifIds.includes(o.id)
  );
  const rejectedVisibleOrders = acceptedMarketOrders.filter((o) => o.status === 'rejected');
  const getLinkedCalloutForOrder = (ord: MaterialOrder) =>
    courierCallouts.find((c) => c.linkedOrderId === ord.id);
  const getArrivedCalloutForOrder = (ord: MaterialOrder) =>
    courierCallouts.find((c) => c.linkedOrderId === ord.id && c.status === 'arrived');
  const activeAcceptedOrderIds = new Set(acceptedMarketOrders.map((o) => o.id));
  const courierNeededOrders = acceptedMarketOrders.filter(
    (o) =>
      o.status === 'employer_approved' &&
      o.deliveryMethodSelectedByWorker === true &&
      o.deliveryMethod === 'delivery' &&
      !getLinkedCalloutForOrder(o)
  );
  const activeCallouts = courierCallouts.filter(
    (c) =>
      c.storeId === selectedStore.id &&
      c.status !== 'arrived' &&
      !(c.linkedOrderId && activeAcceptedOrderIds.has(c.linkedOrderId))
  );
  const arrivedMapCallouts = courierCallouts.filter(
    (c) =>
      c.status === 'arrived' &&
      !dismissedCalloutIds.includes(c.id) &&
      !(c.linkedOrderId && activeAcceptedOrderIds.has(c.linkedOrderId))
  );
  const allStoreCallouts = courierCallouts.filter(
    (c) =>
      c.storeId === selectedStore.id &&
      c.status !== 'arrived' &&
      !dismissedCalloutIds.includes(c.id) &&
      !(c.linkedOrderId && activeAcceptedOrderIds.has(c.linkedOrderId))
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

  const handleQuickPromoPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await processUploadedImage(file, { maxDimension: 960, quality: 0.78 });
    if (!res.ok || !res.dataUrl) {
      onShowToast(res.error || 'Şəkil yüklənə bilmədi.');
      return;
    }
    setQuickPromoPhoto(res.dataUrl);
  };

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
      description:
        quickPromoDesc.trim() || `${selectedStore.address} · Xəritədən canlı kampaniya`,
      photoDataUrl: quickPromoPhoto || undefined,
      coords: selectedStore.coords,
      address: selectedStore.address,
    });
    onPromosUpdated(next);
    setQuickPromoTitle('');
    setQuickPromoDesc('');
    setQuickPromoPhoto(null);
    setShowQuickMapPromoForm(false);
    onShowToast('Reklam canlı xəritədə yayımlandı!');
  };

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
      {requestedOrders.length > 0 && (
        <div className="mx-3 flex items-stretch gap-1.5">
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
            className="flex-1 min-w-0 p-2.5 rounded-2xl bg-rose-600 text-white shadow-md flex items-center justify-between gap-2 wl-alert-blink cursor-pointer"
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
          <button
            type="button"
            data-testid={`market-banner-accept-contact-btn-${requestedOrders[0].id}`}
            onClick={() => {
              const target = requestedOrders[0];
              const next = advanceMaterialOrderStatus(
                target.id,
                'employer_approved',
                'market',
                'Market əlaqəni qəbul etdi! Lazım olan malları yazın.'
              );
              onOrdersUpdated(next);
              onChangeMarketLayer('deliveries');
              onShowToast(`${target.workerName} ilə əlaqə qəbul edildi!`);
            }}
            className="shrink-0 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-md cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Əlaqəni qəbul et</span>
          </button>
        </div>
      )}

      {courierNeededOrders.map((ord) => (
        <div
          key={`courier-needed-${ord.id}`}
          data-testid={`market-courier-needed-banner-${ord.id}`}
          className="mx-3 p-2.5 rounded-2xl bg-sky-600 text-white shadow-md flex items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <p className="text-xs font-extrabold flex items-center gap-1.5">
              <Truck className="w-4 h-4 shrink-0" />
              <span className="truncate">
                Kuryer lazımdır! {ord.workerName} (#{ord.jobNumber})
              </span>
            </p>
            <p className="text-[10.5px] text-sky-100 truncate">
              Usta malı kuryerlə göndərməyi seçdi — kuryer çağırın.
            </p>
          </div>
          <button
            type="button"
            data-testid={`market-courier-needed-action-${ord.id}`}
            onClick={() => {
              onChangeMarketLayer('deliveries');
              onSelectWorkerOrder?.(ord.id);
              if (!showOperations && onOpenOperationsTab) {
                onOpenOperationsTab();
              }
            }}
            className="shrink-0 min-h-8 px-2.5 rounded-xl bg-white text-sky-700 text-[11px] font-extrabold cursor-pointer"
          >
            Kuryer çağır
          </button>
        </div>
      ))}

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

      {(showMap || !onOpenMapTab) && (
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
            {onStartPickMarketLocation && (
              <button
                type="button"
                data-testid="market-pick-own-location-btn"
                onClick={onStartPickMarketLocation}
                className="min-h-8 px-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                title="Mağaza yerini təyin et"
              >
                <MapPin className="w-3 h-3 text-amber-600" />
                <span>Yer təyin et</span>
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

        <div className={showMap && !showOperations ? 'grid grid-cols-2 gap-1' : 'grid grid-cols-3 gap-1'}>
          {[
            { id: 'promos' as const, label: `Reklam (${marketPromos.filter((p) => p.active).length})` },
            ...(!showMap || showOperations
              ? [
                  {
                    id: 'deliveries' as const,
                    label: `Kuryerlər (${
                      marketOrders.filter(
                        (o) => o.status === 'dispatched' || o.status === 'courier_delivered'
                      ).length
                    })`,
                  },
                ]
              : []),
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
            data-testid="map-quick-promo-form"
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 space-y-2"
          >
            <input
              type="text"
              maxLength={90}
              data-testid="map-promo-title-input"
              value={quickPromoTitle}
              onChange={(e) => setQuickPromoTitle(e.target.value)}
              placeholder={`${selectedStore.name} kampaniya başlığı...`}
              className="w-full min-h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none"
            />
            <textarea
              rows={3}
              maxLength={800}
              data-testid="map-promo-description-input"
              value={quickPromoDesc}
              onChange={(e) => setQuickPromoDesc(e.target.value)}
              placeholder="Mal haqqında geniş məlumat yazın..."
              className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none resize-y"
            />
            <input
              ref={quickPromoCameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              data-testid="map-promo-camera-input"
              className="hidden"
              onChange={(e) => void handleQuickPromoPhoto(e)}
            />
            <input
              ref={quickPromoGalleryRef}
              type="file"
              accept="image/*"
              data-testid="map-promo-gallery-input"
              className="hidden"
              onChange={(e) => void handleQuickPromoPhoto(e)}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="map-promo-camera-btn"
                onClick={() => quickPromoCameraRef.current?.click()}
                className="min-h-8 px-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Camera className="w-3 h-3" />
                <span>Kamera ilə çək</span>
              </button>
              <button
                type="button"
                data-testid="map-promo-gallery-btn"
                onClick={() => quickPromoGalleryRef.current?.click()}
                className="min-h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <ImagePlus className="w-3 h-3" />
                <span>Qalereya</span>
              </button>
            </div>
            {quickPromoPhoto && isSafeImageUrl(quickPromoPhoto) && (
              <div className="relative rounded-lg overflow-hidden border border-amber-300 dark:border-amber-700">
                <img
                  src={quickPromoPhoto}
                  alt="Reklam şəkli"
                  className="w-full h-28 object-cover"
                />
                <button
                  type="button"
                  aria-label="Şəkli sil"
                  onClick={() => setQuickPromoPhoto(null)}
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-950/80 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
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
      )}

      {pickingMarketLocation && (
        <div
          data-testid="market-location-pick-banner"
          className="mx-3 p-3 rounded-2xl bg-amber-500 text-slate-950 shadow-md flex items-center justify-between gap-2"
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-extrabold truncate">
              Xəritəni sürüşdürüb mağazanın qapısını seçin
            </p>
            <p className="text-[11px] font-bold opacity-85 truncate">
              {marketPickedAddress || 'Bakı, Azərbaycan'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="market-location-pick-confirm-btn"
              onClick={onConfirmPickMarketLocation}
              className="min-h-8 px-3 rounded-xl bg-slate-950 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Təsdiqlə</span>
            </button>
            <button
              type="button"
              aria-label="Mağaza yeri seçimini ləğv et"
              onClick={onCancelPickMarketLocation}
              className="min-h-8 px-2 rounded-xl bg-amber-600 text-white text-xs font-bold inline-flex items-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className={showMap ? (isDesktopSplit ? 'flex-1 min-h-[480px] lg:min-h-0' : 'block') : 'hidden'}>{renderMapCanvas()}</div>
      </div>

      <div className={isDesktopSplit ? 'lg:h-full lg:min-h-0 lg:overflow-y-auto wl-desktop-scroll pr-1 space-y-3' : 'space-y-3'}>

      {!showOperations && onOpenOperationsTab && (
        <div className="px-3">
          <button
            type="button"
            data-testid="market-open-operations-btn"
            onClick={onOpenOperationsTab}
            className="w-full min-h-10 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold flex items-center justify-between px-3 cursor-pointer"
          >
            <span>Əməliyyatlar</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-950 text-white text-[10px] font-black">
              {requestedOrders.length + acceptedMarketOrders.length + arrivedMapCallouts.length}
            </span>
          </button>
        </div>
      )}

      {showOperations && (
        <>
          {!showMap && onOpenMapTab && (
            <div className="px-3 flex flex-col gap-2">
              <div className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>Əsas səhifə</span>
                <span className="text-slate-400 dark:text-slate-600">/</span>
                <span className="text-slate-700 dark:text-slate-200">Əməliyyatlar</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-display text-xs lg:text-2xl font-extrabold text-slate-900 dark:text-white block truncate">
                    Əməliyyatlar · Market
                  </span>
                  <span className="hidden lg:block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Sifariş sorğuları, usta çatları və kuryer çağırışlarının xəritəsiz idarəetməsi.
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="operations-open-map-btn"
                  onClick={onOpenMapTab}
                  className="min-h-9 px-3.5 rounded-xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-700 hover:border-amber-500/60 text-slate-700 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-500" />
                  <span>Xəritəyə bax</span>
                </button>
              </div>
            </div>
          )}

          {/* Below map: pending contact requests show ONLY contact/accept card (order panel stays HIDDEN until accepted) */}
      {requestedOrders.length > 0 && (
        <div className="px-3 space-y-2" data-testid="market-pending-contacts-section">
          {requestedOrders.map((ord) => (
            <div
              key={`pending-contact-${ord.id}`}
              data-testid={`market-pending-contact-card-${ord.id}`}
              onClick={
                onFocusMapCoords
                  ? (e) => {
                      const target = e.target as HTMLElement | null;
                      if (target?.closest('button, a, input, textarea, select')) return;
                      onFocusMapCoords(ord.jobCoords, 15);
                    }
                  : undefined
              }
              className={`p-3 rounded-2xl bg-rose-50/90 dark:bg-rose-950/35 border-2 border-rose-300 dark:border-rose-700 space-y-2 ${
                onFocusMapCoords ? 'cursor-pointer hover:border-rose-500' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                    Əlaqə Bildirişi
                  </p>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {ord.workerName} · #{ord.jobNumber}
                  </p>
                  {ord.workerProfession && (
                    <p className="text-[10.5px] font-bold text-indigo-700 dark:text-indigo-300">
                      {t(`prof.${ord.workerProfession}`)}
                    </p>
                  )}
                  {ord.jobAddress && (
                    <p className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                      <span className="truncate">{ord.jobAddress}</span>
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  data-testid={`market-pending-reject-btn-${ord.id}`}
                  onClick={() => {
                    const updated = rejectMaterialOrder(
                      ord.id,
                      'market',
                      'Market əlaqədən imtina etdi.'
                    );
                    setDismissedNotifIds((prev) =>
                      prev.includes(ord.id) ? prev : [...prev, ord.id]
                    );
                    onOrdersUpdated(updated);
                    onShowToast(t('mkt.contactRejectedToast'));
                  }}
                  className="min-h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{t('mkt.rejectContactBtn')}</span>
                </button>
                <button
                  type="button"
                  data-testid={`market-pending-accept-btn-${ord.id}`}
                  onClick={() => {
                    const updated = advanceMaterialOrderStatus(
                      ord.id,
                      'employer_approved',
                      'market',
                      'Market əlaqəni qəbul etdi! Lazım olan malları yazın.'
                    );
                    onOrdersUpdated(updated);
                    onChangeMarketLayer('deliveries');
                    onShowToast(`${ord.workerName} ustasının əlaqəsi qəbul edildi!`);
                  }}
                  className="min-h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Əlaqəni qəbul et</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {arrivedMapCallouts.length > 0 && (
        <div className="px-3 space-y-2" data-testid="market-map-arrived-callouts">
          {arrivedMapCallouts.map((call, idx) => {
            const callTel = buildSafeTelHref(call.courierPhone);
            const isSaved = isCalloutSavedPersonal(call);
            return (
              <div
                key={`arrived-map-${call.id}`}
                data-testid={`market-map-arrived-card-${call.id}`}
                onClick={
                  onFocusMapCoords
                    ? (e) => {
                        const target = e.target as HTMLElement | null;
                        if (target?.closest('button, a, input, textarea, select')) return;
                        onFocusMapCoords(call.courierCoords ?? call.deliveryCoords ?? call.storeCoords, 16);
                      }
                    : undefined
                }
                className={`p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border-2 border-sky-400 dark:border-sky-600 shadow-sm space-y-2 ${
                  onFocusMapCoords ? 'cursor-pointer hover:border-sky-500' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="text-[11px] font-extrabold text-sky-900 dark:text-sky-100 truncate">
                      Çağırış #{call.callNumber ?? idx + 1} · {call.storeName}
                    </span>
                    {call.linkedJobNumber && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 text-[9.5px] font-extrabold">
                        #{call.linkedJobNumber}{call.linkedWorkerName ? ` · ${call.linkedWorkerName}` : ''}
                      </span>
                    )}
                    <span
                      data-testid={`market-map-arrived-blink-${call.id}`}
                      className="wl-arrived-blink px-2 py-0.5 rounded-full text-[10px] font-black"
                    >
                      Çatdı
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      data-testid={`market-notif-expand-btn-${call.id}`}
                      aria-label="Bildirişi böyüt"
                      onClick={() => setExpandedCard({ kind: 'arrived', id: call.id })}
                      className="min-h-7 px-2 rounded-lg bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-200 hover:bg-sky-100 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3 shrink-0" />
                      <span>Böyüt</span>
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
                      className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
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
                    {selectedWorkerOrder.jobCoords && (() => {
                      const roadKm =
                        effectiveSelectedOrderRoute?.distanceKm ??
                        estimateRoadDistanceKm(
                          selectedStore.coords,
                          selectedWorkerOrder.jobCoords,
                          'driving'
                        );
                      const roadMin =
                        effectiveSelectedOrderRoute?.durationMinutes ??
                        estimateRideMinutes(roadKm);
                      return ` · Yol: 🚗 ${roadKm} km (~${roadMin} dəq)`;
                    })()}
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
                {typeof selectedWorkerOrder.workerRating === 'number' &&
                  Number.isFinite(selectedWorkerOrder.workerRating) && (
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
                <button
                  type="button"
                  data-testid={
                    selectedWorkerOrder.status === 'rejected'
                      ? `dismiss-selected-rejected-order-${selectedWorkerOrder.id}`
                      : 'close-selected-worker-order-btn'
                  }
                  onClick={() => {
                    if (selectedWorkerOrder.status === 'rejected') {
                      const rejId = selectedWorkerOrder.id;
                      setDismissedNotifIds((prev) =>
                        prev.includes(rejId) ? prev : [...prev, rejId]
                      );
                    }
                    onCloseSelectedWorkerOrder();
                  }}
                  aria-label={
                    selectedWorkerOrder.status === 'rejected'
                      ? 'Ləğv edilən sifarişi sil'
                      : t('common.close')
                  }
                  className="min-w-8 min-h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-600 dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {selectedWorkerOrder.status !== 'requested' && (
              <>
                {Array.isArray(selectedWorkerOrder.messages) &&
                  selectedWorkerOrder.messages.length > 0 && (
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
                    const updated = sendMaterialOrderMessage(
                      selectedWorkerOrder.id,
                      'market',
                      text
                    );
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
              </>
            )}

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
                    onChangeMarketLayer('deliveries');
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

        {(showMap ? marketLayer === 'promos' : false) && (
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
                  className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-extrabold text-amber-800 dark:text-amber-300">
                        {promo.badgeText}
                      </span>
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {promo.title}
                      </p>
                      {promo.description && (
                        <p className="text-[10.5px] text-slate-600 dark:text-slate-300 whitespace-pre-line mt-0.5">
                          {promo.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onPromosUpdated(toggleMarketPromotion(promo.id))}
                      className="min-h-7 px-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-[10px] font-bold shrink-0 cursor-pointer"
                    >
                      {promo.active ? 'Dayandır' : 'Aktivləşdir'}
                    </button>
                  </div>
                  {promo.photoDataUrl && isSafeImageUrl(promo.photoDataUrl) && (
                    <img
                      src={promo.photoDataUrl}
                      alt={promo.title}
                      className="w-full max-h-36 rounded-lg object-cover border border-amber-200 dark:border-amber-800"
                    />
                  )}
                </div>
              ))}
          </div>
        )}

        {(showMap ? marketLayer === 'deliveries' : true) && (
          <div className="space-y-2">
            {!showMap && acceptedMarketOrders.length > 0 && !showGeneralCalloutPanel ? (
              <button
                type="button"
                data-testid="market-general-callout-toggle"
                onClick={() => setShowGeneralCalloutPanel(true)}
                className="w-full min-h-9 px-3 rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-300 dark:border-sky-700 text-sky-900 dark:text-sky-200 text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <BellRing className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Sərbəst kuryer çağırışı</span>
                </span>
                <span className="text-[10.5px] font-bold">Aç</span>
              </button>
            ) : (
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

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="market-notif-expand-btn-callout-panel"
                    aria-label="Kuryer çağırışı panelini böyüt"
                    onClick={() => setExpandedCard({ kind: 'callout_panel', id: 'callout-panel' })}
                    className="min-h-8 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Böyüt</span>
                  </button>
                  {activeCallouts.length === 0 ? (
                    <button
                      type="button"
                      data-testid="market-call-courier-btn"
                      onClick={() => {
                        const next = createCourierCallout({
                          storeId: selectedStore.id,
                          storeName: accountMarketName || selectedStore.name,
                          storeAddress: accountMarketAddress || selectedStore.address,
                          storeCoords: selectedStore.coords,
                          storePhone: contactPhone,
                          vehicleType: selectedVehicleType,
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
                        data-testid="market-call-extra-courier-btn"
                        onClick={() => {
                          const next = createCourierCallout({
                            storeId: selectedStore.id,
                            storeName: accountMarketName || selectedStore.name,
                            storeAddress: accountMarketAddress || selectedStore.address,
                            storeCoords: selectedStore.coords,
                            storePhone: contactPhone,
                            vehicleType: selectedVehicleType,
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
              </div>

              <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {locale === 'en'
                    ? 'Select vehicle type:'
                    : locale === 'ru'
                      ? 'Выберите тип авто:'
                      : locale === 'tr'
                        ? 'Araç tipi seçin:'
                        : 'Avtomobil tipi seçin:'}
                </p>
                <div
                  data-testid="market-vehicle-type-picker"
                  className="grid grid-cols-5 gap-1.5"
                >
                  {COURIER_VEHICLE_OPTIONS.map((opt) => {
                    const isSelected = selectedVehicleType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`market-vehicle-type-${opt.id}`}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedVehicleType(opt.id)}
                        className={`min-h-13 px-1 py-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                        }`}
                      >
                        <CourierVehicleIcon type={opt.id} className="w-5 h-5 shrink-0" />
                        <span className="text-[9px] font-extrabold leading-tight truncate max-w-full">
                          {opt.labels[locale] ?? opt.labels.az}
                        </span>
                        <span
                          className={`text-[8px] font-bold leading-none ${
                            isSelected ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {opt.capacityLabels[locale] ?? opt.capacityLabels.az}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {allStoreCallouts.map((call, idx) => {
                const callTel = buildSafeTelHref(call.courierPhone);
                return (
                  <div
                    key={call.id}
                    onClick={
                      onFocusMapCoords
                        ? (e) => {
                            const target = e.target as HTMLElement | null;
                            if (target?.closest('button, a, input, textarea, select')) return;
                            onFocusMapCoords(call.courierCoords ?? call.deliveryCoords ?? call.storeCoords, 15);
                          }
                        : undefined
                    }
                    className={`p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-1.5 ${
                      onFocusMapCoords ? 'cursor-pointer hover:border-sky-500' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-extrabold text-sky-900 dark:text-sky-200">
                          Çağırış #{call.callNumber ?? idx + 1} · {call.storeName}
                        </span>
                        {call.linkedJobNumber && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 text-[9.5px] font-extrabold">
                            #{call.linkedJobNumber}{call.linkedWorkerName ? ` · ${call.linkedWorkerName}` : ''}
                          </span>
                        )}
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
                        <CourierVehicleBadge
                          type={call.vehicleType}
                          locale={locale}
                          testId={`market-callout-vehicle-badge-${call.id}`}
                          compact
                        />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          data-testid={`market-notif-expand-btn-${call.id}`}
                          aria-label="Kuryer bildirişini böyüt"
                          onClick={() => setExpandedCard({ kind: 'callout', id: call.id })}
                          className="min-h-7 px-2 rounded-lg bg-white dark:bg-slate-800 border border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>Böyüt</span>
                        </button>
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
            )}

            {rejectedVisibleOrders.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  data-testid="market-clear-all-rejected-btn"
                  onClick={() => {
                    const ids = rejectedVisibleOrders.map((o) => o.id);
                    setDismissedNotifIds((prev) => Array.from(new Set([...prev, ...ids])));
                    onShowToast(`${ids.length} ləğv edilən sifariş təmizləndi`);
                  }}
                  className="min-h-8 px-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Ləğv edilənləri təmizlə ({rejectedVisibleOrders.length})</span>
                </button>
              </div>
            )}

            {acceptedMarketOrders.length === 0 ? (
              <div
                data-testid={!showMap ? 'market-operations-empty' : undefined}
                className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500"
              >
                {!showMap
                  ? 'Hazırda görülən aktiv əməliyyat yoxdur.'
                  : 'Aktiv material çatdırılması yoxdur.'}
              </div>
            ) : (
              acceptedMarketOrders.map((ord) => {
                  const isFinishedNotif =
                    ord.status === 'delivered' ||
                    ord.status === 'courier_delivered' ||
                    ord.status === 'rejected';
                  const isRejected = ord.status === 'rejected';
                  const linkedCall = getLinkedCalloutForOrder(ord);
                  const arrivedCourier = getArrivedCalloutForOrder(ord);
                  const pickedVehicle = orderVehicleTypes[ord.id] ?? ord.vehicleType ?? 'sedan';
                  const chatDraft = orderChatDrafts[ord.id] ?? '';
                  const workerTel = buildSafeTelHref(ord.workerPhone);
                  const linkedCallTel = linkedCall ? buildSafeTelHref(linkedCall.courierPhone) : '';
                  const isLinkedSavedPersonal = linkedCall ? isCalloutSavedPersonal(linkedCall) : false;
                  const roadKm = ord.jobCoords
                    ? estimateRoadDistanceKm(selectedStore.coords, ord.jobCoords, 'driving')
                    : null;
                  const roadMin = roadKm !== null ? estimateRideMinutes(roadKm) : null;

                  return (
                    <div
                      key={ord.id}
                      data-testid={`market-order-notif-card-${ord.id}`}
                      data-order-panel="accepted"
                      onClick={
                        onFocusMapCoords
                          ? (e) => {
                              const target = e.target as HTMLElement | null;
                              if (target?.closest('button, a, input, textarea, select')) return;
                              onSelectWorkerOrder?.(ord.id);
                              onFocusMapCoords(ord.jobCoords, 15);
                            }
                          : undefined
                      }
                      className={`p-3 rounded-2xl bg-white dark:bg-[#1E293B] border-2 space-y-2.5 ${
                        onFocusMapCoords ? 'cursor-pointer hover:border-amber-400' : ''
                      } ${
                        isRejected
                          ? 'border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20'
                          : ord.deliveryMethodSelectedByWorker &&
                              ord.deliveryMethod === 'delivery' &&
                              !linkedCall &&
                              ord.status === 'employer_approved'
                            ? 'border-sky-400 dark:border-sky-600'
                            : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div
                        data-testid={`market-worker-workspace-${ord.id}`}
                        className="space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                              #{ord.jobNumber} · {ord.workerName}
                            </p>
                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5 text-[10px]">
                              {ord.workerProfession && (
                                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                                  {t(`prof.${ord.workerProfession}`)}
                                </span>
                              )}
                              {roadKm !== null && roadMin !== null && (
                                <span className="font-bold text-amber-700 dark:text-amber-300">
                                  🚗 {roadKm} km (~{roadMin} dəq)
                                </span>
                              )}
                              {workerTel && (
                                <a
                                  href={workerTel}
                                  className="inline-flex items-center gap-0.5 font-bold text-teal-700 dark:text-teal-300"
                                >
                                  <PhoneCall className="w-3 h-3" />
                                  <span>{ord.workerPhone}</span>
                                </a>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {!isRejected && (
                              <button
                                type="button"
                                data-testid={`market-notif-expand-btn-${ord.id}`}
                                aria-label="Əməliyyat bildirişini böyüt"
                                onClick={() => setExpandedCard({ kind: 'order', id: ord.id })}
                                className="min-h-7 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Maximize2 className="w-3 h-3" />
                                <span>Böyüt</span>
                              </button>
                            )}
                            {isFinishedNotif && (
                              <button
                                type="button"
                                data-testid={`dismiss-market-notif-${ord.id}`}
                                aria-label={isRejected ? 'Ləğv edilən sifarişi sil' : 'Bildirişi bağla'}
                                title="Sil"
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

                        {isRejected ? (
                          <div
                            data-testid={`market-order-rejected-notice-${ord.id}`}
                            className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-2 text-[11px] font-bold text-rose-800 dark:text-rose-200"
                          >
                            <span className="truncate">
                              Ləğv edildi{ord.rejectionReason ? `: ${ord.rejectionReason}` : ''}
                            </span>
                            <span className="text-[10px] shrink-0 text-rose-600 dark:text-rose-300">
                              Silmək üçün X basın
                            </span>
                          </div>
                        ) : (
                          <>
                            {/* Unified 4-Stage Progress Bar (strictly isolated to this orderId) */}
                            {(() => {
                              const stage1Done = ord.status !== 'requested';
                              const stage2Done = Boolean(
                                ord.deliveryMethodSelectedByWorker || ord.workerOrderConfirmed
                              );
                              const stage3Done = Boolean(
                                ord.status === 'dispatched' ||
                                  ord.status === 'courier_delivered' ||
                                  ord.status === 'delivered' ||
                                  (ord.deliveryMethod === 'pickup' && stage2Done) ||
                                  linkedCall?.status === 'arrived'
                              );
                              const stage3Active = Boolean(linkedCall) && !stage3Done;
                              const stage4Done =
                                ord.status === 'courier_delivered' || ord.status === 'delivered';
                              const stages = [
                                { id: 'contact', label: '1. Əlaqə', done: stage1Done, active: false },
                                { id: 'list', label: '2. Siyahı', done: stage2Done, active: stage1Done && !stage2Done },
                                {
                                  id: 'courier',
                                  label: ord.deliveryMethod === 'pickup' ? '3. Götürmə' : '3. Kuryer',
                                  done: stage3Done,
                                  active: stage3Active,
                                },
                                { id: 'done', label: '4. Təhvil', done: stage4Done, active: ord.status === 'dispatched' },
                              ];
                              return (
                                <div
                                  data-testid={`market-order-stages-${ord.id}`}
                                  className="grid grid-cols-4 gap-1"
                                >
                                  {stages.map((st) => (
                                    <div
                                      key={st.id}
                                      className={`px-1 py-1 rounded-lg border text-center text-[9px] font-extrabold leading-tight truncate ${
                                        st.done
                                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                                          : st.active
                                            ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-600 text-sky-800 dark:text-sky-200'
                                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
                                      }`}
                                    >
                                      {st.done ? '✓ ' : ''}
                                      {st.label}
                                    </div>
                                  ))}
                                </div>
                              );
                            })()}

                            {/* Delivery method alert driven by Worker's choice */}
                            <div
                              data-testid={`market-order-delivery-notice-${ord.id}`}
                              className={`px-2.5 py-2 rounded-xl border text-[11px] font-extrabold flex items-center gap-1.5 ${
                                ord.deliveryMethodSelectedByWorker && ord.deliveryMethod === 'delivery'
                                  ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-600 text-sky-900 dark:text-sky-100'
                                  : ord.deliveryMethodSelectedByWorker && ord.deliveryMethod === 'pickup'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {ord.deliveryMethodSelectedByWorker && ord.deliveryMethod === 'delivery' ? (
                                <>
                                  <Truck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                  <span>Usta malı kuryerlə göndərməyi seçdi — Kuryer çağırın!</span>
                                </>
                              ) : ord.deliveryMethodSelectedByWorker && ord.deliveryMethod === 'pickup' ? (
                                <>
                                  <Store className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>Usta özü götürəcək (Özüm götürəcəm) — Kuryer lazım deyil</span>
                                </>
                              ) : (
                                <span>⏳ Ustanın çatdırılma seçimi gözlənilir</span>
                              )}
                            </div>

                            {/* Material Items List */}
                            <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 space-y-1">
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                                Lazımi mallar
                              </p>
                              {Array.isArray(ord.itemsList) && ord.itemsList.length > 0 ? (
                                <ul className="space-y-0.5 text-[11px] font-bold text-slate-800 dark:text-slate-100 list-disc list-inside">
                                  {ord.itemsList.map((item, idx) => (
                                    <li key={idx}>{item}</li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-[11px] text-slate-700 dark:text-slate-200">
                                  {ord.itemsSummary}
                                </p>
                              )}
                              {ord.jobAddress && (
                                <p className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center gap-1 pt-0.5">
                                  <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                                  <span>{ord.jobAddress}</span>
                                </p>
                              )}
                            </div>

                            {/* Inline Private Chat with THIS Worker */}
                            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-1.5">
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300 flex items-center gap-1">
                                <MessageSquare className="w-3 h-3" />
                                <span>Usta ilə özəl çat</span>
                              </p>
                              {Array.isArray(ord.messages) && ord.messages.length > 0 ? (
                                <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                                  {ord.messages.map((m, idx) => (
                                    <p
                                      key={idx}
                                      className="text-[10.5px] text-slate-700 dark:text-slate-200 leading-snug"
                                    >
                                      <strong className="uppercase">[{m.sender}]</strong> {m.text}{' '}
                                      <span className="text-slate-400 text-[9.5px]">{m.time}</span>
                                    </p>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-[10.5px] text-slate-500">Hələ mesaj yoxdur.</p>
                              )}
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const text = chatDraft.trim();
                                  if (!text) return;
                                  onOrdersUpdated(sendMaterialOrderMessage(ord.id, 'market', text));
                                  setOrderChatDrafts((prev) => ({ ...prev, [ord.id]: '' }));
                                  onShowToast('Mesaj ustaya göndərildi');
                                }}
                                className="flex gap-1.5"
                              >
                                <input
                                  type="text"
                                  data-testid={`market-order-chat-input-${ord.id}`}
                                  maxLength={220}
                                  value={chatDraft}
                                  onChange={(e) =>
                                    setOrderChatDrafts((prev) => ({
                                      ...prev,
                                      [ord.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Ustaya mesaj yazın..."
                                  className="flex-1 min-h-8 px-2.5 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none focus:border-teal-500"
                                />
                                <button
                                  type="submit"
                                  data-testid={`market-order-chat-send-${ord.id}`}
                                  className="min-h-8 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>{t('common.send')}</span>
                                </button>
                              </form>
                            </div>

                            {/* Per-Worker Courier Management */}
                            <div
                              data-testid={`market-order-courier-panel-${ord.id}`}
                              className="p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-2"
                            >
                              {ord.status === 'employer_approved' ? (
                                ord.deliveryMethod === 'pickup' ? (
                                  <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                                      Usta özü götürəcək
                                    </span>
                                    <button
                                      type="button"
                                      data-testid={`market-pickup-ready-btn-${ord.id}`}
                                      onClick={() => {
                                        const next = advanceMaterialOrderStatus(
                                          ord.id,
                                          'dispatched',
                                          'market',
                                          'Material hazırdır. Usta özü götürəcək.'
                                        );
                                        onOrdersUpdated(next);
                                        onShowToast('Ustaya bildiriş göndərildi');
                                      }}
                                      className="min-h-8 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10.5px] font-extrabold shrink-0 cursor-pointer"
                                    >
                                      Ustaya Göndər
                                    </button>
                                  </div>
                                ) : linkedCall ? (
                                  <div
                                    data-testid={`market-order-courier-info-${ord.id}`}
                                    className="space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span
                                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                                            linkedCall.status === 'arrived'
                                              ? 'wl-arrived-blink'
                                              : linkedCall.status === 'en_route'
                                                ? 'bg-emerald-100 text-emerald-700'
                                                : 'bg-amber-100 text-amber-800'
                                          }`}
                                        >
                                          {linkedCall.status === 'arrived'
                                            ? 'Kuryer çatdı'
                                            : linkedCall.status === 'en_route'
                                              ? 'Kuryer yoldadır'
                                              : linkedCall.status === 'accepted_viewing'
                                                ? 'Kuryer qəbul etdi'
                                                : 'Kuryer gözlənilir...'}
                                        </span>
                                        <CourierVehicleBadge
                                          type={linkedCall.vehicleType}
                                          locale={locale}
                                          compact
                                        />
                                      </div>
                                      <span className="text-[10.5px] font-bold text-slate-800 dark:text-slate-100 truncate">
                                        {linkedCall.courierName}
                                        {linkedCall.courierPlate ? ` (${linkedCall.courierPlate})` : ''}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      {linkedCall.status === 'arrived' && (
                                        <button
                                          type="button"
                                          data-testid={`market-dispatch-arrived-btn-${ord.id}`}
                                          onClick={() => {
                                            const res = dispatchMaterialOrderToCourier(
                                              ord.id,
                                              linkedCall.courierName,
                                              linkedCall.courierQrCode,
                                              linkedCall.vehicleType
                                            );
                                            if (res.ok) {
                                              onOrdersUpdated(res.orders);
                                              onShowToast('Mal kuryerə təhvil verildi!');
                                            } else {
                                              onShowToast(res.error || 'Xəta baş verdi');
                                            }
                                          }}
                                          className="flex-1 min-h-8 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[10.5px] font-extrabold cursor-pointer"
                                        >
                                          Kuryerə Ver · {linkedCall.courierName}
                                        </button>
                                      )}
                                      {linkedCallTel && (
                                        <a
                                          href={linkedCallTel}
                                          className="min-h-8 px-2 rounded-lg bg-white dark:bg-slate-800 border border-teal-300 dark:border-teal-700 text-teal-700 dark:text-teal-300 text-[10px] font-bold inline-flex items-center gap-1"
                                        >
                                          <PhoneCall className="w-3 h-3" />
                                          <span>Zəng et</span>
                                        </a>
                                      )}
                                      <button
                                        type="button"
                                        disabled={isLinkedSavedPersonal}
                                        onClick={() => handleAddCalloutPersonalCourier(linkedCall)}
                                        className="min-h-8 px-2 rounded-lg bg-white dark:bg-slate-800 border border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <UserPlus className="w-3 h-3" />
                                        <span>{isLinkedSavedPersonal ? 'Saxlanılıb' : 'Şəxsi kuryer'}</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onCalloutsUpdated(cancelCourierCallout(linkedCall.id));
                                          onShowToast('Çağırış dayandırıldı');
                                        }}
                                        className="min-h-8 px-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[10px] font-bold cursor-pointer"
                                      >
                                        Dayandır
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="space-y-1.5">
                                    {!arrivedCourier && (
                                      <p
                                        data-testid={`awaiting-courier-callout-${ord.id}`}
                                        className="text-[10px] font-bold text-slate-600 dark:text-slate-300"
                                      >
                                        Kuryer çağırışı gözlənilir — avtomobil tipi seçib çağırın
                                      </p>
                                    )}
                                    <div
                                      data-testid={`market-order-vehicle-picker-${ord.id}`}
                                      className="grid grid-cols-5 gap-1"
                                    >
                                      {COURIER_VEHICLE_OPTIONS.map((opt) => {
                                        const isSel = pickedVehicle === opt.id;
                                        return (
                                          <button
                                            key={opt.id}
                                            type="button"
                                            data-testid={`market-order-vehicle-${ord.id}-${opt.id}`}
                                            aria-pressed={isSel}
                                            onClick={() =>
                                              setOrderVehicleTypes((prev) => ({
                                                ...prev,
                                                [ord.id]: opt.id,
                                              }))
                                            }
                                            className={`min-h-11 px-1 py-1 rounded-lg border flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                                              isSel
                                                ? 'bg-sky-600 text-white border-sky-600'
                                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                            }`}
                                          >
                                            <CourierVehicleIcon type={opt.id} className="w-4 h-4 shrink-0" />
                                            <span className="text-[8.5px] font-extrabold leading-none truncate max-w-full">
                                              {opt.labels[locale] ?? opt.labels.az}
                                            </span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        data-testid={`market-order-call-courier-btn-${ord.id}`}
                                        onClick={() => {
                                          const next = createCourierCallout({
                                            storeId: selectedStore.id,
                                            storeName: accountMarketName || ord.storeName || selectedStore.name,
                                            storeAddress: accountMarketAddress || selectedStore.address,
                                            storeCoords: selectedStore.coords,
                                            storePhone: contactPhone,
                                            vehicleType: pickedVehicle,
                                            linkedOrderId: ord.id,
                                            linkedJobNumber: ord.jobNumber,
                                            linkedWorkerName: ord.workerName,
                                            deliveryAddress: ord.jobAddress,
                                            deliveryCoords: ord.jobCoords,
                                          });
                                          onCalloutsUpdated(next);
                                          onShowToast(`#${ord.jobNumber} (${ord.workerName}) üçün kuryer çağırıldı!`);
                                        }}
                                        className="flex-1 min-h-9 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                      >
                                        <BellRing className="w-3.5 h-3.5" />
                                        <span>Kuryer çağır</span>
                                      </button>
                                      {arrivedCourier && (
                                        <button
                                          type="button"
                                          data-testid={`market-dispatch-arrived-btn-${ord.id}`}
                                          onClick={() => {
                                            const res = dispatchMaterialOrderToCourier(
                                              ord.id,
                                              arrivedCourier.courierName,
                                              arrivedCourier.courierQrCode,
                                              arrivedCourier.vehicleType
                                            );
                                            if (res.ok) {
                                              onOrdersUpdated(res.orders);
                                              onShowToast('Mal kuryerə təhvil verildi!');
                                            }
                                          }}
                                          className="min-h-9 px-2.5 rounded-xl bg-emerald-600 text-white text-[10.5px] font-extrabold shrink-0 cursor-pointer"
                                        >
                                          Kuryerə Ver
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )
                              ) : (
                                <div
                                  data-testid={`market-order-courier-info-${ord.id}`}
                                  className="flex items-center justify-between gap-2 flex-wrap"
                                >
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300">
                                      {ord.status === 'delivered'
                                        ? 'Çatdırıldı'
                                        : ord.status === 'courier_delivered'
                                          ? 'Kuryer təhvil verdi'
                                          : `Yoldadır · ${ord.courierName || 'Kuryer'}`}
                                    </span>
                                    {ord.vehicleType && ord.deliveryMethod !== 'pickup' && (
                                      <CourierVehicleBadge
                                        type={ord.vehicleType}
                                        locale={locale}
                                        compact
                                      />
                                    )}
                                  </div>
                                  {(ord.status === 'dispatched' || ord.status === 'courier_delivered') &&
                                    ord.deliveryMethod !== 'pickup' && (
                                      <button
                                        type="button"
                                        data-testid={
                                          linkedCall
                                            ? `market-card-live-tracking-${linkedCall.id}`
                                            : undefined
                                        }
                                        onClick={() => {
                                          if (onOpenTrackingInMenu) onOpenTrackingInMenu();
                                          else setShowTrackingModal(true);
                                        }}
                                        className="min-h-7 px-2 rounded-lg bg-sky-600 text-white text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Truck className="w-3 h-3" />
                                        <span>Canlı izlə</span>
                                      </button>
                                    )}
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        )}

        {(showMap ? marketLayer === 'demand' : false) && (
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
        </>
      )}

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

      {expandedCard && (() => {
        const activeCall =
          expandedCard.kind === 'arrived' || expandedCard.kind === 'callout'
            ? courierCallouts.find((c) => c.id === expandedCard.id)
            : undefined;
        const activeOrd =
          expandedCard.kind === 'order'
            ? marketOrders.find((o) => o.id === expandedCard.id)
            : undefined;
        const linkedCallForOrd = activeOrd
          ? courierCallouts.find((c) => c.linkedOrderId === activeOrd.id) ??
            courierCallouts.find(
              (c) => c.storeId === activeOrd.storeId && !c.linkedOrderId && c.status === 'arrived'
            )
          : undefined;
        const overlayTitle =
          expandedCard.kind === 'callout_panel'
            ? `Kuryer Çağırışı · ${selectedStore.name}`
            : activeCall
              ? `Kuryer Bildirişi · ${activeCall.courierName}`
              : activeOrd
                ? `Sifariş #${activeOrd.jobNumber} · ${activeOrd.workerName}`
                : 'Əməliyyat Bildirişi';

        return (
          <div
            data-testid="market-notif-fullscreen-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={overlayTitle}
            className="fixed inset-0 z-50 bg-slate-50 dark:bg-[#0B1120] flex flex-col overflow-hidden"
          >
            <div className="sticky top-0 z-10 px-4 py-3 bg-white dark:bg-[#1E293B] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  Tam Ekran Əməliyyat Rejimi
                </p>
                <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {overlayTitle}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {onOpenMapTab && (
                  <button
                    type="button"
                    data-testid="market-expanded-show-on-map-btn"
                    onClick={() => {
                      setExpandedCard(null);
                      onOpenMapTab();
                    }}
                    className="min-h-10 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>Xəritədə göstər</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid={`market-notif-collapse-btn-${expandedCard.id}`}
                  onClick={() => setExpandedCard(null)}
                  className="min-h-10 px-3.5 rounded-xl bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Minimize2 className="w-4 h-4 shrink-0" />
                  <span>Kiçilt</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {(expandedCard.kind === 'arrived' || expandedCard.kind === 'callout') && activeCall && (() => {
                const callTel = buildSafeTelHref(activeCall.courierPhone);
                const isSaved = isCalloutSavedPersonal(activeCall);
                return (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border-2 border-sky-400 dark:border-sky-600 space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                          Çağırış #{activeCall.callNumber ?? 1} · {activeCall.storeName}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-black ${
                            activeCall.status === 'arrived'
                              ? 'wl-arrived-blink'
                              : activeCall.status === 'en_route'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {activeCall.status === 'arrived'
                            ? 'Çatdı'
                            : activeCall.status === 'en_route'
                              ? 'Yoldadır'
                              : activeCall.status === 'accepted_viewing'
                                ? 'Qəbul edildi'
                                : 'Kuryer gözlənilir...'}
                        </span>
                      </div>
                      <CourierVehicleBadge type={activeCall.vehicleType} locale={locale} />
                      {activeCall.linkedJobNumber && (
                        <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          Bağlı sifariş: #{activeCall.linkedJobNumber}
                          {activeCall.linkedWorkerName ? ` · ${activeCall.linkedWorkerName}` : ''}
                        </p>
                      )}
                      {activeCall.deliveryAddress && (
                        <p className="text-xs text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                          <span>Çatdırılma ünvanı: {activeCall.deliveryAddress}</span>
                        </p>
                      )}
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{activeCall.courierName}</span>
                          <span className="text-amber-600 inline-flex items-center gap-0.5 text-xs">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {(activeCall.courierRating ?? 4.9).toFixed(1)}
                          </span>
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Avtomobil: {activeCall.courierVehicleBrand || 'Avto'} · Nömrə: {activeCall.courierPlate || '—'}
                        </p>
                        {activeCall.courierPhone && (
                          <p className="text-xs font-mono text-teal-700 dark:text-teal-300">
                            Telefon: {activeCall.courierPhone}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {callTel && (
                        <a
                          href={callTel}
                          className="min-h-12 px-4 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-extrabold flex items-center justify-center gap-2"
                        >
                          <PhoneCall className="w-4 h-4" />
                          <span>Kuryerə zəng et</span>
                        </a>
                      )}
                      {onOpenMenuArrivedCouriers && (
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedCard(null);
                            onOpenMenuArrivedCouriers();
                          }}
                          className="min-h-12 px-4 rounded-2xl bg-slate-900 dark:bg-sky-600 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Truck className="w-4 h-4" />
                          <span>{t('mkt.openInMenuBtn')}</span>
                        </button>
                      )}
                      {activeCall.handoverStage === 'handed_over' && (
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedCard(null);
                            if (onOpenTrackingInMenu) onOpenTrackingInMenu();
                            else setShowTrackingModal(true);
                          }}
                          className="min-h-12 px-4 rounded-2xl bg-sky-600 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Truck className="w-4 h-4" />
                          <span>{t('map.liveCourierTracking')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isSaved}
                        onClick={() => handleAddCalloutPersonalCourier(activeCall)}
                        className={`min-h-12 px-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 border ${
                          isSaved
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                            : 'bg-white dark:bg-[#1E293B] border-sky-300 text-sky-800 dark:text-sky-200 cursor-pointer'
                        }`}
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>{isSaved ? t('mkt.personalCourierAddedBadge') : t('mkt.addPersonalCourierBtn')}</span>
                      </button>
                      {activeCall.status !== 'arrived' && (
                        <button
                          type="button"
                          onClick={() => {
                            onCalloutsUpdated(cancelCourierCallout(activeCall.id));
                            setExpandedCard(null);
                            onShowToast('Çağırış dayandırıldı');
                          }}
                          className="min-h-12 px-4 rounded-2xl bg-rose-600 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Çağırışı dayandır</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {expandedCard.kind === 'callout_panel' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-sky-300 dark:border-sky-700 space-y-3">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Avtomobil tipini seçin
                    </p>
                    <div className="grid grid-cols-5 gap-2">
                      {COURIER_VEHICLE_OPTIONS.map((opt) => {
                        const isSelected = selectedVehicleType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedVehicleType(opt.id)}
                            className={`min-h-16 p-2 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer ${
                              isSelected
                                ? 'bg-sky-600 text-white border-sky-600'
                                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <CourierVehicleIcon type={opt.id} className="w-6 h-6" />
                            <span className="text-[10px] font-extrabold leading-tight">
                              {opt.labels[locale] ?? opt.labels.az}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = createCourierCallout({
                          storeId: selectedStore.id,
                          storeName: accountMarketName || selectedStore.name,
                          storeAddress: accountMarketAddress || selectedStore.address,
                          storeCoords: selectedStore.coords,
                          storePhone: contactPhone,
                          vehicleType: selectedVehicleType,
                        });
                        onCalloutsUpdated(next);
                        onShowToast('Kuryer çağırışı xəritədə yayımlandı!');
                      }}
                      className="w-full min-h-12 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <BellRing className="w-4 h-4" />
                      <span>{t('mkt.callCourier')}</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {allStoreCallouts.map((call, idx) => (
                      <div
                        key={`full-call-${call.id}`}
                        className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-800 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                            Çağırış #{call.callNumber ?? idx + 1} · {call.courierName}
                          </span>
                          <CourierVehicleBadge type={call.vehicleType} locale={locale} compact />
                        </div>
                        {call.linkedJobNumber && (
                          <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                            #{call.linkedJobNumber} · {call.linkedWorkerName}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => onCalloutsUpdated(cancelCourierCallout(call.id))}
                          className="min-h-10 px-3 rounded-xl bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Dayandır
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {expandedCard.kind === 'order' && activeOrd && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border-2 border-indigo-400 dark:border-indigo-700 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                        #{activeOrd.jobNumber} · {activeOrd.workerName}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 text-xs font-extrabold">
                        {activeOrd.deliveryMethod === 'pickup' ? 'Özüm götürəcəm' : 'Kuryerlə göndər'}
                      </span>
                    </div>
                    <div
                      className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 ${
                        activeOrd.deliveryMethodSelectedByWorker && activeOrd.deliveryMethod === 'delivery'
                          ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 text-sky-900 dark:text-sky-100'
                          : activeOrd.deliveryMethodSelectedByWorker && activeOrd.deliveryMethod === 'pickup'
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-900 dark:text-emerald-200'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {activeOrd.deliveryMethodSelectedByWorker && activeOrd.deliveryMethod === 'delivery'
                        ? 'Usta malı kuryerlə göndərməyi seçdi — Kuryer çağırın!'
                        : activeOrd.deliveryMethodSelectedByWorker && activeOrd.deliveryMethod === 'pickup'
                          ? 'Usta özü götürəcək — Kuryer lazım deyil'
                          : 'Ustanın çatdırılma seçimi gözlənilir'}
                    </div>
                    {activeOrd.jobAddress && (
                      <p className="text-xs text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                        <span>{activeOrd.jobAddress}</span>
                      </p>
                    )}
                    {Array.isArray(activeOrd.itemsList) && activeOrd.itemsList.length > 0 ? (
                      <ul className="space-y-1 text-sm text-slate-900 dark:text-white list-disc list-inside bg-amber-50/70 dark:bg-amber-950/30 p-3 rounded-xl border border-amber-200 dark:border-amber-800">
                        {activeOrd.itemsList.map((item, idx) => (
                          <li key={idx} className="font-bold">{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl">
                        {activeOrd.itemsSummary}
                      </p>
                    )}
                  </div>

                  {activeOrd.status === 'employer_approved' && activeOrd.deliveryMethod !== 'pickup' && (
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-sky-300 dark:border-sky-700 space-y-3">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Kuryer İdarəetməsi
                      </p>
                      {!linkedCallForOrd ? (
                        <>
                          <div className="grid grid-cols-5 gap-1.5">
                            {COURIER_VEHICLE_OPTIONS.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setSelectedVehicleType(opt.id)}
                                className={`min-h-14 p-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer ${
                                  selectedVehicleType === opt.id
                                    ? 'bg-sky-600 text-white border-sky-600'
                                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                <CourierVehicleIcon type={opt.id} className="w-5 h-5" />
                                <span className="text-[9px] font-extrabold leading-none">
                                  {opt.labels[locale] ?? opt.labels.az}
                                </span>
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = createCourierCallout({
                                storeId: selectedStore.id,
                                storeName: accountMarketName || selectedStore.name,
                                storeAddress: accountMarketAddress || selectedStore.address,
                                storeCoords: selectedStore.coords,
                                storePhone: contactPhone,
                                vehicleType: selectedVehicleType,
                                linkedOrderId: activeOrd.id,
                                linkedJobNumber: activeOrd.jobNumber,
                                linkedWorkerName: activeOrd.workerName,
                                deliveryAddress: activeOrd.jobAddress,
                                deliveryCoords: activeOrd.jobCoords,
                              });
                              onCalloutsUpdated(next);
                              onShowToast('Bu sifariş üçün kuryer çağırıldı!');
                            }}
                            className="w-full min-h-12 rounded-2xl bg-sky-600 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <BellRing className="w-4 h-4" />
                            <span>Kuryer çağır</span>
                          </button>
                        </>
                      ) : linkedCallForOrd.status === 'arrived' ? (
                        <button
                          type="button"
                          onClick={() => {
                            const res = dispatchMaterialOrderToCourier(
                              activeOrd.id,
                              linkedCallForOrd.courierName,
                              linkedCallForOrd.courierQrCode,
                              linkedCallForOrd.vehicleType
                            );
                            if (res.ok) {
                              onOrdersUpdated(res.orders);
                              onShowToast('Mal kuryerə təhvil verildi!');
                            }
                          }}
                          className="w-full min-h-12 rounded-2xl bg-emerald-600 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Kuryerə Ver · {linkedCallForOrd.courierName}</span>
                        </button>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-sky-700 dark:text-sky-300">
                            Kuryer statusu: {linkedCallForOrd.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => onCalloutsUpdated(cancelCourierCallout(linkedCallForOrd.id))}
                            className="min-h-10 px-3 rounded-xl bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
                          >
                            Dayandır
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <MessageSquare className="w-4 h-4 text-teal-600" />
                      <span>Usta ilə chat</span>
                    </p>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 space-y-1.5 max-h-56 overflow-y-auto">
                      {activeOrd.messages.map((m, idx) => (
                        <p key={idx} className="text-xs text-slate-800 dark:text-slate-200">
                          <strong className="uppercase">[{m.sender}]</strong> {m.text}{' '}
                          <span className="text-slate-400 text-[10px]">{m.time}</span>
                        </p>
                      ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const text = orderChatDraft.trim();
                        if (!text) return;
                        onOrdersUpdated(sendMaterialOrderMessage(activeOrd.id, 'market', text));
                        setOrderChatDraft('');
                        onShowToast('Mesaj ustaya göndərildi');
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={orderChatDraft}
                        onChange={(e) => setOrderChatDraft(e.target.value)}
                        placeholder="Ustaya mesaj yazın..."
                        className="flex-1 min-h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none"
                      />
                      <button
                        type="submit"
                        className="min-h-11 px-4 rounded-xl bg-indigo-600 text-white text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>{t('common.send')}</span>
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}
      </div>
    </div>
  );
}
