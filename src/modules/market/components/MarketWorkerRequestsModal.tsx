import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, PhoneCall, Star, Store, Wrench, XCircle } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  estimateRideMinutes,
  estimateRoadDistanceKm,
  fetchRoadRoute,
  type RoadRouteResult,
} from '../../../services/mobilityService.ts';
import {
  MARKET_STORES,
  advanceMaterialOrderStatus,
  rejectMaterialOrder,
  type MaterialOrder,
} from '../../../services/worklifeStore.ts';
import { AvatarBadge } from '../../../shared/components/AvatarBadge.tsx';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';

interface MarketWorkerRequestsModalProps {
  requestedOrders: MaterialOrder[];
  selectedStoreId: string;
  inline?: boolean;
  onOrdersUpdated: (next: MaterialOrder[]) => void;
  onShowToast: (msg: string) => void;
  onClose: () => void;
}

export function MarketWorkerRequestsModal({
  requestedOrders,
  selectedStoreId,
  inline = false,
  onOrdersUpdated,
  onShowToast,
  onClose,
}: MarketWorkerRequestsModalProps) {
  const { t } = useI18n();
  const activeStore =
    MARKET_STORES.find((s) => s.id === selectedStoreId) ?? MARKET_STORES[0];
  const [roadRoutes, setRoadRoutes] = useState<Record<string, RoadRouteResult>>({});

  const requestRouteTargetsKey = requestedOrders
    .filter((ord) => Boolean(ord.jobCoords))
    .map((ord) => {
      const store = MARKET_STORES.find((s) => s.id === ord.storeId) ?? activeStore;
      return `${ord.id}:${store.coords.lat.toFixed(4)},${store.coords.lng.toFixed(4)}->${ord.jobCoords!.lat.toFixed(4)},${ord.jobCoords!.lng.toFixed(4)}`;
    })
    .join('|');

  useEffect(() => {
    if (!requestRouteTargetsKey) return;
    const controller = new AbortController();
    requestRouteTargetsKey.split('|').forEach((entry) => {
      const colonIdx = entry.indexOf(':');
      const ordId = entry.slice(0, colonIdx);
      const [fromPart, toPart] = entry.slice(colonIdx + 1).split('->');
      const [sLat, sLng] = fromPart.split(',').map(Number);
      const [jLat, jLng] = toPart.split(',').map(Number);
      void fetchRoadRoute(
        { lat: sLat, lng: sLng },
        { lat: jLat, lng: jLng },
        controller.signal,
        'driving'
      ).then((route) => {
        if (!controller.signal.aborted) {
          setRoadRoutes((prev) =>
            prev[ordId] === route ? prev : { ...prev, [ordId]: route }
          );
        }
      });
    });
    return () => controller.abort();
  }, [requestRouteTargetsKey]);

  const body = (
      <div data-testid="market-worker-requests-modal" className="space-y-2.5 max-h-[65dvh] overflow-y-auto pr-0.5">
        {requestedOrders.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">
            Hazırda yeni usta müraciəti yoxdur.
          </p>
        ) : (
          requestedOrders.map((ord) => {
            const store = MARKET_STORES.find((s) => s.id === ord.storeId) ?? activeStore;
            const route = roadRoutes[ord.id];
            const distKm = ord.jobCoords
              ? (route?.distanceKm ?? estimateRoadDistanceKm(store.coords, ord.jobCoords, 'driving'))
              : null;
            const etaMin =
              distKm !== null ? (route?.durationMinutes ?? estimateRideMinutes(distKm)) : null;

            return (
              <div
                key={ord.id}
                data-testid={`market-request-card-${ord.id}`}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2 relative"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <AvatarBadge
                      name={ord.workerName}
                      avatarUrl={ord.workerAvatarUrl}
                      verified
                      sizeClassName="w-9 h-9 rounded-full"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {ord.workerName} · #{ord.jobNumber}
                      </p>
                      <div className="flex items-center gap-2 text-[10.5px] text-slate-500 dark:text-slate-400 flex-wrap">
                        {ord.workerProfession && (
                          <span className="inline-flex items-center gap-0.5 text-indigo-600 dark:text-indigo-400 font-bold">
                            <Wrench className="w-3 h-3" />
                            {t(`prof.${ord.workerProfession}`)}
                          </span>
                        )}
                        {ord.workerRating && (
                          <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {ord.workerRating.toFixed(1)}
                          </span>
                        )}
                        {distKm !== null && (
                          <span
                            data-testid={`market-request-road-dist-${ord.id}`}
                            className="font-mono font-bold text-teal-600"
                          >
                            🚗{' '}
                            {distKm < 1 ? `${Math.round(distKm * 1000)} m` : `${distKm.toFixed(1)} km`}
                            {etaMin !== null ? ` · ~${etaMin} dəq` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {ord.jobAddress && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                    <span>{ord.jobAddress}</span>
                  </p>
                )}

                {ord.workerPhone && (
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <PhoneCall className="w-3 h-3 text-teal-600 shrink-0" />
                    <span>{ord.workerPhone}</span>
                  </p>
                )}

                <p className="text-[11px] text-slate-700 dark:text-slate-200 bg-white dark:bg-[#1E293B] p-2 rounded-xl border border-slate-200/80 dark:border-slate-700">
                  {ord.itemsSummary}
                </p>

                {/* Bottom-right Reject / Accept Contact actions */}
                <div className="flex items-center justify-end gap-2 pt-0.5 flex-wrap">
                  <button
                    type="button"
                    data-testid={`market-reject-contact-btn-${ord.id}`}
                    onClick={() => {
                      const next = rejectMaterialOrder(
                        ord.id,
                        'market',
                        'Market əlaqədən imtina etdi.'
                      );
                      onOrdersUpdated(next);
                      onShowToast(t('mkt.contactRejectedToast'));
                    }}
                    className="min-h-9 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 hover:bg-rose-100 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{t('mkt.rejectContactBtn')}</span>
                  </button>
                  <button
                    type="button"
                    data-testid={`market-accept-contact-btn-${ord.id}`}
                    onClick={() => {
                      const next = advanceMaterialOrderStatus(
                        ord.id,
                        'employer_approved',
                        'market',
                        'Market əlaqəni qəbul etdi! Lazım olan malları yazın.'
                      );
                      onOrdersUpdated(next);
                      onShowToast(`${ord.workerName} ilə əlaqə qəbul edildi!`);
                    }}
                    className="min-h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Əlaqəni qəbul et</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
  );

  if (inline) {
    return (
      <div className="space-y-3">
        <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Store className="w-4 h-4 text-rose-600" />
          <span>Usta Əlaqə Sorğuları ({requestedOrders.length})</span>
        </h2>
        {body}
      </div>
    );
  }

  return (
    <ModalSheet
      title={`Usta Əlaqə Sorğuları (${requestedOrders.length})`}
      icon={<Store className="w-4 h-4 text-rose-600" />}
      headerClassName="bg-rose-50/80 dark:bg-rose-950/40"
      panelClassName="border-rose-300 dark:border-rose-700"
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      {body}
    </ModalSheet>
  );
}
