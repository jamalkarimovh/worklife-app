import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { notifyStateChange } from './eventBus.ts';
import { loadJobs } from './jobsStore.ts';
import { loadMarketOrders } from './marketStore.ts';

export const WORKLIFE_RECEIPTS_KEY = 'worklife_receipts_invoices_v1';

export type DocumentKind =
  | 'courier_handover_waybill'
  | 'worker_material_waybill'
  | 'employer_payment_receipt'
  | 'wallet_bank_receipt';

export type ResponsibilityHolder = 'market' | 'courier' | 'worker' | 'employer';

export interface WorkLifeDocumentRecord {
  id: string;
  docNumber: string;
  kind: DocumentKind;
  title: string;
  responsibilityHolder: ResponsibilityHolder;
  responsibilityTrail: string[];
  targetRole: ResponsibilityHolder;
  jobId?: string;
  jobNumber?: number;
  orderId?: string;
  calloutId?: string;
  storeName?: string;
  courierName?: string;
  workerName?: string;
  workerId?: string;
  employerName?: string;
  employerId?: string;
  itemsSummary: string;
  materialCostAzn?: number;
  serviceCostAzn?: number;
  totalExpenseAzn?: number;
  createdAtIso: string;
  confirmedAtIso?: string;
}

export function loadWorkLifeDocuments(): WorkLifeDocumentRecord[] {
  const raw = storageGet<unknown>(WORKLIFE_RECEIPTS_KEY, []);
  return Array.isArray(raw) ? (raw as WorkLifeDocumentRecord[]) : [];
}

function saveWorkLifeDocuments(docs: WorkLifeDocumentRecord[]): void {
  storageSet(WORKLIFE_RECEIPTS_KEY, docs);
  notifyStateChange();
}

function upsertDocument(doc: WorkLifeDocumentRecord): WorkLifeDocumentRecord[] {
  const existing = loadWorkLifeDocuments();
  const idx = existing.findIndex((d) => d.id === doc.id);
  const next =
    idx >= 0 ? existing.map((d, i) => (i === idx ? doc : d)) : [doc, ...existing];
  saveWorkLifeDocuments(next);
  return next;
}

/**
 * Step 1: Market hands material to Courier -> system transfers responsibility to Courier
 * and generates Kuryer Təhvil Qaiməsi.
 */
export function issueCourierHandoverWaybill(params: {
  refId: string;
  jobId?: string;
  jobNumber?: number;
  orderId?: string;
  calloutId?: string;
  storeName: string;
  courierName: string;
  workerName?: string;
  itemsSummary: string;
}): WorkLifeDocumentRecord[] {
  const id = `doc_courier_${params.refId}`;
  const docNumber = `QM-KUR-${String(params.jobNumber ?? params.refId.slice(-4)).toUpperCase()}`;
  return upsertDocument({
    id,
    docNumber,
    kind: 'courier_handover_waybill',
    title: `Kuryer Təhvil Qaiməsi · ${params.storeName}`,
    responsibilityHolder: 'courier',
    responsibilityTrail: [
      `Market (${sanitizeText(params.storeName, 60)}) təhvil verdi`,
      `Kuryer (${sanitizeText(params.courierName, 60)}) məsuliyyəti qəbul etdi`,
    ],
    targetRole: 'courier',
    jobId: params.jobId,
    jobNumber: params.jobNumber,
    orderId: params.orderId,
    calloutId: params.calloutId,
    storeName: sanitizeText(params.storeName, 80),
    courierName: sanitizeText(params.courierName, 80),
    workerName: params.workerName ? sanitizeText(params.workerName, 80) : undefined,
    itemsSummary: sanitizeText(params.itemsSummary || 'Material bağlaması', 280),
    createdAtIso: new Date().toISOString(),
  });
}

/**
 * Step 2: Courier delivers to Worker -> responsibility transfers to Worker
 * and Worker receives a quantity-only material receipt (no financial cost breakdown).
 */
