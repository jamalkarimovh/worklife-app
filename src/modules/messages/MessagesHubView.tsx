import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  ImagePlus,
  Mail,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { storageGet, storageSet } from '../../core/storage.ts';
import {
  getExecutiveLettersForUser,
  getUnifiedChatThreads,
  loadPersonalMessageThreadsForUser,
  markChatThreadRead,
  markExecutiveLetterRead,
  markPersonalThreadRead,
  notifyStateChange,
  searchWorkLifeUsers,
  sendPersonalDirectMessage,
  sendUnifiedChatMessage,
  subscribeWorkLifeState,
  type ChatSenderRole,
  type JobListing,
  type MaterialOrder,
  type PersonalDirectThread,
  type UnifiedChatThread,
  type WorkLifeUserSearchResult,
} from '../../services/worklifeStore.ts';
import { AvatarBadge } from '../../shared/components/AvatarBadge.tsx';
import { processUploadedImage } from '../../shared/utils/imageUpload.ts';

const CLEARED_CHATS_KEY_PREFIX = 'worklife_cleared_chats_v1_';

function loadClearedChatMap(userUid: string): Record<string, number> {
  const raw = storageGet<unknown>(`${CLEARED_CHATS_KEY_PREFIX}${userUid}`, {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return raw as Record<string, number>;
}

function saveClearedChatMap(userUid: string, next: Record<string, number>): void {
  storageSet(`${CLEARED_CHATS_KEY_PREFIX}${userUid}`, next);
}

interface MessagesHubViewProps {
  activePortal: PortalId;
  userUid: string;
  userName: string;
  jobs: JobListing[];
  marketOrders: MaterialOrder[];
  onShowToast?: (msg: string) => void;
}

interface ConversationRow {
  id: string;
  source: 'unified' | 'personal';
  peerName: string;
  peerAvatarUrl?: string;
  roleTag: string;
  subtitle: string;
  lastMessage: string;
  lastTime: string;
  unreadCount: number;
  unifiedThread?: UnifiedChatThread;
  personalThread?: PersonalDirectThread;
}

export function MessagesHubView({
  activePortal,
  userUid,
  userName,
  jobs,
  marketOrders,
  onShowToast,
}: MessagesHubViewProps) {
  const { locale } = useI18n();
  const [version, setVersion] = useState(0);
  const [hubSection, setHubSection] = useState<'chats' | 'executive'>('chats');
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChatSearch, setShowNewChatSearch] = useState(false);
  const [userLookupQuery, setUserLookupQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refreshTimerRef = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeWorkLifeState(() => setVersion((v) => v + 1));
  }, []);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    };
  }, []);

  const clearedChatMap = useMemo(() => {
    void version;
    return loadClearedChatMap(userUid);
  }, [userUid, version]);

  const userKey = `${userUid}:${activePortal}`;

  const unifiedThreads = useMemo(() => {
    void version;
    return getUnifiedChatThreads({ activePortal, userUid, jobs, marketOrders });
  }, [activePortal, userUid, jobs, marketOrders, version]);

  const personalThreads = useMemo(() => {
    void version;
    return loadPersonalMessageThreadsForUser(userUid);
  }, [userUid, version]);

  const executiveLetters = useMemo(() => {
    void version;
    return getExecutiveLettersForUser({ userUid, portal: activePortal });
  }, [userUid, activePortal, version]);

  const unreadExecutiveCount = useMemo(
    () => executiveLetters.filter((l) => !userUid || !l.readByUids.includes(userUid)).length,
    [executiveLetters, userUid]
  );

  const conversations = useMemo<ConversationRow[]>(() => {
    const rows: ConversationRow[] = [];

    for (const th of unifiedThreads) {
      let peerName = th.title;
      let peerAvatarUrl: string | undefined;
      let roleTag = th.kind === 'order' ? 'Market' : 'Sifariş';

      if (th.kind === 'job') {
        const job = jobs.find((j) => j.id === th.refId);
        if (job) {
          if (job.employerId === userUid) {
            const w = job.reservations.find(
              (r) => r.status === 'approved' || r.workerId === job.selectedWorkerId
            ) ?? job.reservations[0];
            peerName = w?.workerName || 'Usta';
            peerAvatarUrl = w?.avatarUrl;
            roleTag = `Usta · #${job.jobNumber}`;
          } else {
            peerName = job.employerName || 'İşsahibi';
            roleTag = `İşsahibi · #${job.jobNumber}`;
          }
        }
      } else if (th.kind === 'order') {
        const ord = marketOrders.find((o) => o.id === th.refId);
        if (ord) {
          if (activePortal === 'market') {
            peerName = ord.workerName || 'Usta';
            peerAvatarUrl = ord.workerAvatarUrl;
            roleTag = `Usta · #${ord.jobNumber}`;
          } else {
            peerName = ord.storeName || 'Market';
            roleTag = `Market · #${ord.jobNumber}`;
          }
        }
      }

      const lastMsg = th.messages[th.messages.length - 1];
      rows.push({
        id: th.id,
        source: 'unified',
        peerName,
        peerAvatarUrl,
        roleTag,
        subtitle: th.subtitle,
        lastMessage: lastMsg?.text || th.subtitle || 'Söhbətə başlayın',
        lastTime: th.lastTime || '',
        unreadCount: th.unreadCount,
        unifiedThread: th,
      });
    }

    for (const pt of personalThreads) {
      const lastMsg = pt.messages[pt.messages.length - 1];
      const unread = pt.messages.filter(
        (m) => m.senderId !== userUid && !(m.readBy ?? [m.senderId]).includes(userUid)
      ).length;
      const symmetricPeerName =
        pt.peerId === userUid
          ? pt.ownerName ||
            pt.messages.find((m) => m.senderId && m.senderId !== userUid)?.senderName ||
            pt.peerName
          : pt.peerName;
      rows.push({
        id: pt.id,
        source: 'personal',
        peerName: symmetricPeerName,
        roleTag: pt.peerRoleLabel || 'Şəxsi söhbət',
        subtitle: pt.peerRoleLabel || '',
        lastMessage: lastMsg?.text || 'Mesaj yoxdur',
        lastTime: pt.lastTime || '',
        unreadCount: unread,
        personalThread: pt,
      });
    }

    return rows.filter((row) => {
      const clearedAtCount = clearedChatMap[row.id];
      if (clearedAtCount === undefined) return true;
      const msgCount =
        row.source === 'unified'
          ? (row.unifiedThread?.messages.length ?? 0)
          : (row.personalThread?.messages.length ?? 0);
      return msgCount > clearedAtCount;
    });
  }, [unifiedThreads, personalThreads, jobs, marketOrders, userUid, activePortal, clearedChatMap]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.peerName.toLowerCase().includes(q) ||
        c.roleTag.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  const selectedRow = useMemo(
    () => conversations.find((c) => c.id === selectedRowId) ?? null,
    [conversations, selectedRowId]
  );

  // Mark active conversation read when opened or new message arrives
  useEffect(() => {
    if (!selectedRow) return;
    if (selectedRow.source === 'unified' && selectedRow.unifiedThread) {
      if (selectedRow.unreadCount > 0) {
        markChatThreadRead(userKey, selectedRow.id, selectedRow.unifiedThread.messages.length);
      }
    } else if (selectedRow.source === 'personal' && selectedRow.unreadCount > 0) {
      markPersonalThreadRead(selectedRow.id, userUid);
    }
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedRow, userKey, userUid]);

  const lookupUsers = useMemo<WorkLifeUserSearchResult[]>(() => {
    if (!showNewChatSearch) return [];
    return searchWorkLifeUsers(userLookupQuery, userUid);
  }, [showNewChatSearch, userLookupQuery, userUid]);

  const headingLabel =
    locale === 'en'
      ? 'Messages'
      : locale === 'ru'
        ? 'Сообщения'
        : locale === 'tr'
          ? 'Mesajlar'
          : 'Mesajlar';

  const searchPlaceholder =
    locale === 'en'
      ? 'Search chats...'
      : locale === 'ru'
        ? 'Поиск чатов...'
        : locale === 'tr'
          ? 'Sohbet ara...'
          : 'Söhbətlərdə axtar...';

  const handleAttachPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await processUploadedImage(file, { maxDimension: 900, quality: 0.78 });
    if (!res.ok || !res.dataUrl) {
      onShowToast?.(res.error || 'Şəkil yüklənə bilmədi.');
      return;
    }
    setPendingPhoto(res.dataUrl);
  };

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedRow) return;
    const text = draft.trim();
    if (!text && !pendingPhoto) return;

    if (selectedRow.source === 'unified' && selectedRow.unifiedThread) {
      const ok = sendUnifiedChatMessage({
        thread: selectedRow.unifiedThread,
        senderId: userUid,
        senderName: userName,
        senderRole: activePortal as ChatSenderRole,
        text: text || 'Şəkil göndərildi',
        imageDataUrl: pendingPhoto ?? undefined,
      });
      if (ok) {
        markChatThreadRead(userKey, selectedRow.id, selectedRow.unifiedThread.messages.length + 1);
      }
    } else if (selectedRow.source === 'personal') {
      sendPersonalDirectMessage({
        threadId: selectedRow.id,
        senderUid: userUid,
        senderName: userName,
        text,
        imageDataUrl: pendingPhoto ?? undefined,
      });
    }

    setDraft('');
    setPendingPhoto(null);
    setVersion((v) => v + 1);
  };

  const startNewPersonalChat = (peer: WorkLifeUserSearchResult) => {
    const threadId = `dm_${[userUid, peer.uid].sort().join('_')}`;
    const existing = personalThreads.find((t) => t.id === threadId || t.peerId === peer.uid);
    if (!existing) {
      sendPersonalDirectMessage({
        threadId,
        senderUid: userUid,
        senderName: userName,
        text: 'Salam!',
        peerIdIfNew: peer.uid,
        peerNameIfNew: peer.displayName,
        peerRoleIfNew: peer.roleLabel,
      });
    }
    const nextCleared = { ...loadClearedChatMap(userUid) };
    delete nextCleared[existing ? existing.id : threadId];
    saveClearedChatMap(userUid, nextCleared);
    setShowNewChatSearch(false);
    setUserLookupQuery('');
    setSelectedRowId(existing ? existing.id : threadId);
    setVersion((v) => v + 1);
  };

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    notifyStateChange();
    setVersion((v) => v + 1);
    if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = window.setTimeout(() => setIsRefreshing(false), 450);
  };

  const handleClearAllMessages = () => {
    if (conversations.length === 0) return;
    const nextCleared: Record<string, number> = { ...loadClearedChatMap(userUid) };
    for (const row of conversations) {
      if (row.source === 'unified' && row.unifiedThread) {
        const count = row.unifiedThread.messages.length;
        nextCleared[row.id] = count;
        if (row.unreadCount > 0) {
          markChatThreadRead(userKey, row.id, count);
        }
      } else if (row.source === 'personal' && row.personalThread) {
        nextCleared[row.id] = row.personalThread.messages.length;
        if (row.unreadCount > 0) {
          markPersonalThreadRead(row.id, userUid);
        }
      }
    }
    saveClearedChatMap(userUid, nextCleared);
    setSelectedRowId(null);
    setVersion((v) => v + 1);
    notifyStateChange();
    onShowToast?.('Bütün mesaj siyahısı təmizləndi.');
  };

  // Dedicated 1-on-1 Chat View (WhatsApp-style)
  if (selectedRow) {
    const messages =
      selectedRow.source === 'unified'
        ? (selectedRow.unifiedThread?.messages ?? []).map((m) => ({
            id: m.id,
            mine: m.senderId ? m.senderId === userUid : m.senderRole === activePortal,
            senderName: m.senderName,
            text: m.text,
            time: m.time,
            imageDataUrl: m.imageDataUrl,
          }))
        : (selectedRow.personalThread?.messages ?? []).map((m) => ({
            id: m.id,
            mine: m.senderId === userUid,
            senderName: m.senderName,
            text: m.text,
            time: m.time,
            imageDataUrl: m.imageDataUrl,
          }));

    return (
      <div
        data-testid="whatsapp-chat-room"
        className="flex flex-col min-h-[calc(100dvh-7.5rem)] lg:max-w-5xl lg:mx-auto lg:my-4 lg:rounded-2xl lg:border lg:border-slate-200 dark:lg:border-slate-800 lg:overflow-hidden bg-slate-50 dark:bg-[#0D1523]"
      >
        <div className="sticky top-0 z-10 px-3 py-2.5 bg-white dark:bg-[#111A2B] border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
          <button
            type="button"
            data-testid="messages-back-to-list-btn"
            aria-label="Söhbətlərə qayıt"
            onClick={() => setSelectedRowId(null)}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <AvatarBadge
            name={selectedRow.peerName}
            avatarUrl={selectedRow.peerAvatarUrl}
            sizeClassName="w-9 h-9 rounded-full"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
              {selectedRow.peerName}
            </p>
            <p className="text-[10.5px] text-teal-600 dark:text-teal-400 font-semibold truncate">
              {selectedRow.roleTag}
            </p>
          </div>
        </div>

        <div className="flex-1 p-3 space-y-2 overflow-y-auto">
          {messages.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-8">
              İlk mesajınızı yazın.
            </p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs space-y-1 shadow-2xs ${
                    m.mine
                      ? 'bg-teal-600 text-white rounded-br-sm'
                      : 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-bl-sm'
                  }`}
                >
                  {!m.mine && (
                    <p className="text-[10px] font-extrabold text-teal-600 dark:text-teal-400">
                      {m.senderName}
                    </p>
                  )}
                  {m.imageDataUrl && (
                    <img
                      src={m.imageDataUrl}
                      alt="Mesaj şəkli"
                      className="max-h-44 rounded-lg object-cover border border-white/20"
                    />
                  )}
                  <p className="leading-snug break-words">{m.text}</p>
                  <p
                    className={`text-[9.5px] text-right font-mono ${
                      m.mine ? 'text-white/75' : 'text-slate-400'
                    }`}
                  >
                    {m.time}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={scrollEndRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="sticky bottom-0 p-2.5 bg-white dark:bg-[#1E293B] border-t border-slate-200 dark:border-slate-800 space-y-2"
        >
          {pendingPhoto && (
            <div className="flex items-center gap-2">
              <img
                src={pendingPhoto}
                alt="Önizləmə"
                className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={() => setPendingPhoto(null)}
                className="text-[11px] font-bold text-rose-600 cursor-pointer"
              >
                Şəkli sil
              </button>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => void handleAttachPhoto(e)}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Şəkil əlavə et"
              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
            </button>
            <input
              type="text"
              data-testid="whatsapp-chat-input"
              maxLength={400}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Mesaj yazın..."
              className="flex-1 min-h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
            />
            <button
              type="submit"
              data-testid="whatsapp-chat-send-btn"
              aria-label="Göndər"
              className="w-10 h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div data-testid="messages-hub-view" className="p-4 lg:p-7 xl:p-8 lg:max-w-6xl lg:mx-auto space-y-3 lg:space-y-4">
      <div className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <span>{locale === 'en' ? 'Home' : locale === 'ru' ? 'Главная' : locale === 'tr' ? 'Ana sayfa' : 'Əsas səhifə'}</span>
        <span className="text-slate-400 dark:text-slate-600">/</span>
        <span className="text-slate-700 dark:text-slate-200">{headingLabel}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-400/35 flex items-center justify-center shrink-0">
            <MessageCircle className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white truncate">
              {headingLabel}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {conversations.length} söhbət
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          <button
            type="button"
            data-testid="messages-refresh-btn"
            onClick={handleManualRefresh}
            className="min-h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Yenilə</span>
          </button>

          <button
            type="button"
            data-testid="messages-clear-all-btn"
            onClick={handleClearAllMessages}
            disabled={conversations.length === 0}
            aria-label="Hamısını təmizlə"
            title="Hamısını təmizlə"
            className={`min-h-8 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors ${
              conversations.length === 0
                ? 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/70 cursor-pointer'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Təmizlə</span>
          </button>

          <button
            type="button"
            data-testid="messages-new-chat-btn"
            onClick={() => setShowNewChatSearch((v) => !v)}
            className="min-h-8 px-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Yeni</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5" role="tablist" aria-label="Mesaj bölmələri">
        <button
          type="button"
          data-testid="messages-tab-chats"
          role="tab"
          aria-selected={hubSection === 'chats'}
          onClick={() => setHubSection('chats')}
          className={`min-h-9 px-2.5 rounded-xl text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            hubSection === 'chats'
              ? 'bg-slate-900 dark:bg-teal-600 text-white border-slate-900 dark:border-teal-600'
              : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Söhbətlər ({conversations.length})</span>
        </button>
        <button
          type="button"
          data-testid="messages-tab-executive"
          role="tab"
          aria-selected={hubSection === 'executive'}
          onClick={() => setHubSection('executive')}
          className={`min-h-9 px-2.5 rounded-xl text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            hubSection === 'executive'
              ? 'bg-indigo-700 text-white border-indigo-700'
              : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>İdarə Heyəti</span>
          {unreadExecutiveCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9.5px] font-black">
              {unreadExecutiveCount}
            </span>
          )}
        </button>
      </div>

      {hubSection === 'executive' ? (
        <div data-testid="executive-letters-inbox" className="space-y-2">
          {executiveLetters.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-800 text-center space-y-2">
              <Mail className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                İdarə Heyətindən məktub yoxdur
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Admin və ya Super Admin tərəfindən göndərilən rəsmi məktublar və təkliflər burada (istifadəçi çatlarından və sistem bildirişlərindən ayrı) görünəcək.
              </p>
            </div>
          ) : (
            executiveLetters.map((letter) => {
              const isUnread = !userUid || !letter.readByUids.includes(userUid);
              return (
                <div
                  key={letter.id}
                  data-testid={`executive-letter-${letter.id}`}
                  className={`p-3.5 rounded-2xl border space-y-1.5 ${
                    isUnread
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-700'
                      : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-indigo-600 text-white mb-1">
                        {letter.kind === 'offer'
                          ? 'Xüsusi Təklif'
                          : letter.kind === 'warning'
                            ? 'Rəsmi Xəbərdarlıq'
                            : 'İdarə Heyəti Məktubu'}
                      </span>
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {letter.title}
                      </h3>
                    </div>
                    {isUnread && userUid && (
                      <button
                        type="button"
                        onClick={() => {
                          markExecutiveLetterRead(letter.id, userUid);
                          setVersion((v) => v + 1);
                        }}
                        className="px-2 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        Oxundu
                      </button>
                    )}
                  </div>
                  <p className="text-[11.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
                    {letter.body}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {letter.senderName} ({letter.senderRole === 'super_admin' ? 'Super Admin' : 'Admin'}) ·{' '}
                    {new Date(letter.createdAtIso).toLocaleString()}
                  </p>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <>
      {showNewChatSearch && (
        <div className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-teal-300 dark:border-teal-700 space-y-2">
          <input
            type="text"
            data-testid="messages-user-lookup-input"
            value={userLookupQuery}
            onChange={(e) => setUserLookupQuery(e.target.value)}
            placeholder="İstifadəçi adı, ID kodu və ya nömrə..."
            className="w-full min-h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-teal-500"
          />
          {lookupUsers.length === 0 ? (
            <p className="text-[11px] text-slate-400">Uyğun istifadəçi tapılmadı.</p>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {lookupUsers.map((u) => (
                <button
                  key={u.uid}
                  type="button"
                  onClick={() => startNewPersonalChat(u)}
                  className="w-full p-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-teal-950/40 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {u.displayName}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {u.roleLabel} {u.userIdCode ? `· ID ${u.userIdCode}` : ''}
                    </p>
                  </div>
                  <span className="text-[10.5px] font-bold text-teal-600 shrink-0">Yaz</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          data-testid="messages-search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full min-h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
        />
      </div>

      {filteredConversations.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-800 text-center space-y-2">
          <MessageCircle className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Hələ aktiv söhbət yoxdur
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Əlaqəyə girdiyiniz istifadəçilərlə bütün söhbətlər burada ayrıca görünəcək.
          </p>
        </div>
      ) : (
        <div
          data-testid="whatsapp-chat-list"
          className="rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden"
        >
          {filteredConversations.map((row) => (
            <button
              key={row.id}
              type="button"
              data-testid={`chat-row-${row.id}`}
              onClick={() => setSelectedRowId(row.id)}
              className="w-full px-3.5 py-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left cursor-pointer"
            >
              {/* Profile photo with small red unread counter overlaid on avatar */}
              <div className="relative shrink-0">
                <AvatarBadge
                  name={row.peerName}
                  avatarUrl={row.peerAvatarUrl}
                  sizeClassName="w-11 h-11 rounded-full"
                />
                {row.unreadCount > 0 && (
                  <span
                    data-testid={`chat-avatar-unread-${row.id}`}
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-black flex items-center justify-center ring-2 ring-white dark:ring-[#1E293B] shadow-xs"
                  >
                    {row.unreadCount > 99 ? '99+' : row.unreadCount}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {row.peerName}
                  </p>
                  {row.lastTime && (
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {row.lastTime}
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-bold text-teal-600 dark:text-teal-400 truncate">
                  {row.roleTag}
                </p>
                <p
                  className={`text-[11px] truncate ${
                    row.unreadCount > 0
                      ? 'font-bold text-slate-900 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {row.lastMessage}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}
