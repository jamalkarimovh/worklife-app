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

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr32(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

function utf8ToBytes(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const out: number[] = [];
  for (let i = 0; i < str.length; i += 1) {
    let c = str.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
      const c2 = str.charCodeAt(i + 1);
      c = 0x10000 + ((c & 0x3ff) << 10) + (c2 & 0x3ff);
      i += 1;
      out.push(
        0xf0 | (c >> 18),
        0x80 | ((c >> 12) & 0x3f),
        0x80 | ((c >> 6) & 0x3f),
        0x80 | (c & 0x3f)
      );
    } else {
      out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
  }
  return new Uint8Array(out);
}

/**
 * Pure synchronous FIPS 180-4 SHA-256 returning a 64-char lowercase hex digest.
 * Works identically in Node.js, jsdom, browsers, and non-HTTPS WebViews.
 */
export function sha256Hex(input: string): string {
  const bytes = utf8ToBytes(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr32(w[i - 15], 7) ^ rotr32(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr32(w[i - 2], 17) ^ rotr32(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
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
  return sha256Hex(canonical);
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

export function repairAuditChain(actorUid = 'usr_admin'): {
  repairedCount: number;
  valid: boolean;
} {
  const raw = readRawLedger();
  const asc = [...raw].sort((a, b) => {
    const tDiff = String(a.timestampIso || '').localeCompare(String(b.timestampIso || ''));
    if (tDiff !== 0) return tDiff;
    return (a.sequence || 0) - (b.sequence || 0);
  });

  const rebuilt: AuditLogEntry[] = [];
  for (let i = 0; i < asc.length; i += 1) {
    const item = asc[i];
    const unsigned: Omit<AuditLogEntry, 'entryHash'> = {
      id: item.id,
      sequence: i + 1,
      prevHash: i === 0 ? GENESIS_HASH : rebuilt[i - 1].entryHash,
      timestampIso: item.timestampIso,
      actorUid: item.actorUid,
      action: item.action,
      targetId: item.targetId,
      summary: item.summary,
      tenantId: item.tenantId,
      entityType: item.entityType,
      severity: item.severity ?? 'info',
      source: item.source ?? 'worklife',
      metadata: item.metadata,
    };
    rebuilt.push({
      ...unsigned,
      entryHash: computeAuditEntryHash(unsigned),
    });
  }

  writeRawLedger([...rebuilt].reverse());
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: 'AUDIT_CHAIN_REPAIRED',
    summary: `Kriptoqrafik audit zənciri avtomatik bərpa edildi (${rebuilt.length} qeyd möhürləndi)`,
    severity: 'info',
  });
  return {
    repairedCount: rebuilt.length,
    valid: verifyAuditChain().valid,
  };
}

export function exportAuditLedgerJson(): string {
  return JSON.stringify(
    {
      hashAlgorithm: 'SHA-256',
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
