import { CheckCircle2, MapPin, Navigation, PhoneCall, Truck } from 'lucide-react';
import { QrCodeSvg } from '../../../components/ui/QrTools.tsx';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { calculateDistanceKm } from '../../../services/mobilityService.ts';
import { MARKET_STORES, type MaterialOrder } from '../../../services/worklifeStore.ts';
import { EmptyState } from '../../../shared/components/EmptyState.tsx';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';
import { buildSafeTelHref } from '../../../shared/utils/contactLinks.ts';
import { CourierCard } from './CourierCard.tsx';

interface CourierTrackingModalProps {
  orders: MaterialOrder[];
  inline?: boolean;
  onClose: () => void;
  onProceedToMap?: () => void;
}

export function CourierTrackingModal({
  orders,
  inline = false,
  onClose,
  onProceedToMap,
}: CourierTrackingModalProps) {
  const { t } = useI18n();

  const body = (
    <>
      {orders.length === 0 ? (
        <EmptyState
          icon={<Truck className="w-5 h-5" />}
          title={t('map.noActiveCouriers')}
          description={t('map.noActiveCouriersDesc')}
        />
      ) : (
        <div className="space-y-3">
          {orders.map((ord) => {
            const store = MARKET_STORES.find((s) => s.id === ord.storeId) ?? MARKET_STORES[0];
            const courierCoords = ord.courierCoords ?? store.coords;
            const jobCoords = ord.jobCoords ?? store.coords;
            const distToJobKm = calculateDistanceKm(courierCoords, jobCoords);
            const workerTel = buildSafeTelHref(ord.workerPhone);
            const qrVal = ord.courierQrCode || 'WL-KURYER-2026';
            const statusText =
              ord.status === 'delivered'
                ? t('map.statusDelivered')
                : ord.status === 'courier_delivered'
                  ? t('map.statusCourierHanded')
                  : ord.courierPickedUpAtIso
                    ? t('map.statusPickedUp')
                    : t('map.statusWaitingMarket');
            const progressPct =
              ord.status === 'delivered'
                ? 100
                : ord.status === 'courier_delivered'
                  ? 90
                  : ord.courierPickedUpAtIso
                    ? 60
                    : 25;

            return (
              <div
                key={ord.id}
                data-testid={`tracking-order-card-${ord.id}`}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {t('map.orderLabel')} #{ord.jobNumber} · {ord.totalAmount} ₼
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 text-[10px] font-extrabold">
                      {statusText}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-mono text-[10px] font-bold">
                      QR: {qrVal}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 via-sky-500 to-emerald-500 transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                    <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" /> {t('map.stepMarket')}
                    </span>
                    <span className={ord.courierPickedUpAtIso ? 'text-sky-700 dark:text-sky-300' : ''}>
                      {t('map.stepCourier')}
                    </span>
                    <span className={ord.status === 'delivered' ? 'text-emerald-700 dark:text-emerald-300' : ''}>
                      {t('map.stepWorker')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700">
                  <QrCodeSvg value={qrVal} size={64} />
                  <div className="flex-1 min-w-0">
                    <CourierCard
                      name={ord.courierName || 'Rəşad Kuryer'}
                      phone={ord.courierPhone}
                      rating={ord.courierRating ?? 4.9}
                      vehicleBrand={ord.courierVehicleBrand}
                      vehicleColor={ord.courierVehicleColor}
                      vehiclePlate={ord.courierVehiclePlate}
                      avatarUrl={ord.courierAvatarUrl}
                      vehiclePhotoUrl={ord.courierVehiclePhotoUrl}
                      showContactLinks
                    />
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-extrabold text-slate-900 dark:text-white">
                      Usta: {ord.workerName}
                      {ord.workerProfession ? ` · ${t(`prof.${ord.workerProfession}`)}` : ''}
                    </p>
                    {workerTel && (
                      <a
                        href={workerTel}
                        className="text-[10.5px] font-bold text-teal-600 dark:text-teal-400 inline-flex items-center gap-1"
                      >
                        <PhoneCall className="w-3 h-3" />
                        <span>{ord.workerPhone}</span>
                      </a>
                    )}
                  </div>
                  {ord.jobAddress && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                      <span>{ord.jobAddress}</span>
                    </p>
                  )}
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    Məhsullar: {ord.itemsSummary}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase text-sky-700 dark:text-sky-300">
                      Kuryerin Konumu
                    </p>
                    <p className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-100">
                      {courierCoords.lat.toFixed(4)}, {courierCoords.lng.toFixed(4)} · {distToJobKm} km
                    </p>
                  </div>
                  {onProceedToMap && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onProceedToMap();
                      }}
                      className="min-h-8 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>Xəritədə izlə</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );

  if (inline) {
    return (
      <div data-testid="inline-courier-tracking" className="space-y-3">
        <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Truck className="w-4 h-4 text-amber-600" />
          <span>{t('map.courierTrackingTitle')}</span>
        </h2>
        {body}
      </div>
    );
  }

  return (
    <ModalSheet
      title={t('map.courierTrackingTitle')}
      icon={<Truck className="w-4 h-4 text-amber-600" />}
      headerClassName="bg-amber-50/70 dark:bg-amber-950/30"
      panelClassName="border-amber-400/70"
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      {body}
    </ModalSheet>
  );
}
