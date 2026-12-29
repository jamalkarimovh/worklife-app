import { recordAuditEvent, sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { recordSystemError, sendExecutiveLetter } from './adminStore.ts';
import { notifyStateChange } from './eventBus.ts';
import { incrementStaffHandledCount } from './staffRolesStore.ts';
import { appendSupportMessage, loadSupportMessages } from './supportStore.ts';

export const OPERATOR_TICKETS_KEY = 'worklife_operator_tickets_v1';
export const OPERATOR_CALLS_KEY = 'worklife_operator_calls_v1';
export const OPERATOR_ESCALATIONS_KEY = 'worklife_operator_escalations_v1';
export const OPERATOR_TASKS_KEY = 'worklife_operator_tasks_v1';
export const OPERATOR_TEMPLATES_KEY = 'worklife_operator_templates_v1';

export type OperatorTicketRole = 'employer' | 'worker' | 'market' | 'delivery';
export type OperatorTicketCategory = 'repair' | 'order' | 'payment' | 'dispatch' | 'general';
export type OperatorTicketStatus = 'open' | 'pending' | 'accepted' | 'resolved';
export type OperatorTicketChannel = 'chat' | 'call';
export type OperatorEscalationTarget = 'shift_lead' | 'coo_ops' | 'tech_support';

export interface OperatorTicketMessage {
  id: string;
  from: 'user' | 'operator' | 'system';
  senderName: string;
  text: string;
  time: string;
  createdAtIso: string;
}

export interface OperatorTicketAttachment {
  id: string;
  label: string;
  dataUrl: string;
  addedAtIso: string;
}

export interface OperatorTicketInternalNote {
  id: string;
  authorName: string;
  text: string;
  time: string;
  createdAtIso: string;
}

export const OPERATOR_TICKET_TAG_PRESETS = [
  '#gecikmə',
  '#ünvan',
  '#material',
  '#təcili',
  '#qaimə',
  '#vip',
] as const;

export interface OperatorSupportTicket {
  id: string;
  ticketNumber: string;
  requesterUid?: string;
  requesterName: string;
  requesterRole: OperatorTicketRole;
  subject: string;
  category: OperatorTicketCategory;
  status: OperatorTicketStatus;
  channel?: OperatorTicketChannel;
  linkedOrderLabel?: string;
  contactPhone?: string;
  urgent?: boolean;
  assignedOperatorId?: string;
  assignedOperatorName?: string;
  linkedJobId?: string;
  syncWithLiveSupport?: boolean;
  tags?: string[];
  attachments?: OperatorTicketAttachment[];
  internalNotes?: OperatorTicketInternalNote[];
  messages: OperatorTicketMessage[];
  createdAtIso: string;
  updatedAtIso: string;
}

export type OperatorCallDisposition =
  | 'resolved'
  | 'no_answer'
  | 'callback_scheduled'
  | 'escalated';

export interface OperatorSipCall {
  id: string;
  ticketId?: string;
  peerName: string;
  peerRole: OperatorTicketRole;
  maskedPhone: string;
  direction: 'inbound' | 'outbound';
  status: 'ringing' | 'active' | 'ended' | 'missed';
  durationSec: number;
  startedAtIso: string;
  endedAtIso?: string;
  operatorName: string;
  disposition?: OperatorCallDisposition;
  callbackDueIso?: string;
  dispositionNote?: string;
}

export interface OperatorEscalationItem {
  id: string;
  target: OperatorEscalationTarget;
  targetLabel: string;
  ticketId?: string;
  ticketNumber?: string;
  summary: string;
  createdBy: string;
  status: 'escalated' | 'resolved';
  createdAtIso: string;
}

export interface OperatorDailyTask {
  id: string;
  title: string;
  priority: 'normal' | 'urgent';
  done: boolean;
  createdAtIso: string;
  completedAtIso?: string;
}

export interface OperatorQuickTemplate {
  id: string;
  title: string;
  body: string;
  category: OperatorTicketCategory;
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

  const extraNotes: OperatorTicketMessage[] = (persistedMeta?.messages ?? []).filter(
    (m) => m.from === 'system'
  );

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
    channel: persistedMeta?.channel || 'chat',
    linkedOrderLabel: persistedMeta?.linkedOrderLabel,
    contactPhone: persistedMeta?.contactPhone || '+994 XX XXX XX XX',
    urgent: persistedMeta?.urgent,
    assignedOperatorId: persistedMeta?.assignedOperatorId,
    assignedOperatorName: persistedMeta?.assignedOperatorName,
    syncWithLiveSupport: true,
    tags: persistedMeta?.tags ?? [],
    attachments: persistedMeta?.attachments ?? [],
    internalNotes: persistedMeta?.internalNotes ?? [],
    messages: [...mappedMessages, ...extraNotes],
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
  channel?: OperatorTicketChannel;
  linkedOrderLabel?: string;
  contactPhone?: string;
  urgent?: boolean;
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
    channel: params.channel || 'chat',
    linkedOrderLabel: params.linkedOrderLabel
      ? sanitizeText(params.linkedOrderLabel, 64)
      : undefined,
    contactPhone: params.contactPhone
      ? sanitizeText(params.contactPhone, 32)
      : '+994 XX XXX XX XX',
    urgent: Boolean(params.urgent),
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
  const ackText = 'Müraciətiniz qəbul edildi, dərhal dispetçerlə əlaqə saxlayıb yoxlayırıq.';

  if (params.ticketId === 'tkt_live_support') {
    appendSupportMessage('agent', ackText);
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
    appendSupportMessage('agent', cleanText);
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

export function appendOperatorTicketSystemNote(params: {
  ticketId: string;
  text: string;
  actorUid: string;
}): OperatorSupportTicket[] {
  const cleanText = sanitizeText(params.text, 280);
  if (!cleanText) return loadOperatorTickets();

  const current = readPersistedTickets();
  const nowIso = new Date().toISOString();
  const noteMsg: OperatorTicketMessage = {
    id: `tmsg_sys_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    from: 'system',
    senderName: 'Sistem',
    text: cleanText,
    time: nowTimeLabel(),
    createdAtIso: nowIso,
  };

  if (params.ticketId === 'tkt_live_support') {
    const prev = current.find((t) => t.id === 'tkt_live_support');
    const prevNotes = (prev?.messages ?? []).filter((m) => m.from === 'system');
    const updatedLive: OperatorSupportTicket = {
      ...(prev ?? buildLiveSupportTicket()),
      id: 'tkt_live_support',
      syncWithLiveSupport: true,
      messages: [...prevNotes, noteMsg],
      updatedAtIso: nowIso,
    };
    savePersistedTickets([updatedLive, ...current.filter((t) => t.id !== 'tkt_live_support')]);
  } else {
    const next = current.map((t) =>
      t.id === params.ticketId
        ? { ...t, messages: [...t.messages, noteMsg], updatedAtIso: nowIso }
        : t
    );
    savePersistedTickets(next);
  }

  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.ticketId,
    summary: `Müraciət qeydi əlavə edildi: ${cleanText}`,
  });
  return loadOperatorTickets();
}

export function toggleOperatorTicketTag(
  ticketId: string,
  tag: string,
  actorUid: string
): OperatorSupportTicket[] {
  const cleanTag = sanitizeText(tag, 32);
  if (!cleanTag) return loadOperatorTickets();
  const normalized = cleanTag.startsWith('#') ? cleanTag : `#${cleanTag}`;
  const current = readPersistedTickets();
  const nowIso = new Date().toISOString();

  const applyToggle = (t: OperatorSupportTicket): OperatorSupportTicket => {
    const prevTags = Array.isArray(t.tags) ? t.tags : [];
    const nextTags = prevTags.includes(normalized)
      ? prevTags.filter((item) => item !== normalized)
      : [...prevTags, normalized];
    return { ...t, tags: nextTags, updatedAtIso: nowIso };
  };

  if (ticketId === 'tkt_live_support') {
    const prev = current.find((t) => t.id === 'tkt_live_support') ?? buildLiveSupportTicket();
    savePersistedTickets([
      applyToggle({ ...prev, id: 'tkt_live_support', syncWithLiveSupport: true }),
      ...current.filter((t) => t.id !== 'tkt_live_support'),
    ]);
  } else {
    savePersistedTickets(current.map((t) => (t.id === ticketId ? applyToggle(t) : t)));
  }

  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: ticketId,
    summary: `Bilet etiketi dəyişdirildi (${normalized})`,
  });
  return loadOperatorTickets();
}

export function addOperatorTicketInternalNote(params: {
  ticketId: string;
  authorName: string;
  text: string;
  actorUid: string;
}): OperatorSupportTicket[] {
  const cleanText = sanitizeText(params.text, 320);
  if (!cleanText) return loadOperatorTickets();
  const nowIso = new Date().toISOString();
  const note: OperatorTicketInternalNote = {
    id: `inote_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    authorName: sanitizeText(params.authorName, 80) || 'Operator & Dispetçer',
    text: cleanText,
    time: nowTimeLabel(),
    createdAtIso: nowIso,
  };
  const current = readPersistedTickets();

  // NOTE: Intentionally NEVER calls appendSupportMessage so clients NEVER see internal whisper notes.
  if (params.ticketId === 'tkt_live_support') {
    const prev = current.find((t) => t.id === 'tkt_live_support') ?? buildLiveSupportTicket();
    const prevNotes = Array.isArray(prev.internalNotes) ? prev.internalNotes : [];
    const updatedLive: OperatorSupportTicket = {
      ...prev,
      id: 'tkt_live_support',
      syncWithLiveSupport: true,
      internalNotes: [...prevNotes, note],
      updatedAtIso: nowIso,
    };
    savePersistedTickets([updatedLive, ...current.filter((t) => t.id !== 'tkt_live_support')]);
  } else {
    savePersistedTickets(
      current.map((t) =>
        t.id === params.ticketId
          ? { ...t, internalNotes: [...(t.internalNotes ?? []), note], updatedAtIso: nowIso }
          : t
      )
    );
  }

  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.ticketId,
    summary: `Daxili gizli qeyd əlavə edildi (${params.ticketId})`,
  });
  return loadOperatorTickets();
}

export function addOperatorTicketAttachment(params: {
  ticketId: string;
  label: string;
  dataUrl: string;
  actorUid: string;
}): OperatorSupportTicket[] {
  const cleanLabel = sanitizeText(params.label, 80) || 'Foto sübut';
  if (!params.dataUrl || !params.dataUrl.startsWith('data:image/')) {
    return loadOperatorTickets();
  }
  const nowIso = new Date().toISOString();
  const attachment: OperatorTicketAttachment = {
    id: `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    label: cleanLabel,
    dataUrl: params.dataUrl,
    addedAtIso: nowIso,
  };
  const current = readPersistedTickets();

  if (params.ticketId === 'tkt_live_support') {
    const prev = current.find((t) => t.id === 'tkt_live_support') ?? buildLiveSupportTicket();
    const prevAtt = Array.isArray(prev.attachments) ? prev.attachments : [];
    savePersistedTickets([
      {
        ...prev,
        id: 'tkt_live_support',
        syncWithLiveSupport: true,
        attachments: [...prevAtt, attachment].slice(-12),
        updatedAtIso: nowIso,
      },
      ...current.filter((t) => t.id !== 'tkt_live_support'),
    ]);
  } else {
    savePersistedTickets(
      current.map((t) =>
        t.id === params.ticketId
          ? { ...t, attachments: [...(t.attachments ?? []), attachment].slice(-12), updatedAtIso: nowIso }
          : t
      )
    );
  }

  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.ticketId,
    summary: `Biletə şəkil sübutu əlavə edildi: ${cleanLabel}`,
  });
  return loadOperatorTickets();
}

