import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ShieldCheck,
  Star,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { formatJobPrice, type JobListing, type WorkerReservation } from '../../../services/worklifeStore.ts';
import { AvatarBadge } from '../../../shared/components/AvatarBadge.tsx';
import { ShareReceiptButton } from '../../../shared/components/ShareReceiptButton.tsx';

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
  const [overflowExpanded, setOverflowExpanded] = useState(false);

  const allEntries: Array<{ job: JobListing; res: WorkerReservation }> = [];
  for (const job of jobsWithPendingReservations) {
    for (const res of job.reservations) {
      allEntries.push({ job, res });
    }
  }

  if (allEntries.length === 0) return null;

  const directEntries = allEntries.slice(0, 3);
  const overflowEntries = allEntries.slice(3);

  const renderReservationRow = (job: JobListing, res: WorkerReservation) => {
    const isApproved = res.status === 'approved';
    const isRejected = res.status === 'rejected';

    return (
      <div
        key={`${job.id}:${res.workerId}`}
        data-testid={`reservation-row-${res.workerId}`}
        className={`p-2.5 rounded-xl border flex flex-col gap-2 ${
          isApproved
            ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-400'
            : isRejected
              ? 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-55'
              : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-800 shadow-2xs'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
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
                {res.verified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
              </div>
              <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 truncate">
                #{job.jobNumber} · {job.title}
              </p>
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

          <div className="flex items-center gap-1 shrink-0">
            <ShareReceiptButton
              receipt={{
                id: `res_${job.id}_${res.workerId}`,
                kind: 'worker',
                title: `Usta Rezervi #${job.jobNumber}`,
                subtitle: job.title,
                lines: [
                  { label: 'Usta', value: res.workerName },
                  { label: 'Reytinq', value: `${res.rating.toFixed(1)} ⭐ (${res.completedJobs} iş)` },
                  { label: 'ETA', value: `~${res.etaMinutes} dəq` },
                  { label: 'Təklif', value: formatJobPrice(job, t('emp.priceNegotiable')) },
                ],
                timestampIso: res.reservedAtIso,
              }}
            />
            {isApproved ? (
              <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold">
                Seçildi
              </span>
            ) : isRejected ? (
              <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 text-[10px] font-bold">
                İmtina
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onInspectWorker(job.id, res.workerId)}
            aria-label="İşçinin profilinə bax"
            className="min-h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <UserRound className="w-3 h-3 text-indigo-500" />
            <span>Profil</span>
          </button>

          {!isApproved && !isRejected && (
            <>
              <button
                type="button"
                onClick={() => onApproveWorker(job.id, res.workerId)}
                aria-label={t('emp.approveBtn')}
                className="flex-1 min-h-8 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Check className="w-3 h-3" />
                <span>Qəbul</span>
              </button>
              <button
                type="button"
                onClick={() => onRejectWorker(job.id, res.workerId)}
                aria-label="Rədd et"
                className="min-w-8 min-h-8 px-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-[11px] font-bold flex items-center justify-center gap-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Rədd</span>
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2 pt-0.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {t('emp.reservingWorkersTitle')}
        </h2>
        <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-extrabold">
          {allEntries.length}
        </span>
      </div>

      {/* Directly visible maximum 3 worker reservations under map */}
      <div className="space-y-2" data-testid="direct-reservations-top3">
        {directEntries.map(({ job, res }) => renderReservationRow(job, res))}
      </div>

      {/* 4th button collecting all excess (>3) reservations */}
      {overflowEntries.length > 0 && (
        <div className="space-y-2">
          <button
            type="button"
            data-testid="overflow-reservations-card"
            onClick={() => setOverflowExpanded((prev) => !prev)}
            className="w-full min-h-10 px-3 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 border border-indigo-300 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200 text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>+{overflowEntries.length} rezerv · Qalan ustalar</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px]">
              <span>{overflowExpanded ? 'Gizlət' : 'Aç'}</span>
              {overflowExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </span>
          </button>

          {overflowExpanded && (
            <div data-testid="overflow-reservations-list" className="space-y-2 pt-0.5">
              {overflowEntries.map(({ job, res }) => renderReservationRow(job, res))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
