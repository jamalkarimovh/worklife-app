import { useState, type FormEvent } from 'react';
import { CheckCircle2, MapPin, MessageCircle, PhoneCall, Send, Star, Truck } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../../core/security.ts';
import { calculateDistanceKm } from '../../../services/mobilityService.ts';
import { MARKET_STORES, type JobListing, type MaterialOrder } from '../../../services/worklifeStore.ts';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';
import { buildLocalAvatarSvgDataUri, buildLocalVehicleSvgDataUri } from '../../../shared/utils/avatarFallback.ts';
import { buildSafeTelHref, buildSafeWhatsAppHref } from '../../../shared/utils/contactLinks.ts';

interface WorkerCargoModalProps {
  job: JobListing;
  orders: MaterialOrder[];
  onSendMessage: (orderId: string, text: string) => void;
  onConfirmReceived: (orderId: string) => void;
  onClose: () => void;
}

export function WorkerCargoModal({
  job,
  orders,
  onSendMessage,
  onConfirmReceived,
  onClose,
}: WorkerCargoModalProps) {
  const { t } = useI18n();
  const [draftsByOrderId, setDraftsByOrderId] = useState<Record<string, string>>({});

  const handleSubmit = (e: FormEvent, orderId: string) => {
    e.preventDefault();
    const text = (draftsByOrderId[orderId] ?? '').trim();
    if (!text) return;
    onSendMessage(orderId, text);
    setDraftsByOrderId((prev) => ({ ...prev, [orderId]: '' }));
  };

  return (
    <ModalSheet
      title="Malı Gətirən Karqo (Kuryer)"
      icon={<Truck className="w-4 h-4 text-amber-600" />}
      headerClassName="bg-amber-50/70 dark:bg-amber-950/30"
      panelClassName="border-amber-400/70"
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <div className="space-y-3">
        {orders.map((ord) => {
          const store = MARKET_STORES.find((s) => s.id === ord.storeId) ?? MARKET_STORES[0];
          const courierCoords = ord.courierCoords ?? store.coords;
          const distKm = calculateDistanceKm(courierCoords, ord.jobCoords ?? job.exactCoords);
          const cName = ord.courierName || 'Rəşad Kuryer';
          const safeAvatar = isSafeImageUrl(ord.courierAvatarUrl)
            ? ord.courierAvatarUrl
            : buildLocalAvatarSvgDataUri(cName);
          const safeVehicle = isSafeImageUrl(ord.courierVehiclePhotoUrl)
            ? ord.courierVehiclePhotoUrl
            : buildLocalVehicleSvgDataUri(ord.courierVehiclePlate);
          const telHref = buildSafeTelHref(ord.courierPhone);
          const waHref = buildSafeWhatsAppHref(ord.courierPhone);

          return (
            <div
              key={ord.id}
              className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex items-center -space-x-2 shrink-0">
                  <img
                    src={safeAvatar}
                    alt={cName}
                    className="w-11 h-11 rounded-full object-cover border-2 border-white dark:border-slate-800 bg-slate-100"
                  />
                  <img
                    src={safeVehicle}
                    alt={ord.courierVehicleBrand ?? 'Avtomobil'}
                    className="w-11 h-11 rounded-lg object-cover border-2 border-white dark:border-slate-800 bg-slate-100"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {cName}
                    </p>
                    <span className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-amber-600 shrink-0">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {(ord.courierRating ?? 4.9).toFixed(1)}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {ord.courierVehicleBrand || 'Avtomobil'} ({ord.courierVehicleColor || 'Ağ'}) ·{' '}
                    <span className="font-mono font-bold">{ord.courierVehiclePlate || '99-WL-206'}</span>
                  </p>
                  <p className="text-[10.5px] text-sky-700 dark:text-sky-300 font-bold flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>Ünvanınıza məsafə: ~{distKm} km</span>
                  </p>
                </div>
              </div>

              <div className="p-2 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-[11px]">
                <p className="font-bold text-slate-900 dark:text-white">{ord.storeName}</p>
                <p className="text-slate-600 dark:text-slate-300">{ord.itemsSummary}</p>
              </div>

              {ord.messages.length > 0 && (
                <div className="p-2 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-1 max-h-28 overflow-y-auto">
                  {ord.messages.map((m, idx) => (
                    <p key={idx} className="text-[10.5px] text-slate-700 dark:text-slate-300">
                      <strong className="uppercase">[{m.sender}]</strong> {m.text}{' '}
                      <span className="text-slate-400">{m.time}</span>
                    </p>
                  ))}
                </div>
              )}

              {(telHref || waHref) && (
                <div className="grid grid-cols-2 gap-1.5">
                  {telHref && (
                    <a
                      href={telHref}
                      className="min-h-9 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>Zəng Et</span>
                    </a>
                  )}
                  {waHref && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              )}

              <form onSubmit={(e) => handleSubmit(e, ord.id)} className="flex gap-1.5">
                <input
                  type="text"
                  maxLength={180}
                  value={draftsByOrderId[ord.id] ?? ''}
                  onChange={(e) =>
                    setDraftsByOrderId((prev) => ({ ...prev, [ord.id]: e.target.value }))
                  }
                  placeholder="Kuryerə mesaj yazın..."
                  className="flex-1 min-h-9 px-2.5 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
                <button
                  type="submit"
                  aria-label={t('common.send')}
                  className="min-h-9 px-3 rounded-lg bg-slate-900 dark:bg-teal-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                </button>
              </form>

              {(() => {
                const canConfirm = ord.status === 'courier_delivered' || ord.deliveryMethod === 'pickup';
                return (
                  <div className="space-y-1">
                    {!canConfirm && (
                      <p className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                        Kuryerin “Təhvil verdim” təsdiqi gözlənilir
                      </p>
                    )}
                    <button
                      type="button"
                      data-testid={`cargo-confirm-received-${ord.id}`}
                      disabled={!canConfirm}
                      onClick={() => canConfirm && onConfirmReceived(ord.id)}
                      className={`w-full min-h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 ${
                        canConfirm
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t('map.confirmMaterialReceived')}</span>
                    </button>
                  </div>
                );
              })()}
            </div>
          );
        })}
      </div>
    </ModalSheet>
  );
}