export function transferOperatorTicket(params: {
  ticketId: string;
  targetOperatorId: string;
  targetOperatorName: string;
  actorUid: string;
}): OperatorSupportTicket[] {
  const cleanName = sanitizeText(params.targetOperatorName, 80);
  if (!cleanName) return loadOperatorTickets();
  const current = readPersistedTickets();
  const nowIso = new Date().toISOString();
  const noteMsg: OperatorTicketMessage = {
    id: `tmsg_tr_${Date.now().toString(36)}`,
    from: 'system',
    senderName: 'Sistem',
    text: `Müraciət operatora ötürüldü: ${cleanName}`,
    time: nowTimeLabel(),
    createdAtIso: nowIso,
  };

  if (params.ticketId === 'tkt_live_support') {
    const prev = current.find((t) => t.id === 'tkt_live_support') ?? buildLiveSupportTicket();
    const prevSys = (prev.messages ?? []).filter((m) => m.from === 'system');
    savePersistedTickets([
      {
        ...prev,
        id: 'tkt_live_support',
        syncWithLiveSupport: true,
        assignedOperatorId: params.targetOperatorId,
        assignedOperatorName: cleanName,
        messages: [...prevSys, noteMsg],
        updatedAtIso: nowIso,
      },
      ...current.filter((t) => t.id !== 'tkt_live_support'),
    ]);
  } else {
    savePersistedTickets(
      current.map((t) =>
        t.id === params.ticketId
          ? {
              ...t,
              assignedOperatorId: params.targetOperatorId,
              assignedOperatorName: cleanName,
              messages: [...t.messages, noteMsg],
              updatedAtIso: nowIso,
            }
          : t
      )
    );
  }

  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.ticketId,
    summary: `Bilet ötürüldü → ${cleanName} (${params.ticketId})`,
  });
  return loadOperatorTickets();
}

