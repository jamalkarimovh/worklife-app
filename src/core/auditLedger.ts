import { storageGet, storageRemove, storageSet } from './storage.ts';

export type AuditAction =
  | 'AUTH_LOGIN'
  | 'PASSWORD_CHANGED'
  | 'PASSWORD_RESET'
  | 'ACCOUNT_DELETED'
  | 'JOB_CREATED'
  | 'JOB_UPDATED'
  | 'JOB_RESERVED'
  | 'WORKER_APPROVED_MAP_REMOVED'
  | 'WORKER_REJECTED'
  | 'JOB_REOPENED'
  | 'JOB_CANCELLED'
  | 'JOB_MARKETS_ENABLED'
  | 'JOB_MARKETS_DISABLED'
  | 'MARKET_STORE_CREATED'
  | 'MARKET_ORDER_SENT'
  | 'MARKET_ORDER_APPROVED'
  | 'MARKET_ORDER_REJECTED'
  | 'MATERIAL_QR_DISPATCHED'
  | 'MATERIAL_RECEIVED'
  | 'PAYMENT_ESCROW_LOCKED'
  | 'WALLET_TOPUP'
  | 'WALLET_WITHDRAW'
  | 'SUBSCRIPTION_UPGRADED'
  | 'JOB_COMPLETED_PIN_VERIFIED'
  | 'JOB_RATED'
  | 'EMPLOYER_RATED'
  | 'WORKER_WITHDREW_JOB'
  | 'WORKER_ARRIVED_AT_JOB'
  | 'EMPLOYER_ACK_ARRIVAL_MAP_CLEARED'
  | 'MATERIAL_COURIER_PICKED_UP'
  | 'MATERIAL_COURIER_DELIVERED'
  | 'CALLOUT_HANDOVER_INITIATED'
  | 'CALLOUT_QR_HANDED_OVER'
  | 'PERSONAL_COURIER_ADDED'
  | 'EXTERNAL_APP_LAUNCHED'
  | 'COMPANY_CREATED'
  | 'ADMIN_ACTION'
  | 'VACANCY_CREATED'
  | 'INVOICE_ISSUED'
  | 'INVOICE_SIGNED'
  | 'INVOICE_PAID'
  | 'EMAS_CONTRACT_CREATED'
  | 'EMAS_CONTRACT_SIGNED'
  | 'SMETA_CREATED'
  | 'SMETA_APPROVED'
  | 'CHAT_MESSAGE_SENT'
  | 'POLICY_OVERRIDE_APPLIED'
  | 'ENTITY_STATUS_OVERRIDDEN'
  | 'AI_ANOMALY_FLAGGED'
  | 'OFFLINE_SYNC_FLUSHED';

export type AuditSeverity = 'info' | 'warning' | 'critical';
export type AuditSource = 'worklife' | 'bigeye' | 'ai';

export interface AuditLogEntry {
  id: string;
  sequence: number;
  prevHash: string;
  entryHash: string;
  timestampIso: string;
  actorUid: string;
  action: AuditAction;
  targetId: string;
  summary: string;
  tenantId?: string;
  entityType?: string;
  severity: AuditSeverity;
  source: AuditSource;
  metadata?: Record<string, string | number | boolean>;
}

export interface RecordAuditInput {
  actorUid: string;
  action: AuditAction;
  targetId: string;
  summary: string;
  tenantId?: string;
  entityType?: string;
  severity?: AuditSeverity;
  source?: AuditSource;
  metadata?: Record<string, string | number | boolean>;
}

const AUDIT_STORAGE_KEY = 'worklife_audit_ledger_v3';
const GENESIS_HASH = 'GENESIS_WORKLIFE_V3_AUDIT_CHAIN';
const MAX_LOCAL_AUDIT_ENTRIES = 500;

let nodeMemoryLedger: AuditLogEntry[] = [];

