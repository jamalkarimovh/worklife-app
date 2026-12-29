import { recordAuditEvent } from '../../core/auditLedger.ts';
import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { loadUserSanctions } from './adminStore.ts';
import { notifyStateChange } from './eventBus.ts';
import { loadJobs } from './jobsStore.ts';
import { loadOperatorTickets } from './operatorDeskStore.ts';
import { loadWorkLifeDocuments } from './receiptsStore.ts';
import { EXCHANGE_ROLE_LABELS, loadStaffExchangeItems } from './staffExchangeStore.ts';
import { loadDisputeResolutions } from './staffRolesStore.ts';

export const ARCHIVE_RECORDS_KEY = 'worklife_archive_v1';

export type ArchiveCategory =
  | 'jobs'
  | 'receipts'
  | 'disputes'
  | 'sanctions'
  | 'support'
  | 'exchange'
  | 'hr'
  | 'security'
  | 'manual';

export const ARCHIVE_CATEGORY_LABELS: Record<ArchiveCategory, string> = {
  jobs: 'Elanlar & İşlər',
  receipts: 'Qaimə & Çeklər',
  disputes: 'Arbitraj & Hüquq',
  sanctions: 'Sanksiyalar',
  support: 'Dəstək & Bilet',
  exchange: 'Vəzifə Mübadiləsi',
  hr: 'HR & Kadr Əmrləri',
  security: 'Təhlükəsizlik (SOC)',
  manual: 'Manual Arxiv',
};

export interface ArchiveRecord {
  id: string;
  refCode: string;
  category: ArchiveCategory;
  title: string;
  summary: string;
  sourceRole: string;
  actorName: string;
  archivedAtIso: string;
  status: 'archived' | 'restored';
  restoredAtIso?: string;
  restoredBy?: string;
  tags?: string[];
  payloadJson?: string;
  origin?: 'manual' | 'system_sync';
}

const HR_SUITE_KEY_REF = 'worklife_hr_suite_v1';
const SECURITY_SOC_KEY_REF = 'worklife_security_soc_v1';

function normalizeArchiveRecord(raw: Partial<ArchiveRecord>): ArchiveRecord {
  const validCategories = new Set<ArchiveCategory>(
    Object.keys(ARCHIVE_CATEGORY_LABELS) as ArchiveCategory[]
  );
  const category: ArchiveCategory =
    raw.category && validCategories.has(raw.category) ? raw.category : 'manual';
  return {
    id:
      typeof raw.id === 'string' && raw.id
        ? raw.id
        : `arc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    refCode: sanitizeText(typeof raw.refCode === 'string' ? raw.refCode : 'ARC-0000', 80),
    category,
    title: sanitizeText(typeof raw.title === 'string' ? raw.title : 'Arxiv Qeydi', 180),
    summary: sanitizeText(typeof raw.summary === 'string' ? raw.summary : '', 480),
    sourceRole: sanitizeText(typeof raw.sourceRole === 'string' ? raw.sourceRole : 'Sistem', 80),
    actorName: sanitizeText(typeof raw.actorName === 'string' ? raw.actorName : 'Admin', 80),
    archivedAtIso:
      typeof raw.archivedAtIso === 'string' && raw.archivedAtIso
        ? raw.archivedAtIso
        : new Date().toISOString(),
    status: raw.status === 'restored' ? 'restored' : 'archived',
    restoredAtIso: typeof raw.restoredAtIso === 'string' ? raw.restoredAtIso : undefined,
    restoredBy: typeof raw.restoredBy === 'string' ? raw.restoredBy : undefined,
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t) => sanitizeText(String(t), 32)).filter(Boolean).slice(0, 8)
      : undefined,
    payloadJson: typeof raw.payloadJson === 'string' ? raw.payloadJson : undefined,
    origin: raw.origin === 'system_sync' ? 'system_sync' : 'manual',
  };
}

export function loadArchiveRecords(): ArchiveRecord[] {
  const raw = storageGet<unknown>(ARCHIVE_RECORDS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Partial<ArchiveRecord> => Boolean(item && typeof item === 'object'))
    .map(normalizeArchiveRecord)
    .sort((a, b) => b.archivedAtIso.localeCompare(a.archivedAtIso));
}

export function saveArchiveRecords(records: ArchiveRecord[]): void {
  storageSet(ARCHIVE_RECORDS_KEY, records.map(normalizeArchiveRecord));
  notifyStateChange();
}

export function archiveRecordItem(
  input: Omit<ArchiveRecord, 'id' | 'archivedAtIso' | 'status'>,
  actorUid: string
): ArchiveRecord {
  const current = loadArchiveRecords();
  const cleanRef = sanitizeText(input.refCode, 80) || `ARC-${Date.now().toString().slice(-6)}`;
  const existing = current.find(
    (r) => r.refCode.toLowerCase() === cleanRef.toLowerCase() && r.status === 'archived'
  );
  if (existing) {
    return existing;
  }

  const record = normalizeArchiveRecord({
    ...input,
    id: `arc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    refCode: cleanRef,
    archivedAtIso: new Date().toISOString(),
    status: 'archived',
    origin: input.origin ?? 'manual',
  });

  const next = [record, ...current];
  saveArchiveRecords(next);

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: record.refCode,
    summary: `Arxivə göndərildi (${ARCHIVE_CATEGORY_LABELS[record.category]}): ${record.title}`,
  });

  return record;
}

