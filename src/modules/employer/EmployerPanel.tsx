import { useEffect, useMemo, useState } from 'react';
import { BellRing, BriefcaseBusiness, Lock, Plus } from 'lucide-react';
import type { Coordinates } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import {
  formatJobPrice,
  loadMarketOrders,
  subscribeWorkLifeState,
  type JobListing,
  type MaterialOrder,
  type ProfessionId,
} from '../../services/worklifeStore.ts';
import { CompletedJobsRatingSection } from './components/CompletedJobsRatingSection.tsx';
import { InProgressJobsModal } from './components/InProgressJobsModal.tsx';
import { OpenJobCard } from './components/OpenJobCard.tsx';
import { PendingReservationsSection } from './components/PendingReservationsSection.tsx';
import { WorkerProfileModal } from './components/WorkerProfileModal.tsx';

export { CreateJobWizard, type DraftJobPayload } from './components/CreateJobWizard.tsx';

interface EmployerPublishedSectionProps {
  myJobs: JobListing[];
  currentCoords?: Coordinates;
  selectedProfession?: ProfessionId | 'all';
  onSelectProfession?: (prof: ProfessionId | 'all') => void;
  onCreateNewClick: () => void;
  onOpenInProgressInMenu?: (jobId: string) => void;
  onAcknowledgeWorkerArrival?: (jobId: string) => void;
  onCancelJob: (jobId: string) => void;
  onApproveWorker: (jobId: string, workerId: string) => void;
  onRejectWorker: (jobId: string, workerId: string) => void;
  onReopenJob: (jobId: string) => void;
  onToggleShowMarkets: (jobId: string, show: boolean) => void;
  onRateWorker: (jobId: string, stars: number, comment: string, workerId?: string) => void;
  onCreateCrewJob?: (payload: {
    professionId: ProfessionId;
    title: string;
    exactAddressNote: string;
    price: number;
    requiredWorkers: number;
  }) => void;
}

