import { CheckCircle2, Clock, X, XCircle } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { JobListing, WorkerReservation } from '../../../services/worklifeStore.ts';

interface JobPrimaryActionBarProps {
  job: JobListing;
  etaMinutes: number;
  isApprovedForMe: boolean;
  myReservation?: WorkerReservation;
  onReserve: (job: JobListing, etaMin: number) => void;
  onClose?: () => void;
}

export function JobPrimaryActionBar({
  job,
  etaMinutes,
  isApprovedForMe,
  myReservation,
  onReserve,
  onClose,
}: JobPrimaryActionBarProps) {
  const { t } = useI18n();

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 min-w-0">
        {job.status === 'cancelled' ? (
          <div className="w-full min-h-11 px-3 rounded-xl bg-rose-600 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>Elan ləğv edildi</span>
          </div>
        ) : isApprovedForMe ? (
          <div className="p-2.5 rounded-xl bg-teal-600 text-white flex items-center justify-between gap-2 shadow-xs">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="text-xs font-extrabold truncate">{t('map.approvedBadge')}</span>
            </div>
            <span className="font-mono text-[10px] bg-white/15 px-2 py-0.5 rounded-md shrink-0">
              {job.employerMaskedProxy}
            </span>
          </div>
        ) : myReservation ? (
          <div className="w-full min-h-11 px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-200 text-xs font-bold flex items-center justify-center gap-2">
            <Clock className="w-4 h-4 animate-pulse shrink-0" />
            <span className="truncate">{t('map.reservedWaiting')}</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onReserve(job, etaMinutes)}
            className="w-full min-h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <span>{t('map.reserveBtn')}</span>
            <span className="opacity-75">•</span>
            <span className="font-mono">
              {job.price} {job.currencySymbol}
            </span>
          </button>
        )}
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>{t('common.close')}</span>
        </button>
      )}
    </div>
  );
}
