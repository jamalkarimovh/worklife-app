import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  MessageSquare,
  Package,
  Plus,
  Send,
  Store,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import {
  loadMarketOrders,
  rejectMaterialOrder,
  sendMaterialOrderMessage,
  subscribeWorkLifeState,
  updateMaterialOrderDetails,
  type MaterialDeliveryMethod,
  type MaterialOrder,
} from '../../../services/worklifeStore.ts';

interface WorkerMarketPrivateOrderPanelProps {
  order: MaterialOrder;
  storeName: string;
  storeAddress?: string;
  onOrdersUpdated: (next: MaterialOrder[]) => void;
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

export function WorkerMarketPrivateOrderPanel({
  order,
  storeName,
  storeAddress,
  onOrdersUpdated,
  onBack,
  onShowToast,
}: WorkerMarketPrivateOrderPanelProps) {
  const [liveOrders, setLiveOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());
  const [itemDraft, setItemDraft] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [blinkDeliveryChoice, setBlinkDeliveryChoice] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const blinkTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (blinkTimerRef.current !== null) {
        window.clearTimeout(blinkTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setLiveOrders(loadMarketOrders());
    });
  }, []);

  const currentOrder = liveOrders.find((o) => o.id === order.id) ?? order;
  const itemsList = Array.isArray(currentOrder.itemsList) ? currentOrder.itemsList : [];

  const handleAddItem = (e: FormEvent) => {
    e.preventDefault();
    const text = itemDraft.trim();
    if (!text) return;
    const nextList = [...itemsList, text];
    updateMaterialOrderDetails(currentOrder.id, {
      itemsList: nextList,
      itemsSummary: nextList.join(', '),
    });
    const next = sendMaterialOrderMessage(currentOrder.id, 'worker', `[Mal Siyahısı] + ${text}`);
    setLiveOrders(next);
    onOrdersUpdated(next);
    setItemDraft('');
    onShowToast('Mal siyahıya əlavə edildi və marketə göndərildi');
  };

  const handleRemoveItem = (idx: number) => {
    const nextList = itemsList.filter((_, i) => i !== idx);
    const next = updateMaterialOrderDetails(currentOrder.id, {
      itemsList: nextList,
      itemsSummary:
        nextList.length > 0
          ? nextList.join(', ')
          : 'Usta ilə ilkin əlaqə — material siyahısı hazırlanır',
    });
    setLiveOrders(next);
    onOrdersUpdated(next);
  };

  const handleSelectDelivery = (method: MaterialDeliveryMethod) => {
    setBlinkDeliveryChoice(false);
    if (blinkTimerRef.current !== null) {
      window.clearTimeout(blinkTimerRef.current);
      blinkTimerRef.current = null;
    }
    updateMaterialOrderDetails(currentOrder.id, {
      deliveryMethod: method,
      deliveryMethodSelectedByWorker: true,
    });
    const next = sendMaterialOrderMessage(
      currentOrder.id,
      'worker',
      method === 'pickup'
        ? '🏪 [Çatdırılma Seçimi] Malı özüm götürəcəm — Kuryer lazım deyil.'
        : '🚚 [Çatdırılma Seçimi] Malı kuryerlə göndərin — Kuryer çağırışı lazımdır!'
    );
    setLiveOrders(next);
    onOrdersUpdated(next);
    onShowToast(
      method === 'pickup'
        ? 'Çatdırılma seçildi: Özüm götürəcəm (Marketə bildirildi)'
        : 'Çatdırılma seçildi: Kuryerlə göndər (Marketə bildiriş göndərildi!)'
    );
  };

  const handleSendChat = (e: FormEvent) => {
    e.preventDefault();
    const text = chatDraft.trim();
    if (!text) return;
    const next = sendMaterialOrderMessage(currentOrder.id, 'worker', text);
    setLiveOrders(next);
    onOrdersUpdated(next);
    setChatDraft('');
  };

  const handleConfirmOrder = () => {
    if (!currentOrder.deliveryMethodSelectedByWorker) {
      setBlinkDeliveryChoice(true);
      if (blinkTimerRef.current !== null) {
        window.clearTimeout(blinkTimerRef.current);
      }
      blinkTimerRef.current = window.setTimeout(() => {
        setBlinkDeliveryChoice(false);
        blinkTimerRef.current = null;
      }, 2600);
      onShowToast(
        "Zəhmət olmasa əvvəlcə 'Özüm götürəcəm' və ya 'Kuryerlə göndər' seçimini edin!"
      );
      return;
    }
    setShowConfirmDialog(true);
  };

  const handleConfirmYes = () => {
    const confirmedAtIso = new Date().toISOString();
    updateMaterialOrderDetails(currentOrder.id, {
      workerOrderConfirmed: true,
      workerOrderConfirmedAtIso: confirmedAtIso,
    });
    const deliveryText =
      currentOrder.deliveryMethod === 'pickup' ? 'Özüm götürəcəm' : 'Kuryerlə göndər';
    const itemsText =
      itemsList.length > 0 ? itemsList.join(', ') : currentOrder.itemsSummary;
    const next = sendMaterialOrderMessage(
      currentOrder.id,
      'worker',
      `Sifariş təsdiqləndi (${deliveryText}): ${itemsText}`
    );
    setLiveOrders(next);
    onOrdersUpdated(next);
    setShowConfirmDialog(false);
    onShowToast(`Sifariş təsdiqləndi — ${deliveryText}`);
  };

  const handleCancelOrder = () => {
    const next = rejectMaterialOrder(currentOrder.id, 'employer', 'Usta sifarişi ləğv etdi.');
    setLiveOrders(next);
    onOrdersUpdated(next);
    onShowToast('Sifariş ləğv edildi');
    onBack();
  };

  return (
    <div
      data-testid={`worker-private-order-panel-${currentOrder.id}`}
      className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border-2 border-emerald-400 dark:border-emerald-700 space-y-3 shadow-sm"
    >
      {/* Top Header with Back button */}
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-emerald-200/70 dark:border-emerald-900">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              data-testid="worker-private-order-back-btn"
              onClick={onBack}
              className="min-h-7 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Geri qayıt</span>
            </button>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-[9.5px] font-extrabold inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Əlaqə təsdiqləndi</span>
            </span>
          </div>
          <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5 pt-1 truncate">
            <Store className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">Özəl Çat və Sifariş · {storeName}</span>
          </p>
          {storeAddress && (
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
              {storeAddress}
            </p>
          )}
        </div>
      </div>

      {/* a) Lazımi malların siyahısı */}
      <div className="space-y-2">
        <p className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <Package className="w-3.5 h-3.5 text-amber-600" />
          <span>Lazımi malların siyahısı ({itemsList.length})</span>
        </p>

        <ul
          data-testid="worker-material-items-list"
          className="space-y-1.5 max-h-36 overflow-y-auto"
        >
          {itemsList.length === 0 ? (
            <li className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400">
              Hələ mal əlavə edilməyib. Aşağıdan lazımi malları siyahıya daxil edin.
            </li>
          ) : (
            itemsList.map((item, idx) => (
              <li
                key={`${item}-${idx}`}
                className="px-2.5 py-1.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-xs"
              >
                <span className="min-w-0 font-bold text-slate-900 dark:text-white truncate">
                  {idx + 1}. {item}
                </span>
                <button
                  type="button"
                  data-testid={`worker-material-item-remove-${idx}`}
                  aria-label="Malı sil"
                  onClick={() => handleRemoveItem(idx)}
                  className="w-6 h-6 rounded-lg bg-white dark:bg-slate-900 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </li>
            ))
          )}
        </ul>

        <form onSubmit={handleAddItem} className="flex gap-1.5">
          <input
            type="text"
            data-testid="worker-material-item-input"
            maxLength={140}
            value={itemDraft}
            onChange={(e) => setItemDraft(e.target.value)}
            placeholder="Məs: 3 ədəd Schneider 25A avtomat..."
            className="flex-1 min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            data-testid="worker-material-item-add-btn"
            className="min-h-9 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Əlavə et</span>
          </button>
        </form>
      </div>

      {/* b) Özəl Çat */}
      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <p className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
          <span>Özəl Çat</span>
        </p>

        <div
          data-testid="worker-private-chat-box"
          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-1.5 max-h-44 overflow-y-auto"
        >
          {currentOrder.messages.length === 0 ? (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center py-3">
              Marketlə birbaşa yazışmaya başlayın.
            </p>
          ) : (
            currentOrder.messages.map((m, idx) => {
              const isMine = m.sender === 'worker';
              return (
                <div
                  key={`${m.time}-${idx}`}
                  className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-2.5 py-1.5 rounded-xl text-[11px] space-y-0.5 ${
                      isMine
                        ? 'bg-teal-600 text-white rounded-br-sm'
                        : 'bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-bl-sm'
                    }`}
                  >
                    <p className="text-[9px] font-extrabold uppercase opacity-80">
                      {m.sender === 'market' ? storeName : m.sender === 'worker' ? 'Siz' : m.sender}
                    </p>
                    <p className="leading-snug">{m.text}</p>
                    <p className="text-[8.5px] opacity-70 text-right">{m.time}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={handleSendChat} className="flex gap-1.5">
          <input
            type="text"
            data-testid="worker-private-chat-input"
            maxLength={300}
            value={chatDraft}
            onChange={(e) => setChatDraft(e.target.value)}
            placeholder="Marketə mesaj yazın..."
            className="flex-1 min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
          />
          <button
            type="submit"
            data-testid="worker-private-chat-send-btn"
            className="min-h-9 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Yaz</span>
          </button>
        </form>
      </div>

      {/* c) Çatdırılma seçimi */}
      <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <p className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100">
          Çatdırılma seçimi
        </p>
        <div
          data-testid="worker-delivery-method-picker"
          className="grid grid-cols-2 gap-2"
        >
          <button
            type="button"
            data-testid="worker-delivery-pickup-btn"
            data-blink={blinkDeliveryChoice ? 'true' : 'false'}
            aria-pressed={currentOrder.deliveryMethod === 'pickup' && Boolean(currentOrder.deliveryMethodSelectedByWorker)}
            onClick={() => handleSelectDelivery('pickup')}
            className={`min-h-10 px-2.5 rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              blinkDeliveryChoice
                ? 'animate-pulse ring-4 ring-amber-400 border-amber-500 bg-amber-50 dark:bg-amber-950/70 text-amber-950 dark:text-amber-100'
                : currentOrder.deliveryMethod === 'pickup' && currentOrder.deliveryMethodSelectedByWorker
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Store className="w-3.5 h-3.5 shrink-0" />
            <span>Özüm götürəcəm</span>
          </button>
          <button
            type="button"
            data-testid="worker-delivery-courier-btn"
            data-blink={blinkDeliveryChoice ? 'true' : 'false'}
            aria-pressed={currentOrder.deliveryMethod === 'delivery' && Boolean(currentOrder.deliveryMethodSelectedByWorker)}
            onClick={() => handleSelectDelivery('delivery')}
            className={`min-h-10 px-2.5 rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              blinkDeliveryChoice
                ? 'animate-pulse ring-4 ring-amber-400 border-amber-500 bg-amber-50 dark:bg-amber-950/70 text-amber-950 dark:text-amber-100'
                : currentOrder.deliveryMethod === 'delivery' && currentOrder.deliveryMethodSelectedByWorker
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Truck className="w-3.5 h-3.5 shrink-0" />
            <span>Kuryerlə göndər</span>
          </button>
        </div>
        {blinkDeliveryChoice && (
          <p
            data-testid="worker-delivery-blink-hint"
            className="text-[10.5px] font-extrabold text-amber-700 dark:text-amber-300 animate-pulse"
          >
            Təsdiqləmək üçün əvvəlcə yuxarıdakı seçimlərdən birini edin!
          </p>
        )}
      </div>

      {/* d) Naviqasiya və əməliyyat düymələri */}
      {showConfirmDialog && (
        <div
          data-testid="worker-confirm-order-dialog"
          className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border-2 border-amber-400 dark:border-amber-600 space-y-2"
        >
          <p className="text-xs font-extrabold text-amber-950 dark:text-amber-100">
            Əminsinizmi? ({currentOrder.deliveryMethod === 'pickup' ? 'Özüm götürəcəm' : 'Kuryerlə göndər'})
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="worker-confirm-yes-btn"
              onClick={handleConfirmYes}
              className="min-h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
            >
              Bəli
            </button>
            <button
              type="button"
              data-testid="worker-confirm-no-btn"
              onClick={() => setShowConfirmDialog(false)}
              className="min-h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-extrabold cursor-pointer"
            >
              Xeyr
            </button>
          </div>
        </div>
      )}

      {currentOrder.workerOrderConfirmed ? (
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div
            data-testid="worker-order-confirmed-badge"
            className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-400 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Mal siyahısı təsdiqləndi — göndərilməyə hazırdır</span>
          </div>
          <button
            type="button"
            data-testid="worker-private-order-back-footer-btn"
            onClick={onBack}
            className="w-full min-h-10 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Geri qayıt</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            data-testid="worker-private-order-back-footer-btn"
            onClick={onBack}
            className="min-h-10 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Geri qayıt</span>
          </button>
          <button
            type="button"
            data-testid="worker-private-order-cancel-btn"
            onClick={handleCancelOrder}
            className="min-h-10 px-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 hover:bg-rose-100 text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Ləğv et</span>
          </button>
          <button
            type="button"
            data-testid="worker-private-order-confirm-btn"
            onClick={handleConfirmOrder}
            className="min-h-10 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Təsdiqlə</span>
          </button>
        </div>
      )}
    </div>
  );
}
