import { recordAuditEvent } from '../../core/auditLedger.ts';
import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { notifyStateChange } from './eventBus.ts';
import type { StaffRoleId } from './staffRolesStore.ts';

export type ExchangeRoleKey = StaffRoleId | 'admin' | 'super_admin' | 'all_roles';
export type StaffExchangeKind = 'message' | 'document' | 'approval' | 'task_handoff';
export type StaffExchangePriority = 'normal' | 'high' | 'urgent';
export type StaffExchangeStatus = 'open' | 'in_progress' | 'approved' | 'rejected' | 'completed';

export interface StaffExchangeReply {
  id: string;
  authorRole: ExchangeRoleKey;
  authorName: string;
  text: string;
  createdAtIso: string;
  systemNote?: boolean;
}

export interface StaffExchangeAttachment {
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}

export interface StaffExchangeItem {
  id: string;
  serialCode: string;
  kind: StaffExchangeKind;
  priority: StaffExchangePriority;
  status: StaffExchangeStatus;
  fromRole: StaffRoleId | 'admin' | 'super_admin';
  fromName: string;
  toRole: ExchangeRoleKey;
  subject: string;
  body: string;
  refCode?: string;
  attachment?: StaffExchangeAttachment;
  replies: StaffExchangeReply[];
  createdAtIso: string;
  updatedAtIso: string;
}

export const STAFF_EXCHANGE_KEY = 'worklife_staff_exchange_v1';

export const EXCHANGE_ROLE_LABELS: Record<ExchangeRoleKey, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  director: 'Direktor',
  operator_dispatch_tech: 'Operator & Dispetçer',
  marketing_analytics: 'Marketinq & Analitika',
  finance_accounting: 'Maliyyə & Mühasibat',
  partner_kyc: 'Tərəfdaşlıq & KYC',
  hr_manager: 'HR & Heyət',
  moderation_safety: 'Moderasiya & Təhlükəsizlik',
  dispute_legal: 'Mübahisə & Arbitraj',
  security_cyber: 'Təhlükəsizlik (SOC)',
  all_roles: 'Bütün Vəzifələr',
};

export const EXCHANGE_KIND_LABELS: Record<StaffExchangeKind, string> = {
  message: 'Yazışma',
  document: 'Sənəd Mübadiləsi',
  approval: 'Təsdiq Sorğusu',
  task_handoff: 'İş Yönləndirmə',
};

export const EXCHANGE_STATUS_LABELS: Record<StaffExchangeStatus, string> = {
  open: 'Açıq / Gözləyir',
  in_progress: 'İcrada',
  approved: 'Təsdiqləndi ✓',
  rejected: 'Rədd Edildi',
  completed: 'Tamamlandı ✓',
};

export const EXCHANGE_PRIORITY_LABELS: Record<StaffExchangePriority, string> = {
  normal: 'Standart',
  high: 'Yüksək',
  urgent: 'Təcili',
};

export function loadStaffExchangeItems(): StaffExchangeItem[] {
  const list = storageGet<StaffExchangeItem[]>(STAFF_EXCHANGE_KEY, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso));
}

function saveStaffExchangeItems(items: StaffExchangeItem[]): StaffExchangeItem[] {
  const trimmed = items.slice(0, 200);
  storageSet(STAFF_EXCHANGE_KEY, trimmed);
  notifyStateChange();
  return trimmed;
}