export function restoreArchiveRecord(
  id: string,
  actorUid: string,
  actorName: string
): ArchiveRecord | null {
  const current = loadArchiveRecords();
  const idx = current.findIndex((r) => r.id === id);
  if (idx === -1) return null;

  const updated: ArchiveRecord = {
    ...current[idx],
    status: 'restored',
    restoredAtIso: new Date().toISOString(),
    restoredBy: sanitizeText(actorName, 80),
  };
  const next = [...current];
  next[idx] = updated;
  saveArchiveRecords(next);

  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    actorUid,
    targetId: updated.refCode,
    summary: `Arxivdən bərpa edildi: ${updated.title}`,
  });

  return updated;
}

export function deleteArchiveRecordPermanently(id: string, actorUid: string): boolean {
  const current = loadArchiveRecords();
  const target = current.find((r) => r.id === id);
  if (!target) return false;

  saveArchiveRecords(current.filter((r) => r.id !== id));
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    source: 'worklife',
    severity: 'warning',
    actorUid,
    targetId: target.refCode,
    summary: `Arxiv qeydi həmişəlik silindi: ${target.title}`,
  });
  return true;
}

interface HrOrderLike {
  id?: string;
  orderNo?: string;
  fullName?: string;
  kind?: string;
  title?: string;
  createdBy?: string;
  createdAtIso?: string;
}

interface HrSuiteLike {
  orders?: HrOrderLike[];
}

interface SecurityIncidentLike {
  id?: string;
  code?: string;
  title?: string;
  details?: string;
  sourceIp?: string;
  severity?: string;
  status?: string;
  detectedAtIso?: string;
  resolvedAtIso?: string;
  resolvedBy?: string;
}

interface SecuritySocLike {
  incidents?: SecurityIncidentLike[];
}

/**
 * Builds a unified live archive view across all system modules and staff panels
 * merged with explicitly stored archive entries (deduped by refCode).
 */