export function mergeOperatorTickets(params: {
  primaryTicketId: string;
  secondaryTicketId: string;
  actorUid: string;
}): OperatorSupportTicket[] {
  if (
    params.primaryTicketId === params.secondaryTicketId ||
    params.secondaryTicketId === 'tkt_live_support'
  ) {
    return loadOperatorTickets();
  }
  const current = readPersistedTickets();
  const secondary = current.find((t) => t.id === params.secondaryTicketId);
  if (!secondary) return loadOperatorTickets();
  const nowIso = new Date().toISOString();

  const mergeNote: OperatorTicketMessage = {
    id: `tmsg_merge_${Date.now().toString(36)}`,
    from: 'system',
    senderName: 'Sistem',
    text: `Təkrar bilet birləşdirildi: ${secondary.ticketNumber} (${secondary.requesterName} — ${secondary.subject})`,
    time: nowTimeLabel(),
    createdAtIso: nowIso,
  };

  if (params.primaryTicketId === 'tkt_live_support') {
    const prev = current.find((t) => t.id === 'tkt_live_support') ?? buildLiveSupportTicket();
    const prevSys = (prev.messages ?? []).filter((m) => m.from === 'system');
    const mergedTags = Array.from(new Set([...(prev.tags ?? []), ...(secondary.tags ?? [])]));
    const mergedInternal = [...(prev.internalNotes ?? []), ...(secondary.internalNotes ?? [])];
    const mergedAttachments = [...(prev.attachments ?? []), ...(secondary.attachments ?? [])].slice(-12);
    const remaining = current.filter(
      (t) => t.id !== 'tkt_live_support' && t.id !== params.secondaryTicketId
    );
    savePersistedTickets([
      {
        ...prev,
        id: 'tkt_live_support',
        syncWithLiveSupport: true,
        tags: mergedTags,
        internalNotes: mergedInternal,
        attachments: mergedAttachments,
        messages: [...prevSys, mergeNote],
        updatedAtIso: nowIso,
      },
      ...remaining,
    ]);
  } else {
    const primary = current.find((t) => t.id === params.primaryTicketId);
    if (!primary) return loadOperatorTickets();
    const mergedTags = Array.from(new Set([...(primary.tags ?? []), ...(secondary.tags ?? [])]));
    const mergedInternal = [...(primary.internalNotes ?? []), ...(secondary.internalNotes ?? [])];
    const mergedAttachments = [
      ...(primary.attachments ?? []),
      ...(secondary.attachments ?? []),
    ].slice(-12);
    const next = current
      .filter((t) => t.id !== params.secondaryTicketId)
      .map((t) =>
        t.id === params.primaryTicketId
          ? {
              ...t,
              tags: mergedTags,
              internalNotes: mergedInternal,
              attachments: mergedAttachments,
              messages: [...t.messages, mergeNote, ...secondary.messages],
              updatedAtIso: nowIso,
            }
          : t
      );
    savePersistedTickets(next);
  }

  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.primaryTicketId,
    summary: `Biletlər birləşdirildi: ${secondary.ticketNumber} → ${params.primaryTicketId}`,
  });
  return loadOperatorTickets();
}

