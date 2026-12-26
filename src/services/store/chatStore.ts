import type { PortalId } from '../../core/countryConfig.ts';
import { isSafeImageUrl, recordAuditEvent, sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { CHAT_THREADS_KEY, PERSONAL_MESSAGES_KEY, notifyStateChange } from './eventBus.ts';
import { loadJobs } from './jobsStore.ts';
import { loadMarketOrders, sendMaterialOrderMessage } from './marketStore.ts';
import type {
  JobListing,
  MaterialOrder,
  PersonalDirectMessage,
  PersonalDirectThread,
} from './types.ts';

export type ChatSenderRole = 'employer' | 'worker' | 'market' | 'delivery' | 'company';

export interface JobChatMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: ChatSenderRole;
  text: string;
  createdAtIso: string;
  imageDataUrl?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  editedAtIso?: string;
  deleted?: boolean;
}

export interface UnifiedChatMessageItem {
  id: string;
  senderId?: string;
  senderName: string;
  senderRole: string;
  text: string;
  time: string;
  imageDataUrl?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  editedAtIso?: string;
  deleted?: boolean;
}

export interface UnifiedChatThread {
  id: string;
  kind: 'job' | 'order';
  refId: string;
  title: string;
  subtitle: string;
  participantsLabel: string;
  messages: UnifiedChatMessageItem[];
  lastTime: string;
  unreadCount: number;
}

export interface WorkLifeUserSearchResult {
  uid: string;
  userIdCode?: string;
  displayName: string;
  roleLabel: string;
  phone?: string;
}

type ThreadMap = Record<string, JobChatMessage[]>;
const CHAT_READ_COUNTS_KEY = 'worklife_chat_read_counts_v3';
const USER_DIRECTORY_KEY = 'worklife_user_directory_v1';

function loadAllThreads(): ThreadMap {
  const raw = storageGet<unknown>(CHAT_THREADS_KEY, {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as ThreadMap) : {};
}

export function loadThreadMessages(threadId: string): JobChatMessage[] {
  const all = loadAllThreads();
  return Array.isArray(all[threadId]) ? all[threadId] : [];
}

export function sendThreadMessage(params: {
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: ChatSenderRole;
  text: string;
  imageDataUrl?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
}): { ok: boolean; messages: JobChatMessage[]; error?: string } {
  const cleanText = sanitizeText(params.text, 500);
  const safeImage =
    params.imageDataUrl && isSafeImageUrl(params.imageDataUrl) ? params.imageDataUrl : undefined;
  const safeAudio =
    params.audioDataUrl && params.audioDataUrl.startsWith('data:audio/')
      ? params.audioDataUrl
      : undefined;

  if (!cleanText && !safeImage && !safeAudio) {
    return {
      ok: false,
      messages: loadThreadMessages(params.threadId),
      error: 'Mesaj boş ola bilməz.',
    };
  }

  const all = loadAllThreads();
  const prev = Array.isArray(all[params.threadId]) ? all[params.threadId] : [];
  const nextMessage: JobChatMessage = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    threadId: params.threadId,
    senderId: params.senderId,
    senderName: sanitizeText(params.senderName, 80),
    senderRole: params.senderRole,
    text: cleanText || (safeImage ? 'Şəkil göndərildi' : 'Səsli mesaj'),
    createdAtIso: new Date().toISOString(),
    imageDataUrl: safeImage,
    audioDataUrl: safeAudio,
    audioDurationSec: safeAudio ? Math.max(1, params.audioDurationSec ?? 1) : undefined,
  };

  const nextMessages = [...prev, nextMessage].slice(-120);
  storageSet(CHAT_THREADS_KEY, {
    ...all,
    [params.threadId]: nextMessages,
  });
  notifyStateChange();

  recordAuditEvent({
    actorUid: params.senderId,
    action: 'CHAT_MESSAGE_SENT',
    targetId: params.threadId,
    entityType: 'chat_thread',
    severity: 'info',
    source: 'worklife',
    summary: `${params.senderRole} sent message in thread ${params.threadId}`,
  });

  return { ok: true, messages: nextMessages };
}

