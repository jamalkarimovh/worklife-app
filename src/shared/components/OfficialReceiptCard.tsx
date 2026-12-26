import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileCheck2,
  FileText,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import type { WorkLifeDocumentRecord } from '../../services/store/receiptsStore.ts';
import { copyTextToClipboard } from '../utils/clipboard.ts';
import {
  downloadReceiptAsPdf,
  getVerificationCodeForDoc,
  shareReceiptAsPdf,
} from '../utils/pdfExport.ts';

interface OfficialReceiptCardProps {
  doc: WorkLifeDocumentRecord;
  expanded?: boolean;
  variant?: 'light' | 'dark';
  onToggle?: () => void;
  onDownloadPdf?: (doc: WorkLifeDocumentRecord) => void;
  onSharePdf?: (doc: WorkLifeDocumentRecord) => void | Promise<void>;
  onCopied?: () => void;
}

const KIND_LABELS: Record<WorkLifeDocumentRecord['kind'], string> = {
  employer_payment_receipt: 'Rəsmi Ödəniş Çeki',
  wallet_bank_receipt: 'Bank / Pul Köçürmə Çeki',
  courier_handover_waybill: 'Kuryer Təhvil Qaiməsi',
  worker_material_waybill: 'Usta Material Qaiməsi',
};

