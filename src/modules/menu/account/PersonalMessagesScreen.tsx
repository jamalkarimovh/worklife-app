import { useEffect, useState, type FormEvent } from 'react';
import { MessageSquare, Plus, Send, UserRound } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  loadPersonalMessageThreads,
  sendPersonalDirectMessage,
  subscribeWorkLifeState,
  type PersonalDirectThread,
} from '../../../services/worklifeStore.ts';
import { useAuth } from '../../auth/AuthModule.tsx';

interface PersonalMessagesScreenProps {
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

export function PersonalMessagesScreen({ onBack, onShowToast }: PersonalMessagesScreenProps) {
  const { t } = useI18n();
  const { account } = useAuth();
  const [threads, setThreads] = useState<PersonalDirectThread[]>(() =>
    loadPersonalMessageThreads()
  );
  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    () => loadPersonalMessageThreads()[0]?.id ?? 'dm_elvin_usta'
  );
  const [draftText, setDraftText] = useState('');
  const [newPeerName, setNewPeerName] = useState('');
  const [showNewComposer, setShowNewComposer] = useState(false);

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setThreads(loadPersonalMessageThreads());
    });
  }, []);

  const activeThread =
    threads.find((th) => th.id === selectedThreadId) ?? threads[0] ?? null;

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!draftText.trim() || !account) return;
    if (showNewComposer && newPeerName.trim()) {
      const customId = `dm_${Date.now()}`;
      const next = sendPersonalDirectMessage({
        threadId: customId,
        senderUid: account.uid,
        senderName: account.displayName,
        text: draftText,
        peerNameIfNew: newPeerName.trim(),
        peerRoleIfNew: 'Birbaşa şəxsi əlaqə',
      });
      setThreads(next);
      setSelectedThreadId(customId);
      setNewPeerName('');
      setShowNewComposer(false);
      setDraftText('');
      onShowToast('Şəxsi mesaj göndərildi');
      return;
    }

    if (!activeThread) return;
    const next = sendPersonalDirectMessage({
      threadId: activeThread.id,
      senderUid: account.uid,
      senderName: account.displayName,
      text: draftText,
    });
    setThreads(next);
    setDraftText('');
    onShowToast('Şəxsi mesaj göndərildi');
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
          onClick={() => setShowNewComposer((v) => !v)}
          className="min-h-8 px-2.5 rounded-lg bg-teal-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Yeni mesaj</span>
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
          <input
            type="text"
            value={newPeerName}
            onChange={(e) => setNewPeerName(e.target.value)}
            placeholder="İstifadəçi adı və ya ID (məs: Kamran Usta)..."
            className="w-full min-h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
          />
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

              <div className="max-h-56 overflow-y-auto space-y-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {activeThread.messages.map((m) => {
                  const isMine = m.senderId === account?.uid;
                  return (
                    <div
                      key={m.id}
                      className={`p-2 rounded-xl text-xs max-w-[85%] ${
                        isMine
                          ? 'ml-auto bg-teal-600 text-white'
                          : 'bg-white dark:bg-[#1E293B] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <p>{m.text}</p>
                      <p
                        className={`text-[9.5px] mt-0.5 ${
                          isMine ? 'text-teal-100' : 'text-slate-400'
                        }`}
                      >
                        {m.time || m.createdAtIso.slice(11, 16)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </>
          )
        )}

        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            data-testid="personal-msg-input"
            maxLength={400}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder="Şəxsi mesaj yazın..."
            className="flex-1 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
          />
          <button
            type="submit"
            data-testid="personal-msg-send-btn"
            aria-label={t('common.send')}
            className="min-h-10 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