export function editJobChatMessage(
  threadId: string,
  messageId: string,
  senderId: string,
  newText: string
): JobChatMessage[] {
  const clean = sanitizeText(newText, 500);
  if (!clean) return loadThreadMessages(threadId);
  const all = loadAllThreads();
  const prev = Array.isArray(all[threadId]) ? all[threadId] : [];
  const next = prev.map((m) =>
    m.id === messageId && m.senderId === senderId && !m.deleted
      ? { ...m, text: clean, editedAtIso: new Date().toISOString() }
      : m
  );
  storageSet(CHAT_THREADS_KEY, { ...all, [threadId]: next });
  notifyStateChange();
  return next;
}

export function deleteJobChatMessage(
  threadId: string,
  messageId: string,
  senderId: string
): JobChatMessage[] {
  const all = loadAllThreads();
  const prev = Array.isArray(all[threadId]) ? all[threadId] : [];
  const next = prev.map((m) =>
    m.id === messageId && m.senderId === senderId
      ? {
          ...m,
          text: 'Bu mesaj silindi',
          deleted: true,
          imageDataUrl: undefined,
          audioDataUrl: undefined,
          editedAtIso: new Date().toISOString(),
        }
      : m
  );
  storageSet(CHAT_THREADS_KEY, { ...all, [threadId]: next });
  notifyStateChange();
  return next;
}

function readSeenCounts(userKey: string): Record<string, number> {
  const all = storageGet<Record<string, Record<string, number>>>(CHAT_READ_COUNTS_KEY, {});
  return all[userKey] ?? {};
}

export function markChatThreadRead(userKey: string, threadId: string, count: number): void {
  const all = storageGet<Record<string, Record<string, number>>>(CHAT_READ_COUNTS_KEY, {});
  storageSet(CHAT_READ_COUNTS_KEY, {
    ...all,
    [userKey]: {
      ...(all[userKey] ?? {}),
      [threadId]: count,
    },
  });
  notifyStateChange();
}

/**
 * Builds unified real-time chat threads across all connected roles
 * (İşsahibi ↔ Usta ↔ Market ↔ Kuryer) from a single synchronized source of truth.
 */