// =========================================================================
// SIP CALL LOG STORE (worklife_operator_calls_v1)
// =========================================================================

export function loadOperatorCalls(): OperatorSipCall[] {
  const raw = storageGet<unknown>(OPERATOR_CALLS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is OperatorSipCall =>
    Boolean(item && typeof item === 'object' && typeof (item as OperatorSipCall).id === 'string')
  );
}

function saveOperatorCalls(calls: OperatorSipCall[]): void {
  storageSet(OPERATOR_CALLS_KEY, calls.slice(0, 100));
  notifyStateChange();
}

export function startOperatorCall(params: {
  ticketId?: string;
  peerName: string;
  peerRole: OperatorTicketRole;
  maskedPhone?: string;
  direction?: 'inbound' | 'outbound';
  operatorName: string;
  actorUid: string;
}): OperatorSipCall {
  const nowIso = new Date().toISOString();
  const call: OperatorSipCall = {
    id: `sip_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    ticketId: params.ticketId,
    peerName: sanitizeText(params.peerName, 80) || 'İstifadəçi',
    peerRole: params.peerRole,
    maskedPhone: sanitizeText(params.maskedPhone || '+994 XX XXX XX XX', 32),
    direction: params.direction || 'outbound',
    status: 'active',
    durationSec: 0,
    startedAtIso: nowIso,
    operatorName: sanitizeText(params.operatorName, 80) || 'Operator & Dispetçer',
  };
  saveOperatorCalls([call, ...loadOperatorCalls()]);
  if (params.ticketId) {
    appendOperatorTicketSystemNote({
      ticketId: params.ticketId,
      text: `SIP zəng başladıldı: ${call.peerName} (${call.maskedPhone})`,
      actorUid: params.actorUid,
    });
  }
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: call.id,
    summary: `SIP zəng başladıldı (${call.direction}): ${call.peerName}`,
  });
  return call;
}

export function endOperatorCall(
  callId: string,
  durationSec: number,
  actorUid: string
): OperatorSipCall[] {
  const safeDuration = Math.max(0, Math.floor(durationSec));
  const nowIso = new Date().toISOString();
  const current = loadOperatorCalls();
  const target = current.find((c) => c.id === callId);
  const next = current.map((c) =>
    c.id === callId
      ? { ...c, status: 'ended' as const, durationSec: safeDuration, endedAtIso: nowIso }
      : c
  );
  saveOperatorCalls(next);
  if (target?.ticketId) {
    appendOperatorTicketSystemNote({
      ticketId: target.ticketId,
      text: `SIP zəng başa çatdı (${safeDuration} san) — ${target.peerName}`,
      actorUid,
    });
  }
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: callId,
    summary: `SIP zəng bitdi (${safeDuration} san)`,
  });
  return next;
}

export function setOperatorCallDisposition(params: {
  callId: string;
  disposition: OperatorCallDisposition;
  note?: string;
  callbackMinutes?: number;
  actorUid: string;
}): OperatorSipCall[] {
  const cleanNote = params.note ? sanitizeText(params.note, 200) : undefined;
  const callbackDueIso =
    params.disposition === 'callback_scheduled' && params.callbackMinutes
      ? new Date(Date.now() + Math.max(1, params.callbackMinutes) * 60_000).toISOString()
      : undefined;
  const current = loadOperatorCalls();
  const target = current.find((c) => c.id === params.callId);
  const next = current.map((c) =>
    c.id === params.callId
      ? {
          ...c,
          disposition: params.disposition,
          dispositionNote: cleanNote,
          callbackDueIso,
        }
      : c
  );
  saveOperatorCalls(next);

  const labelMap: Record<OperatorCallDisposition, string> = {
    resolved: 'Həll olundu',
    no_answer: 'Cavab vermədi',
    callback_scheduled: `${params.callbackMinutes || 10} dəq sonra geri zəng`,
    escalated: 'Eskalasiya olundu',
  };

  if (target?.ticketId) {
    appendOperatorTicketSystemNote({
      ticketId: target.ticketId,
      text: `Zəng nəticəsi: ${labelMap[params.disposition]}${cleanNote ? ` — ${cleanNote}` : ''}`,
      actorUid: params.actorUid,
    });
  }

  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: params.callId,
    summary: `SIP zəng nəticəsi: ${labelMap[params.disposition]}`,
  });
  return next;
}

// =========================================================================
// ESCALATIONS STORE (worklife_operator_escalations_v1)
// =========================================================================

const ESCALATION_TARGET_LABELS: Record<OperatorEscalationTarget, string> = {
  shift_lead: 'Növbə Rəhbəri',
  coo_ops: 'COO / Əməliyyat Rəhbəri',
  tech_support: 'Texniki Dəstək',
};

export function loadOperatorEscalations(): OperatorEscalationItem[] {
  const raw = storageGet<unknown>(OPERATOR_ESCALATIONS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is OperatorEscalationItem =>
    Boolean(
      item && typeof item === 'object' && typeof (item as OperatorEscalationItem).id === 'string'
    )
  );
}

function saveOperatorEscalations(items: OperatorEscalationItem[]): void {
  storageSet(OPERATOR_ESCALATIONS_KEY, items.slice(0, 100));
  notifyStateChange();
}

export function createOperatorEscalation(params: {
  target: OperatorEscalationTarget;
  ticketId?: string;
  ticketNumber?: string;
  summary: string;
  createdBy: string;
  operatorId?: string;
  actorUid: string;
}): OperatorEscalationItem {
  const nowIso = new Date().toISOString();
  const targetLabel = ESCALATION_TARGET_LABELS[params.target];
  const cleanSummary = sanitizeText(params.summary, 240) || 'Təcili əməliyyat eskalasiyası';
  const item: OperatorEscalationItem = {
    id: `esc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    target: params.target,
    targetLabel,
    ticketId: params.ticketId,
    ticketNumber: params.ticketNumber,
    summary: cleanSummary,
    createdBy: sanitizeText(params.createdBy, 80) || 'Operator & Dispetçer',
    status: 'escalated',
    createdAtIso: nowIso,
  };
  saveOperatorEscalations([item, ...loadOperatorEscalations()]);

  const refPrefix = params.ticketNumber ? `${params.ticketNumber} · ` : '';
  if (params.target === 'tech_support') {
    recordSystemError({
      source: 'system',
      severity: 'warning',
      title: `Texniki Dəstək Eskalasiyası: ${refPrefix}${cleanSummary.slice(0, 60)}`,
      details: `${cleanSummary} (Göndərən: ${item.createdBy})`,
    });
  } else {
    sendExecutiveLetter({
      title: `Təcili Eskalasiya → ${targetLabel}${params.ticketNumber ? ` (${params.ticketNumber})` : ''}`,
      body: `${cleanSummary}\nGöndərən: ${item.createdBy}`,
      kind: 'warning',
      targetScope: 'all',
      senderName: item.createdBy,
      senderRole: 'admin',
      actorUid: params.actorUid,
    });
  }

  if (params.ticketId) {
    appendOperatorTicketSystemNote({
      ticketId: params.ticketId,
      text: `${targetLabel} ünvanına eskalasiya olundu: ${cleanSummary}`,
      actorUid: params.actorUid,
    });
  }
  if (params.operatorId) {
    incrementStaffHandledCount(params.operatorId);
  }
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: item.id,
    summary: `Eskalasiya (${targetLabel}): ${refPrefix}${cleanSummary}`,
  });
  return item;
}

