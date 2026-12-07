import { useState } from 'react';
import { Ban, Check, Clock, Flag, Share2, X, XCircle } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { formatJobPrice, type JobListing, type WorkerReservation } from '../../../services/worklifeStore.ts';
import { shareJobDeepLink } from '../../../shared/utils/jobShareLink.ts';

interface JobPrimaryActionBarProps {
  job: JobListing;
  etaMinutes: number;
  isApprovedForMe: boolean;
  myReservation?: WorkerReservation;
  onReserve: (job: JobListing, etaMin: number) => void;
  onMarkArrived?: (jobId: string) => void;
  onWithdrawJob?: (jobId: string) => void;
  onClose?: () => void;
}

export function JobPrimaryActionBar({
  job,
  etaMinutes,
  isApprovedForMe,
  myReservation,
  onReserve,
  onMarkArrived,
  onWithdrawJob,
  onClose,
}: JobPrimaryActionBarProps) {
  const { t } = useI18n();
  const [confirmingWithdraw, setConfirmingWithdraw] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const handleShareJob = async () => {
    const res = await shareJobDeepLink(job);
    if (res.shared) {
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2400);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        {job.status === 'cancelled' ? (
          <div className="flex-1 min-h-11 px-3 rounded-xl bg-rose-600 text-white text-xs font-extrabold flex items-center justify-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>Elan ləğv edildi</span>
          </div>
        ) : isApprovedForMe ? (
          onMarkArrived && !job.workerArrivedAtIso ? (
            <button
              type="button"
              data-testid={`job-bar-arrived-btn-${job.id}`}
              onClick={() => onMarkArrived(job.id)}
              className="flex-1 min-h-11 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-none cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{t('worker.arrivedBtn')}</span>
            </button>
          ) : null
        ) : myReservation ? (
          <div className="flex-1 min-h-11 px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-200 text-xs font-bold flex items-center justify-center gap-2">
            <Clock className="w-4 h-4 animate-pulse shrink-0" />
            <span className="truncate">{t('map.reservedWaiting')}</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onReserve(job, etaMinutes)}
            className="flex-1 min-h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-none transition-colors cursor-pointer"
          >
            <span>{t('map.reserveBtn')}</span>
            <span className="opacity-75">•</span>
            <span className="font-mono">
              {formatJobPrice(job, t('emp.priceNegotiable'))}
            </span>
          </button>
        )}

        {isApprovedForMe && onWithdrawJob && (
          <button
            type="button"
            data-testid="worker-withdraw-btn"
            onClick={() => setConfirmingWithdraw((v) => !v)}
            className="min-h-11 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 shadow-none cursor-pointer"
          >
            <Ban className="w-3.5 h-3.5" />
            <span>İmtina</span>
          </button>
        )}

        {onClose && (
          <button
            type="button"
            data-testid="worker-close-sheet-btn"
            onClick={onClose}
            className="min-h-11 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 shrink-0 shadow-none cursor-pointer ml-auto"
          >
            <X className="w-4 h-4" />
            <span>{t('common.close')}</span>
          </button>
        )}
      </div>

      {!isApprovedForMe && job.status === 'open' && (
        <div className="flex justify-end">
          <button
            type="button"
            data-testid={`worker-share-job-link-btn-${job.id}`}
            onClick={() => void handleShareJob()}
            className="min-h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/60 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-none cursor-pointer"
          >
            {shareCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('worker.shareJobLinkCopied')}</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-teal-600" />
                <span>{t('worker.shareJobLinkBtn')}</span>
              </>
            )}
          </button>
        </div>
      )}

      {confirmingWithdraw && isApprovedForMe && onWithdrawJob && (
        <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-rose-800 dark:text-rose-200">
            İşdən imtina etməyi təsdiqləyirsiniz?
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="confirm-worker-withdraw-btn"
              onClick={() => {
                setConfirmingWithdraw(false);
                onWithdrawJob(job.id);
              }}
              className="min-h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold cursor-pointer"
            >
              Bəli, imtina et
            </button>
            <button
              type="button"
              onClick={() => setConfirmingWithdraw(false)}
              className="min-h-8 px-2 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Ləğv et
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
