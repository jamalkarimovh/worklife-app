import { CheckCircle2, ReceiptText, Send } from 'lucide-react';
import { useState } from 'react';
import type { PortalId } from '../../core/countryConfig.ts';
import { useAuth } from '../../modules/auth/AuthContext.tsx';
import {
  getUnifiedChatThreads,
  loadJobs,
  loadMarketOrders,
  sendThreadMessage,
  sendUnifiedChatMessage,
  type ChatSenderRole,
  type ShareReceiptPayload,
} from '../../services/worklifeStore.ts';
import { serializeReceiptMessage } from '../utils/receiptFormat.ts';
import { ModalSheet } from './ModalSheet.tsx';

interface ShareReceiptModalProps {
  receipt: ShareReceiptPayload;
  onSent?: (msg: string) => void;
  onClose: () => void;
}

export function ShareReceiptModal({
  receipt,
  onSent,
  onClose,
}: ShareReceiptModalProps) {
  const { account } = useAuth();
  const activePortal = (account?.activePortal as PortalId) || 'market';
  const senderUid = account?.uid ?? `wl_${activePortal}`;
  const senderName = account?.displayName ?? 'WorkLife İstifadəçi';
  const senderRole: ChatSenderRole =
    activePortal === 'delivery'
      ? 'delivery'
      : activePortal === 'market'
        ? 'market'
        : activePortal === 'employer'
          ? 'employer'
          : 'worker';

  const threads = getUnifiedChatThreads({
    activePortal,
    userUid: senderUid,
    jobs: loadJobs(),
    marketOrders: loadMarketOrders(),
  });

  const [selectedThreadId, setSelectedThreadId] = useState<string>(threads[0]?.id ?? 'direct_broadcast');

  const handleSendReceipt = () => {
    const serialized = serializeReceiptMessage(receipt);
    const chosenThread = threads.find((th) => th.id === selectedThreadId) ?? threads[0];

    if (chosenThread) {
      sendUnifiedChatMessage({
        thread: chosenThread,
        senderId: senderUid,
        senderName,
        senderRole,
        text: serialized,
      });
      onSent?.(`Qəbz göndərildi: ${chosenThread.title}`);
    } else {
      sendThreadMessage({
        threadId: `receipt_share_${receipt.id}`,
        senderId: senderUid,
        senderName,
        senderRole,
        text: serialized,
      });
      onSent?.('Qəbz paylaşıldı və çat tarixçəsinə yazıldı');
    }
    onClose();
  };

  return (
    <ModalSheet
      title="Qəbz / Çek Göndər"
      icon={<ReceiptText className="w-4 h-4 text-teal-600" />}
      headerClassName="bg-teal-50/70 dark:bg-teal-950/30"
      panelClassName="border-teal-300 dark:border-teal-700"
      onClose={onClose}
      footer={
        <button
          type="button"
          data-testid="confirm-send-receipt-btn"
          onClick={handleSendReceipt}
          className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Qəbzi Çat ilə Göndər</span>
        </button>
      }
    >
      <div data-testid="share-receipt-modal" className="space-y-3 text-xs">
        {/* Stylized Check/Receipt Preview */}
        <div className="p-3 rounded-2xl bg-amber-50/60 dark:bg-slate-900 border-2 border-dashed border-amber-400/80 dark:border-amber-700 space-y-2 font-mono">
          <div className="flex items-center justify-between border-b border-dashed border-amber-300 dark:border-slate-700 pb-1.5">
            <span className="font-black text-[11px] uppercase tracking-wider text-slate-900 dark:text-white">
              🧾 {receipt.title}
            </span>
            <span className="text-[10px] text-slate-500">
              {receipt.timestampIso.slice(0, 16).replace('T', ' ')}
            </span>
          </div>
          <p className="text-[11px] font-bold text-teal-700 dark:text-teal-300">{receipt.subtitle}</p>
          <div className="space-y-1 pt-1">
            {receipt.lines.map((line, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-2 text-[11px] border-b border-slate-200/60 dark:border-slate-800 pb-0.5"
              >
                <span className="text-slate-500 dark:text-slate-400">{line.label}</span>
                <span className="font-bold text-slate-900 dark:text-white text-right">
                  {line.value}
                </span>
              </div>
            ))}
          </div>
          {receipt.footerNote && (
            <p className="text-[10px] text-slate-500 dark:text-slate-400 pt-1 italic">
              {receipt.footerNote}
            </p>
          )}
        </div>

        {/* Recipient / Connected Thread Selector */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
            Qəbul edən tərəf / Aktiv Sifariş:
          </p>
          {threads.length === 0 ? (
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span>Ümumi sifariş qəbz kanalına göndəriləcək</span>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {threads.map((th) => {
                const chosen = selectedThreadId === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setSelectedThreadId(th.id)}
                    className={`w-full text-left p-2 rounded-xl border text-[11px] cursor-pointer ${
                      chosen
                        ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-500 text-teal-900 dark:text-teal-200 font-bold'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <p className="truncate">{th.title}</p>
                    <p className="text-[10px] opacity-80 truncate">{th.participantsLabel}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ModalSheet>
  );
}