export function resolveOperatorEscalation(
  id: string,
  actorUid: string
): OperatorEscalationItem[] {
  const next = loadOperatorEscalations().map((e) =>
    e.id === id ? { ...e, status: 'resolved' as const } : e
  );
  saveOperatorEscalations(next);
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: id,
    summary: `Eskalasiya həll edildi (${id})`,
  });
  return next;
}

// =========================================================================
// DAILY SHIFT TASKS STORE (worklife_operator_tasks_v1)
// =========================================================================

export function loadOperatorDailyTasks(): OperatorDailyTask[] {
  const raw = storageGet<unknown>(OPERATOR_TASKS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is OperatorDailyTask =>
    Boolean(item && typeof item === 'object' && typeof (item as OperatorDailyTask).id === 'string')
  );
}

function saveOperatorDailyTasks(tasks: OperatorDailyTask[]): void {
  storageSet(OPERATOR_TASKS_KEY, tasks.slice(0, 100));
  notifyStateChange();
}

export function addOperatorDailyTask(params: {
  title: string;
  priority?: 'normal' | 'urgent';
  actorUid: string;
}): OperatorDailyTask | null {
  const cleanTitle = sanitizeText(params.title, 160);
  if (!cleanTitle) return null;
  const task: OperatorDailyTask = {
    id: `tsk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    title: cleanTitle,
    priority: params.priority || 'normal',
    done: false,
    createdAtIso: new Date().toISOString(),
  };
  saveOperatorDailyTasks([task, ...loadOperatorDailyTasks()]);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: task.id,
    summary: `Gündəlik operator tapşırığı əlavə edildi: ${cleanTitle}`,
  });
  return task;
}

export function toggleOperatorDailyTask(taskId: string): OperatorDailyTask[] {
  const nowIso = new Date().toISOString();
  const next = loadOperatorDailyTasks().map((t) =>
    t.id === taskId
      ? { ...t, done: !t.done, completedAtIso: !t.done ? nowIso : undefined }
      : t
  );
  saveOperatorDailyTasks(next);
  return next;
}

export function deleteOperatorDailyTask(taskId: string): OperatorDailyTask[] {
  const next = loadOperatorDailyTasks().filter((t) => t.id !== taskId);
  saveOperatorDailyTasks(next);
  return next;
}

// =========================================================================
// QUICK-REPLY TEMPLATES STORE (worklife_operator_templates_v1)
// =========================================================================

const DEFAULT_OPERATOR_TEMPLATES: OperatorQuickTemplate[] = [
  {
    id: 'tpl_default_dispatch',
    title: 'Dispetçerlə dəqiqləşdirmə',
    body: 'Salam, dərhal dispetçerlə əlaqə saxlayıb usta ilə dəqiqləşdirirəm. Zəhmət olmasa gözləyin.',
    category: 'dispatch',
  },
  {
    id: 'tpl_default_accepted',
    title: 'Müraciət qəbul olundu',
    body: 'Müraciətiniz qəbul edildi, sifariş statusu nəzarət altındadır.',
    category: 'general',
  },
  {
    id: 'tpl_default_courier',
    title: 'Kuryer marşrutu aktivdir',
    body: 'Kuryer marşrutu təsdiqləndi, xəritədən canlı izləyə bilərsiniz.',
    category: 'order',
  },
  {
    id: 'tpl_default_closing',
    title: 'Yekun təşəkkür',
    body: 'Təşəkkür edirik! Başqa kömək lazım olarsa bizə yaza və ya zəng edə bilərsiniz.',
    category: 'general',
  },
];

export function loadOperatorTemplates(): OperatorQuickTemplate[] {
  const raw = storageGet<unknown>(OPERATOR_TEMPLATES_KEY, null);
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_OPERATOR_TEMPLATES;
  }
  const valid = raw.filter((item): item is OperatorQuickTemplate =>
    Boolean(
      item && typeof item === 'object' && typeof (item as OperatorQuickTemplate).id === 'string'
    )
  );
  return valid.length > 0 ? valid : DEFAULT_OPERATOR_TEMPLATES;
}

function saveOperatorTemplates(templates: OperatorQuickTemplate[]): void {
  storageSet(OPERATOR_TEMPLATES_KEY, templates.slice(0, 60));
  notifyStateChange();
}

export function addOperatorTemplate(params: {
  title: string;
  body: string;
  category?: OperatorTicketCategory;
}): OperatorQuickTemplate | null {
  const cleanTitle = sanitizeText(params.title, 60);
  const cleanBody = sanitizeText(params.body, 320);
  if (!cleanTitle || !cleanBody) return null;
  const tpl: OperatorQuickTemplate = {
    id: `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    title: cleanTitle,
    body: cleanBody,
    category: params.category || 'general',
  };
  saveOperatorTemplates([tpl, ...loadOperatorTemplates()]);
  return tpl;
}