export function issueWorkerMaterialWaybill(params: {
  orderId: string;
  jobId?: string;
  jobNumber?: number;
  storeName: string;
  courierName?: string;
  workerName: string;
  workerId?: string;
  itemsSummary: string;
}): WorkLifeDocumentRecord[] {
  const id = `doc_worker_${params.orderId}`;
  const docNumber = `QM-UST-${String(params.jobNumber ?? params.orderId.slice(-4)).toUpperCase()}`;
  const existingCourierDoc = loadWorkLifeDocuments().find(
    (d) => d.kind === 'courier_handover_waybill' && (d.orderId === params.orderId || d.jobId === params.jobId)
  );
  if (existingCourierDoc) {
    upsertDocument({
      ...existingCourierDoc,
      responsibilityHolder: 'worker',
      responsibilityTrail: [
        ...existingCourierDoc.responsibilityTrail,
        `Usta (${sanitizeText(params.workerName, 60)}) təhvil aldı — məsuliyyət ötürüldü`,
      ],
      confirmedAtIso: new Date().toISOString(),
    });
  }

  return upsertDocument({
    id,
    docNumber,
    kind: 'worker_material_waybill',
    title: `Usta Təhvil Qaiməsi · #${params.jobNumber ?? '-'}`,
    responsibilityHolder: 'worker',
    responsibilityTrail: [
      `Market: ${sanitizeText(params.storeName, 60)}`,
      ...(params.courierName ? [`Kuryer: ${sanitizeText(params.courierName, 60)}`] : []),
      `Usta (${sanitizeText(params.workerName, 60)}) materialları təhvil aldı`,
    ],
    targetRole: 'worker',
    jobId: params.jobId,
    jobNumber: params.jobNumber,
    orderId: params.orderId,
    storeName: sanitizeText(params.storeName, 80),
    courierName: params.courierName ? sanitizeText(params.courierName, 80) : undefined,
    workerName: sanitizeText(params.workerName, 80),
    workerId: params.workerId,
    itemsSummary: sanitizeText(params.itemsSummary || 'Təsdiqlənmiş material siyahısı', 280),
    createdAtIso: new Date().toISOString(),
    confirmedAtIso: new Date().toISOString(),
  });
}

/**
 * Step 3: Job completion -> Employer receives final payment receipt showing material cost + total expense.
 */
export function issueEmployerFinalReceiptForJob(jobId: string): WorkLifeDocumentRecord[] {
  const job = loadJobs().find((j) => j.id === jobId);
  if (!job) return loadWorkLifeDocuments();

  const relatedOrders = loadMarketOrders().filter(
    (o) => o.jobId === jobId && o.status !== 'rejected'
  );
  const materialCost = relatedOrders.reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0);
  const serviceCost = job.priceNegotiable ? 0 : Number(job.price) || 0;
  const totalExpense = Number((materialCost + serviceCost).toFixed(2));
  const itemsText =
    relatedOrders.length > 0
      ? relatedOrders.map((o) => `${o.storeName}: ${o.itemsSummary}`).join(' | ')
      : `${job.title} (Material sifarişi yoxdur)`;

  return upsertDocument({
    id: `doc_employer_${job.id}`,
    docNumber: `CK-ISH-${job.jobNumber}`,
    kind: 'employer_payment_receipt',
    title: `Yekun Ödəniş Çeki · Elan #${job.jobNumber}`,
    responsibilityHolder: 'employer',
    responsibilityTrail: [
      `İşsahibi: ${job.employerName}`,
      ...(relatedOrders.length > 0 ? [`Material xərci: ${materialCost} ₼`] : []),
      `Xidmət haqqı: ${job.priceNegotiable ? 'Razılaşma yolu ilə' : `${serviceCost} ${job.currencySymbol}`}`,
      `Ümumi xərc: ${totalExpense} ${job.currencySymbol}`,
    ],
    targetRole: 'employer',
    jobId: job.id,
    jobNumber: job.jobNumber,
    workerName: job.reservations.find((r) => r.workerId === job.selectedWorkerId)?.workerName,
    workerId: job.selectedWorkerId ?? undefined,
    employerName: job.employerName,
    employerId: job.employerId,
    itemsSummary: sanitizeText(itemsText, 280),
    materialCostAzn: materialCost,
    serviceCostAzn: serviceCost,
    totalExpenseAzn: totalExpense,
    createdAtIso: new Date().toISOString(),
    confirmedAtIso: job.completedAtIso ?? new Date().toISOString(),
  });
}

