import { Award, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { JobListing, WorkerReservation } from '../../../services/worklifeStore.ts';
import { AvatarBadge } from '../../../shared/components/AvatarBadge.tsx';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';

interface WorkerProfileModalProps {
  job: JobListing;
  worker: WorkerReservation;
  onApproveWorker: (jobId: string, workerId: string) => void;
  onClose: () => void;
}

function deriveNumericWorkerId(worker: WorkerReservation): string {
  const fromCode = (worker.workerIdCode ?? '').replace(/\D/g, '');
  if (fromCode.length >= 6) {
    return fromCode.slice(0, 8);
  }
  const fromMasked = worker.maskedProxy.replace(/\D/g, '');
  if (fromMasked.length >= 6) {
    return fromMasked.slice(0, 8);
  }
  let hash = 2166136261;
  for (let i = 0; i < worker.workerId.length; i += 1) {
    hash ^= worker.workerId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = 10000000 + ((hash >>> 0) % 90000000);
  return String(num);
}

export function WorkerProfileModal({
  job,
  worker,
  onApproveWorker,
  onClose,
}: WorkerProfileModalProps) {
  const { t } = useI18n();
  const numericWorkerId = deriveNumericWorkerId(worker);

  return (
    <ModalSheet
      title="Usta Profili və Portfolio"
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <div className="space-y-3.5">
        <div className="flex items-center gap-3">
          <AvatarBadge
            name={worker.workerName}
            avatarUrl={worker.avatarUrl}
            verified={worker.verified}
            sizeClassName="w-12 h-12 rounded-full"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {worker.workerName}
              </p>
              {worker.verified && (
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(`prof.${worker.professionId}`)} • {worker.experienceYears ?? 5} il təcrübə
            </p>
            <p
              data-testid="worker-profile-protected-id"
              className="font-mono text-[10.5px] text-teal-600 dark:text-teal-400 font-bold"
            >
              Qorunan ID: {numericWorkerId}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
            <p className="text-[10px] text-slate-400 font-bold">Reytinq</p>
            <p className="font-mono text-sm font-extrabold text-amber-600 dark:text-amber-400">
              {worker.rating.toFixed(1)} ★
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
            <p className="text-[10px] text-slate-400 font-bold">Tamamlanmış</p>
            <p className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
              {worker.completedJobs}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
            <p className="text-[10px] text-slate-400 font-bold">Çatma vaxtı</p>
            <p className="font-mono text-sm font-extrabold text-teal-600 dark:text-teal-400">
              ~{worker.etaMinutes} {t('map.etaMin')}
            </p>
          </div>
        </div>

        {worker.bio && (
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
            <p className="text-[11px] font-bold text-slate-500">Haqqında</p>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {worker.bio}
            </p>
          </div>
        )}

        {worker.portfolioTitles && worker.portfolioTitles.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-teal-600" />
              <span>Son görülən işlər</span>
            </p>
            {worker.portfolioTitles.map((item, idx) => (
              <div
                key={idx}
                className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          {job.status === 'open' && worker.status === 'pending' && (
            <button
              type="button"
              onClick={() => {
                onApproveWorker(job.id, worker.workerId);
                onClose();
              }}
              className="flex-1 min-h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer"
            >
              {t('emp.approveBtn')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    </ModalSheet>
  );
}
