import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  BellRing,
  Building2,
  CheckCircle2,
  Lock,
  MapPin,
  Maximize2,
  Navigation,
  PhoneCall,
  Send,
  ShieldCheck,
  Star,
  Truck,
  UserRound,
  X,
} from 'lucide-react';
import { QrCodeSvg } from '../../../components/ui/QrTools.tsx';
import type { Coordinates } from '../../../core/countryConfig.ts';
import { usePersistedState } from '../../../core/draftPersistence.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../../core/security.ts';
import {
  buildExternalAppLaunchPayload,
  launchExternalTransportApp,
} from '../../../services/externalAppLauncher.ts';
import {
  estimateRideMinutes,
  estimateRoadDistanceKm,
  type RoadRouteResult,
} from '../../../services/mobilityService.ts';
import {
  MARKET_STORES,
  completeMaterialDelivery,
  courierConfirmPickupFromMarket,
  filterVisibleCalloutsForCourier,
  getFutureCargoCompanyFleetSkeleton,
  getOrCreateCourierQrSession,
  isCourierCurrentlyBusy,
  loadAllMarketStores,
  markCourierArrived,
  openCourierCalloutDetails,
  revertCourierCalloutStep,
  sendMaterialOrderMessage,
  startCourierEnRoute,
  type CourierAccountMode,
  type CourierCallout,
  type MaterialOrder,
} from '../../../services/worklifeStore.ts';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';
import {
  buildLocalAvatarSvgDataUri,
  buildLocalVehicleSvgDataUri,
} from '../../../shared/utils/avatarFallback.ts';
import { buildSafeTelHref } from '../../../shared/utils/contactLinks.ts';
import { CourierVehicleBadge } from '../../../shared/components/CourierVehicleIcon.tsx';

interface DeliveryMapViewProps {
  courierTier: 'standart' | 'pro' | 'ultra';
  userPos: Coordinates;
  courierCallouts: CourierCallout[];
  onCalloutsUpdated: (next: CourierCallout[]) => void;
  selectedCourierCalloutStoreId: string | null;
  onSelectCalloutStoreId: (storeId: string | null) => void;
  onFocusMapCoords?: (coords?: Coordinates | null, zoom?: number) => void;
  courierDispatchedOrders: MaterialOrder[];
  onOrdersUpdated: (next: MaterialOrder[]) => void;
  courierRoadRoutes: Record<string, RoadRouteResult>;
  onFocusDeliveryRoute?: (order: MaterialOrder) => void;
  showMap?: boolean;
  showOperations?: boolean;
  isDesktopSplit?: boolean;
  onOpenMapTab?: () => void;
  onOpenOperationsTab?: () => void;
  onShowToast: (msg: string) => void;
  renderMapCanvas: () => React.ReactNode;
}

