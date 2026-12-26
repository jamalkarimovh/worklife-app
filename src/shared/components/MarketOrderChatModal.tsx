import { useEffect, useState, type FormEvent } from 'react';
import { MessageSquare, Send, Store } from 'lucide-react';
import { useI18n } from '../../core/locales/i18n.tsx';
import {
  loadMarketOrders,
  sendMaterialOrderMessage,
  subscribeWorkLifeState,
  type MaterialOrder,
} from '../../services/worklifeStore.ts';
import { ModalSheet } from './ModalSheet.tsx';

interface MarketOrderChatModalProps {
  order: MaterialOrder;
  senderRole: 'worker' | 'market';
  onOrdersUpdated?: (next: MaterialOrder[]) => void;
  onClose: () => void;
}

export function MarketOrderChatModal({
  order,
  senderRole,
  onOrdersUpdated,
  onClose,
}: MarketOrderChatModalProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState('');
  const [liveOrders, setLiveOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setLiveOrders(loadMarketOrders());
    });
  }, []);

  const currentOrder = liveOrders.find((o) => o.id === order.id) ?? order;

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    const next = sendMaterialOrderMessage(currentOrder.id, senderRole, trimmed);
    setLiveOrders(next);
    onOrdersUpdated?.(next);
    setDraft('');
  };

  return (
    <ModalSheet
      title={`Marketlə Chat · ${currentOrder.storeName}`}
      icon={<Store className="w-4 h-4 text-amber-600" />}
      headerClassName="bg-amber-50/80 dark:bg-amber-950/30"
      panelClassName="border-amber-300 dark:border-amber-700"
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <div data-testid={`market-chat-modal-${currentOrder.id}`} className="space-y-3">
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] space-y-0.5">
          <p className="font-extrabold text-slate-900 dark:text-white">
            #{currentOrder.jobNumber} · {currentOrder.storeName}
          </p>
          <p className="text-slate-600 dark:text-slate-300">
            Usta: {currentOrder.workerName}
            {currentOrder.jobAddress ? ` · ${currentOrder.jobAddress}` : ''}
          </p>
        </div>

        <div
          data-testid="market-chat-messages-list"
          className="min-h-36 max-h-60 overflow-y-auto p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2"
        >
          {currentOrder.messages.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400 flex flex-col items-center gap-1.5">
              <MessageSquare className="w-5 h-5 text-amber-500" />
              <span>Marketlə birbaşa yazışmaya başlayın.</span>
            </div>
          ) : (
            currentOrder.messages.map((msg, idx) => {
              const isMine = msg.sender === senderRole;
              return (
                <div
                  key={`${msg.time}-${idx}`}
                  className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs space-y-0.5 ${
                      isMine
                        ? 'bg-teal-600 text-white rounded-br-sm'
                        : 'bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-bl-sm'
                    }`}
                  >
                    <p className="text-[9.5px] font-extrabold uppercase opacity-80">
                      {msg.sender === 'market' ? currentOrder.storeName : currentOrder.workerName}
                    </p>
                    <p className="leading-snug">{msg.text}</p>
                    <p className="text-[9px] opacity-70 text-right">{msg.time}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2">
          <input
            type="text"
            data-testid="market-chat-input"
            maxLength={300}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Mesajınızı və ya material siyahısını yazın..."
            className="flex-1 min-h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
          />
          <button
            type="submit"
            data-testid="market-chat-send-btn"
            className="min-h-10 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Yaz</span>
          </button>
        </form>
      </div>
    </ModalSheet>
  );
}
