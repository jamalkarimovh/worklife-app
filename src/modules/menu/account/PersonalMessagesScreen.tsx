import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Camera,
  Check,
  CheckCheck,
  MessageSquare,
  Mic,
  Pencil,
  Plus,
  Search,
  Send,
  Square,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../../core/security.ts';
import {
  deletePersonalDirectMessage,
  editPersonalDirectMessage,
  loadPersonalMessageThreadsForUser,
  markPersonalThreadRead,
  searchWorkLifeUsers,
  sendPersonalDirectMessage,
  subscribeWorkLifeState,
  type PersonalDirectThread,
  type WorkLifeUserSearchResult,
} from '../../../services/worklifeStore.ts';
import { processUploadedImage } from '../../../shared/utils/imageUpload.ts';
import { useAuth } from '../../auth/AuthModule.tsx';

interface PersonalMessagesScreenProps {
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

export function PersonalMessagesScreen({ onBack, onShowToast }: PersonalMessagesScreenProps) {
  const { t } = useI18n();
  const { account } = useAuth();
  const currentUid = account?.uid ?? '';
  const [threads, setThreads] = useState<PersonalDirectThread[]>(() =>
    loadPersonalMessageThreadsForUser(currentUid)
  );
  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    () => loadPersonalMessageThreadsForUser(currentUid)[0]?.id ?? ''
  );
  const [draftText, setDraftText] = useState('');
  const [newPeerName, setNewPeerName] = useState('');
  const [pickedPeer, setPickedPeer] = useState<WorkLifeUserSearchResult | null>(null);
  const [showNewComposer, setShowNewComposer] = useState(false);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const recordIntervalRef = useRef<number | null>(null);
  const recordSecRef = useRef(0);

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setThreads(loadPersonalMessageThreadsForUser(currentUid));
    });
  }, [currentUid]);

  useEffect(() => {
    return () => {
      if (recordIntervalRef.current) window.clearInterval(recordIntervalRef.current);
      mediaStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const activeThread =
    threads.find((th) => th.id === selectedThreadId) ?? threads[0] ?? null;

  const activeThreadId = activeThread?.id ?? null;
  const activeThreadMsgCount = activeThread?.messages.length ?? 0;

  useEffect(() => {
    if (activeThreadId && account?.uid && !showNewComposer) {
      markPersonalThreadRead(activeThreadId, account.uid);
    }
  }, [activeThreadId, activeThreadMsgCount, account?.uid, showNewComposer]);

  const userMatches = useMemo(() => {
    if (!showNewComposer) return [];
    return searchWorkLifeUsers(newPeerName, account?.uid);
  }, [showNewComposer, newPeerName, account?.uid]);

  const resolveTargetThreadId = (): {
    threadId: string;
    peerIdIfNew?: string;
    peerNameIfNew?: string;
    peerRoleIfNew?: string;
  } => {
    if (showNewComposer || !activeThread) {
      if (pickedPeer) {
        const existing = threads.find((th) => th.peerId === pickedPeer.uid);
        if (existing) {
          return { threadId: existing.id };
        }
        return {
          threadId: `dm_user_${pickedPeer.uid}`,
          peerIdIfNew: pickedPeer.uid,
          peerNameIfNew: pickedPeer.displayName,
          peerRoleIfNew: pickedPeer.userIdCode
            ? `${pickedPeer.roleLabel} · ID ${pickedPeer.userIdCode}`
            : pickedPeer.roleLabel,
        };
      }
      const typedName = newPeerName.trim();
      return {
        threadId: `dm_${Date.now()}`,
        peerNameIfNew: typedName || 'WorkLife İstifadəçi',
        peerRoleIfNew: t('dm.directRole'),
      };
    }
    return { threadId: activeThread.id };
  };

  const dispatchMessage = (media?: {
    imageDataUrl?: string;
    audioDataUrl?: string;
    audioDurationSec?: number;
  }) => {
    if (!account) return;
    if (!draftText.trim() && !media?.imageDataUrl && !media?.audioDataUrl) return;
    const target = resolveTargetThreadId();
    const next = sendPersonalDirectMessage({
      threadId: target.threadId,
      senderUid: account.uid,
      senderName: account.displayName,
      text: draftText,
      peerIdIfNew: target.peerIdIfNew,
      peerNameIfNew: target.peerNameIfNew,
      peerRoleIfNew: target.peerRoleIfNew,
      imageDataUrl: media?.imageDataUrl,
      audioDataUrl: media?.audioDataUrl,
      audioDurationSec: media?.audioDurationSec,
    });
    setThreads(next);
    setSelectedThreadId(target.threadId);
    setNewPeerName('');
    setPickedPeer(null);
    setShowNewComposer(false);
    setDraftText('');
    onShowToast(t('dm.sentToast'));
  };

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    dispatchMessage();
  };

  const handleAttachPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await processUploadedImage(file, { maxDimension: 960, quality: 0.78 });
    if (!res.ok || !res.dataUrl) {
      onShowToast(res.error || 'Şəkil yüklənə bilmədi.');
      return;
    }
    dispatchMessage({ imageDataUrl: res.dataUrl });
  };

  const handleToggleVoice = async () => {
    if (isRecordingVoice) {
      setIsRecordingVoice(false);
      if (recordIntervalRef.current) {
        window.clearInterval(recordIntervalRef.current);
        recordIntervalRef.current = null;
      }
      const duration = Math.max(1, recordSecRef.current);
      recordSecRef.current = 0;
      setRecordSeconds(0);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      } else {
        dispatchMessage({
          audioDataUrl: 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=',
          audioDurationSec: duration,
        });
      }
      return;
    }

    if (
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== 'undefined'
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        chunksRef.current = [];
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          stream.getTracks().forEach((tr) => tr.stop());
          mediaStreamRef.current = null;
          mediaRecorderRef.current = null;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string' && reader.result.startsWith('data:audio/')) {
              dispatchMessage({
                audioDataUrl: reader.result,
                audioDurationSec: Math.max(1, recordSecRef.current || 1),
              });
            }
          };
          reader.readAsDataURL(blob);
        };
        recorder.start();
      } catch {
        onShowToast('Mikrofon icazəsi verilmədi. Zəhmət olmasa cihaz icazəsini aktiv edin.');
        return;
      }
    }

    setIsRecordingVoice(true);
    recordSecRef.current = 1;
    setRecordSeconds(1);
    recordIntervalRef.current = window.setInterval(() => {
      recordSecRef.current += 1;
      setRecordSeconds(recordSecRef.current);
    }, 1000);
  };

  return (
    <div data-testid="personal-messages-screen" className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          {t('acc.backToHub')}
        </button>
        <button
          type="button"
          data-testid="new-personal-chat-btn"
          onClick={() => {
            setShowNewComposer((v) => !v);
            setPickedPeer(null);
          }}
          className="min-h-8 px-2.5 rounded-lg bg-teal-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t('dm.newMsgBtn')}</span>
        </button>
      </div>

      <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-teal-600" />
        <span>{t('acc.personalMessages')}</span>
      </h1>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {threads.map((th) => (
          <button
            key={th.id}
            type="button"
            data-testid={`personal-thread-${th.id}`}
            onClick={() => {
              setSelectedThreadId(th.id);
              setShowNewComposer(false);
              setEditingMsgId(null);
            }}
            className={`px-3 py-2 rounded-xl border text-left shrink-0 cursor-pointer transition-colors ${
              !showNewComposer && activeThread?.id === th.id
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-white dark:bg-[#1E293B] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <p className="text-[11px] font-extrabold truncate max-w-36">{th.peerName}</p>
            <p className="text-[9.5px] opacity-80 truncate max-w-36">{th.peerRoleLabel}</p>
          </button>
        ))}
      </div>

      <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-3">
        {showNewComposer ? (
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid="personal-peer-search-input"
                value={newPeerName}
                onChange={(e) => {
                  setNewPeerName(e.target.value);
                  setPickedPeer(null);
                }}
                placeholder="İstifadəçi adı, 8 rəqəmli ID və ya telefon axtar..."
                className="w-full min-h-9 pl-8 pr-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
              />
            </div>

            {pickedPeer && (
              <div
                data-testid="personal-picked-peer-chip"
                className="px-2.5 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-[11px] font-bold text-teal-800 dark:text-teal-200 flex items-center justify-between gap-2"
              >
                <span>
                  Seçildi: {pickedPeer.displayName}
                  {pickedPeer.userIdCode ? ` (ID ${pickedPeer.userIdCode})` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setPickedPeer(null)}
                  className="text-[10px] underline cursor-pointer"
                >
                  Dəyiş
                </button>
              </div>
            )}

            {userMatches.length > 0 && !pickedPeer && (
              <div
                data-testid="personal-peer-suggestions"
                className="max-h-36 overflow-y-auto space-y-1 p-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                {userMatches.map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    data-testid={`personal-peer-option-${u.uid}`}
                    onClick={() => {
                      setPickedPeer(u);
                      setNewPeerName(u.displayName);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-teal-50 dark:hover:bg-teal-950/40 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="min-w-0">
                      <span className="text-[11px] font-bold text-slate-900 dark:text-white block truncate">
                        {u.displayName}
                      </span>
                      <span className="text-[10px] text-slate-500 block truncate">
                        {u.roleLabel}
                        {u.phone ? ` · ${u.phone}` : ''}
                      </span>
                    </span>
                    {u.userIdCode && (
                      <span className="font-mono text-[10px] font-bold text-teal-600 dark:text-teal-400 shrink-0">
                        #{u.userIdCode}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          activeThread && (
            <>
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="w-8 h-8 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center">
                  <UserRound className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {activeThread.peerName}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {activeThread.peerRoleLabel}
                  </p>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {activeThread.messages.map((m) => {
                  const isMine = m.senderId === account?.uid;
                  const isEditingThis = editingMsgId === m.id;
                  const readByOthers = Boolean(
                    m.readBy && m.readBy.some((uid) => uid !== m.senderId)
                  );
                  return (
                    <div
                      key={m.id}
                      data-testid={`personal-msg-bubble-${m.id}`}
                      className={`p-2 rounded-xl text-xs max-w-[88%] space-y-1 ${
                        isMine
                          ? 'ml-auto bg-teal-600 text-white'
                          : 'bg-white dark:bg-[#1E293B] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {m.imageDataUrl && isSafeImageUrl(m.imageDataUrl) && !m.deleted && (
                        <img
                          src={m.imageDataUrl}
                          alt="Göndərilmiş şəkil"
                          className="max-h-36 rounded-lg object-cover border border-white/20"
                        />
                      )}
                      {m.audioDataUrl && !m.deleted && (
                        <audio controls preload="metadata" src={m.audioDataUrl} className="max-w-full h-8" />
                      )}

                      {isEditingThis ? (
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            data-testid="personal-msg-edit-input"
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            className="w-full min-h-8 px-2 rounded-lg bg-white text-slate-900 text-xs outline-none"
                          />
                          <div className="flex gap-1 justify-end">
                            <button
                              type="button"
                              data-testid="personal-msg-edit-save"
                              onClick={() => {
                                if (!account) return;
                                setThreads(
                                  editPersonalDirectMessage(
                                    activeThread.id,
                                    m.id,
                                    account.uid,
                                    editingText
                                  )
                                );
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
                        <p className={m.deleted ? 'italic opacity-75' : ''}>{m.text}</p>
                      )}

                      <div
                        className={`flex items-center justify-between gap-2 text-[9.5px] ${
                          isMine ? 'text-teal-100' : 'text-slate-400'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          <span>{m.time || m.createdAtIso.slice(11, 16)}</span>
                          {m.editedAtIso && !m.deleted && <span>· redaktə edildi</span>}
                          {isMine &&
                            (readByOthers ? (
                              <CheckCheck className="w-3 h-3" aria-label="Oxundu" />
                            ) : (
                              <Check className="w-3 h-3" aria-label="Göndərildi" />
                            ))}
                        </span>
                        {isMine && !m.deleted && !isEditingThis && (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              data-testid={`personal-msg-edit-btn-${m.id}`}
                              aria-label="Mesajı redaktə et"
                              onClick={() => {
                                setEditingMsgId(m.id);
                                setEditingText(m.text);
                              }}
                              className="p-0.5 hover:opacity-100 opacity-80 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              data-testid={`personal-msg-delete-btn-${m.id}`}
                              aria-label="Mesajı sil"
                              onClick={() => {
                                if (!account) return;
                                setThreads(
                                  deletePersonalDirectMessage(activeThread.id, m.id, account.uid)
                                );
                              }}
                              className="p-0.5 hover:opacity-100 opacity-80 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )
        )}

        <input
          ref={photoInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          data-testid="personal-msg-photo-input"
          onChange={(e) => void handleAttachPhoto(e)}
          className="hidden"
        />

        <form onSubmit={handleSend} className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="personal-msg-photo-btn"
            aria-label="Şəkil əlavə et"
            onClick={() => photoInputRef.current?.click()}
            className="min-w-9 min-h-10 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="personal-msg-voice-btn"
            aria-label={isRecordingVoice ? 'Səsi dayandır' : 'Səsli mesaj yaz'}
            onClick={() => void handleToggleVoice()}
            className={`min-w-9 min-h-10 px-2 rounded-xl border flex items-center justify-center gap-1 cursor-pointer shrink-0 text-[10.5px] font-bold ${
              isRecordingVoice
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {isRecordingVoice ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{recordSeconds}s</span>
              </>
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>
          <input
            type="text"
            data-testid="personal-msg-input"
            maxLength={400}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={t('dm.msgPlaceholder')}
            className="flex-1 min-w-0 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
          />
          <button
            type="submit"
            data-testid="personal-msg-send-btn"
            aria-label={t('common.send')}
            className="min-h-10 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