function fnvMix(input: string, seedOffset: number): string {
  let h = (2166136261 ^ seedOffset) >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function computeAuditEntryHash(entry: Omit<AuditLogEntry, 'entryHash'>): string {
  const canonical = JSON.stringify({
    id: entry.id,
    sequence: entry.sequence,
    prevHash: entry.prevHash,
    timestampIso: entry.timestampIso,
    actorUid: entry.actorUid,
    action: entry.action,
    targetId: entry.targetId,
    summary: entry.summary,
    tenantId: entry.tenantId ?? null,
    entityType: entry.entityType ?? null,
    severity: entry.severity,
    source: entry.source,
    metadata: entry.metadata ?? null,
  });
  return [
    fnvMix(canonical, 0x11),
    fnvMix(canonical, 0x22),
    fnvMix(canonical, 0x33),
    fnvMix(canonical, 0x44),
  ].join('');
}

function readRawLedger(): AuditLogEntry[] {
  if (typeof window === 'undefined') {
    return nodeMemoryLedger;
  }
  const stored = storageGet<AuditLogEntry[]>(AUDIT_STORAGE_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

function writeRawLedger(entries: AuditLogEntry[]): void {
  const trimmed = entries.slice(0, MAX_LOCAL_AUDIT_ENTRIES);
  if (typeof window === 'undefined') {
    nodeMemoryLedger = trimmed;
    return;
  }
  storageSet(AUDIT_STORAGE_KEY, trimmed);
}

/**
 * Appends a tamper-evident hash-chained audit entry ready for BigEye Audit profile & AI inspection.
 */
export function recordAuditEvent(input: RecordAuditInput): AuditLogEntry {
  const existing = readRawLedger();
  const latest = existing[0];
  const sequence = latest ? latest.sequence + 1 : 1;
  const prevHash = latest ? latest.entryHash : GENESIS_HASH;
  const timestampIso = new Date().toISOString();
  const id = `aud-${sequence}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const unsigned: Omit<AuditLogEntry, 'entryHash'> = {
    id,
    sequence,
    prevHash,
    timestampIso,
    actorUid: input.actorUid,
    action: input.action,
    targetId: input.targetId,
    summary: input.summary,
    tenantId: input.tenantId,
    entityType: input.entityType,
    severity: input.severity ?? 'info',
    source: input.source ?? 'worklife',
    metadata: input.metadata,
  };

  const entry: AuditLogEntry = {
    ...unsigned,
    entryHash: computeAuditEntryHash(unsigned),
  };

  writeRawLedger([entry, ...existing]);
  return entry;
}

export function readAuditEvents(): AuditLogEntry[] {
  return readRawLedger();
}

export function queryAuditEvents(filters?: {
  action?: AuditAction;
  actorUid?: string;
  tenantId?: string;
  source?: AuditSource;
  severity?: AuditSeverity;
  limit?: number;
}): AuditLogEntry[] {
  const list = readRawLedger().filter((e) => {
    if (filters?.action && e.action !== filters.action) return false;
    if (filters?.actorUid && e.actorUid !== filters.actorUid) return false;
    if (filters?.tenantId && e.tenantId !== filters.tenantId) return false;
    if (filters?.source && e.source !== filters.source) return false;
    if (filters?.severity && e.severity !== filters.severity) return false;
    return true;
  });
  return filters?.limit ? list.slice(0, filters.limit) : list;
}

/**
 * Verifies cryptographic-style hash linkage from oldest stored entry to newest.
 */
export function verifyAuditChain(entries: AuditLogEntry[] = readRawLedger()): {
  valid: boolean;
  checkedCount: number;
  brokenSequence?: number;
} {
  if (entries.length === 0) {
    return { valid: true, checkedCount: 0 };
  }
  // Entries are stored newest-first; sort ascending by sequence
  const asc = [...entries].sort((a, b) => a.sequence - b.sequence);
  for (let i = 0; i < asc.length; i += 1) {
    const current = asc[i];
    const { entryHash, ...unsigned } = current;
    const expectedHash = computeAuditEntryHash(unsigned);
    if (entryHash !== expectedHash) {
      return { valid: false, checkedCount: i + 1, brokenSequence: current.sequence };
    }
    if (i === 0) {
      // Oldest entry either starts at GENESIS_HASH (when <= MAX_LOCAL_AUDIT_ENTRIES) or sequence > 1 after ring trim
      if (current.sequence === 1 && current.prevHash !== GENESIS_HASH) {
        return { valid: false, checkedCount: i + 1, brokenSequence: current.sequence };
      }
    } else if (current.prevHash !== asc[i - 1].entryHash) {
      return { valid: false, checkedCount: i + 1, brokenSequence: current.sequence };
    }
  }
  return { valid: true, checkedCount: asc.length };
}

export function exportAuditLedgerJson(): string {
  return JSON.stringify(
    {
      exportedAtIso: new Date().toISOString(),
      verification: verifyAuditChain(),
      entries: readRawLedger(),
    },
    null,
    2
  );
}

export function clearAuditLedger(): void {
  nodeMemoryLedger = [];
  storageRemove(AUDIT_STORAGE_KEY);
}
