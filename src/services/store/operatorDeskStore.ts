import { recordAuditEvent, sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { notifyStateChange } from './eventBus.ts';
import { incrementStaffHandledCount } from './staffRolesStore.ts';
import { appendSupportMessage, loadSupportMessages } from './supportStore.ts';

export const OPERATOR_TICKETS_KEY = 'worklife_operator_tickets_v1';

export type OperatorTicketRole = 'employer' | 'worker' | 'market' | 'delivery';
export type OperatorTicketCategory = 'repair' | 'order' | 'payment' | 'dispatch' | 'general';
export type OperatorTicketStatus = 'open' | 'pending' | 'accepted' | 'resolved';

export interface OperatorTicketMessage {
  id: string;
  from: 'user' | 'operator';
  senderName: string;
  text: string;
  time: string;
  createdAtIso: string;
}

export interface OperatorSupportTicket {
  id: string;
  ticketNumber: string;
  requesterUid?: string;
  requesterName: string;
  requesterRole: OperatorTicketRole;
  subject: string;
  category: OperatorTicketCategory;
  status: OperatorTicketStatus;
  assignedOperatorId?: string;
  assignedOperatorName?: string;
  linkedJobId?: string;
  syncWithLiveSupport?: boolean;
  messages: OperatorTicketMessage[];
  createdAtIso: string;
  updatedAtIso: string;
}

function nowTimeLabel(): string {
  try {
    return new Date().toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return new Date().toISOString().slice(11, 16);
  }
}

function readPersistedTickets(): OperatorSupportTicket[] {
  const raw = storageGet<unknown>(OPERATOR_TICKETS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is OperatorSupportTicket =>
    Boolean(item && typeof item === 'object' && typeof (item as OperatorSupportTicket).id === 'string')
  );
}

function savePersistedTickets(tickets: OperatorSupportTicket[]): void {
  storageSet(OPERATOR_TICKETS_KEY, tickets.slice(0, 120));
  notifyStateChange();
}

export function formatOperatorTicketRoleAz(role: OperatorTicketRole): string {
  switch (role) {
    case 'worker':
      return 'Usta';
    case 'market':
      return 'Market';
    case 'delivery':
      return 'Kuryer';
    default:
      return 'İşsahibi';
  }
}

export function formatOperatorTicketStatusAz(status: OperatorTicketStatus): string {
  switch (status) {
    case 'open':
      return 'Açıq';
    case 'pending':
      return 'Gözləmədə';
    case 'accepted':
      return 'Qəbul edildi';
    case 'resolved':
      return 'Həll edildi';
  }
}

function buildLiveSupportTicket(persistedMeta?: OperatorSupportTicket): OperatorSupportTicket {
  const liveMsgs = loadSupportMessages();
  const hasUserMsgs = liveMsgs.some((m) => m.from === 'user');
  const lastMsg = liveMsgs[liveMsgs.length - 1];
  const mappedMessages: OperatorTicketMessage[] = liveMsgs.map((m) => ({
    id: m.id,
    from: m.from === 'user' ? 'user' : 'operator',
    senderName: m.from === 'user' ? 'İstifadəçi' : 'Operator & Dispetçer',
    text: m.text,
    time: m.time,
    createdAtIso: persistedMeta?.updatedAtIso ?? new Date(0).toISOString(),
  }));

  const defaultStatus: OperatorTicketStatus =
    persistedMeta?.status ??
    (hasUserMsgs && lastMsg?.from === 'user'
      ? 'open'
      : hasUserMsgs
        ? 'accepted'
        : 'pending');

  const lastUserMsg = [...liveMsgs].reverse().find((m) => m.from === 'user');

  return {
    id: 'tkt_live_support',
    ticketNumber: persistedMeta?.ticketNumber || '#WL-LIVE',
    requesterUid: persistedMeta?.requesterUid,
    requesterName: persistedMeta?.requesterName || 'Canlı Dəstək Xətti',
    requesterRole: persistedMeta?.requesterRole || 'employer',
    subject:
      lastUserMsg?.text?.slice(0, 64) ||
      persistedMeta?.subject ||
      'Tətbiq daxilindən canlı müraciət axını',
    category: persistedMeta?.category || 'general',
    status: defaultStatus,
    assignedOperatorId: persistedMeta?.assignedOperatorId,
    assignedOperatorName: persistedMeta?.assignedOperatorName,
    syncWithLiveSupport: true,
    messages: mappedMessages,
    createdAtIso: persistedMeta?.createdAtIso || new Date(0).toISOString(),
    updatedAtIso: persistedMeta?.updatedAtIso || new Date(0).toISOString(),
  };
}

export function loadOperatorTickets(): OperatorSupportTicket[] {
  const persisted = readPersistedTickets();
  const liveMeta = persisted.find((t) => t.id === 'tkt_live_support');
  const customTickets = persisted.filter((t) => t.id !== 'tkt_live_support');
  const liveThread = buildLiveSupportTicket(liveMeta);
  const hasRealLiveUser = loadSupportMessages().some((m) => m.from === 'user');
  if (hasRealLiveUser || liveMeta || customTickets.length === 0) {
    return [liveThread, ...customTickets];
  }
  return [liveThread, ...customTickets];
}

export function createOperatorTicket(params: {
  requesterUid?: string;
  requesterName: string;
  requesterRole: OperatorTicketRole;
  subject: string;
  category?: OperatorTicketCategory;
  initialMessage?: string;
  linkedJobId?: string;
  actorUid: string;
}): OperatorSupportTicket | null {
  const cleanName = sanitizeText(params.requesterName, 80);
  const cleanSubject = sanitizeText(params.subject, 140);
  if (!cleanName || !cleanSubject) return null;

  const current = readPersistedTickets();
  const nextNum = 1040 + current.length + 1;
  const nowIso = new Date().toISOString();
  const timeLabel = nowTimeLabel();
  const msgText = sanitizeText(params.initialMessage || cleanSubject, 360);

  const created: OperatorSupportTicket = {
    id: `tkt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    ticketNumber: `#${nextNum}`,
    requesterUid: params.requesterUid,
    requesterName: cleanName,
    requesterRole: params.requesterRole,
    subject: cleanSubject,
    category: params.category || 'general',
    status: 'open',
    linkedJobId: params.linkedJobId,
    messages: [
      {
        id: `tmsg_${Date.now().toString(36)}`,
        from: 'user',
        senderName: cleanName,
        text: msgText,
        time: timeLabel,
        createdAtIso: nowIso,
      },
    ],
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  savePersistedTickets([created, ...current]);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: created.id,
    summary: `Yeni müraciət yaradıldı (${created.ticketNumber}): ${cleanName} — ${cleanSubject}`,
  });
  return created;
}

