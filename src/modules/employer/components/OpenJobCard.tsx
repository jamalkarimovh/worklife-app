import { MapPin, Trash2 } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { formatJobPrice, type JobListing } from '../../../services/worklifeStore.ts';
import { ConfirmActionBox } from '../../../shared/components/ConfirmActionBox.tsx';

interface OpenJobCardProps {
  job: JobListing;
  isConfirmingCancel: boolean;
  onRequestCancel: () => void;
  onConfirmCancel: () => void;
  onAbortCancel: () => void;
}

export function OpenJobCard({
  job,
  isConfirmingCancel,
  onRequestCancel,
  onConfirmCancel,
  onAbortCancel,
}: OpenJobCardProps) {
  const { t } = useI18n();

  return (
    <div className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-2.5 shadow-2xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
              #{job.jobNumber} · {t(`prof.${job.professionId}`)}
            </span>
            {job.isCrewJob && (job.requiredWorkers ?? 1) > 1 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
                Komanda: {job.approvedWorkerIds?.length ?? 0}/{job.requiredWorkers}
              </span>
            )}
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Xəritədə aktivdir
            </span>
          </div>
          <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
            {job.title}
          </p>
          <p className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">{job.exactAddressNote}</span>
          </p>
        </div>
        <span
          data-testid={`open-job-price-${job.id}`}
          className="font-mono text-xs font-extrabold text-slate-900 dark:text-white shrink-0"
        >
          {formatJobPrice(job, t('emp.priceNegotiable'))}
        </span>
      </div>

      {job.isCrewJob && (job.requiredWorkers ?? 1) > 1 && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <span>Briqada yığımı</span>
            <span>
              {job.approvedWorkerIds?.length ?? 0} / {job.requiredWorkers} usta qəbul edilib
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all"
              style={{
                width: `${Math.min(
                  100,
                  Math.round(
                    ((job.approvedWorkerIds?.length ?? 0) / (job.requiredWorkers ?? 1)) * 100
                  )
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {job.photoDataUrl && (
        <img
          src={job.photoDataUrl}
          alt={job.title}
          className="w-full h-24 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
        />
      )}

      {isConfirmingCancel ? (
        <ConfirmActionBox
          promptText="Buna əminsiniz?"
          confirmText="Bəli, ləğv et"
          cancelText="Xeyr"
          onConfirm={onConfirmCancel}
          onCancel={onAbortCancel}
        />
      ) : (
        <button
          type="button"
          onClick={onRequestCancel}
          className="w-full min-h-9 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Elanı ləğv et</span>
        </button>
      )}
    </div>
  );
}