export function deleteOperatorTemplate(templateId: string): OperatorQuickTemplate[] {
  const next = loadOperatorTemplates().filter((t) => t.id !== templateId);
  saveOperatorTemplates(next.length > 0 ? next : DEFAULT_OPERATOR_TEMPLATES);
  return loadOperatorTemplates();
}

// =========================================================================
// OPERATOR PANEL PREFERENCES & 4 THEMES (worklife_operator_prefs_v1)
// =========================================================================

export const OPERATOR_PREFS_KEY = 'worklife_operator_prefs_v1';

export type OperatorThemeId =
  | 'deep-teal'
  | 'emerald-forest'
  | 'royal-violet'
  | 'daylight-slate'
  | 'titanium-3d';
export type OperatorDensity = 'compact' | 'comfortable';

export interface OperatorPanelPrefs {
  themeId: OperatorThemeId;
  density: OperatorDensity;
  soundAlerts: boolean;
  desktopNotifications: boolean;
  sipAutoAnswer: boolean;
  sipMicHighSensitivity: boolean;
  autoAcceptQueue: boolean;
  shiftNote: string;
}

export const DEFAULT_OPERATOR_PREFS: OperatorPanelPrefs = {
  themeId: 'deep-teal',
  density: 'compact',
  soundAlerts: true,
  desktopNotifications: true,
  sipAutoAnswer: false,
  sipMicHighSensitivity: true,
  autoAcceptQueue: false,
  shiftNote: '',
};