export function DeliveryMapView({
  courierTier: _courierTier,
  userPos,
  courierCallouts,
  onCalloutsUpdated,
  selectedCourierCalloutStoreId,
  onSelectCalloutStoreId,
  onFocusMapCoords,
  courierDispatchedOrders,
  onOrdersUpdated,
  courierRoadRoutes,
  onFocusDeliveryRoute,
  showMap = true,
  showOperations = true,
  isDesktopSplit = false,
  onOpenMapTab,
  onOpenOperationsTab,
  onShowToast,
  renderMapCanvas,
}: DeliveryMapViewProps) {
  const { t, locale } = useI18n();
  const [courierMode, setCourierMode] = usePersistedState<CourierAccountMode>(
    'courier_account_mode',
    'individual'
  );
  const [showEnlargedQr, setShowEnlargedQr] = useState(false);
  const qrScanSignatureAtOpenRef = useRef<string>('');
  const [dismissedOrderIds, setDismissedOrderIds] = usePersistedState<string[]>(
    'delivery_dismissed_order_ids',
    []
  );
  const [dismissedCalloutIds, setDismissedCalloutIds] = usePersistedState<string[]>(
    'delivery_dismissed_callout_ids_v1',
    []
  );
  const [calloutSwipe, setCalloutSwipe] = useState<{ id: string; offsetX: number } | null>(null);
  const calloutSwipeRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    lockedAxis: 'none' | 'x' | 'y';
    currentX: number;
  } | null>(null);
  const [chatDrafts, setChatDrafts] = useState<Record<string, string>>({});
  const courierSession = getOrCreateCourierQrSession();
  const companyFleetSkeleton = getFutureCargoCompanyFleetSkeleton();
  // Item #1: Subscriptions & daily courier caps are disabled ("Gələcəkdə aktiv olacaq")
  const courierLimitReached = false;

  // Item #28: Auto-close enlarged QR modal as soon as market scans courier's QR code
  const currentQrScanSignature = [
    ...courierCallouts
      .filter((c) => Boolean(c.handedOverAtIso))
      .map((c) => `${c.id}:${c.handedOverAtIso}`),
    ...courierDispatchedOrders
      .filter((o) => Boolean(o.qrScannedAtIso))
      .map((o) => `${o.id}:${o.qrScannedAtIso}`),
  ]
    .sort()
    .join('|');

  useEffect(() => {
    if (!showEnlargedQr) return;
    if (
      qrScanSignatureAtOpenRef.current !== '' &&
      currentQrScanSignature !== qrScanSignatureAtOpenRef.current &&
      currentQrScanSignature.length > 0
    ) {
      setShowEnlargedQr(false);
      onShowToast('QR skan edildi — mal sizə təhvil verildi!');
    } else if (
      qrScanSignatureAtOpenRef.current === '' &&
      currentQrScanSignature.length > 0
    ) {
      setShowEnlargedQr(false);
      onShowToast('QR skan edildi — mal sizə təhvil verildi!');
    }
  }, [currentQrScanSignature, onShowToast, showEnlargedQr]);

  const courierVisibleCallouts = filterVisibleCalloutsForCourier(
    courierCallouts,
    courierDispatchedOrders
  );
  const isCourierBusy = isCourierCurrentlyBusy(courierCallouts, courierDispatchedOrders);
  const activeCallouts = courierVisibleCallouts.filter(
    (c) => c.status !== 'arrived' && !(c.status === 'calling' && dismissedCalloutIds.includes(c.id))
  );
  const hasActiveCalloutOrder = activeCallouts.some(
    (c) => c.status === 'accepted_viewing' || c.status === 'en_route'
  );
  const visibleCallouts = activeCallouts.filter(
    (c) =>
      c.status === 'accepted_viewing' ||
      c.status === 'en_route' ||
      c.storeId === selectedCourierCalloutStoreId
  );

  const dismissSingleCallout = (calloutId: string) => {
    setDismissedCalloutIds((prev) => (prev.includes(calloutId) ? prev : [...prev, calloutId]));
  };

  const clearAllPendingCallouts = () => {
    const callingIds = activeCallouts.filter((c) => c.status === 'calling').map((c) => c.id);
    if (callingIds.length === 0) return;
    setDismissedCalloutIds((prev) => Array.from(new Set([...prev, ...callingIds])));
    if (
      selectedCourierCalloutStoreId &&
      activeCallouts.some(
        (c) => c.storeId === selectedCourierCalloutStoreId && c.status === 'calling'
      )
    ) {
      onSelectCalloutStoreId(null);
    }
    onShowToast(`${callingIds.length} çağırış bildirişi təmizləndi`);
  };

  const safeAvatar = isSafeImageUrl(courierSession.courierAvatarUrl)
    ? courierSession.courierAvatarUrl
    : buildLocalAvatarSvgDataUri(courierSession.courierName);
  const safeVehicle = isSafeImageUrl(courierSession.courierVehiclePhotoUrl)
    ? courierSession.courierVehiclePhotoUrl
    : buildLocalVehicleSvgDataUri(courierSession.courierVehiclePlate);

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
      {(showMap || !onOpenMapTab) && (
        <div className="mx-3 p-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-600 text-white flex items-center justify-between gap-2 shadow-sm">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-sky-100">
              Çatdırılma (Kuryer) Portalı
            </p>
            <p className="font-display text-sm font-extrabold truncate">
              Aktiv Sifarişlər ({courierDispatchedOrders.length})
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-white/20 font-mono text-[11px] font-extrabold shrink-0">
            {courierSession.courierVehiclePlate}
          </span>
        </div>
      )}

      {showMap && showOperations && (
        <div className="mx-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="courier-mode-individual"
            onClick={() => setCourierMode('individual')}
            className={`min-h-10 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              courierMode === 'individual'
                ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                : 'bg-white dark:bg-[#1E293B] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <UserRound className="w-3.5 h-3.5" />
            <span>Fərdi olaraq</span>
          </button>

          <button
            type="button"
            data-testid="courier-mode-company"
            onClick={() => setCourierMode('company')}
            className={`min-h-10 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              courierMode === 'company'
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-400 dark:border-amber-700'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Şirkət olaraq</span>
            <Lock className="w-3 h-3 text-amber-600" />
          </button>
        </div>
      )}

      {showOperations && showMap && courierMode === 'company' && (
        <div
          data-testid="courier-company-coming-soon"
          className="mx-3 p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border-2 border-dashed border-amber-400 dark:border-amber-700 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
              <Lock className="w-3 h-3" />
              <span>Gələcəkdə istifadəyə yararlı olacaq</span>
            </span>
            <span className="font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300">
              Radius: {companyFleetSkeleton.expandedRadiusKm} km
            </span>
          </div>
          <p className="text-xs font-extrabold text-slate-900 dark:text-white">
            Karqo Şirkətləri Donanma Rejimi
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Gələcək buraxılışda karqo şirkətləri öz kuryer heyətini göndərə və sifarişləri{' '}
            {companyFleetSkeleton.expandedRadiusKm} km-ə qədər geniş radiusda görə biləcək.
          </p>
        </div>
      )}

      <div className={showMap ? (isDesktopSplit ? 'flex-1 min-h-[480px] lg:min-h-0' : 'block') : 'hidden'}>{renderMapCanvas()}</div>
      </div>

      <div className={isDesktopSplit ? 'lg:h-full lg:min-h-0 lg:overflow-y-auto wl-desktop-scroll pr-1 space-y-3' : 'space-y-3'}>

      {!showOperations && onOpenOperationsTab && (
        <div className="px-3">
          <button
            type="button"
            data-testid="delivery-open-operations-btn"
            onClick={onOpenOperationsTab}
            className="w-full min-h-10 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center justify-between px-3 cursor-pointer"
          >
            <span>Əməliyyatlar</span>
            <span className="px-2 py-0.5 rounded-full bg-white/25 text-white text-[10px] font-black">
              {activeCallouts.length + courierDispatchedOrders.length}
            </span>
          </button>
        </div>
      )}

      {showOperations && (
        <div className="px-3 space-y-2.5">
          {!showMap && onOpenMapTab && (
            <div className="flex flex-col gap-2 pb-2">
              <div className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>Əsas səhifə</span>
                <span className="text-slate-400 dark:text-slate-600">/</span>
                <span className="text-slate-700 dark:text-slate-200">Əməliyyatlar</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-display text-xs lg:text-2xl font-extrabold text-slate-900 dark:text-white block truncate">
                    Əməliyyatlar · Kuryer
                  </span>
                  <span className="hidden lg:block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Aktiv çağırışlar, təhvil sifarişləri və QR nəzarətinin xəritəsiz idarəetməsi.
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="operations-open-map-btn"
                  onClick={onOpenMapTab}
                  className="min-h-9 px-3.5 rounded-xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-700 hover:border-sky-500/60 text-slate-700 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-sky-500" />
                  <span>Xəritəyə bax</span>
                </button>
              </div>
            </div>
          )}
        {/* Subscription Status Banner (Item #1) — hidden on clean Operations-only tab */}
        {showMap && (
          <div
            data-testid="courier-subscription-future-banner"
            className="p-2.5 rounded-xl border flex items-center justify-between gap-2 bg-sky-50/70 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold text-slate-900 dark:text-white">
                Abunəlik: Gələcəkdə aktiv olacaq · Limitsiz
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-700 font-mono text-[10px] font-extrabold text-sky-800 dark:text-sky-300 shrink-0">
              ∞
            </span>
          </div>
        )}

        {!showMap &&
          activeCallouts.length === 0 &&
          courierDispatchedOrders.length === 0 && (
            <div
              data-testid="delivery-operations-empty"
              className="p-6 rounded-2xl bg-white dark:bg-[#1E293B] border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-1"
            >
              <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                Hazırda aktiv kuryer əməliyyatı yoxdur
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Kuryer çağırışı və ya çatdırılma başladıqda burada görünəcək.
              </p>
            </div>
          )}

        {isCourierBusy && (
          <div
            data-testid="courier-busy-lock-banner"
            className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-700 text-[11px] font-bold text-sky-900 dark:text-sky-200 flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
            <span>
              Aktiv sifariş icra olunur — təhvil tamamlanana qədər yeni çağırış bildirişləri gizlədilib.
            </span>
          </div>
        )}

        {/* Hint Banner + Pending Callout Preview Cards so Courier immediately sees requested Vehicle Type */}
        {activeCallouts.length > 0 && visibleCallouts.length === 0 && (
          <div className="space-y-2">
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-[11px] font-bold text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <BellRing className="w-4 h-4 text-amber-600 shrink-0 animate-bounce" />
                <span>
                  Xəritədə {activeCallouts.length} market kuryeri çağırır. Sağa sürüşdürün və ya X ilə tək-tək silin.
                </span>
              </div>
              <button
                type="button"
                data-testid="delivery-clear-all-callouts-btn"
                onClick={clearAllPendingCallouts}
                className="min-h-7 px-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-[10px] font-extrabold shrink-0 cursor-pointer"
              >
                Hamısını təmizlə
              </button>
            </div>
            {activeCallouts.map((call) => {
              const offsetX = calloutSwipe?.id === call.id ? calloutSwipe.offsetX : 0;
              const startCalloutSwipe = (clientX: number, clientY: number) => {
                calloutSwipeRef.current = {
                  id: call.id,
                  startX: clientX,
                  startY: clientY,
                  lockedAxis: 'none',
                  currentX: 0,
                };
              };
              const moveCalloutSwipe = (clientX: number, clientY: number) => {
                const g = calloutSwipeRef.current;
                if (!g || g.id !== call.id) return;
                const dx = clientX - g.startX;
                const dy = clientY - g.startY;
                if (g.lockedAxis === 'none') {
                  if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
                  g.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
                }
                if (g.lockedAxis !== 'x' || dx < 0) return;
                g.currentX = dx;
                setCalloutSwipe({ id: call.id, offsetX: dx });
              };
              const endCalloutSwipe = () => {
                const g = calloutSwipeRef.current;
                calloutSwipeRef.current = null;
                if (g && g.id === call.id && g.lockedAxis === 'x' && g.currentX >= 60) {
                  setCalloutSwipe(null);
                  dismissSingleCallout(call.id);
                  return;
                }
                setCalloutSwipe(null);
              };

              return (
                <div
                  key={`preview-${call.id}`}
                  className="relative rounded-2xl overflow-hidden"
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-rose-500/90 text-white flex items-center pl-4 text-xs font-extrabold pointer-events-none"
                    style={{ opacity: Math.min(1, Math.max(0, offsetX) / 80) }}
                  >
                    <X className="w-4 h-4 mr-1" />
                    <span>Sil</span>
                  </div>
                  <div
                    data-testid={`courier-pending-callout-card-${call.id}`}
                    onClick={
                      onFocusMapCoords
                        ? (e) => {
                            const target = e.target as HTMLElement | null;
                            if (target?.closest('button, a, input, textarea, select')) return;
                            onSelectCalloutStoreId(call.storeId);
                            onFocusMapCoords(call.storeCoords, 16);
                          }
                        : undefined
                    }
                    onTouchStart={(e) => {
                      const touch = e.touches[0];
                      if (touch) startCalloutSwipe(touch.clientX, touch.clientY);
                    }}
                    onTouchMove={(e) => {
                      const touch = e.touches[0];
                      if (touch) moveCalloutSwipe(touch.clientX, touch.clientY);
                    }}
                    onTouchEnd={endCalloutSwipe}
                    onTouchCancel={() => {
                      calloutSwipeRef.current = null;
                      setCalloutSwipe(null);
                    }}
                    onPointerDown={(e) => {
                      if (e.pointerType === 'mouse' && e.button !== 0) return;
                      if (e.pointerType !== 'touch') startCalloutSwipe(e.clientX, e.clientY);
                    }}
                    onPointerMove={(e) => {
                      if (e.pointerType !== 'touch') moveCalloutSwipe(e.clientX, e.clientY);
                    }}
                    onPointerUp={(e) => {
                      if (e.pointerType !== 'touch') endCalloutSwipe();
                    }}
                    onPointerCancel={() => {
                      calloutSwipeRef.current = null;
                      setCalloutSwipe(null);
                    }}
                    style={{
                      transform: offsetX > 0 ? `translateX(${offsetX}px)` : undefined,
                      opacity: offsetX > 0 ? Math.max(0.35, 1 - offsetX / 160) : undefined,
                      touchAction: 'pan-y',
                    }}
                    className="relative w-full p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700 hover:border-amber-500 flex items-center justify-between gap-2 transition-transform"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectCalloutStoreId(call.storeId)}
                      className="flex-1 min-w-0 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {call.storeName}
                        </p>
                        <p className="text-[10.5px] text-slate-600 dark:text-slate-300 truncate">
                          {call.storeAddress}
                        </p>
                      </div>
                      <CourierVehicleBadge
                        type={call.vehicleType}
                        locale={locale}
                        testId={`courier-callout-vehicle-icon-${call.id}`}
                      />
                    </button>
                    <button
                      type="button"
                      data-testid={`dismiss-courier-callout-${call.id}`}
                      aria-label={`${call.storeName} çağırışını sil`}
                      onClick={(e) => {
                        e.stopPropagation();
                        dismissSingleCallout(call.id);
                      }}
                      className="w-7 h-7 rounded-full bg-white dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Active Callouts */}
        {visibleCallouts.map((call) => {
          const roadInfo = courierRoadRoutes[call.id];
          const callDistKm = roadInfo
            ? roadInfo.distanceKm
            : estimateRoadDistanceKm(userPos, call.storeCoords, 'driving');
          const callEtaMin = roadInfo
            ? roadInfo.durationMinutes
            : estimateRideMinutes(callDistKm);
          const blockedByOtherActiveOrder = hasActiveCalloutOrder && call.status === 'calling';
          const storeTel = buildSafeTelHref(call.storePhone);

          return (
            <div
              key={call.id}
              className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-700 space-y-2.5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <BellRing className="w-5 h-5 text-amber-600 shrink-0 animate-bounce" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase text-amber-800 dark:text-amber-300">
                      Market Kuryer Çağırır!
                    </p>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {call.storeName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                  <CourierVehicleBadge
                    type={call.vehicleType}
                    locale={locale}
                    testId={`courier-callout-vehicle-icon-${call.id}`}
                  />
                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-mono text-[10px] font-extrabold">
                    {callDistKm} km
                  </span>
                  {call.status === 'calling' && (
                    <button
                      type="button"
                      data-testid="close-courier-callout-card"
                      aria-label={t('common.close')}
                      onClick={() => {
                        dismissSingleCallout(call.id);
                        onSelectCalloutStoreId(null);
                      }}
                      className="min-w-7 min-h-7 rounded-full bg-white/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {call.status === 'calling' && (
                <div className="space-y-2">
                  <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-[11px] space-y-0.5">
                    <p className="font-bold text-slate-800 dark:text-slate-100">
                      Ünvan: {call.storeAddress}
                    </p>
                    {call.storePhone && (
                      <p className="text-slate-600 dark:text-slate-300">
                        Market əlaqəsi: {call.storePhone}
                      </p>
                    )}
                  </div>
                  {blockedByOtherActiveOrder && (
                    <p className="text-[10.5px] font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800">
                      Eyni anda yalnız 1 aktiv çağırışı qəbul edə bilərsiniz. Əvvəlki sifarişi
                      tamamlayın və ya geri qayıdın.
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={blockedByOtherActiveOrder || courierLimitReached}
                    onClick={() => {
                      if (courierLimitReached) {
                        onShowToast('Günlük kuryer limitiniz dolub.');
                        return;
                      }
                      const next = openCourierCalloutDetails(call.id);
                      onCalloutsUpdated(next);
                      onShowToast('Çağırış qəbul edildi! Mağaza ünvanı və yolu açıldı.');
                    }}
                    className={`w-full min-h-10 rounded-xl text-white text-xs font-extrabold ${
                      blockedByOtherActiveOrder || courierLimitReached
                        ? 'bg-slate-400 cursor-not-allowed'
                        : 'bg-teal-600 hover:bg-teal-700 cursor-pointer'
                    }`}
                  >
                    Qəbul Et
                  </button>
                </div>
              )}

              {(call.status === 'accepted_viewing' || call.status === 'en_route') && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onCalloutsUpdated(revertCourierCalloutStep(call.id));
                        onShowToast('Əvvəlki mərhələyə qayıdıldı');
                      }}
                      className="min-h-7 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-[10.5px] font-bold cursor-pointer"
                    >
                      ← Geri Qayıt
                    </button>
                    <span className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">
                      {call.status === 'accepted_viewing' ? 'Yola çıxmağa hazırdır' : 'Yoldasınız'}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 space-y-1 text-[11px]">
                    <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span>Mağaza ünvanı: {call.storeAddress}</span>
                    </p>
                    {storeTel && (
                      <a
                        href={storeTel}
                        className="text-teal-700 dark:text-teal-300 font-bold inline-flex items-center gap-1"
                      >
                        <PhoneCall className="w-3 h-3" />
                        <span>Marketə zəng: {call.storePhone}</span>
                      </a>
                    )}
                  </div>

                  <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-extrabold text-sky-900 dark:text-sky-200">
                        Yerüstü Nəqliyyat Yolu
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-700 text-[9.5px] font-bold text-sky-700 dark:text-sky-300">
                        {roadInfo?.isRoadAccurate ? 'Real Küçə Marşrutu' : 'Təxmini Yol'}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                      Məsafə: {callDistKm} km · Təxmini vaxt: ~{callEtaMin} dəq
                    </p>
                  </div>

                  <div className="flex gap-2">
                    {call.status === 'accepted_viewing' ? (
                      <button
                        type="button"
                        onClick={() => {
                          onCalloutsUpdated(startCourierEnRoute(call.id));
                          onShowToast('Yola düşdünüz! Market statusunuzu canlı görür.');
                        }}
                        className="flex-1 min-h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                      >
                        Yola Düş (Get)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onCalloutsUpdated(markCourierArrived(call.id));
                          onShowToast('Mağazaya çatdığınız marketə bildirildi!');
                        }}
                        className="flex-1 min-h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                      >
                        Çatdım
                      </button>
                    )}

                    {(() => {
                      const storeWazePayload = buildExternalAppLaunchPayload(
                        'waze',
                        userPos,
                        call.storeCoords,
                        call.storeName
                      );
                      return (
                        <a
                          href={storeWazePayload.webUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) =>
                            launchExternalTransportApp(
                              e,
                              storeWazePayload,
                              courierSession.courierName
                            )
                          }
                          className="flex-1 min-h-10 px-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-extrabold flex items-center justify-center gap-1"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Waze ilə get</span>
                        </a>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Courier QR & Vehicle Identity Card */}
        <div className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-800 flex items-center gap-3">
          <button
            type="button"
            data-testid="courier-qr-enlarge-btn"
            onClick={() => {
              qrScanSignatureAtOpenRef.current = currentQrScanSignature;
              setShowEnlargedQr(true);
            }}
            aria-label="QR kodu böyüt"
            className="relative group shrink-0 rounded-xl overflow-hidden cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <QrCodeSvg value={courierSession.qrCode} size={74} />
            <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-slate-900/80 text-white text-[9px] font-bold inline-flex items-center gap-0.5">
              <Maximize2 className="w-2.5 h-2.5" />
              Böyüt
            </span>
          </button>
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <div className="flex items-center -space-x-2 shrink-0">
                <img
                  src={safeAvatar}
                  alt={courierSession.courierName}
                  className="w-8 h-8 rounded-full object-cover border-2 border-white dark:border-slate-800"
                />
                <img
                  src={safeVehicle}
                  alt="Maşın"
                  className="w-8 h-8 rounded-lg object-cover border-2 border-white dark:border-slate-800"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                  {courierSession.courierName}
                </p>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                  {courierSession.courierVehicleBrand} ({courierSession.courierVehicleColor}) ·{' '}
                  {courierSession.courierVehiclePlate}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <p className="font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                QR: {courierSession.qrCode}
              </p>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-[9px] font-bold text-sky-700 dark:text-sky-300">
                <ShieldCheck className="w-2.5 h-2.5" />
                <span>Sistem QR · Sabit</span>
              </span>
            </div>
          </div>
        </div>

        {/* Active Dispatched Material Deliveries */}
        {courierDispatchedOrders.filter((o) => !dismissedOrderIds.includes(o.id)).length === 0 ? (
          <div className="p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-center space-y-1">
            <Truck className="w-6 h-6 text-sky-500 mx-auto" />
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Aktiv kuryer sifarişi gözlənilir
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Market QR kodunuzu skan etdikdən sonra ustanın işlədiyi ünvan və marşrut burada
              açılacaq.
            </p>
          </div>
        ) : (
          courierDispatchedOrders
            .filter((o) => !dismissedOrderIds.includes(o.id))
            .map((ord) => {
            const allStores = loadAllMarketStores();
            const store = allStores.find((s) => s.id === ord.storeId) ?? allStores[0] ?? MARKET_STORES[0];
            const distKm = ord.jobCoords
              ? estimateRoadDistanceKm(store.coords, ord.jobCoords, 'driving')
              : 0;
            const wazePayload = ord.jobCoords
              ? buildExternalAppLaunchPayload('waze', store.coords, ord.jobCoords, ord.jobAddress || ord.storeName)
              : null;

            return (
              <div
                key={ord.id}
                onClick={
                  onFocusMapCoords
                    ? (e) => {
                        const target = e.target as HTMLElement | null;
                        if (target?.closest('button, a, input, textarea, select')) return;
                        onFocusMapCoords(ord.jobCoords ?? store.coords, 16);
                      }
                    : undefined
                }
                className={`p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border-2 border-sky-400 dark:border-sky-700 space-y-2.5 shadow-sm ${
                  onFocusMapCoords ? 'cursor-pointer hover:border-sky-500' : ''
                }`}
              >
                {ord.status === 'dispatched' && (
                  <div
                    data-testid={`courier-handover-notice-${ord.id}`}
                    className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 flex items-center gap-2 text-emerald-900 dark:text-emerald-200 text-[11px] font-extrabold"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Mal sizə təhvil verildi — ustanın ünvanına çatdırın</span>
                  </div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 text-[10px] font-extrabold">
                      Sifariş #{ord.jobNumber} · {ord.storeName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                    <CourierVehicleBadge
                      type={
                        ord.vehicleType ??
                        courierCallouts.find((c) => c.storeId === ord.storeId)?.vehicleType
                      }
                      locale={locale}
                      testId={`courier-order-vehicle-icon-${ord.id}`}
                    />
                    <span className="font-mono text-xs font-extrabold text-teal-600 dark:text-teal-400">
                      {distKm} km
                    </span>
                    {ord.status !== 'dispatched' && (
                      <button
                        type="button"
                        data-testid={`dismiss-courier-order-${ord.id}`}
                        aria-label="Sifariş kartını bağla"
                        onClick={() =>
                          setDismissedOrderIds((prev) =>
                            prev.includes(ord.id) ? prev : [...prev, ord.id]
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Item #29: Worker Info Card */}
                <div
                  data-testid={`courier-worker-info-card-${ord.id}`}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={
                        isSafeImageUrl(ord.workerAvatarUrl)
                          ? ord.workerAvatarUrl
                          : buildLocalAvatarSvgDataUri(ord.workerName)
                      }
                      alt={ord.workerName}
                      className="w-10 h-10 rounded-full object-cover border border-sky-300 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        Usta: {ord.workerName}
                      </p>
                      <div className="flex items-center gap-2 text-[10.5px] text-slate-600 dark:text-slate-300 flex-wrap">
                        {ord.workerProfession && (
                          <span className="font-semibold">{t(`prof.${ord.workerProfession}`)}</span>
                        )}
                        {typeof ord.workerRating === 'number' && (
                          <span className="inline-flex items-center gap-0.5 font-bold text-amber-600 dark:text-amber-400">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            <span>{ord.workerRating.toFixed(1)}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    {buildSafeTelHref(ord.workerPhone) && (
                      <a
                        href={buildSafeTelHref(ord.workerPhone)!}
                        className="min-h-8 px-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0"
                      >
                        <PhoneCall className="w-3 h-3" />
                        <span>Zəng</span>
                      </a>
                    )}
                  </div>
                  {ord.workerPhone && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      Usta əlaqəsi: <strong>{ord.workerPhone}</strong>
                    </p>
                  )}
                  {ord.jobAddress && (
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span>{ord.jobAddress}</span>
                    </p>
                  )}
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Məhsullar: <strong>{ord.itemsSummary}</strong>
                </p>

                <div
                  data-testid={`courier-order-messages-${ord.id}`}
                  className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1 max-h-28 overflow-y-auto"
                >
                  {ord.messages.length === 0 ? (
                    <p className="text-[10.5px] text-slate-400">
                      Usta və marketlə çat mesajları burada görünəcək.
                    </p>
                  ) : (
                    ord.messages.map((m, idx) => (
                      <p key={idx} className="text-[10.5px] text-slate-700 dark:text-slate-300">
                        <strong className="uppercase">[{m.sender}]</strong> {m.text}{' '}
                        <span className="text-slate-400">{m.time}</span>
                      </p>
                    ))
                  )}
                </div>

                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    const text = (chatDrafts[ord.id] ?? '').trim();
                    if (!text) return;
                    const next = sendMaterialOrderMessage(ord.id, 'delivery', text);
                    onOrdersUpdated(next);
                    setChatDrafts((prev) => ({ ...prev, [ord.id]: '' }));
                    onShowToast('Mesaj göndərildi');
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    data-testid="courier-chat-input"
                    maxLength={180}
                    value={chatDrafts[ord.id] ?? ''}
                    onChange={(e) =>
                      setChatDrafts((prev) => ({ ...prev, [ord.id]: e.target.value }))
                    }
                    placeholder="Ustaya / marketə mesaj yazın..."
                    className="flex-1 min-h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-sky-500"
                  />
                  <button
                    type="submit"
                    data-testid="courier-chat-send-btn"
                    className="min-h-9 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>{t('common.send')}</span>
                  </button>
                </form>

                {ord.jobCoords && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid={`courier-go-to-delivery-route-btn-${ord.id}`}
                      onClick={() => {
                        onFocusDeliveryRoute?.(ord);
                      }}
                      className="min-h-10 px-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MapPin className="w-4 h-4 shrink-0" />
                      <span>Təhvil ünvanına get</span>
                    </button>
                    {wazePayload && (
                      <a
                        href={wazePayload.webUrl}
                        target="_blank"
                        rel="noreferrer"
                        data-testid={`courier-waze-${ord.id}`}
                        onClick={(e) =>
                          launchExternalTransportApp(e, wazePayload, courierSession.courierName)
                        }
                        className="min-h-10 px-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Navigation className="w-4 h-4 shrink-0" />
                        <span>Waze ilə get</span>
                      </a>
                    )}
                  </div>
                )}

                {ord.status === 'dispatched' ? (
                  <div className="space-y-1.5">
                    {!ord.courierPickedUpAtIso ? (
                      <button
                        type="button"
                        data-testid="courier-pickup-btn"
                        onClick={() => {
                          const next = courierConfirmPickupFromMarket(ord.id);
                          onOrdersUpdated(next);
                          onShowToast(`Sifariş #${ord.jobNumber}: Mal marketdən təhvil alındı!`);
                        }}
                        className="w-full min-h-10 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Truck className="w-4 h-4" />
                        <span>{t('map.courierPickedUp')}</span>
                      </button>
                    ) : (
                      <div
                        data-testid="courier-picked-up-badge"
                        className="w-full min-h-8 px-2.5 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-300 text-[11px] font-bold flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
                        <span>{t('map.courierPickedUpBadge')}</span>
                      </div>
                    )}
                    <button
                      type="button"
                      data-testid="courier-handover-btn"
                      onClick={() => {
                        const next = completeMaterialDelivery(ord.id);
                        onOrdersUpdated(next);
                        onShowToast(
                          `Sifariş #${ord.jobNumber} ustaya təhvil verildi! Ustanın təsdiqi gözlənilir.`
                        );
                      }}
                      className="w-full min-h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t('map.courierHandover')}</span>
                    </button>
                  </div>
                ) : (
                  <div
                    data-testid="courier-handed-over-badge"
                    className="w-full min-h-10 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Təhvil verildi — Ustanın təsdiqi gözlənilir</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      )}

      {showEnlargedQr && (
        <ModalSheet
          onClose={() => setShowEnlargedQr(false)}
          title={`Kuryer QR · ${courierSession.courierName}`}
          panelClassName="max-w-xs border-sky-300 dark:border-sky-700"
        >
          <div data-testid="courier-qr-enlarged-modal" className="p-4 flex flex-col items-center gap-3">
            <QrCodeSvg value={courierSession.qrCode} size={230} />
            <p className="font-mono text-sm font-extrabold text-sky-700 dark:text-sky-300">
              {courierSession.qrCode}
            </p>
            <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
              Bu QR kod daimi olaraq hesabınıza bağlıdır. Market bu kodu skan etdikdən sonra malı
              götürə bilərsiniz.
            </p>
            <button
              type="button"
              onClick={() => setShowEnlargedQr(false)}
              className="w-full min-h-10 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              {t('common.close')}
            </button>
          </div>
        </ModalSheet>
      )}
      </div>
    </div>
  );
}