export function acceptOperatorTicket(params: {
  ticketId: string;
  operatorId: string;
  operatorName: string;
  actorUid: string;
}): OperatorSupportTicket[] {
  const current = readPersistedTickets();
  const nowIso = new Date().toISOString();
  const timeLabel = nowTimeLabel();
  const ackText = `${params.operatorName} müraciətinizi qəbul etdi. Dərhal yoxlayırıq.`;

  if (params.ticketId === 'tkt_live_support') {
    appendSupportMessage('agent', `[${params.operatorName}] ${ackText}`);
    const prev = current.find((t) => t.id === 'tkt_live_support');
    const updatedLive: OperatorSupportTicket = {
      ...(prev ?? buildLiveSupportTicket()),
      id: 'tkt_live_support',
      status: 'accepted',
      assignedOperatorId: params.operatorId,
      assignedOperatorName: params.operatorName,
      syncWithLiveSupport: true,
      updatedAtIso: nowIso,
    };
    const next = [updatedLive, ...current.filter((t) => t.id !== 'tkt_live_support')];
    savePersistedTickets(next);
  } else {
    const next = current.map((t) => {
      if (t.id !== params.ticketId) return t;
      return {
        ...t,
        status: 'accepted' as const,
        assignedOperatorId: params.operatorId,
        assignedOperatorName: params.operatorName,
        updatedAtIso: nowIso,
        messages: [
          ...t.messages,
          {
            id: `tmsg_${Date.now().toString(36)}`,
            from: 'operator' as const,
            senderName: params.operatorName,
            text: ackText,
            time: timeLabel,
            createdAtIso: nowIso,
          },
        ],
      };
    });
    savePersistedTickets(next);
  }

  incrementStaffHandledCount(params.operatorId);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.ticketId,
    summary: `Operator müraciəti qəbul etdi: ${params.operatorName} (${params.ticketId})`,
  });
  return loadOperatorTickets();
}

