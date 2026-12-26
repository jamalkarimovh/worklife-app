import { useState } from 'react';
import { BellRing, MapPin, Navigation, PhoneCall, Truck, XCircle } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { calculateDistanceKm } from '../../../services/mobilityService.ts';
import {
  MARKET_STORES,
  addPersonalCourier,
  loadPersonalCouriers,
  type CourierCallout,
  type CourierQrSession,
  type MarketStoreItem,
  type MaterialOrder,
} from '../../../services/worklifeStore.ts';
import { CourierCard } from './CourierCard.tsx';

interface CourierFleetTabProps {
  ownerUid?: string;
  managedStore: MarketStoreItem;
  storeCallouts: CourierCallout[];
  courierTrackingOrders: MaterialOrder[];
  dispatchableOrders: MaterialOrder[];
  standbyCourier: CourierQrSession;
  marketLimitReached: boolean;
  onCreateCallout: () => void;
  onCancelCallout: (calloutId: string) => void;
  onAssignOrderToCourier: (order: MaterialOrder, courierName: string) => void;
  onProceedToMap?: () => void;
  onShowToast?: (msg: string) => void;
}

export function CourierFleetTab({
  ownerUid = 'demo_market_01',
  managedStore,
  storeCallouts,
  courierTrackingOrders,
  dispatchableOrders,
  standbyCourier,
  marketLimitReached,
  onCreateCallout,
  onCancelCallout,
  onAssignOrderToCourier,
  onProceedToMap,
  onShowToast,
}: CourierFleetTabProps) {
  const { t } = useI18n();
  const [personalCouriers, setPersonalCouriers] = useState(() => loadPersonalCouriers(ownerUid));
  const activeCallouts = storeCallouts.filter((c) => c.status !== 'arrived');

  const isSavedPersonal = (name: string, plate?: string) =>
    personalCouriers.some(
      (pc) =>
        (pc.courierName || '').trim().toLowerCase() === (name || '').trim().toLowerCase() &&
        (!plate || (pc.courierPlate || '').trim().toUpperCase() === plate.trim().toUpperCase())
    );

  const handleAddPersonal = (params: {
    courierName: string;
    courierPhone?: string;
    courierPlate: string;
    courierVehicleBrand?: string;
    courierVehicleColor?: string;
    courierAvatarUrl?: string;
    courierRating?: number;
    courierQrCode?: string;
  }) => {
    const next = addPersonalCourier({ ownerUid, ...params });
    setPersonalCouriers(next);
    onShowToast?.(t('mkt.personalCourierAddedToast'));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Marketin Kuryer Heyəti
        </p>
        {onProceedToMap && (
          <button
            type="button"
            onClick={onProceedToMap}
            className="text-[11px] font-bold text-sky-600 dark:text-sky-400 inline-flex items-center gap-1 cursor-pointer"
          >
            <MapPin className="w-3 h-3" />
            <span>Xəritədə Gör</span>
          </button>
        )}
      </div>

      {/* Call Courier Section */}
      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-800 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
              Kuryer Çağırışı · {managedStore.name}
            </p>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
              Mağaza yaxınlığındakı kuryerə ani bildiriş göndərin
            </p>
          </div>
          {activeCallouts.length === 0 ? (
            <button
              type="button"
              onClick={onCreateCallout}
              className="min-h-9 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Kuryeri Çağır</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onCreateCallout}
              className="min-h-9 px-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Əlavə Kuryer Çağır</span>
            </button>
          )}
        </div>

        {storeCallouts.map((call, idx) => {
          const callDist = calculateDistanceKm(call.courierCoords, call.storeCoords);
          const statusLabel =
            call.status === 'arrived'
              ? 'Çatdı'
              : call.status === 'en_route'
                ? 'Yoldadır'
                : call.status === 'accepted_viewing'
                  ? 'Qəbul edildi'
                  : 'Gözlənilir';
          const statusTone =
            call.status === 'arrived'
              ? 'wl-arrived-blink'
              : call.status === 'en_route'
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : call.status === 'accepted_viewing'
                  ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';

          const firstDispatchable = dispatchableOrders[0];

          return (
            <div
              key={call.id}
              className="p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-extrabold text-sky-900 dark:text-sky-200">
                    Çağırış #{call.callNumber ?? idx + 1} · {call.storeName}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${statusTone}`}>
                    {statusLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onCancelCallout(call.id)}
                  className="min-h-7 px-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3 h-3" />
                  <span>Dayandır</span>
                </button>
              </div>

              {(call.status === 'accepted_viewing' ||
                call.status === 'en_route' ||
                call.status === 'arrived') && (
                <div className="space-y-2">
                  <CourierCard
                    name={call.courierName}
                    phone={call.courierPhone}
                    rating={call.courierRating ?? 4.9}
                    vehicleBrand={call.courierVehicleBrand}
                    vehiclePlate={call.courierPlate}
                    avatarUrl={call.courierAvatarUrl}
                    subtitle={`Mağazadan məsafə: ${callDist} km`}
                    isPersonalCourier={isSavedPersonal(call.courierName, call.courierPlate)}
                    onAddPersonalCourier={() =>
                      handleAddPersonal({
                        courierName: call.courierName,
                        courierPhone: call.courierPhone,
                        courierPlate: call.courierPlate,
                        courierVehicleBrand: call.courierVehicleBrand,
                        courierAvatarUrl: call.courierAvatarUrl,
                        courierRating: call.courierRating,
                        courierQrCode: call.courierQrCode,
                      })
                    }
                  />
                  {firstDispatchable && call.status !== 'arrived' && (
                    <button
                      type="button"
                      disabled={marketLimitReached}
                      onClick={() => onAssignOrderToCourier(firstDispatchable, call.courierName)}
                      className={`w-full min-h-9 rounded-lg text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 ${
                        marketLimitReached
                          ? 'bg-slate-400 cursor-not-allowed'
                          : 'bg-teal-600 hover:bg-teal-700 cursor-pointer'
                      }`}
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>
                        Ustanın Konumunu Bu Kuryerə Göndər (#{firstDispatchable.jobNumber})
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Active Dispatched Couriers */}
      {courierTrackingOrders.map((ord) => {
        const store = MARKET_STORES.find((s) => s.id === ord.storeId) ?? MARKET_STORES[0];
        const distKm = ord.jobCoords
          ? calculateDistanceKm(ord.courierCoords ?? store.coords, ord.jobCoords)
          : 0;
        return (
          <div
            key={ord.id}
            className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-300 dark:border-amber-800 space-y-2"
          >
            <CourierCard
              name={ord.courierName || standbyCourier.courierName}
              phone={ord.courierPhone}
              rating={ord.courierRating ?? 4.9}
              vehicleBrand={ord.courierVehicleBrand}
              vehicleColor={ord.courierVehicleColor}
              vehiclePlate={ord.courierVehiclePlate}
              avatarUrl={ord.courierAvatarUrl}
              vehiclePhotoUrl={ord.courierVehiclePhotoUrl}
              statusBadge="Yolda"
              subtitle={`Sifariş #${ord.jobNumber} → ${ord.workerName}${distKm > 0 ? ` · ${distKm} km` : ''}`}
            />
            {ord.jobAddress && (
              <div className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {ord.jobAddress}
                </span>
                {ord.workerPhone && (
                  <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300 font-bold shrink-0">
                    <PhoneCall className="w-3 h-3" />
                    {ord.workerPhone}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Standby Courier Card */}
      <div className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
          <Truck className="w-3.5 h-3.5 text-sky-600" />
          <span>Növbətçi Market Kuryeri</span>
        </div>
        <CourierCard
          name={standbyCourier.courierName}
          phone={standbyCourier.courierPhone}
          rating={standbyCourier.courierRating}
          vehicleBrand={standbyCourier.courierVehicleBrand}
          vehicleColor={standbyCourier.courierVehicleColor}
          vehiclePlate={standbyCourier.courierVehiclePlate}
          avatarUrl={standbyCourier.courierAvatarUrl}
          vehiclePhotoUrl={standbyCourier.courierVehiclePhotoUrl}
          statusBadge="Onlayn"
          isPersonalCourier={isSavedPersonal(
            standbyCourier.courierName,
            standbyCourier.courierVehiclePlate
          )}
          onAddPersonalCourier={() =>
            handleAddPersonal({
              courierName: standbyCourier.courierName,
              courierPhone: standbyCourier.courierPhone,
              courierPlate: standbyCourier.courierVehiclePlate,
              courierVehicleBrand: standbyCourier.courierVehicleBrand,
              courierVehicleColor: standbyCourier.courierVehicleColor,
              courierAvatarUrl: standbyCourier.courierAvatarUrl,
              courierRating: standbyCourier.courierRating,
              courierQrCode: standbyCourier.qrCode,
            })
          }
        />
      </div>
    </div>
  );
}
