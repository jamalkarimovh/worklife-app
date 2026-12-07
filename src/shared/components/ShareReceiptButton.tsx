import { Send } from 'lucide-react';
import { useState } from 'react';
import type { ShareReceiptPayload } from '../../services/worklifeStore.ts';
import { ShareReceiptModal } from './ShareReceiptModal.tsx';

interface ShareReceiptButtonProps {
  receipt: ShareReceiptPayload;
  onSent?: (msg: string) => void;
  className?: string;
}

export function ShareReceiptButton({
  receipt,
  onSent,
  className = '',
}: ShareReceiptButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        data-testid="share-receipt-btn"
        aria-label="Göndər"
        title="Qəbz / Çek kimi göndər"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={`min-w-8 min-h-8 px-2 rounded-lg bg-slate-100 hover:bg-teal-50 dark:bg-slate-800 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700 text-slate-700 hover:text-teal-700 dark:text-slate-200 dark:hover:text-teal-300 text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${className}`}
      >
        <Send className="w-3 h-3" />
        <span>Göndər</span>
      </button>

      {open && (
        <ShareReceiptModal
          receipt={receipt}
          onSent={onSent}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