export function issueWalletBankReceipt(params: {
  txId: string;
  title: string;
  amountAzn: number;
  bankName: string;
  cardLast4?: string;
  actorUid?: string;
  actorName?: string;
  actorIdCode?: string;
}): WorkLifeDocumentRecord {
  const docNumber = `CK-BNK-${params.txId.replace(/[^A-Z0-9]/gi, '').slice(-6).toUpperCase() || Date.now().toString().slice(-6)}`;
  const doc: WorkLifeDocumentRecord = {
    id: `doc_wallet_${params.txId}`,
    docNumber,
    kind: 'wallet_bank_receipt',
    title: sanitizeText(params.title, 140),
    responsibilityHolder: 'employer',
    responsibilityTrail: [
      `İstifadəçi: ${params.actorName || params.actorIdCode || params.actorUid || 'İstifadəçi'}`,
      `Bank / Kanal: ${params.bankName}${params.cardLast4 ? ` (•••• ${params.cardLast4})` : ''}`,
      `Məbləğ: ${params.amountAzn} AZN`,
    ],
    targetRole: 'employer',
    employerName: params.actorName,
    employerId: params.actorUid,
    itemsSummary: `${params.bankName}${params.cardLast4 ? ` •••• ${params.cardLast4}` : ''} · ${params.title}`,
    totalExpenseAzn: Math.abs(Number(params.amountAzn) || 0),
    createdAtIso: new Date().toISOString(),
    confirmedAtIso: new Date().toISOString(),
  };
  upsertDocument(doc);
  return doc;
}

export interface MissingReceiptDiagnostic {
  id: string;
  entityType: 'job' | 'order' | 'wallet_tx';
  entityId: string;
  title: string;
  actorUid?: string;
  actorName?: string;
  amountAzn: number;
  bankOrChannel: string;
  occurredAtIso: string;
  reason: string;
}

export function findMissingReceiptsDiagnostics(
  walletTransactions: Array<{
    id: string;
    title: string;
    amount: number;
    method: string;
    actorUid?: string;
    actorIdCode?: string;
    actorName?: string;
    bankName?: string;
    cardLast4?: string;
    receiptDocNumber?: string;
    receiptStatus?: 'issued' | 'pending' | 'failed';
    createdAtIso: string;
  }> = []
): MissingReceiptDiagnostic[] {
  const docs = loadWorkLifeDocuments();
  const missing: MissingReceiptDiagnostic[] = [];

  // 1. Completed jobs lacking final employer payment receipt
  for (const job of loadJobs()) {
    if (job.status === 'completed') {
      const hasDoc = docs.some((d) => d.kind === 'employer_payment_receipt' && d.jobId === job.id);
      if (!hasDoc) {
        missing.push({
          id: `miss_job_${job.id}`,
          entityType: 'job',
          entityId: job.id,
          title: `Elan #${job.jobNumber} · ${job.title}`,
          actorUid: job.employerId,
          actorName: job.employerName,
          amountAzn: job.priceNegotiable ? 0 : job.price,
          bankOrChannel: job.paymentMethod.toUpperCase(),
          occurredAtIso: job.completedAtIso || job.createdAtIso,
          reason: 'Tamamlanmış iş üçün yekun ödəniş çeki sistemdə yaranmayıb',
        });
      }
    }
  }

  // 2. Delivered orders lacking worker material waybill
  for (const ord of loadMarketOrders()) {
    if (ord.status === 'delivered') {
      const hasDoc = docs.some((d) => d.kind === 'worker_material_waybill' && d.orderId === ord.id);
      if (!hasDoc) {
        missing.push({
          id: `miss_ord_${ord.id}`,
          entityType: 'order',
          entityId: ord.id,
          title: `Material Sifarişi · ${ord.storeName}`,
          actorUid: ord.workerId,
          actorName: ord.workerName,
          amountAzn: ord.totalAmount,
          bankOrChannel: ord.storeName,
          occurredAtIso: ord.createdAtIso,
          reason: 'Təhvil verilmiş sifarişin qaiməsi ustanın hesabına göndərilməyib',
        });
      }
    }
  }

  // 3. Wallet/bank transfers lacking receipt
  for (const tx of walletTransactions) {
    const hasDoc =
      tx.receiptStatus === 'issued' ||
      Boolean(tx.receiptDocNumber) ||
      docs.some((d) => d.id === `doc_wallet_${tx.id}`);
    if (!hasDoc || tx.receiptStatus === 'failed' || tx.receiptStatus === 'pending') {
      missing.push({
        id: `miss_tx_${tx.id}`,
        entityType: 'wallet_tx',
        entityId: tx.id,
        title: tx.title,
        actorUid: tx.actorUid,
        actorName: tx.actorName || tx.actorIdCode,
        amountAzn: Math.abs(tx.amount),
        bankOrChannel: tx.bankName || tx.method.toUpperCase(),
        occurredAtIso: tx.createdAtIso,
        reason:
          tx.receiptStatus === 'failed'
            ? 'Bank köçürməsində sistem xətası — qaimə göndərilməyib'
            : 'Bank/Cüzdan əməliyyatı qaiməsi gözləmədədir',
      });
    }
  }

  return missing;
}
