import { useState } from 'react';
import { Award, CheckCircle2, Star } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { JobListing } from '../../../services/worklifeStore.ts';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';

interface EmployerAutoRatingModalProps {
  job: JobListing;
  onSubmitRating: (jobId: string, stars: number, comment: string, workerId?: string) => void;
  onDismiss: () => void;
}

export function EmployerAutoRatingModal({
  job,
  onSubmitRating,
  onDismiss,
}: EmployerAutoRatingModalProps) {
  const { t } = useI18n();
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');

  const approvedWorker =
    job.reservations.find(
      (r) =>
        r.status === 'approved' ||
        r.workerId === job.selectedWorkerId ||
        (job.approvedWorkerIds ?? []).includes(r.workerId)
    ) ?? job.reservations[0];

  return (
    <ModalSheet
      title={`İş Bitdi · #${job.jobNumber} Dəyərləndirmə`}
      icon={<Award className="w-4 h-4 text-emerald-600" />}
      headerClassName="bg-emerald-50/80 dark:bg-emerald-950/30"
      panelClassName="border-emerald-400 dark:border-emerald-700"
      closeLabel={t('common.close')}
      onClose={onDismiss}
      footer={
        <button
          type="button"
          data-testid="auto-rating-submit-btn"
          onClick={() => onSubmitRating(job.id, stars, comment, approvedWorker?.workerId)}
          className="w-full min-h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{t('emp.rateBtn')}</span>
        </button>
      }
    >
      <div data-testid="employer-auto-rating-modal" className="space-y-3 text-xs">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="font-extrabold text-slate-900 dark:text-white">
            #{job.jobNumber} · {job.title}
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-300">
            Usta: <strong>{approvedWorker?.workerName ?? 'Seçilmiş Usta'}</strong> ·{' '}
            <span className="font-mono font-bold text-teal-600">
              {job.price} {job.currencySymbol}
            </span>
          </p>
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
            Ustanın işinə ulduz verin (1–5):
          </p>
          <div className="flex items-center justify-center gap-2 py-1">
            {[1, 2, 3, 4, 5].map((st) => (
              <button
                key={st}
                type="button"
                aria-label={`Avto ${st} ulduz`}
                onClick={() => setStars(st)}
                className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
              >
                <Star
                  className={`w-6 h-6 ${
                    st <= stars
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300 dark:text-slate-600'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={2}
          maxLength={180}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Rəyiniz (məs: Çox səliqəli və sürətli iş)..."
          className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
        />
      </div>
    </ModalSheet>
  );
}