export function replyToOperatorTicket(params: {
  ticketId: string;
  text: string;
  operatorId: string;
  operatorName: string;
  actorUid: string;
}): OperatorSupportTicket[] {
  const cleanText = sanitizeText(params.text, 400);
  if (!cleanText) return loadOperatorTickets();

  const current = readPersistedTickets();
  const nowIso = new Date().toISOString();
  const timeLabel = nowTimeLabel();

  if (params.ticketId === 'tkt_live_support') {
    appendSupportMessage('agent', `[${params.operatorName}] ${cleanText}`);
    const prev = current.find((t) => t.id === 'tkt_live_support');
    const updatedLive: OperatorSupportTicket = {
      ...(prev ?? buildLiveSupportTicket()),
      id: 'tkt_live_support',
      status: 'accepted',
      assignedOperatorId: params.operatorId,
      assignedOperatorName: params.operatorName,
      syncWithLiveSupport: true,
      updatedAtIso: nowIso,
    };
    savePersistedTickets([updatedLive, ...current.filter((t) => t.id !== 'tkt_live_support')]);
  } else {
    const next = current.map((t) => {
      if (t.id !== params.ticketId) return t;
      return {
        ...t,
        status: t.status === 'resolved' ? ('resolved' as const) : ('accepted' as const),
        assignedOperatorId: params.operatorId,
        assignedOperatorName: params.operatorName,
        updatedAtIso: nowIso,
        messages: [
          ...t.messages,
          {
            id: `tmsg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            from: 'operator' as const,
            senderName: params.operatorName,
            text: cleanText,
            time: timeLabel,
            createdAtIso: nowIso,
          },
        ],
      };
    });
    savePersistedTickets(next);
  }

  incrementStaffHandledCount(params.operatorId);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.ticketId,
    summary: `Operator müraciətə cavab yazdı: ${params.operatorName} (${params.ticketId})`,
  });
  return loadOperatorTickets();
}

export function resolveOperatorTicket(params: {
  ticketId: string;
  actorUid: string;
}): OperatorSupportTicket[] {
  const current = readPersistedTickets();
  const nowIso = new Date().toISOString();

  if (params.ticketId === 'tkt_live_support') {
    const prev = current.find((t) => t.id === 'tkt_live_support');
    const updatedLive: OperatorSupportTicket = {
      ...(prev ?? buildLiveSupportTicket()),
      id: 'tkt_live_support',
      status: 'resolved',
      syncWithLiveSupport: true,
      updatedAtIso: nowIso,
    };
    savePersistedTickets([updatedLive, ...current.filter((t) => t.id !== 'tkt_live_support')]);
  } else {
    savePersistedTickets(
      current.map((t) =>
        t.id === params.ticketId ? { ...t, status: 'resolved' as const, updatedAtIso: nowIso } : t
      )
    );
  }

  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.ticketId,
    summary: `Müraciət həll edildi (${params.ticketId})`,
  });
  return loadOperatorTickets();
}

export function reopenOperatorTicket(params: {
  ticketId: string;
  actorUid: string;
}): OperatorSupportTicket[] {
  const current = readPersistedTickets();
  const nowIso = new Date().toISOString();
  if (params.ticketId === 'tkt_live_support') {
    const prev = current.find((t) => t.id === 'tkt_live_support');
    const updatedLive: OperatorSupportTicket = {
      ...(prev ?? buildLiveSupportTicket()),
      id: 'tkt_live_support',
      status: 'open',
      syncWithLiveSupport: true,
      updatedAtIso: nowIso,
    };
    savePersistedTickets([updatedLive, ...current.filter((t) => t.id !== 'tkt_live_support')]);
  } else {
    savePersistedTickets(
      current.map((t) =>
        t.id === params.ticketId ? { ...t, status: 'open' as const, updatedAtIso: nowIso } : t
      )
    );
  }
  return loadOperatorTickets();
}
