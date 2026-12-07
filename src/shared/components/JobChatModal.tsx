import { useEffect, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useI18n } from '../../core/locales/i18n.tsx';
import {
  loadThreadMessages,
  sendThreadMessage,
  subscribeWorkLifeState,
  type ChatSenderRole,
  type JobChatMessage,
} from '../../services/worklifeStore.ts';
import { parseReceiptMessage } from '../utils/receiptFormat.ts';
import { ModalSheet } from './ModalSheet.tsx';

interface JobChatModalProps {
  threadId: string;
  title: string;
  senderId: string;
  senderName: string;
  senderRole: ChatSenderRole;
  onClose: () => void;
}

export function JobChatModal({
  threadId,
  title,
  senderId,
  senderName,
  senderRole,
  onClose,
}: JobChatModalProps) {
  const { t } = useI18n();
  const [messages, setMessages] = useState<JobChatMessage[]>(() => loadThreadMessages(threadId));
  const [draft, setDraft] = useState('');

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setMessages(loadThreadMessages(threadId));
    });
  }, [threadId]);

  const handleSend = () => {
    if (!draft.trim()) return;
    const res = sendThreadMessage({
      threadId,
      senderId,
      senderName,
      senderRole,
      text: draft,
    });
    if (res.ok) {
      setMessages(res.messages);
      setDraft('');
    }
  };

  return (
    <ModalSheet
      title={`${t('chat.modalTitle')} · ${title}`}
      icon={<MessageSquare className="w-4 h-4 text-teal-600" />}
      headerClassName="bg-teal-50/70 dark:bg-teal-950/30"
      panelClassName="border-teal-300 dark:border-teal-700"
      closeLabel={t('common.close')}
      onClose={onClose}
      footer={
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-1.5"
        >
          <input
            type="text"
            value={draft}
            maxLength={500}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('chat.placeholder')}
            aria-label={t('chat.placeholder')}
            className="flex-1 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
          />
          <button
            type="submit"
            data-testid="job-chat-send-btn"
            className="min-h-10 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{t('common.send')}</span>
          </button>
        </form>
      }
    >
      <div className="space-y-2 min-h-[160px] max-h-[280px] overflow-y-auto">
        {messages.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
            {t('chat.empty')}
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === senderId;
            const parsedReceipt = parseReceiptMessage(m.text);
            return parsedReceipt ? (
              <div
                key={m.id}
                data-testid="chat-receipt-card"
                className="p-2.5 rounded-xl bg-amber-50/90 dark:bg-slate-900 border-2 border-dashed border-amber-400 dark:border-amber-700 text-xs font-mono space-y-1 text-slate-900 dark:text-white"
              >
                <div className="flex items-center justify-between gap-2 text-[9.5px] text-amber-800 dark:text-amber-300 font-bold">
                  <span>🧾 {parsedReceipt.title}</span>
                  <span>{m.createdAtIso.slice(11, 16)}</span>
                </div>
                <p className="text-[10.5px] font-bold text-teal-700 dark:text-teal-300">
                  {parsedReceipt.subtitle}
                </p>
                <div className="space-y-0.5 pt-0.5 border-t border-dashed border-amber-300 dark:border-slate-700">
                  {parsedReceipt.entries.map((ent, idx) => (
                    <div key={idx} className="flex justify-between gap-2 text-[10px]">
                      <span className="text-slate-500">{ent.label}:</span>
                      <span className="font-bold text-right">{ent.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div
                key={m.id}
                className={`p-2.5 rounded-xl text-xs space-y-0.5 ${
                  mine
                    ? 'bg-teal-600 text-white ml-6'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 mr-6'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] opacity-80">
                  <span className="font-bold">
                    {m.senderName} ({m.senderRole})
                  </span>
                  <span>{m.createdAtIso.slice(11, 16)}</span>
                </div>
                <p className="font-medium break-words">{m.text}</p>
              </div>
            );
          })
        )}
      </div>
    </ModalSheet>
  );
}