export function getUnifiedChatThreads(params: {
  activePortal: PortalId;
  userUid: string;
  jobs: JobListing[];
  marketOrders: MaterialOrder[];
}): UnifiedChatThread[] {
  const userKey = `${params.userUid}:${params.activePortal}`;
  const seen = readSeenCounts(userKey);
  const threads: UnifiedChatThread[] = [];

  for (const job of params.jobs) {
    if (job.status === 'cancelled') continue;
    const isEmployerOwner = Boolean(params.userUid) && job.employerId === params.userUid;
    const isAssignedWorker =
      Boolean(params.userUid) &&
      (job.selectedWorkerId === params.userUid ||
        Boolean(job.approvedWorkerIds?.includes(params.userUid)) ||
        job.reservations.some((r) => r.workerId === params.userUid));

    if (isEmployerOwner || isAssignedWorker) {
      // Strictly isolate job chat to employer + selected/approved worker once assigned
      const hasApprovedWorker =
        Boolean(job.selectedWorkerId) ||
        Boolean(job.approvedWorkerIds && job.approvedWorkerIds.length > 0);
      if (
        hasApprovedWorker &&
        !isEmployerOwner &&
        job.selectedWorkerId !== params.userUid &&
        !job.approvedWorkerIds?.includes(params.userUid)
      ) {
        continue;
      }
      if (job.status === 'assigned' || job.status === 'completed' || job.reservations.length > 0) {
        const threadId = `job_chat_${job.id}`;
        const rawMsgs = loadThreadMessages(threadId);
        const approvedWorker = job.reservations.find(
          (r) => r.status === 'approved' || r.workerId === job.selectedWorkerId
        );
        const mapped: UnifiedChatMessageItem[] = rawMsgs.map((m) => ({
          id: m.id,
          senderId: m.senderId,
          senderName: m.senderName,
          senderRole: m.senderRole,
          text: m.text,
          time: m.createdAtIso.slice(11, 16),
          imageDataUrl: m.imageDataUrl,
          audioDataUrl: m.audioDataUrl,
          audioDurationSec: m.audioDurationSec,
          editedAtIso: m.editedAtIso,
          deleted: m.deleted,
        }));
        const seenCount = seen[threadId] ?? 0;
        threads.push({
          id: threadId,
          kind: 'job',
          refId: job.id,
          title: `Elan #${job.jobNumber} · ${job.title}`,
          subtitle: `${job.exactAddressNote || 'Bakı'} · ${job.price} ${job.currencySymbol}`,
          participantsLabel: `İşsahibi: ${job.employerName} ↔ Usta: ${approvedWorker?.workerName ?? 'Təyin edilib'}`,
          messages: mapped,
          lastTime: mapped[mapped.length - 1]?.time ?? job.createdAtIso.slice(11, 16),
          unreadCount: Math.max(0, mapped.length - seenCount),
        });
      }
    }
  }

  for (const ord of params.marketOrders) {
    if (ord.status === 'rejected') continue;
    const relatedJob = params.jobs.find((j) => j.id === ord.jobId);
    const isWorkerOwner =
      params.activePortal === 'worker' &&
      Boolean(params.userUid) &&
      ord.workerId === params.userUid;
    const isEmployerOwner =
      params.activePortal === 'employer' &&
      Boolean(params.userUid) &&
      relatedJob?.employerId === params.userUid;
    const isMarketSide = params.activePortal === 'market';
    const isDeliverySide =
      params.activePortal === 'delivery' &&
      ord.deliveryMethod !== 'pickup' &&
      (!ord.courierId || ord.courierId === params.userUid) &&
      (ord.status === 'dispatched' ||
        ord.status === 'courier_delivered' ||
        ord.status === 'delivered');

    if (!isWorkerOwner && !isEmployerOwner && !isMarketSide && !isDeliverySide) {
      continue;
    }

    const threadId = `order_chat_${ord.id}`;
    const safeMessages = Array.isArray(ord.messages) ? ord.messages : [];
    const safeWorkerName = ord.workerName || 'Usta';
    const safeStoreName = ord.storeName || 'Market';
    const safeEmployerName = ord.employerName || 'İşsahibi';
    const mapped: UnifiedChatMessageItem[] = safeMessages.map((m, idx) => ({
      id: `${ord.id}-m-${idx}`,
      senderName:
        m.sender === 'worker'
          ? safeWorkerName
          : m.sender === 'delivery'
            ? ord.courierName || 'Kuryer'
            : m.sender === 'market'
              ? safeStoreName
              : safeEmployerName,
      senderRole: m.sender,
      text: m.text || '',
      time: m.time || '',
    }));
    const seenCount = seen[threadId] ?? 0;
    const fallbackTime =
      typeof ord.createdAtIso === 'string' && ord.createdAtIso.length >= 16
        ? ord.createdAtIso.slice(11, 16)
        : '';
    threads.push({
      id: threadId,
      kind: 'order',
      refId: ord.id,
      title: `Material #${ord.jobNumber ?? 0} · ${safeStoreName}`,
      subtitle: ord.itemsSummary || '',
      participantsLabel: `Usta: ${safeWorkerName} ↔ Market: ${safeStoreName}${
        ord.courierName ? ` ↔ Kuryer: ${ord.courierName}` : ''
      }`,
      messages: mapped,
      lastTime: mapped[mapped.length - 1]?.time ?? fallbackTime,
      unreadCount: Math.max(0, mapped.length - seenCount),
    });
  }

  return threads;
}

export function getTotalUnreadChatCount(threads: UnifiedChatThread[]): number {
  return threads.reduce((acc, th) => acc + th.unreadCount, 0);
}

export function sendUnifiedChatMessage(params: {
  thread: UnifiedChatThread;
  senderId: string;
  senderName: string;
  senderRole: ChatSenderRole;
  text: string;
  imageDataUrl?: string;
}): boolean {
  if (params.thread.kind === 'order') {
    const orderRole: 'worker' | 'employer' | 'market' | 'delivery' =
      params.senderRole === 'company' ? 'employer' : params.senderRole;
    sendMaterialOrderMessage(params.thread.refId, orderRole, params.text);
    return true;
  }
  const res = sendThreadMessage({
    threadId: params.thread.id,
    senderId: params.senderId,
    senderName: params.senderName,
    senderRole: params.senderRole,
    text: params.text,
    imageDataUrl: params.imageDataUrl,
  });
  return res.ok;
}

export function isUserParticipantInPersonalThread(
  thread: PersonalDirectThread,
  userUid: string
): boolean {
  const cleanUid = (userUid || '').trim();
  if (!cleanUid) return false;
  if (Array.isArray(thread.participantUids) && thread.participantUids.length === 2) {
    return thread.participantUids.includes(cleanUid);
  }
  const participants = new Set<string>();
  if (thread.ownerUid) participants.add(thread.ownerUid);
  if (thread.peerId && !thread.peerId.startsWith('peer_')) participants.add(thread.peerId);
  for (const m of thread.messages) {
    if (m.senderId) participants.add(m.senderId);
  }
  if (participants.size === 0) return false;
  return participants.has(cleanUid) && participants.size <= 2;
}