export function createStaffExchangeItem(params: {
  kind: StaffExchangeKind;
  priority: StaffExchangePriority;
  fromRole: StaffRoleId | 'admin' | 'super_admin';
  fromName: string;
  toRole: ExchangeRoleKey;
  subject: string;
  body: string;
  refCode?: string;
  attachment?: StaffExchangeAttachment;
  actorUid: string;
}): StaffExchangeItem {
  const current = loadStaffExchangeItems();
  const nowIso = new Date().toISOString();
  const year = new Date().getFullYear();
  const serialSeq = String(current.length + 101).padStart(3, '0');
  const serialCode = `EX-${year}-${serialSeq}`;
  const item: StaffExchangeItem = {
    id: `ex_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    serialCode,
    kind: params.kind,
    priority: params.priority,
    status: 'open',
    fromRole: params.fromRole,
    fromName: sanitizeText(params.fromName, 80) || EXCHANGE_ROLE_LABELS[params.fromRole],
    toRole: params.toRole,
    subject: sanitizeText(params.subject, 120),
    body: sanitizeText(params.body, 1500),
    refCode: params.refCode ? sanitizeText(params.refCode, 60) : undefined,
    attachment: params.attachment,
    replies: [],
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
  saveStaffExchangeItems([item, ...current]);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: serialCode,
    summary: `Vəzifə mübadiləsi (${EXCHANGE_KIND_LABELS[params.kind]}): ${EXCHANGE_ROLE_LABELS[params.fromRole]} → ${EXCHANGE_ROLE_LABELS[params.toRole]} · ${item.subject}`,
  });
  return item;
}

export function replyStaffExchangeItem(params: {
  itemId: string;
  authorRole: StaffRoleId | 'admin' | 'super_admin';
  authorName: string;
  text: string;
  actorUid: string;
}): StaffExchangeItem[] {
  const cleanText = sanitizeText(params.text, 800);
  if (!cleanText) return loadStaffExchangeItems();
  const nowIso = new Date().toISOString();
  const current = loadStaffExchangeItems();
  const updated = current.map((item) => {
    if (item.id !== params.itemId) return item;
    const reply: StaffExchangeReply = {
      id: `exr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      authorRole: params.authorRole,
      authorName: sanitizeText(params.authorName, 80) || EXCHANGE_ROLE_LABELS[params.authorRole],
      text: cleanText,
      createdAtIso: nowIso,
    };
    return {
      ...item,
      replies: [...item.replies, reply],
      updatedAtIso: nowIso,
    };
  });
  const target = current.find((i) => i.id === params.itemId);
  if (target) {
    recordAuditEvent({
      actorUid: params.actorUid,
      action: 'ADMIN_ACTION',
      targetId: target.serialCode,
      summary: `Vəzifə mübadiləsinə cavab (${target.serialCode}): ${EXCHANGE_ROLE_LABELS[params.authorRole]}`,
    });
  }
  return saveStaffExchangeItems(updated);
}

export function updateStaffExchangeStatus(params: {
  itemId: string;
  status: StaffExchangeStatus;
  actorRole: StaffRoleId | 'admin' | 'super_admin';
  actorName: string;
  actorUid: string;
  note?: string;
}): StaffExchangeItem[] {
  const nowIso = new Date().toISOString();
  const current = loadStaffExchangeItems();
  const updated = current.map((item) => {
    if (item.id !== params.itemId) return item;
    const statusNote: StaffExchangeReply = {
      id: `exs_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      authorRole: params.actorRole,
      authorName: sanitizeText(params.actorName, 80) || EXCHANGE_ROLE_LABELS[params.actorRole],
      text: params.note
        ? `Status: ${EXCHANGE_STATUS_LABELS[params.status]} — ${sanitizeText(params.note, 220)}`
        : `Status dəyişdirildi: ${EXCHANGE_STATUS_LABELS[params.status]}`,
      createdAtIso: nowIso,
      systemNote: true,
    };
    return {
      ...item,
      status: params.status,
      replies: [...item.replies, statusNote],
      updatedAtIso: nowIso,
    };
  });
  const target = current.find((i) => i.id === params.itemId);
  if (target) {
    recordAuditEvent({
      actorUid: params.actorUid,
      action: 'ADMIN_ACTION',
      targetId: target.serialCode,
      summary: `Vəzifə mübadiləsi statusu (${target.serialCode}): ${EXCHANGE_STATUS_LABELS[params.status]}`,
    });
  }
  return saveStaffExchangeItems(updated);
}

export function forwardStaffExchangeItem(params: {
  itemId: string;
  toRole: ExchangeRoleKey;
  actorRole: StaffRoleId | 'admin' | 'super_admin';
  actorName: string;
  actorUid: string;
  note?: string;
}): StaffExchangeItem[] {
  const nowIso = new Date().toISOString();
  const current = loadStaffExchangeItems();
  const updated = current.map((item) => {
    if (item.id !== params.itemId) return item;
    const fwdNote: StaffExchangeReply = {
      id: `exf_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      authorRole: params.actorRole,
      authorName: sanitizeText(params.actorName, 80) || EXCHANGE_ROLE_LABELS[params.actorRole],
      text: `Yönləndirildi → ${EXCHANGE_ROLE_LABELS[params.toRole]}${
        params.note ? `: ${sanitizeText(params.note, 240)}` : ''
      }`,
      createdAtIso: nowIso,
      systemNote: true,
    };
    return {
      ...item,
      toRole: params.toRole,
      status: 'open' as const,
      replies: [...item.replies, fwdNote],
      updatedAtIso: nowIso,
    };
  });
  const target = current.find((i) => i.id === params.itemId);
  if (target) {
    recordAuditEvent({
      actorUid: params.actorUid,
      action: 'ADMIN_ACTION',
      targetId: target.serialCode,
      summary: `İş yönləndirildi (${target.serialCode}): ${EXCHANGE_ROLE_LABELS[params.actorRole]} → ${EXCHANGE_ROLE_LABELS[params.toRole]}`,
    });
  }
  return saveStaffExchangeItems(updated);
}
