import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, MessageSquare, Pencil, Send, Store, Trash2, Truck, Wrench } from 'lucide-react';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../core/security.ts';
import {
  deleteJobChatMessage,
  editJobChatMessage,
  getUnifiedChatThreads,
  markChatThreadRead,
  sendUnifiedChatMessage,
  type ChatSenderRole,
  type JobListing,
  type MaterialOrder,
} from '../../services/worklifeStore.ts';
import { processUploadedImage } from '../utils/imageUpload.ts';
import { parseReceiptMessage } from '../utils/receiptFormat.ts';
import { ModalSheet } from './ModalSheet.tsx';

interface UnifiedChatHubModalProps {
  activePortal: PortalId;
  userUid: string;
  userName: string;
  jobs: JobListing[];
  marketOrders: MaterialOrder[];
  onClose: () => void;
}

export function UnifiedChatHubModal({
  activePortal,
  userUid,
  userName,
  jobs,
  marketOrders,
  onClose,
}: UnifiedChatHubModalProps) {
  const { t } = useI18n();
  const threads = getUnifiedChatThreads({
    activePortal,
    userUid,
    jobs,
    marketOrders,
  });

  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const activeThread = threads.find((th) => th.id === selectedThreadId) ?? threads[0] ?? null;
  const senderRole: ChatSenderRole =
    activePortal === 'delivery'
      ? 'delivery'
      : activePortal === 'market'
        ? 'market'
        : activePortal === 'employer'
          ? 'employer'
          : activePortal === 'company'
            ? 'company'
            : 'worker';

  const userKey = `${userUid}:${activePortal}`;

  const handleSelectThread = (threadId: string, msgCount: number) => {
    setSelectedThreadId(threadId);
    setEditingMsgId(null);
    markChatThreadRead(userKey, threadId, msgCount);
  };

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim()) return;
    const ok = sendUnifiedChatMessage({
      thread: activeThread,
      senderId: userUid,
      senderName: userName,
      senderRole,
      text: draft,
    });
    if (ok) {
      markChatThreadRead(userKey, activeThread.id, activeThread.messages.length + 1);
      setDraft('');
    }
  };

  const handleAttachPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeThread || activeThread.kind !== 'job') return;
    const res = await processUploadedImage(file, { maxDimension: 960, quality: 0.78 });
    if (res.ok && res.dataUrl) {
      const ok = sendUnifiedChatMessage({
        thread: activeThread,
        senderId: userUid,
        senderName: userName,
        senderRole,
        text: draft,
        imageDataUrl: res.dataUrl,
      });
      if (ok) {
        markChatThreadRead(userKey, activeThread.id, activeThread.messages.length + 1);
        setDraft('');
      }
    }
  };

  return (
    <ModalSheet
      title={t('chat.hubTitle')}
      icon={<MessageSquare className="w-4 h-4 text-teal-600" />}
      headerClassName="bg-teal-50/70 dark:bg-teal-950/30"
      panelClassName="border-teal-300 dark:border-teal-700"
      closeLabel={t('common.close')}
      onClose={onClose}
      footer={
        activeThread ? (
          <>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleAttachPhoto(e)}
              className="hidden"
            />
            <form onSubmit={handleSend} className="flex gap-1.5">
              {activeThread.kind === 'job' && (
                <button
                  type="button"
                  aria-label="Şəkil əlavə et"
                  onClick={() => photoInputRef.current?.click()}
                  className="min-w-9 min-h-10 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Camera className="w-4 h-4" />
                </button>
              )}
              <input
                type="text"
                data-testid="unified-chat-input"
                value={draft}
                maxLength={400}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t('chat.placeholder')}
                className="flex-1 min-w-0 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
              />
              <button
                type="submit"
                data-testid="unified-chat-send-btn"
                aria-label={t('common.send')}
                className="min-h-10 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </>
        ) : undefined
      }
    >
      {threads.length === 0 ? (
        <div className="py-8 text-center space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
          <MessageSquare className="w-6 h-6 text-slate-400 mx-auto" />
          <p className="font-bold text-slate-700 dark:text-slate-200">{t('chat.noThreads')}</p>
          <p className="text-[11px]">{t('chat.empty')}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Thread Selector Strip */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {threads.map((th) => {
              const selected = activeThread?.id === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => handleSelectThread(th.id, th.messages.length)}
                  className={`min-h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {th.kind === 'order' ? (
                    <Store className="w-3 h-3 shrink-0" />
                  ) : (
                    <Wrench className="w-3 h-3 shrink-0" />
                  )}
                  <span className="max-w-[130px] truncate">{th.title}</span>
                  {th.unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9.5px] font-extrabold">
                      {th.unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeThread && (
            <div className="space-y-2">
              <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10.5px]">
                <p className="font-extrabold text-slate-900 dark:text-white truncate">
                  {activeThread.participantsLabel}
                </p>
                <p className="text-slate-500 dark:text-slate-400 truncate flex items-center gap-1 mt-0.5">
                  <Truck className="w-3 h-3 text-sky-500 shrink-0" />
                  <span>{activeThread.subtitle}</span>
                </p>
              </div>

              <div
                data-testid="unified-chat-messages"
                className="space-y-1.5 max-h-[210px] overflow-y-auto pr-0.5"
              >
                {activeThread.messages.length === 0 ? (
                  <p className="text-[11px] text-slate-400 text-center py-6">{t('chat.empty')}</p>
                ) : (
                  activeThread.messages.map((m) => {
                    const isMine = m.senderRole === senderRole;
                    const parsedReceipt = parseReceiptMessage(m.text);
                    return parsedReceipt ? (
                      <div
                        key={m.id}
                        data-testid="chat-receipt-card"
                        className="p-2.5 rounded-xl bg-amber-50/90 dark:bg-slate-900 border-2 border-dashed border-amber-400 dark:border-amber-700 text-xs font-mono space-y-1 text-slate-900 dark:text-white"
                      >
                        <div className="flex items-center justify-between gap-2 text-[9.5px] text-amber-800 dark:text-amber-300 font-bold">
                          <span>🧾 {parsedReceipt.title}</span>
                          <span>
                            {m.senderName} · {m.time}
                          </span>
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
                        className={`p-2 rounded-xl text-xs space-y-1 ${
                          isMine
                            ? 'bg-teal-600 text-white ml-6'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 mr-6'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[9.5px] opacity-80">
                          <span className="font-extrabold uppercase">
                            [{m.senderRole}] {m.senderName}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span>{m.time}</span>
                            {activeThread.kind === 'job' &&
                              m.senderId === userUid &&
                              !m.deleted &&
                              editingMsgId !== m.id && (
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
                                    onClick={() =>
                                      deleteJobChatMessage(activeThread.id, m.id, userUid)
                                    }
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
                            className="max-h-32 rounded-lg object-cover border border-white/20"
                          />
                        )}
                        {editingMsgId === m.id ? (
                          <div className="space-y-1">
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
                                  editJobChatMessage(activeThread.id, m.id, userUid, editingText);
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
                          <p
                            className={`font-medium break-words ${m.deleted ? 'italic opacity-75' : ''}`}
                          >
                            {m.text}
                            {m.editedAtIso && !m.deleted && (
                              <span className="text-[9.5px] opacity-75 ml-1">
                                (redaktə edildi)
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </ModalSheet>
  );
}
