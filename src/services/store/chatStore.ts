import type { PortalId } from '../../core/countryConfig.ts';
import { getCurrentLocale, translateForLocale } from '../../core/locales/i18n.tsx';
import { recordAuditEvent, sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { CHAT_THREADS_KEY, PERSONAL_MESSAGES_KEY, notifyStateChange } from './eventBus.ts';
import { sendMaterialOrderMessage } from './marketStore.ts';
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
}

export interface UnifiedChatMessageItem {
  id: string;
  senderName: string;
  senderRole: string;
  text: string;
  time: string;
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

type ThreadMap = Record<string, JobChatMessage[]>;
const CHAT_READ_COUNTS_KEY = 'worklife_chat_read_counts_v3';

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
}): { ok: boolean; messages: JobChatMessage[]; error?: string } {
  const cleanText = sanitizeText(params.text, 500);
  if (!cleanText) {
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
    text: cleanText,
    createdAtIso: new Date().toISOString(),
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
    const isEmployerOwner = job.employerId === params.userUid;
    const isAssignedWorker =
      job.selectedWorkerId === params.userUid ||
      Boolean(job.approvedWorkerIds?.includes(params.userUid)) ||
      job.reservations.some((r) => r.workerId === params.userUid);

    if (
      params.activePortal === 'employer' ||
      params.activePortal === 'worker' ||
      isEmployerOwner ||
      isAssignedWorker
    ) {
      if (job.status === 'assigned' || job.status === 'completed' || job.reservations.length > 0) {
        const threadId = `job_chat_${job.id}`;
        const rawMsgs = loadThreadMessages(threadId);
        const approvedWorker = job.reservations.find(
          (r) => r.status === 'approved' || r.workerId === job.selectedWorkerId
        );
        const mapped: UnifiedChatMessageItem[] = rawMsgs.map((m) => ({
          id: m.id,
          senderName: m.senderName,
          senderRole: m.senderRole,
          text: m.text,
          time: m.createdAtIso.slice(11, 16),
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
    const threadId = `order_chat_${ord.id}`;
    const mapped: UnifiedChatMessageItem[] = ord.messages.map((m, idx) => ({
      id: `${ord.id}-m-${idx}`,
      senderName:
        m.sender === 'worker'
          ? ord.workerName
          : m.sender === 'delivery'
            ? ord.courierName || 'Kuryer'
            : m.sender === 'market'
              ? ord.storeName
              : ord.employerName,
      senderRole: m.sender,
      text: m.text,
      time: m.time,
    }));
    const seenCount = seen[threadId] ?? 0;
    threads.push({
      id: threadId,
      kind: 'order',
      refId: ord.id,
      title: `Material #${ord.jobNumber} · ${ord.storeName}`,
      subtitle: ord.itemsSummary,
      participantsLabel: `Usta: ${ord.workerName} ↔ Market: ${ord.storeName}${
        ord.courierName ? ` ↔ Kuryer: ${ord.courierName}` : ''
      }`,
      messages: mapped,
      lastTime: mapped[mapped.length - 1]?.time ?? ord.createdAtIso.slice(11, 16),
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
  });
  return res.ok;
}

function buildDefaultPersonalThreads(): PersonalDirectThread[] {
  const loc = getCurrentLocale();
  return [
    {
      id: 'dm_elvin_usta',
      peerId: 'peer_elvin',
      peerName: translateForLocale(loc, 'dm.defaultThread1Peer'),
      peerRoleLabel: translateForLocale(loc, 'dm.defaultThread1Role'),
      updatedAtIso: '2026-12-07T10:15:00.000Z',
      lastTime: '10:15',
      messages: [
        {
          id: 'dm_init_1',
          senderId: 'peer_elvin',
          senderName: translateForLocale(loc, 'dm.defaultThread1Peer'),
          text: translateForLocale(loc, 'dm.defaultThread1Msg'),
          createdAtIso: '2026-12-07T10:15:00.000Z',
          time: '10:15',
        },
      ],
    },
    {
      id: 'dm_rashad_kuryer',
      peerId: 'peer_rashad',
      peerName: translateForLocale(loc, 'dm.defaultThread2Peer'),
      peerRoleLabel: translateForLocale(loc, 'dm.defaultThread2Role'),
      updatedAtIso: '2026-12-07T11:02:00.000Z',
      lastTime: '11:02',
      messages: [
        {
          id: 'dm_init_2',
          senderId: 'peer_rashad',
          senderName: translateForLocale(loc, 'dm.defaultThread2Peer'),
          text: translateForLocale(loc, 'dm.defaultThread2Msg'),
          createdAtIso: '2026-12-07T11:02:00.000Z',
          time: '11:02',
        },
      ],
    },
  ];
}

export function loadPersonalMessageThreads(): PersonalDirectThread[] {
  const stored = storageGet<unknown>(PERSONAL_MESSAGES_KEY, null);
  return Array.isArray(stored) && stored.length > 0
    ? (stored as PersonalDirectThread[])
    : buildDefaultPersonalThreads();
}

export function sendPersonalDirectMessage(params: {
  threadId: string;
  senderUid: string;
  senderName: string;
  text: string;
  peerNameIfNew?: string;
  peerRoleIfNew?: string;
}): PersonalDirectThread[] {
  const clean = sanitizeText(params.text, 500);
  if (!clean) return loadPersonalMessageThreads();

  const current = loadPersonalMessageThreads();
  const nowIso = new Date().toISOString();
  const time = new Date().toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' });
  const msg: PersonalDirectMessage = {
    id: `dm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    senderId: params.senderUid,
    senderName: sanitizeText(params.senderName, 80),
    text: clean,
    createdAtIso: nowIso,
    time,
  };

  const exists = current.some((th) => th.id === params.threadId);
  const updated: PersonalDirectThread[] = exists
    ? current.map((th) =>
        th.id === params.threadId
          ? {
              ...th,
              updatedAtIso: nowIso,
              lastTime: time,
              messages: [...th.messages, msg].slice(-60),
            }
          : th
      )
    : [
        {
          id: params.threadId,
          peerId: `peer_${params.threadId}`,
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