export function OfficialReceiptCard({
  doc,
  expanded = false,
  variant = 'light',
  onToggle,
  onDownloadPdf,
  onSharePdf,
  onCopied,
}: OfficialReceiptCardProps) {
  const isDark = variant === 'dark';
  const verifyCode = getVerificationCodeForDoc(doc.docNumber);

  const shellClass = isDark
    ? 'rounded-2xl bg-[#0F172A] border border-slate-700/90 text-slate-100 overflow-hidden'
    : 'rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 overflow-hidden';

  const headerBarClass = isDark
    ? 'px-3.5 py-2.5 bg-[#070B14] border-b border-amber-500/40 flex items-center justify-between gap-2'
    : 'px-3.5 py-2.5 bg-slate-900 text-white border-b-2 border-amber-500 flex items-center justify-between gap-2';

  const subSurfaceClass = isDark
    ? 'bg-[#070B14] border border-slate-800'
    : 'bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800';

  const handleDownload = () => {
    if (onDownloadPdf) onDownloadPdf(doc);
    else downloadReceiptAsPdf(doc);
  };

  const handleShare = () => {
    if (onSharePdf) void onSharePdf(doc);
    else void shareReceiptAsPdf(doc);
  };

  return (
    <div
      data-testid={`receipt-card-${doc.id}`}
      className={shellClass}
    >
      {/* Top Branded Official Document Banner */}
      <div className={headerBarClass} data-testid={`official-receipt-card-${doc.id}`}>
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 flex items-center justify-center shrink-0">
            <FileText className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-[9px] font-black uppercase tracking-widest text-amber-400 truncate">
              WORKLIFE · {KIND_LABELS[doc.kind]}
            </p>
            <p className="font-mono text-[11px] font-extrabold text-white truncate">
              {doc.docNumber}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-2 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-600/70 text-emerald-300 text-[9.5px] font-extrabold inline-flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>Təsdiqlənib</span>
          </span>
        </div>
      </div>

      {/* Main Clickable Receipt Summary */}
      <button
        type="button"
        data-testid={`receipt-toggle-${doc.id}`}
        onClick={onToggle}
        className="w-full p-3.5 text-left space-y-2 cursor-pointer"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-extrabold truncate">{doc.title}</p>
            <p className="text-[10px] font-mono opacity-75">
              {new Date(doc.createdAtIso).toLocaleString()}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-extrabold inline-flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>Məsuliyyət: {doc.responsibilityHolder}</span>
            </span>
            {onToggle &&
              (expanded ? (
                <ChevronUp className="w-4 h-4 opacity-70" />
              ) : (
                <ChevronDown className="w-4 h-4 opacity-70" />
              ))}
          </div>
        </div>

        <p className="text-[11px] opacity-85 leading-relaxed">{doc.itemsSummary}</p>

        {doc.kind === 'employer_payment_receipt' ? (
          <div className="grid grid-cols-3 gap-1.5 pt-1 text-center text-[10.5px]">
            <div className={`p-1.5 rounded-lg ${subSurfaceClass}`}>
              <span className="opacity-70 block text-[9.5px]">Material</span>
              <span className="font-mono font-extrabold">{doc.materialCostAzn ?? 0} ₼</span>
            </div>
            <div className={`p-1.5 rounded-lg ${subSurfaceClass}`}>
              <span className="opacity-70 block text-[9.5px]">Xidmət</span>
              <span className="font-mono font-extrabold">{doc.serviceCostAzn ?? 0} ₼</span>
            </div>
            <div className="p-1.5 rounded-lg bg-teal-500/15 border border-teal-500/40 text-teal-700 dark:text-teal-200">
              <span className="block text-[9.5px]">Ümumi xərc</span>
              <span className="font-mono font-black">{doc.totalExpenseAzn ?? 0} ₼</span>
            </div>
          </div>
        ) : doc.totalExpenseAzn !== undefined ? (
          <div className={`p-2 rounded-lg flex items-center justify-between text-xs ${subSurfaceClass}`}>
            <span className="opacity-75 font-semibold">Yekun məbləğ</span>
            <span className="font-mono font-black text-emerald-500">{doc.totalExpenseAzn} ₼</span>
          </div>
        ) : null}
      </button>

      {/* Expanded Official Details & PDF Download / Send Actions */}
      {expanded && (
        <div
          data-testid={`receipt-actions-${doc.id}`}
          className="px-3.5 pb-3.5 pt-2.5 border-t border-dashed border-slate-300 dark:border-slate-700 space-y-2.5"
        >
          {/* Parties Grid */}
          <div className={`p-2.5 rounded-xl grid grid-cols-2 gap-1.5 text-[10.5px] ${subSurfaceClass}`}>
            {doc.employerName && (
              <p className="truncate">
                <strong className="opacity-70">İşsahibi:</strong> {doc.employerName}
              </p>
            )}
            {doc.workerName && (
              <p className="truncate">
                <strong className="opacity-70">Usta:</strong> {doc.workerName}
              </p>
            )}
            {doc.storeName && (
              <p className="truncate">
                <strong className="opacity-70">Market:</strong> {doc.storeName}
              </p>
            )}
            {doc.courierName && (
              <p className="truncate">
                <strong className="opacity-70">Kuryer:</strong> {doc.courierName}
              </p>
            )}
            <p className="col-span-2 font-mono text-[9.5px] opacity-75 truncate">
              Təsdiq kodu: {verifyCode}
            </p>
          </div>

          {/* Full Responsibility Trail */}
          <div className="space-y-1 text-[10.5px] opacity-85">
            {doc.responsibilityTrail.map((step, i) => (
              <p key={`${doc.id}-step-${i}`} className="flex items-start gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" />
                <span>{step}</span>
              </p>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid={`receipt-download-pdf-${doc.id}`}
              onClick={handleDownload}
              className="!min-w-0 min-h-9 px-3 rounded-xl bg-slate-900 dark:bg-teal-600 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>PDF olaraq yüklə</span>
            </button>
            <button
              type="button"
              data-testid={`receipt-send-pdf-${doc.id}`}
              onClick={handleShare}
              className="!min-w-0 min-h-9 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>PDF olaraq göndər</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              void copyTextToClipboard(
                `${doc.docNumber} | ${doc.title} | ${doc.itemsSummary} | Kod: ${verifyCode}`
              );
              onCopied?.();
            }}
            className="w-full min-h-8 px-3 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Copy className="w-3 h-3" />
            <span>Çek nömrəsi və təsdiq kodunu kopyala</span>
          </button>
        </div>
      )}
    </div>
  );
}
