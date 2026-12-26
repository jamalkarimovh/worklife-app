import { useEffect, useMemo, useState } from 'react';
import { FileText } from 'lucide-react';
import type { PortalId } from '../../core/countryConfig.ts';
import {
  loadWorkLifeDocuments,
  subscribeWorkLifeState,
  type WorkLifeDocumentRecord,
} from '../../services/worklifeStore.ts';
import { EmptyState } from '../../shared/components/EmptyState.tsx';
import { OfficialReceiptCard } from '../../shared/components/OfficialReceiptCard.tsx';
import { downloadReceiptAsPdf, shareReceiptAsPdf } from '../../shared/utils/pdfExport.ts';

interface ReceiptsAndInvoicesSectionProps {
  activePortal: PortalId;
  userUid?: string;
  onShowToast?: (msg: string) => void;
}

export function ReceiptsAndInvoicesSection({
  activePortal,
  userUid,
  onShowToast,
}: ReceiptsAndInvoicesSectionProps) {
  const [version, setVersion] = useState(0);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

  useEffect(() => {
    return subscribeWorkLifeState(() => setVersion((v) => v + 1));
  }, []);

  const docs = useMemo(() => {
    void version;
    const all = loadWorkLifeDocuments();
    return all.filter((d) => {
      if (d.kind === 'wallet_bank_receipt') {
        return !userUid || !d.employerId || d.employerId === userUid || d.workerId === userUid;
      }
      if (activePortal === 'employer') {
        return d.targetRole === 'employer' && (!userUid || !d.employerId || d.employerId === userUid);
      }
      if (activePortal === 'worker') {
        return (
          (d.targetRole === 'worker' || d.kind === 'worker_material_waybill') &&
          (!userUid || !d.workerId || d.workerId === userUid)
        );
      }
      if (activePortal === 'delivery') {
        return d.kind === 'courier_handover_waybill';
      }
      if (activePortal === 'market') {
        return d.kind === 'courier_handover_waybill' || d.kind === 'worker_material_waybill';
      }
      return true;
    });
  }, [activePortal, userUid, version]);

  const handleDownloadPdf = (doc: WorkLifeDocumentRecord) => {
    downloadReceiptAsPdf(doc);
    onShowToast?.(`${doc.docNumber}.pdf yükləndi`);
  };

  const handleSharePdf = async (doc: WorkLifeDocumentRecord) => {
    const res = await shareReceiptAsPdf(doc);
    onShowToast?.(
      res === 'shared'
        ? `${doc.docNumber}.pdf göndərildi`
        : `${doc.docNumber}.pdf yükləndi və göndərməyə hazırlandı`
    );
  };

  return (
    <div data-testid="receipts-invoices-section" className="space-y-3">
      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1">
        <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <FileText className="w-4.5 h-4.5 text-teal-600" />
          <span>Çeklər və Qaimələr ({docs.length})</span>
        </h1>
        <p className="text-[11px] text-slate-600 dark:text-slate-300">
          Rəsmi elektron ödəniş çekləri, bank köçürmə qəbzələri və təhvil qaimələri. İstənilən sənədi
          tam oxuya, PDF formatında yükləyə və ya göndərə bilərsiniz.
        </p>
      </div>

      {docs.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-5 h-5" />}
          title="Hələ çek və ya qaimə yoxdur"
          description="Ödəniş, balans artımı və material təhvili zamanı rəsmi WorkLife çek və qaimələri burada avtomatik görünəcək."
        />
      ) : (
        <div className="space-y-2.5">
          {docs.map((doc) => (
            <OfficialReceiptCard
              key={doc.id}
              doc={doc}
              expanded={expandedDocId === doc.id}
              onToggle={() => setExpandedDocId((prev) => (prev === doc.id ? null : doc.id))}
              onDownloadPdf={handleDownloadPdf}
              onSharePdf={handleSharePdf}
              onCopied={() => onShowToast?.('Çek məlumatı kopyalandı')}
            />
          ))}
        </div>
      )}
    </div>
  );
}
