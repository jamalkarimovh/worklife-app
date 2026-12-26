import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, MessageSquare, Pencil, Send, Trash2 } from 'lucide-react';
import { useI18n } from '../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../core/security.ts';
import {
  deleteJobChatMessage,
  editJobChatMessage,
  loadThreadMessages,
  sendThreadMessage,
  subscribeWorkLifeState,
  type ChatSenderRole,
  type JobChatMessage,
} from '../../services/worklifeStore.ts';
import { processUploadedImage } from '../utils/imageUpload.ts';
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
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setMessages(loadThreadMessages(threadId));
    });
  }, [threadId]);

  const handleSend = (imageDataUrl?: string) => {
    if (!draft.trim() && !imageDataUrl) return;
    const res = sendThreadMessage({
      threadId,
      senderId,
      senderName,
      senderRole,
      text: draft,
      imageDataUrl,
    });
    if (res.ok) {
      setMessages(res.messages);
      setDraft('');
    }
  };

  const handleAttachPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await processUploadedImage(file, { maxDimension: 960, quality: 0.78 });
    if (res.ok && res.dataUrl) {
      handleSend(res.dataUrl);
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
        <>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            data-testid="job-chat-photo-input"
            onChange={(e) => void handleAttachPhoto(e)}
            className="hidden"
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex gap-1.5"
          >
            <button
              type="button"
              data-testid="job-chat-photo-btn"
              aria-label="Şəkil əlavə et"
              onClick={() => photoInputRef.current?.click()}
              className="min-w-9 min-h-10 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={draft}
              maxLength={500}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t('chat.placeholder')}
              aria-label={t('chat.placeholder')}
              className="flex-1 min-w-0 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
            />
            <button
              type="submit"
              data-testid="job-chat-send-btn"
              className="min-h-10 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{t('common.send')}</span>
            </button>
          </form>
        </>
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
            const isEditingThis = editingMsgId === m.id;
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
                className={`p-2.5 rounded-xl text-xs space-y-1 ${
                  mine
                    ? 'bg-teal-600 text-white ml-6'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 mr-6'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] opacity-80">
                  <span className="font-bold">
                    {m.senderName} ({m.senderRole})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span>{m.createdAtIso.slice(11, 16)}</span>
                    {mine && !m.deleted && !isEditingThis && (
                      <>
                        <button
                          type="button"
                          aria-label="Mesajı redaktə et"
                          onClick={() => {
                            setEditingMsgId(m.id);
                            setEditingText(m.text);
                          }}
                          className="p-0.5 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          aria-label="Mesajı sil"
                          onClick={() => setMessages(deleteJobChatMessage(threadId, m.id, senderId))}
                          className="p-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </span>
                </div>
                {m.imageDataUrl && isSafeImageUrl(m.imageDataUrl) && !m.deleted && (
                  <img
                    src={m.imageDataUrl}
                    alt="Çat şəkli"
                    className="max-h-36 rounded-lg object-cover border border-white/20"
                  />
                )}
                {isEditingThis ? (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="w-full min-h-8 px-2 rounded-lg bg-white text-slate-900 text-xs outline-none"
                    />
                    <div className="flex gap-1 justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setMessages(editJobChatMessage(threadId, m.id, senderId, editingText));
                          setEditingMsgId(null);
                        }}
                        className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Yadda saxla
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMsgId(null)}
                        className="px-2 py-0.5 rounded bg-white/20 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Ləğv et
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className={`font-medium break-words ${m.deleted ? 'italic opacity-75' : ''}`}>
                    {m.text}
                    {m.editedAtIso && !m.deleted && (
                      <span className="text-[9.5px] opacity-75 ml-1">(redaktə edildi)</span>
                    )}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </ModalSheet>
  );
}