export function buildUnifiedSystemArchiveFeed(): ArchiveRecord[] {
  const manual = loadArchiveRecords();
  const byRef = new Map<string, ArchiveRecord>();
  for (const item of manual) {
    byRef.set(item.refCode.toLowerCase(), item);
  }

  const pushSynced = (item: ArchiveRecord) => {
    const key = item.refCode.toLowerCase();
    if (!byRef.has(key)) {
      byRef.set(key, item);
    }
  };

  // 1. Completed / closed jobs
  for (const job of loadJobs()) {
    if (job.status === 'completed') {
      pushSynced(
        normalizeArchiveRecord({
          id: `sync_job_${job.id}`,
          refCode: `JOB-${job.jobNumber || job.id.slice(-8).toUpperCase()}`,
          category: 'jobs',
          title: job.title || 'Tamamlanmış Elan',
          summary: `${job.professionId || 'Xidmət'} · ${job.exactAddressNote || ''} · ${job.price ?? 0} ${job.currencySymbol || 'AZN'}`,
          sourceRole: 'İşsahibi / Usta',
          actorName: job.employerName || 'Sistem',
          archivedAtIso: job.completedAtIso || job.createdAtIso || new Date().toISOString(),
          status: 'archived',
          tags: ['tamamlandı', 'elan'],
          origin: 'system_sync',
        })
      );
    }
  }

  // 2. WorkLife Documents / Receipts & Invoices
  for (const doc of loadWorkLifeDocuments()) {
    pushSynced(
      normalizeArchiveRecord({
        id: `sync_doc_${doc.id}`,
        refCode: doc.docNumber || `DOC-${doc.id.slice(-8).toUpperCase()}`,
        category: 'receipts',
        title: doc.title || 'Qaimə / Çek',
        summary: `${doc.kind} · ${doc.totalExpenseAzn ?? doc.serviceCostAzn ?? doc.materialCostAzn ?? 0} AZN · ${doc.itemsSummary || ''}`,
        sourceRole: 'Maliyyə & Mühasibat',
        actorName: doc.storeName || doc.workerName || doc.employerName || 'Sistem',
        archivedAtIso: doc.confirmedAtIso || doc.createdAtIso || new Date().toISOString(),
        status: 'archived',
        tags: ['qaimə', 'maliyyə'],
        origin: 'system_sync',
      })
    );
  }

  // 3. Dispute Resolutions (Arbitration)
  for (const disp of loadDisputeResolutions()) {
    pushSynced(
      normalizeArchiveRecord({
        id: `sync_disp_${disp.id}`,
        refCode: `ARB-${disp.id.slice(-8).toUpperCase()}`,
        category: 'disputes',
        title: `Arbitraj Qərarı: ${disp.targetId}`,
        summary: `${disp.decision} · ${disp.summary || ''}`,
        sourceRole: 'Mübahisə & Arbitraj',
        actorName: disp.actorUid || 'Arbitraj',
        archivedAtIso: disp.createdAtIso || new Date().toISOString(),
        status: 'archived',
        tags: ['arbitraj', disp.decision],
        origin: 'system_sync',
      })
    );
  }

  // 4. Lifted / Expired Sanctions
  for (const s of loadUserSanctions()) {
    if (!s.active) {
      pushSynced(
        normalizeArchiveRecord({
          id: `sync_sanc_${s.id}`,
          refCode: `SNC-${s.id.slice(-8).toUpperCase()}`,
          category: 'sanctions',
          title: `Bağlanmış Sanksiya: ${s.targetName}`,
          summary: `${s.kind} · Səbəb: ${s.reason || 'Qayda pozuntusu'}`,
          sourceRole: 'Moderasiya & Təhlükəsizlik',
          actorName: s.actorUid || 'Moderator',
          archivedAtIso: s.expiresAtIso || s.createdAtIso || new Date().toISOString(),
          status: 'archived',
          tags: ['sanksiya', 'qaldırıldı'],
          origin: 'system_sync',
        })
      );
    }
  }

  // 5. Resolved / Closed Operator Support Tickets
  for (const t of loadOperatorTickets()) {
    if (t.status === 'resolved') {
      pushSynced(
        normalizeArchiveRecord({
          id: `sync_tkt_${t.id}`,
          refCode: t.ticketNumber || `TKT-${t.id.slice(-6).toUpperCase()}`,
          category: 'support',
          title: `Həll Edilmiş Bilet: ${t.subject}`,
          summary: `${t.requesterName} (${t.requesterRole}) · ${t.category || ''}`,
          sourceRole: 'Operator & Dispetçer',
          actorName: t.assignedOperatorName || 'Operator',
          archivedAtIso: t.updatedAtIso || t.createdAtIso || new Date().toISOString(),
          status: 'archived',
          tags: ['dəstək', 'bilet'],
          origin: 'system_sync',
        })
      );
    }
  }

  // 6. Completed / Approved Staff Exchange Docs
  for (const ex of loadStaffExchangeItems()) {
    if (ex.status === 'completed' || ex.status === 'approved' || ex.status === 'rejected') {
      pushSynced(
        normalizeArchiveRecord({
          id: `sync_ex_${ex.id}`,
          refCode: ex.serialCode || `EX-${ex.id.slice(-6).toUpperCase()}`,
          category: 'exchange',
          title: `Mübadilə: ${ex.subject}`,
          summary: `${EXCHANGE_ROLE_LABELS[ex.fromRole]} → ${EXCHANGE_ROLE_LABELS[ex.toRole]} · Status: ${ex.status}`,
          sourceRole: EXCHANGE_ROLE_LABELS[ex.fromRole],
          actorName: ex.fromName,
          archivedAtIso: ex.updatedAtIso || ex.createdAtIso,
          status: 'archived',
          tags: ['mübadilə', ex.kind],
          origin: 'system_sync',
        })
      );
    }
  }

  // 7. HR Suite Orders (read directly from storage to avoid circular imports)
  const hrRaw = storageGet<HrSuiteLike | null>(HR_SUITE_KEY_REF, null);
  if (hrRaw && Array.isArray(hrRaw.orders)) {
    for (const o of hrRaw.orders) {
      if (!o || !o.id) continue;
      pushSynced(
        normalizeArchiveRecord({
          id: `sync_hr_${o.id}`,
          refCode: o.orderNo || `HR-${o.id.slice(-6).toUpperCase()}`,
          category: 'hr',
          title: o.title || 'HR Əmri',
          summary: `${o.fullName || 'Əməkdaş'} · Növ: ${o.kind || 'əmr'}`,
          sourceRole: 'HR & Heyət',
          actorName: o.createdBy || 'HR Menecer',
          archivedAtIso: o.createdAtIso || new Date().toISOString(),
          status: 'archived',
          tags: ['hr', o.kind || 'əmr'],
          origin: 'system_sync',
        })
      );
    }
  }

  // 8. Closed Security SOC Incidents (read directly from storage to avoid circular imports)
  const socRaw = storageGet<SecuritySocLike | null>(SECURITY_SOC_KEY_REF, null);
  if (socRaw && Array.isArray(socRaw.incidents)) {
    for (const inc of socRaw.incidents) {
      if (!inc || !inc.id || (inc.status !== 'closed' && inc.status !== 'mitigated')) continue;
      pushSynced(
        normalizeArchiveRecord({
          id: `sync_soc_${inc.id}`,
          refCode: inc.code || `SOC-${inc.id.slice(-6).toUpperCase()}`,
          category: 'security',
          title: inc.title || 'Təhlükəsizlik Hadisəsi',
          summary: `IP: ${inc.sourceIp || '-'} · ${inc.severity || 'medium'} · ${inc.details || ''}`,
          sourceRole: 'Təhlükəsizlik (SOC)',
          actorName: inc.resolvedBy || 'SOC',
          archivedAtIso: inc.resolvedAtIso || inc.detectedAtIso || new Date().toISOString(),
          status: 'archived',
          tags: ['təhlükəsizlik', inc.severity || 'medium'],
          origin: 'system_sync',
        })
      );
    }
  }

  return Array.from(byRef.values()).sort((a, b) =>
    b.archivedAtIso.localeCompare(a.archivedAtIso)
  );
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportArchiveCsv(records: ArchiveRecord[]): string {
  const header = ['Kod', 'Kateqoriya', 'Başlıq', 'Xülasə', 'Mənbə Rol', 'İcraçı', 'Status', 'Tarix'];
  const rows = records.map((r) =>
    [
      r.refCode,
      ARCHIVE_CATEGORY_LABELS[r.category],
      r.title,
      r.summary,
      r.sourceRole,
      r.actorName,
      r.status === 'restored' ? 'Bərpa edilib' : 'Arxivdə',
      r.archivedAtIso,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}

export function exportArchiveJson(records: ArchiveRecord[]): string {
  return JSON.stringify(
    {
      exportedAtIso: new Date().toISOString(),
      totalRecords: records.length,
      records,
    },
    null,
    2
  );
}