export function loadPersonalMessageThreads(): PersonalDirectThread[] {
  const stored = storageGet<unknown>(PERSONAL_MESSAGES_KEY, null);
  return Array.isArray(stored) ? (stored as PersonalDirectThread[]) : [];
}

export function loadPersonalMessageThreadsForUser(userUid: string): PersonalDirectThread[] {
  return loadPersonalMessageThreads().filter((th) =>
    isUserParticipantInPersonalThread(th, userUid)
  );
}

export function sendPersonalDirectMessage(params: {
  threadId: string;
  senderUid: string;
  senderName: string;
  text: string;
  peerIdIfNew?: string;
  peerNameIfNew?: string;
  peerRoleIfNew?: string;
  imageDataUrl?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
}): PersonalDirectThread[] {
  const clean = sanitizeText(params.text, 500);
  const safeImage =
    params.imageDataUrl && isSafeImageUrl(params.imageDataUrl) ? params.imageDataUrl : undefined;
  const safeAudio =
    params.audioDataUrl && params.audioDataUrl.startsWith('data:audio/')
      ? params.audioDataUrl
      : undefined;

  if (!clean && !safeImage && !safeAudio) return loadPersonalMessageThreads();

  const current = loadPersonalMessageThreads();
  const existingThread = current.find((th) => th.id === params.threadId);
  // Strict 2-party privacy guard: block any 3rd user from posting into a private thread
  if (existingThread && !isUserParticipantInPersonalThread(existingThread, params.senderUid)) {
    return current;
  }

  const nowIso = new Date().toISOString();
  const time = new Date().toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' });
  const msg: PersonalDirectMessage = {
    id: `dm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    senderId: params.senderUid,
    senderName: sanitizeText(params.senderName, 80),
    text: clean || (safeImage ? 'Şəkil göndərildi' : 'Səsli mesaj'),
    createdAtIso: nowIso,
    time,
    imageDataUrl: safeImage,
    audioDataUrl: safeAudio,
    audioDurationSec: safeAudio ? Math.max(1, params.audioDurationSec ?? 1) : undefined,
    readBy: [params.senderUid],
  };

  const resolvedPeerId = params.peerIdIfNew || `peer_${params.threadId}`;
  const updated: PersonalDirectThread[] = existingThread
    ? current.map((th) => {
        if (th.id !== params.threadId) return th;
        const backfilledParticipants: [string, string] | undefined =
          th.participantUids && th.participantUids.length === 2
            ? th.participantUids
            : th.ownerUid && th.peerId
              ? [th.ownerUid, th.peerId]
              : undefined;
        return {
          ...th,
          participantUids: backfilledParticipants,
          updatedAtIso: nowIso,
          lastTime: time,
          messages: [...th.messages, msg].slice(-60),
        };
      })
    : [
        {
          id: params.threadId,
          ownerUid: params.senderUid,
          ownerName: sanitizeText(params.senderName, 80),
          participantUids: [params.senderUid, resolvedPeerId],
          peerId: resolvedPeerId,
          peerName: sanitizeText(params.peerNameIfNew || 'Yeni İstifadəçi', 80),
          peerRoleLabel: sanitizeText(params.peerRoleIfNew || 'WorkLife İstifadəçi', 60),
          updatedAtIso: nowIso,
          lastTime: time,
          messages: [msg],
        },
        ...current,
      ];

  storageSet(PERSONAL_MESSAGES_KEY, updated);
  notifyStateChange();
  return updated;
}

export function editPersonalDirectMessage(
  threadId: string,
  messageId: string,
  senderUid: string,
  newText: string
): PersonalDirectThread[] {
  const clean = sanitizeText(newText, 500);
  if (!clean) return loadPersonalMessageThreads();
  const current = loadPersonalMessageThreads();
  const updated = current.map((th) =>
    th.id !== threadId
      ? th
      : {
          ...th,
          messages: th.messages.map((m) =>
            m.id === messageId && m.senderId === senderUid && !m.deleted
              ? { ...m, text: clean, editedAtIso: new Date().toISOString() }
              : m
          ),
        }
  );
  storageSet(PERSONAL_MESSAGES_KEY, updated);
  notifyStateChange();
  return updated;
}

export function deletePersonalDirectMessage(
  threadId: string,
  messageId: string,
  senderUid: string
): PersonalDirectThread[] {
  const current = loadPersonalMessageThreads();
  const updated = current.map((th) =>
    th.id !== threadId
      ? th
      : {
          ...th,
          messages: th.messages.map((m) =>
            m.id === messageId && m.senderId === senderUid
              ? {
                  ...m,
                  text: 'Bu mesaj silindi',
                  deleted: true,
                  imageDataUrl: undefined,
                  audioDataUrl: undefined,
                  editedAtIso: new Date().toISOString(),
                }
              : m
          ),
        }
  );
  storageSet(PERSONAL_MESSAGES_KEY, updated);
  notifyStateChange();
  return updated;
}

export function markPersonalThreadRead(threadId: string, readerUid: string): PersonalDirectThread[] {
  if (!readerUid) return loadPersonalMessageThreads();
  const current = loadPersonalMessageThreads();
  let changed = false;
  const updated = current.map((th) => {
    if (th.id !== threadId) return th;
    const nextMsgs = th.messages.map((m) => {
      const readBy = m.readBy ?? [m.senderId];
      if (readBy.includes(readerUid)) return m;
      changed = true;
      return { ...m, readBy: [...readBy, readerUid] };
    });
    return changed ? { ...th, messages: nextMsgs } : th;
  });
  if (changed) {
    storageSet(PERSONAL_MESSAGES_KEY, updated);
    notifyStateChange();
  }
  return updated;
}

export function searchWorkLifeUsers(
  query: string,
  excludeUid?: string
): WorkLifeUserSearchResult[] {
  const q = query.trim().toLowerCase();
  const byUid = new Map<string, WorkLifeUserSearchResult>();

  // 1. Registered user directory (cross-device synced)
  const dirRaw = storageGet<
    Record<
      string,
      {
        uid: string;
        userIdCode: string;
        displayName: string;
        roleLabel?: string;
        phone?: string;
      }
    >
  >(USER_DIRECTORY_KEY, {});
  for (const entry of Object.values(dirRaw)) {
    if (!entry?.uid || entry.uid === excludeUid) continue;
    byUid.set(entry.uid, {
      uid: entry.uid,
      userIdCode: entry.userIdCode,
      displayName: entry.displayName,
      roleLabel: entry.roleLabel || 'WorkLife İstifadəçi',
      phone: entry.phone,
    });
  }

  // 2. Active jobs participants (employers & workers)
  for (const job of loadJobs()) {
    if (job.employerId && job.employerId !== excludeUid && !byUid.has(job.employerId)) {
      byUid.set(job.employerId, {
        uid: job.employerId,
        displayName: job.employerName,
        roleLabel: 'İşsahibi',
      });
    }
    for (const res of job.reservations) {
      if (res.workerId && res.workerId !== excludeUid && !byUid.has(res.workerId)) {
        byUid.set(res.workerId, {
          uid: res.workerId,
          userIdCode: res.workerIdCode,
          displayName: res.workerName,
          roleLabel: 'Usta / İcraçı',
          phone: res.contactPhone,
        });
      }
    }
  }

  // 3. Material orders participants (markets & couriers)
  for (const ord of loadMarketOrders()) {
    if (ord.storeId && !byUid.has(ord.storeId)) {
      byUid.set(ord.storeId, {
        uid: ord.storeId,
        displayName: ord.storeName,
        roleLabel: 'Market',
      });
    }
    if (ord.courierName) {
      const cid = `courier_${ord.courierName.toLowerCase().replace(/\s+/g, '_')}`;
      if (!byUid.has(cid)) {
        byUid.set(cid, {
          uid: cid,
          displayName: ord.courierName,
          roleLabel: 'Kuryer',
          phone: ord.courierPhone,
        });
      }
    }
  }

  const all = Array.from(byUid.values());
  if (!q) return all.slice(0, 8);
  return all
    .filter((u) => {
      return (
        u.displayName.toLowerCase().includes(q) ||
        (u.userIdCode ?? '').toLowerCase().includes(q) ||
        (u.phone ?? '').toLowerCase().includes(q) ||
        u.roleLabel.toLowerCase().includes(q)
      );
    })
    .slice(0, 8);
}
