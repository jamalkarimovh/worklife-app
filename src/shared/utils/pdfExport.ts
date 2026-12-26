import type { WorkLifeDocumentRecord } from '../../services/store/receiptsStore.ts';
import { copyTextToClipboard } from './clipboard.ts';

function toAsciiPdfSafe(input: string): string {
  const map: Record<string, string> = {
    ə: 'e',
    Ə: 'E',
    ş: 's',
    Ş: 'S',
    ç: 'c',
    Ç: 'C',
    ğ: 'g',
    Ğ: 'G',
    ü: 'u',
    Ü: 'U',
    ö: 'o',
    Ö: 'O',
    ı: 'i',
    İ: 'I',
    '₼': 'AZN',
    '→': '->',
    '·': '-',
    '•': '-',
    '✓': '[OK]',
  };
  return input
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function buildSinglePagePdfBlobFromStream(streamContent: string): Blob {
  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >> endobj\n',
    `4 0 obj << /Length ${streamContent.length} >> stream\n${streamContent}\nendstream endobj\n`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
    '6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function getVerificationCodeForDoc(docNumber: string): string {
  const clean = (docNumber || 'WL').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  let sum = 0;
  for (let i = 0; i < clean.length; i += 1) {
    sum = (sum * 31 + clean.charCodeAt(i)) % 999983;
  }
  return `WL-VER-${clean}-${String(sum).padStart(6, '0')}`;
}

/**
 * Generates an official branded PDF 1.4 binary Blob for any WorkLife receipt or handover waybill.
 */
export function buildReceiptPdfBlob(doc: WorkLifeDocumentRecord): Blob {
  const verifyCode = getVerificationCodeForDoc(doc.docNumber);
  const ops: string[] = [];

  // Dark header banner + official receipt frame
  ops.push('0.05 0.08 0.14 rg 42 746 511 64 re f');
  ops.push('0.85 0.65 0.13 rg 42 742 511 4 re f');
  ops.push('1 1 1 rg');
  ops.push(`BT /F2 15 Tf 56 786 Td (WORKLIFE AZERBAIJAN - RESMI ELEKTRON SENED) Tj ET`);
  ops.push(
    `BT /F1 10 Tf 56 764 Td (Seriya: ${toAsciiPdfSafe(doc.docNumber)}   |   Tarix: ${toAsciiPdfSafe(doc.createdAtIso.slice(0, 16).replace('T', ' '))}) Tj ET`
  );

  // Outer card border & body text
  ops.push('0.2 0.25 0.35 RG 1 w 42 108 511 634 re S');
  ops.push('0.08 0.11 0.18 rg');

  const bodyLines: Array<{ text: string; bold?: boolean }> = [
    { text: `Sened: ${doc.title}`, bold: true },
    { text: `Tesdiq kodu: ${verifyCode}` },
    { text: `Mesuliyyet sahibi: ${doc.responsibilityHolder.toUpperCase()}` },
    ...(doc.storeName ? [{ text: `Market / Satis noqtesi: ${doc.storeName}` }] : []),
    ...(doc.courierName ? [{ text: `Kuryer: ${doc.courierName}` }] : []),
    ...(doc.workerName ? [{ text: `Usta / Isci: ${doc.workerName}` }] : []),
    ...(doc.employerName ? [{ text: `Issahibi: ${doc.employerName}` }] : []),
    { text: '--------------------------------------------------------------------------' },
    { text: `Mezmun / Tofsilat: ${doc.itemsSummary}`, bold: true },
    ...(doc.kind === 'employer_payment_receipt'
      ? [
          { text: `Material deyeri: ${doc.materialCostAzn ?? 0} AZN` },
          { text: `Xidmet haqqi: ${doc.serviceCostAzn ?? 0} AZN` },
          { text: `YEKUN MEBLEG: ${doc.totalExpenseAzn ?? 0} AZN`, bold: true },
        ]
      : doc.totalExpenseAzn !== undefined
        ? [{ text: `YEKUN MEBLEG: ${doc.totalExpenseAzn} AZN`, bold: true }]
        : []),
    { text: '--------------------------------------------------------------------------' },
    { text: 'MESULIYYET VE TEHVIL ZENCIRI:', bold: true },
    ...doc.responsibilityTrail.map((step, idx) => ({ text: `${idx + 1}. ${step}` })),
  ];

  bodyLines.slice(0, 22).forEach((entry, idx) => {
    const font = entry.bold ? '/F2' : '/F1';
    const y = 716 - idx * 22;
    ops.push(`BT ${font} 10.5 Tf 56 ${y} Td (${toAsciiPdfSafe(entry.text.slice(0, 86))}) Tj ET`);
  });

  // Bottom official digital verification stamp box
  ops.push('0.04 0.50 0.35 RG 1.2 w 42 54 511 42 re S');
  ops.push('0.04 0.45 0.30 rg');
  ops.push(
    `BT /F2 10 Tf 56 76 Td (TESDIQLENDI [OK] - WORKLIFE ELEKTRON CEK VE QAIME SISTEMI) Tj ET`
  );
  ops.push(
    `BT /F1 9 Tf 56 61 Td (Yoxlama hash: ${toAsciiPdfSafe(verifyCode)}   |   worklife.az) Tj ET`
  );

  return buildSinglePagePdfBlobFromStream(ops.join('\n'));
}

export interface DailyAdminReportPayload {
  dateLabel: string;
  generatedBy: string;
  totalUsers: number;
  onlineUsers: number;
  employersCount: number;
  workersCount: number;
  onlineWorkersCount: number;
  couriersCount: number;
  onlineCouriersCount: number;
  openJobsCount: number;
  assignedJobsCount: number;
  completedJobsCount: number;
  ordersCount: number;
  receiptsCount: number;
  missingReceiptsCount: number;
  walletTurnoverAzn: number;
  activeSanctionsCount: number;
  systemErrorsCount: number;
  auditsCount: number;
}

/**
 * Generates an official A4 Daily Governance & Audit PDF Report for Admin / Super Admin.
 */
export function buildDailyAdminReportPdfBlob(report: DailyAdminReportPayload): Blob {
  const ops: string[] = [];
  ops.push('0.05 0.08 0.14 rg 42 746 511 64 re f');
  ops.push('0.95 0.65 0.12 rg 42 742 511 4 re f');
  ops.push('1 1 1 rg');
  ops.push('BT /F2 15 Tf 56 786 Td (WORKLIFE - GUNDELIK ADMIN VE SISTEM HESABATI) Tj ET');
  ops.push(
    `BT /F1 10 Tf 56 764 Td (Tarix: ${toAsciiPdfSafe(report.dateLabel)}   |   Hazirladi: ${toAsciiPdfSafe(report.generatedBy)}) Tj ET`
  );

  ops.push('0.2 0.25 0.35 RG 1 w 42 96 511 646 re S');
  ops.push('0.08 0.11 0.18 rg');

  const lines: Array<{ text: string; bold?: boolean }> = [
    { text: '1. ISTIFADECI VE CANLI FEALIYYET GOSTERICILERI', bold: true },
    { text: `Umumi real istifadeciler: ${report.totalUsers}   |   Hazirda onlayn: ${report.onlineUsers}` },
    { text: `Issahibleri: ${report.employersCount}   |   Ustalar (Umumi / Onlayn): ${report.workersCount} / ${report.onlineWorkersCount}` },
    { text: `Kuryerler (Umumi / Onlayn): ${report.couriersCount} / ${report.onlineCouriersCount}` },
    { text: '--------------------------------------------------------------------------' },
    { text: '2. ELANLAR VE SIFARISLER', bold: true },
    { text: `Aciq elanlar: ${report.openJobsCount}   |   Icrada olan isler: ${report.assignedJobsCount}   |   Tamamlanmis: ${report.completedJobsCount}` },
    { text: `Market material sifarisleri: ${report.ordersCount}` },
    { text: '--------------------------------------------------------------------------' },
    { text: '3. MALIYYE, QAIME VE TEHLUKESIZLIK', bold: true },
    { text: `Umumi dovriyye: ${report.walletTurnoverAzn} AZN` },
    { text: `Resmi cek ve qaimeler: ${report.receiptsCount}   |   Catismayan / Xetali qaime: ${report.missingReceiptsCount}` },
    { text: `Aktiv blok / ban qeydleri: ${report.activeSanctionsCount}` },
    { text: `Aktiv sistem xetalari: ${report.systemErrorsCount}   |   Audit qeydleri: ${report.auditsCount}` },
    { text: '--------------------------------------------------------------------------' },
    { text: 'Sistem avtomatik PDF modulu terefinden tesdiqlenmisdir.', bold: true },
  ];

  lines.forEach((entry, idx) => {
    const font = entry.bold ? '/F2' : '/F1';
    const y = 716 - idx * 26;
    ops.push(`BT ${font} 10.5 Tf 56 ${y} Td (${toAsciiPdfSafe(entry.text.slice(0, 88))}) Tj ET`);
  });

  return buildSinglePagePdfBlobFromStream(ops.join('\n'));
}

export function downloadDailyAdminReportPdf(report: DailyAdminReportPayload): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = buildDailyAdminReportPdfBlob(report);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const stamp = new Date().toISOString().slice(0, 10);
  a.download = `WorkLife-Gundelik-Hesabat-${stamp}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadReceiptAsPdf(doc: WorkLifeDocumentRecord): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = buildReceiptPdfBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `WorkLife-${doc.docNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareReceiptAsPdf(doc: WorkLifeDocumentRecord): Promise<'shared' | 'downloaded'> {
  const blob = buildReceiptPdfBlob(doc);
  const file =
    typeof File !== 'undefined'
      ? new File([blob], `WorkLife-${doc.docNumber}.pdf`, { type: 'application/pdf' })
      : null;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && file) {
    try {
      const canShareFiles =
        typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
      if (canShareFiles) {
        await navigator.share({
          title: `${doc.docNumber} — ${doc.title}`,
          text: doc.itemsSummary,
          files: [file],
        });
        return 'shared';
      }
    } catch {
      // Fallback below
    }
  }

  downloadReceiptAsPdf(doc);
  await copyTextToClipboard(`${doc.docNumber} · ${doc.title} · ${doc.itemsSummary}`);
  return 'downloaded';
}