export function EmployerControlSection({
  myJobs,
  onCreateNewClick,
  onOpenInProgressInMenu,
  onAcknowledgeWorkerArrival,
  onCancelJob,
  onApproveWorker,
  onRejectWorker,
  onReopenJob,
  onToggleShowMarkets,
  onRateWorker,
}: EmployerPublishedSectionProps) {
  const { t } = useI18n();
  const [confirmCancelJobId, setConfirmCancelJobId] = useState<string | null>(null);
  const [selectedInProgressJobId, setSelectedInProgressJobId] = useState<string | null>(null);
  const [inspectingRef, setInspectingRef] = useState<{ jobId: string; workerId: string } | null>(
    null
  );
  const [marketOrders, setMarketOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setMarketOrders(loadMarketOrders());
    });
  }, []);

  const { openJobs, inProgressJobs, completedJobs, jobsWithPendingReservations, arrivedUnackedJobs } =
    useMemo(() => {
      const open = myJobs.filter((j) => j.status === 'open');
      const assigned = myJobs.filter((j) => j.status === 'assigned');
      return {
        openJobs: open,
        inProgressJobs: assigned,
        completedJobs: myJobs.filter((j) => j.status === 'completed'),
        jobsWithPendingReservations: open.filter((j) =>
          j.reservations.some((r) => r.status === 'pending')
        ),
        arrivedUnackedJobs: assigned.filter(
          (j) => Boolean(j.workerArrivedAtIso) && !j.employerAckArrivalAtIso
        ),
      };
    }, [myJobs]);

  const ordersByJobId = useMemo(() => {
    const grouped: Record<string, MaterialOrder[]> = {};
    for (const ord of marketOrders) {
      if (!grouped[ord.jobId]) grouped[ord.jobId] = [];
      grouped[ord.jobId].push(ord);
    }
    return grouped;
  }, [marketOrders]);

  const inspectingData = useMemo(() => {
    if (!inspectingRef) return null;
    const job = myJobs.find((j) => j.id === inspectingRef.jobId);
    const worker = job?.reservations.find((r) => r.workerId === inspectingRef.workerId);
    if (!job || !worker) return null;
    return { job, worker };
  }, [inspectingRef, myJobs]);

  return (
    <div className="space-y-3">
      {/* Flashing alert when an assigned worker taps "Çatdım" */}
      {arrivedUnackedJobs.map((job) => (
        <button
          key={`arrived-${job.id}`}
          type="button"
          data-testid={`employer-worker-arrived-alert-${job.id}`}
          onClick={() => onAcknowledgeWorkerArrival?.(job.id)}
          className="wl-alert-blink w-full min-h-11 px-3.5 rounded-2xl border text-xs font-black flex items-center justify-between gap-2 shadow-sm cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <BellRing className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {t('emp.workerArrivedFlashingBtn')} · #{job.jobNumber}
            </span>
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-slate-950/20 text-[10px] font-extrabold shrink-0">
            {t('common.confirm')}
          </span>
        </button>
      ))}

      {/* 1. Reservations appear FIRST directly beneath the map (max 3 + 4th overflow button) */}
      <PendingReservationsSection
        jobsWithPendingReservations={jobsWithPendingReservations}
        onInspectWorker={(jobId, workerId) => setInspectingRef({ jobId, workerId })}
        onApproveWorker={onApproveWorker}
        onRejectWorker={onRejectWorker}
      />

      {/* 2. Isolated 1..N In-Progress Job Buttons with "İş icra olunur" status */}
      {inProgressJobs.length > 0 && (
        <div data-testid="employer-inprogress-list" className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {t('emp.inProgressJobs')} ({inProgressJobs.length})
          </p>
          {inProgressJobs.map((job, idx) => (
            <button
              key={job.id}
              type="button"
              data-testid={`inprogress-job-btn-${job.id}`}
              onClick={() => {
                if (onOpenInProgressInMenu) {
                  onOpenInProgressInMenu(job.id);
                } else {
                  setSelectedInProgressJobId(job.id);
                }
              }}
              className="w-full min-h-11 px-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-xs font-extrabold flex items-center justify-between gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <BriefcaseBusiness className="w-4 h-4 text-slate-900 shrink-0" />
                <span className="truncate">
                  {t('emp.inProgressJobs')} · İş {idx + 1} (#{job.jobNumber} · {job.title})
                </span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  data-testid={`job-in-progress-status-${job.id}`}
                  className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-black"
                >
                  {t('emp.jobInProgressBtn')}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-950 text-amber-300 text-[10.5px] font-mono">
                  {formatJobPrice(job, t('emp.priceNegotiable'))}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* 3. Primary Employer Action: Matte Green Sürətli yarat ("Komanda yığ" & profession buttons removed) */}
      <button
        type="button"
        data-testid="employer-create-job-btn"
        onClick={onCreateNewClick}
        className="w-full min-h-11 px-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-display text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-none transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4 shrink-0" />
        <span>{openJobs.length === 0 ? t('emp.quickCreateBtn') : t('emp.newJobBtn')}</span>
      </button>

      {openJobs.length > 0 && (
        <div className="space-y-2.5">
          {openJobs.map((job) => (
            <OpenJobCard
              key={job.id}
              job={job}
              isConfirmingCancel={confirmCancelJobId === job.id}
              onRequestCancel={() => setConfirmCancelJobId(job.id)}
              onConfirmCancel={() => {
                setConfirmCancelJobId(null);
                onCancelJob(job.id);
              }}
              onAbortCancel={() => setConfirmCancelJobId(null)}
            />
          ))}
        </div>
      )}

      {/* Future Notice replacing Profession buttons in Employer Portal */}
      <div
        data-testid="employer-professions-coming-soon"
        className="p-4 rounded-2xl bg-slate-50 dark:bg-[#1E293B] border-2 border-dashed border-amber-300 dark:border-amber-700 text-center space-y-1.5"
      >
        <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
          <Lock className="w-3 h-3" />
          <span>{t('company.comingSoonBadge')}</span>
        </div>
        <h3 className="font-display text-xs font-extrabold text-slate-900 dark:text-white">
          {t('emp.professionsComingSoonTitle')}
        </h3>
        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
          {t('emp.professionsComingSoonDesc')}
        </p>
      </div>

      <CompletedJobsRatingSection completedJobs={completedJobs} onRateWorker={onRateWorker} />

      {selectedInProgressJobId && (
        <InProgressJobsModal
          selectedJobId={selectedInProgressJobId}
          inProgressJobs={inProgressJobs}
          ordersByJobId={ordersByJobId}
          onToggleShowMarkets={onToggleShowMarkets}
          onAcknowledgeWorkerArrival={onAcknowledgeWorkerArrival}
          onReopenJob={onReopenJob}
          onCancelJob={onCancelJob}
          onClose={() => setSelectedInProgressJobId(null)}
        />
      )}

      {inspectingData && (
        <WorkerProfileModal
          job={inspectingData.job}
          worker={inspectingData.worker}
          onApproveWorker={onApproveWorker}
          onClose={() => setInspectingRef(null)}
        />
      )}
    </div>
  );
}
