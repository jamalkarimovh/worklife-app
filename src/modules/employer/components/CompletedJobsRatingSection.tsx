import { useState } from 'react';
import { Award, CheckCircle2, Star, X } from 'lucide-react';
import type { JobListing } from '../../../services/worklifeStore.ts';

interface CompletedJobsRatingSectionProps {
  completedJobs: JobListing[];
  onRateWorker: (jobId: string, stars: number, comment: string, workerId?: string) => void;
}

export function CompletedJobsRatingSection({
  completedJobs,
  onRateWorker,
}: CompletedJobsRatingSectionProps) {
  const [ratingDrafts, setRatingDrafts] = useState<
    Record<string, { stars: number; comment: string }>
  >({});
  const [dismissedJobIds, setDismissedJobIds] = useState<string[]>([]);

  const visibleJobs = completedJobs.filter((j) => !dismissedJobIds.includes(j.id));
  if (visibleJobs.length === 0) return null;

  return (
    <div className="space-y-2 pt-1">
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
        <Award className="w-3.5 h-3.5" />
        <span>Tamamlanmış İşlər · Usta Dəyərləndirməsi ({visibleJobs.length})</span>
      </div>

      {visibleJobs.map((job) => {
        const approvedWorkers = job.reservations.filter(
          (r) =>
            r.status === 'approved' ||
            r.workerId === job.selectedWorkerId ||
            (job.approvedWorkerIds ?? []).includes(r.workerId)
        );
        const primaryWorker = approvedWorkers[0];
        const draftKey = `${job.id}:primary`;
        const draft = ratingDrafts[draftKey] ?? { stars: 5, comment: '' };

        return (
          <div
            key={job.id}
            className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-emerald-200 dark:border-emerald-800 space-y-2 shadow-2xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                  #{job.jobNumber} · {job.title}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Usta:{' '}
                  {approvedWorkers.length > 1
                    ? `${approvedWorkers.map((w) => w.workerName).join(', ')}`
                    : primaryWorker?.workerName ?? 'Seçilmiş Usta'}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                  Tamamlandı
                </span>
                <button
                  type="button"
                  data-testid={`dismiss-completed-job-${job.id}`}
                  aria-label="Tamamlanmış işi bağla"
                  onClick={() =>
                    setDismissedJobIds((prev) =>
                      prev.includes(job.id) ? prev : [...prev, job.id]
                    )
                  }
                  className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {job.workerRatingGiven ? (
              <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((st) => (
                    <Star
                      key={st}
                      className={`w-3.5 h-3.5 ${
                        st <= (job.workerRatingGiven ?? 5)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  ))}
                  <span className="text-[11px] font-extrabold text-amber-800 dark:text-amber-300 ml-1">
                    {job.workerRatingGiven}/5 ulduz verildi
                  </span>
                </div>
                {job.workerReviewComment && (
                  <p className="text-[11px] text-slate-700 dark:text-slate-300">
                    “{job.workerReviewComment}”
                  </p>
                )}
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
                <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Ustanın işini qiymətləndirin (1–5 ulduz):
                </p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((st) => (
                    <button
                      key={st}
                      type="button"
                      aria-label={`${st} ulduz`}
                      onClick={() =>
                        setRatingDrafts((prev) => ({
                          ...prev,
                          [draftKey]: {
                            stars: st,
                            comment: (prev[draftKey] ?? { stars: 5, comment: '' }).comment,
                          },
                        }))
                      }
                      className="min-w-8 min-h-8 flex items-center justify-center cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          st <= draft.stars
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    maxLength={180}
                    value={draft.comment}
                    onChange={(e) =>
                      setRatingDrafts((prev) => ({
                        ...prev,
                        [draftKey]: {
                          stars: (prev[draftKey] ?? { stars: 5, comment: '' }).stars,
                          comment: e.target.value,
                        },
                      }))
                    }
                    placeholder="Rəyiniz (məs: Səliqəli və vaxtında iş)..."
                    className="flex-1 min-h-9 px-2.5 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onRateWorker(job.id, draft.stars, draft.comment, primaryWorker?.workerId);
                      setRatingDrafts((prev) => {
                        const copy = { ...prev };
                        delete copy[draftKey];
                        return copy;
                      });
                    }}
                    className="min-h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Dəyərləndir</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