const VALID_THEMES = new Set<OperatorThemeId>([
  'deep-teal',
  'emerald-forest',
  'royal-violet',
  'daylight-slate',
  'titanium-3d',
]);

export function loadOperatorPrefs(): OperatorPanelPrefs {
  const raw = storageGet<Partial<OperatorPanelPrefs> | null>(OPERATOR_PREFS_KEY, null);
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_OPERATOR_PREFS };
  const themeId: OperatorThemeId =
    raw.themeId && VALID_THEMES.has(raw.themeId) ? raw.themeId : DEFAULT_OPERATOR_PREFS.themeId;
  const density: OperatorDensity = raw.density === 'comfortable' ? 'comfortable' : 'compact';
  return {
    themeId,
    density,
    soundAlerts: typeof raw.soundAlerts === 'boolean' ? raw.soundAlerts : true,
    desktopNotifications:
      typeof raw.desktopNotifications === 'boolean' ? raw.desktopNotifications : true,
    sipAutoAnswer: typeof raw.sipAutoAnswer === 'boolean' ? raw.sipAutoAnswer : false,
    sipMicHighSensitivity:
      typeof raw.sipMicHighSensitivity === 'boolean' ? raw.sipMicHighSensitivity : true,
    autoAcceptQueue: typeof raw.autoAcceptQueue === 'boolean' ? raw.autoAcceptQueue : false,
    shiftNote: typeof raw.shiftNote === 'string' ? sanitizeText(raw.shiftNote, 240) : '',
  };
}

export function saveOperatorPrefs(partial: Partial<OperatorPanelPrefs>): OperatorPanelPrefs {
  const current = loadOperatorPrefs();
  const next: OperatorPanelPrefs = {
    ...current,
    ...partial,
    themeId:
      partial.themeId && VALID_THEMES.has(partial.themeId) ? partial.themeId : current.themeId,
    density:
      partial.density === 'comfortable' || partial.density === 'compact'
        ? partial.density
        : current.density,
    shiftNote:
      typeof partial.shiftNote === 'string'
        ? sanitizeText(partial.shiftNote, 240)
        : current.shiftNote,
  };
  storageSet(OPERATOR_PREFS_KEY, next);
  notifyStateChange();
  return next;
}

export function resetOperatorPrefs(): OperatorPanelPrefs {
  const next = { ...DEFAULT_OPERATOR_PREFS };
  storageSet(OPERATOR_PREFS_KEY, next);
  notifyStateChange();
  return next;
}
