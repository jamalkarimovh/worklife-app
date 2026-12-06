import { Check, Clock, Eye, ShieldCheck, Star, UserRound, X } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { JobListing } from '../../../services/worklifeStore.ts';
import { AvatarBadge } from '../../../shared/components/AvatarBadge.tsx';

interface PendingReservationsSectionProps {
  jobsWithPendingReservations: JobListing[];
  onInspectWorker: (jobId: string, workerId: string) => void;
  onApproveWorker: (jobId: string, workerId: string) => void;
  onRejectWorker: (jobId: string, workerId: string) => void;
}

export function PendingReservationsSection({
  jobsWithPendingReservations,
  onInspectWorker,
  onApproveWorker,
  onRejectWorker,
}: PendingReservationsSectionProps) {
  const { t } = useI18n();

  if (jobsWithPendingReservations.length === 0) return null;

  return (
    <div className="space-y-2.5 pt-1">
      <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {t('emp.reservingWorkersTitle')}
      </h2>

      {jobsWithPendingReservations.map((job) => (
        <div
          key={job.id}
          className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 space-y-2.5 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
              #{job.jobNumber} · {job.title}
            </span>
            <span className="font-mono text-xs font-bold text-teal-600 dark:text-teal-400 shrink-0">
              {job.price} {job.currencySymbol}
            </span>
          </div>

          <div className="space-y-2">
            {job.reservations.map((res) => {
              const isApproved = res.status === 'approved';
              const isRejected = res.status === 'rejected';

              return (
                <div
                  key={res.workerId}
                  className={`p-2.5 rounded-xl border flex flex-col gap-2 ${
                    isApproved
                      ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-400'
                      : isRejected
                        ? 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-55'
                        : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <AvatarBadge
                        name={res.workerName}
                        avatarUrl={res.avatarUrl}
                        verified={res.verified}
                        sizeClassName="w-8 h-8 rounded-full"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {res.workerName}
                          </span>
                          {res.verified && (
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[10.5px] text-slate-500 dark:text-slate-400 flex-wrap">
                          <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-bold">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {res.rating.toFixed(1)}
                          </span>
                          <span>{res.completedJobs} iş</span>
                          <span className="inline-flex items-center gap-0.5">
                            <Clock className="w-3 h-3" />~{res.etaMinutes} {t('map.etaMin')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {isApproved ? (
                      <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold shrink-0">
                        Seçildi
                      </span>
                    ) : isRejected ? (
                      <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 text-[10px] font-bold shrink-0">
                        İmtina
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onInspectWorker(job.id, res.workerId)}
                      className="flex-1 min-h-8 px-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <UserRound className="w-3 h-3 text-indigo-500" />
                      <span>İşçinin profilinə bax</span>
                      <Eye className="w-3 h-3 opacity-60" />
                    </button>

                    {!isApproved && !isRejected && (
                      <>
                        <button
                          type="button"
                          onClick={() => onApproveWorker(job.id, res.workerId)}
                          className="flex-1 min-h-8 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>{t('emp.approveBtn')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectWorker(job.id, res.workerId)}
                          aria-label="Rədd et"
                          className="min-w-8 min-h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
