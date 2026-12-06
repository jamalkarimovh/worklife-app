import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  QrCode,
  Send,
  Truck,
  XCircle,
} from 'lucide-react';
import type { PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { paginateList } from '../../../core/storage.ts';
import type {
  CourierCallout,
  CourierQrSession,
  MaterialOrder,
} from '../../../services/worklifeStore.ts';
import { EmptyState } from '../../../shared/components/EmptyState.tsx';
import { buildSafeWhatsAppHref } from '../../../shared/utils/contactLinks.ts';

type OrderFilter = 'all' | 'pending' | 'dispatched' | 'delivered';

interface MaterialOrdersTabProps {
  activePortal: PortalId;
  isMarketOwner: boolean;
  orders: MaterialOrder[];
  requestedOrders: MaterialOrder[];
  callouts: CourierCallout[];
  standbyCourier: CourierQrSession;
  marketLimitReached: boolean;
  onApproveOrder: (orderId: string) => void;
  onRejectOrder: (orderId: string) => void;
  onDispatchPickup: (orderId: string) => void;
  onDispatchCourierDirect: (orderId: string, courierName: string) => void;
  onOpenQrScanner: (order: MaterialOrder, courierName: string) => void;
  onSendMessage: (orderId: string, recipient: 'worker' | 'courier', text: string) => void;
}

export function MaterialOrdersTab({
  activePortal,
  isMarketOwner,
  orders,
  requestedOrders,
  callouts,
  standbyCourier,
  marketLimitReached,
  onApproveOrder,
  onRejectOrder,
  onDispatchPickup,
  onDispatchCourierDirect,
  onOpenQrScanner,
  onSendMessage,
}: MaterialOrdersTabProps) {
  const { t } = useI18n();
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');
  const [selectedCourierByOrderId, setSelectedCourierByOrderId] = useState<Record<string, string>>(
    {}
  );
  const [openChatTarget, setOpenChatTarget] = useState<{
    orderId: string;
    recipient: 'worker' | 'courier';
  } | null>(null);
  const [chatDrafts, setChatDrafts] = useState<Record<string, string>>({});
  const [pageSize, setPageSize] = useState(15);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'pending') {
      return orders.filter((o) => o.status === 'requested' || o.status === 'employer_approved');
    }
    if (orderFilter === 'dispatched') {
      return orders.filter((o) => o.status === 'dispatched' || o.status === 'courier_delivered');
    }
    if (orderFilter === 'delivered') {
      return orders.filter((o) => o.status === 'delivered');
    }
    return orders;
  }, [orderFilter, orders]);

  const paged = useMemo(() => paginateList(filteredOrders, 1, pageSize), [filteredOrders, pageSize]);

  const handleSendChat = (e: FormEvent, orderId: string, recipient: 'worker' | 'courier') => {
    e.preventDefault();
    const key = `${orderId}:${recipient}`;
    const draft = (chatDrafts[key] ?? '').trim();
    if (!draft) return;
    onSendMessage(orderId, recipient, draft);
    setChatDrafts((prev) => ({ ...prev, [key]: '' }));
  };

  return (
    <div className="space-y-3">
      {isMarketOwner && requestedOrders.length > 0 && (
        <div
          data-testid="market-order-notifications"
          className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-rose-600" />
              <span>Yeni Sifariş Bildirişləri ({requestedOrders.length})</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
              Yeni Bildiriş
            </span>
          </div>
          {requestedOrders.map((ord) => (
            <div
              key={ord.id}
              className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-[11px] flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-extrabold text-slate-900 dark:text-white truncate">
                  {ord.workerName} · Sifariş #{ord.jobNumber}
                </p>
                <p className="text-slate-600 dark:text-slate-400 truncate">
                  {ord.jobAddress || ord.itemsSummary}
                </p>
              </div>
              <span className="font-mono font-extrabold text-teal-700 dark:text-teal-300 shrink-0">
                {ord.totalAmount} ₼
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            {t('mkt.ordersTitle')} ({filteredOrders.length})
          </p>
          {isMarketOwner && (
            <div className="flex items-center gap-1 flex-wrap">
              {(['all', 'pending', 'dispatched', 'delivered'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setOrderFilter(f)}
                  className={`min-h-7 px-2 rounded-lg text-[10px] font-bold cursor-pointer ${
                    orderFilter === f
                      ? 'bg-slate-900 dark:bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {f === 'all'
                    ? 'Hamısı'
                    : f === 'pending'
                      ? 'Gözləyən'
                      : f === 'dispatched'
                        ? 'Yolda'
                        : 'Təhvil'}
                </button>
              ))}
            </div>
          )}
        </div>

        {paged.items.length === 0 ? (
          <EmptyState icon={<Package className="w-5 h-5" />} title={t('mkt.noActiveOrders')} />
        ) : (
          <div className="space-y-2.5">
            {paged.items.map((ord) => {
              const storeCallouts = callouts.filter((c) => c.storeId === ord.storeId);
              const courierOptions = Array.from(
                new Set([
                  ...storeCallouts.map((c) => c.courierName),
                  standbyCourier.courierName,
                ])
              );
              const chosenCourier =
                selectedCourierByOrderId[ord.id] || courierOptions[0] || standbyCourier.courierName;
              const isChatWorkerOpen =
                openChatTarget?.orderId === ord.id && openChatTarget.recipient === 'worker';
              const isChatCourierOpen =
                openChatTarget?.orderId === ord.id && openChatTarget.recipient === 'courier';

              const workerWaHref = buildSafeWhatsAppHref(ord.workerPhone);
              const courierWaHref = ord.courierName
                ? buildSafeWhatsAppHref(ord.courierPhone)
                : null;

              return (
                <div
                  key={ord.id}
                  className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-200 dark:border-amber-800 space-y-2.5 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10.5px] font-extrabold text-amber-700 dark:text-amber-300">
                        Sifariş #{ord.jobNumber} · {ord.storeName}
                      </span>
                      <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                        {ord.itemsSummary}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Usta: {ord.workerName} · Müştəri: {ord.employerName}
                      </p>
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ord.deliveryMethod === 'pickup'
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                              : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                          }`}
                        >
                          {ord.deliveryMethod === 'pickup'
                            ? 'Özüm götürəcəm'
                            : 'Çatdırılma gərəklidir'}
                        </span>
                        {ord.paymentMethod && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-bold">
                            Ödəniş: {ord.paymentMethod.toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-sm font-extrabold text-slate-900 dark:text-white shrink-0">
                      {ord.totalAmount} ₼
                    </span>
                  </div>

                  {ord.jobAddress && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span>Ustanın işlədiyi ünvan: {ord.jobAddress}</span>
                    </p>
                  )}

                  {/* Role-gated Order Lifecycle Actions */}
                  <div className="space-y-1.5">
                    {ord.status === 'requested' && (isMarketOwner || activePortal === 'employer') && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onApproveOrder(ord.id)}
                          className="flex-1 min-h-9 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isMarketOwner ? 'Malı Hazırla' : t('mkt.approveEmployer')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectOrder(ord.id)}
                          className="min-h-9 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{t('mkt.rejectOrder')}</span>
                        </button>
                      </div>
                    )}

                    {isMarketOwner &&
                      (ord.status === 'requested' || ord.status === 'employer_approved') &&
                      (ord.deliveryMethod === 'pickup' ? (
                        <button
                          type="button"
                          disabled={marketLimitReached}
                          onClick={() => onDispatchPickup(ord.id)}
                          className={`w-full min-h-9 rounded-xl text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5 ${
                            marketLimitReached
                              ? 'bg-slate-400 cursor-not-allowed'
                              : 'bg-teal-600 hover:bg-teal-700 cursor-pointer'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Hazırla və Ustaya Göndər</span>
                        </button>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label="Kuryer seçin"
                              value={chosenCourier}
                              onChange={(e) =>
                                setSelectedCourierByOrderId((prev) => ({
                                  ...prev,
                                  [ord.id]: e.target.value,
                                }))
                              }
                              className="flex-1 min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-900 dark:text-white outline-none"
                            >
                              {courierOptions.map((cName) => (
                                <option key={cName} value={cName}>
                                  Kuryer: {cName}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={marketLimitReached}
                              onClick={() => onOpenQrScanner(ord, chosenCourier)}
                              className={`min-h-9 px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${
                                marketLimitReached
                                  ? 'bg-slate-400 text-white cursor-not-allowed'
                                  : 'bg-amber-500 hover:bg-amber-600 text-slate-950 cursor-pointer'
                              }`}
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>QR</span>
                            </button>
                          </div>
                          <button
                            type="button"
                            disabled={marketLimitReached}
                            onClick={() => onDispatchCourierDirect(ord.id, chosenCourier)}
                            className={`w-full min-h-9 rounded-xl text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5 ${
                              marketLimitReached
                                ? 'bg-slate-400 cursor-not-allowed'
                                : 'bg-sky-600 hover:bg-sky-700 cursor-pointer'
                            }`}
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Malı Təhvil Ver · Yola Sal və Konumu Göndər</span>
                          </button>
                        </div>
                      ))}

                    {ord.status === 'dispatched' && (
                      <div className="w-full min-h-9 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex items-center justify-center gap-1.5">
                        <Truck className="w-3.5 h-3.5" />
                        <span>
                          {ord.deliveryMethod === 'pickup'
                            ? 'Mal hazırdır — Usta özü götürəcək'
                            : `Kuryer (${ord.courierName || 'Rəşad Kuryer'}) ilə yoldadır`}
                        </span>
                      </div>
                    )}

                    {ord.status === 'courier_delivered' && (
                      <div className="w-full min-h-9 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] font-bold flex items-center justify-center gap-1.5">
                        <Truck className="w-3.5 h-3.5" />
                        <span>Kuryer təhvil verdi — Ustanın təsdiqi gözlənilir</span>
                      </div>
                    )}

                    {ord.status === 'delivered' && (
                      <div className="w-full min-h-9 px-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 text-[11px] font-bold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Usta materialı təhvil aldığını təsdiqlədi</span>
                      </div>
                    )}

                    {ord.status === 'rejected' && (
                      <div className="w-full min-h-9 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-bold flex items-center justify-center gap-1.5">
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Sifariş ləğv edildi{ord.rejectionReason ? `: ${ord.rejectionReason}` : ''}</span>
                      </div>
                    )}
                  </div>

                  {/* In-app Chat + WhatsApp */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="market-msg-worker-btn"
                      onClick={() =>
                        setOpenChatTarget((prev) =>
                          prev?.orderId === ord.id && prev.recipient === 'worker'
                            ? null
                            : { orderId: ord.id, recipient: 'worker' }
                        )
                      }
                      className="min-h-8 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <MessageCircle className="w-3 h-3 text-teal-600" />
                      <span>Ustaya mesaj göndər</span>
                    </button>

                    <button
                      type="button"
                      data-testid="market-msg-courier-btn"
                      onClick={() =>
                        setOpenChatTarget((prev) =>
                          prev?.orderId === ord.id && prev.recipient === 'courier'
                            ? null
                            : { orderId: ord.id, recipient: 'courier' }
                        )
                      }
                      className="min-h-8 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Truck className="w-3 h-3 text-sky-600" />
                      <span>Karqoya mesaj göndər</span>
                    </button>
                  </div>

                  {(workerWaHref || courierWaHref) && (
                    <div className="flex items-center gap-1.5">
                      {workerWaHref && (
                        <a
                          href={workerWaHref}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 min-h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold flex items-center justify-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Usta WhatsApp</span>
                        </a>
                      )}
                      {courierWaHref && (
                        <a
                          href={courierWaHref}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 min-h-7 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-[10px] font-bold flex items-center justify-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Karqo WhatsApp</span>
                        </a>
                      )}
                    </div>
                  )}

                  {(isChatWorkerOpen || isChatCourierOpen) && (
                    <form
                      onSubmit={(e) =>
                        handleSendChat(e, ord.id, isChatCourierOpen ? 'courier' : 'worker')
                      }
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2"
                    >
                      <p className="text-[10.5px] font-extrabold text-slate-700 dark:text-slate-200">
                        {isChatCourierOpen ? 'Karqoya mesaj:' : 'Ustaya mesaj:'}
                      </p>
                      <div className="max-h-24 overflow-y-auto space-y-1">
                        {ord.messages.length === 0 ? (
                          <p className="text-[10.5px] text-slate-400">Hələlik mesaj yoxdur.</p>
                        ) : (
                          ord.messages.map((m, idx) => (
                            <p
                              key={idx}
                              className="text-[10.5px] text-slate-600 dark:text-slate-300"
                            >
                              <span className="font-bold">[{m.sender}]</span> {m.text}{' '}
                              <span className="text-slate-400">{m.time}</span>
                            </p>
                          ))
                        )}
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          maxLength={180}
                          value={
                            chatDrafts[`${ord.id}:${isChatCourierOpen ? 'courier' : 'worker'}`] ??
                            ''
                          }
                          onChange={(e) => {
                            const key = `${ord.id}:${isChatCourierOpen ? 'courier' : 'worker'}`;
                            setChatDrafts((prev) => ({ ...prev, [key]: e.target.value }));
                          }}
                          placeholder="Mesajınızı yazın..."
                          className="flex-1 min-h-9 px-2.5 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                        />
                        <button
                          type="submit"
                          className="min-h-9 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>{t('common.send')}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}

            {paged.hasNext && (
              <button
                type="button"
                onClick={() => setPageSize((s) => s + 15)}
                className="w-full min-h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Daha çox sifariş göstər ({filteredOrders.length - paged.items.length})
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
