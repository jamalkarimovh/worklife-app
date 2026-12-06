import { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, Plus, Users } from 'lucide-react';
import type { Coordinates } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import {
  loadMarketOrders,
  subscribeWorkLifeState,
  type JobListing,
  type MaterialOrder,
  type ProfessionId,
} from '../../services/worklifeStore.ts';
import { CompletedJobsRatingSection } from './components/CompletedJobsRatingSection.tsx';
import { CreateCrewJobModal } from './components/CreateCrewJobModal.tsx';
import { DirectMarketOrderSection } from './components/DirectMarketOrderSection.tsx';
import { InProgressJobsModal } from './components/InProgressJobsModal.tsx';
import { OpenJobCard } from './components/OpenJobCard.tsx';
import { PendingReservationsSection } from './components/PendingReservationsSection.tsx';
import { WorkerProfileModal } from './components/WorkerProfileModal.tsx';

export { CreateJobWizard, type DraftJobPayload } from './components/CreateJobWizard.tsx';

interface EmployerPublishedSectionProps {
  myJobs: JobListing[];
  currentCoords?: Coordinates;
  onCreateNewClick: () => void;
  onCancelJob: (jobId: string) => void;
  onApproveWorker: (jobId: string, workerId: string) => void;
  onRejectWorker: (jobId: string, workerId: string) => void;
  onReopenJob: (jobId: string) => void;
  onToggleShowMarkets: (jobId: string, show: boolean) => void;
  onRateWorker: (jobId: string, stars: number, comment: string, workerId?: string) => void;
  onCreateCrewJob: (payload: {
    professionId: ProfessionId;
    title: string;
    exactAddressNote: string;
    price: number;
    requiredWorkers: number;
  }) => void;
}

export function EmployerControlSection({
  myJobs,
  currentCoords,
  onCreateNewClick,
  onCancelJob,
  onApproveWorker,
  onRejectWorker,
  onReopenJob,
  onToggleShowMarkets,
  onRateWorker,
  onCreateCrewJob,
}: EmployerPublishedSectionProps) {
  const { t } = useI18n();
  const [confirmCancelJobId, setConfirmCancelJobId] = useState<string | null>(null);
  const [showInProgressModal, setShowInProgressModal] = useState(false);
  const [showCrewModal, setShowCrewModal] = useState(false);
  const [inspectingRef, setInspectingRef] = useState<{ jobId: string; workerId: string } | null>(
    null
  );
  const [marketOrders, setMarketOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setMarketOrders(loadMarketOrders());
    });
  }, []);

  const { openJobs, inProgressJobs, completedJobs, jobsWithPendingReservations } = useMemo(() => {
    const open = myJobs.filter((j) => j.status === 'open');
    return {
      openJobs: open,
      inProgressJobs: myJobs.filter((j) => j.status === 'assigned'),
      completedJobs: myJobs.filter((j) => j.status === 'completed'),
      jobsWithPendingReservations: open.filter((j) =>
        j.reservations.some((r) => r.status === 'pending')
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
      {inProgressJobs.length > 0 && (
        <button
          type="button"
          onClick={() => setShowInProgressModal(true)}
          className="w-full min-h-11 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-xs font-extrabold flex items-center justify-between gap-2 shadow-sm transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <BriefcaseBusiness className="w-4 h-4 text-slate-900" />
            <span>{t('emp.inProgressJobs')}</span>
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-950 text-amber-300 text-[11px] font-mono">
            {inProgressJobs.length}
          </span>
        </button>
      )}

      {openJobs.length === 0 ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCreateNewClick}
            className="min-h-11 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-display text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Elan yarat</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCrewModal(true)}
            className="min-h-11 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-display text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>{t('emp.createCrewBtn')}</span>
          </button>
        </div>
      ) : (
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

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onCreateNewClick}
              className="min-h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yeni elan yarat</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCrewModal(true)}
              className="min-h-10 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t('emp.createCrewBtn')}</span>
            </button>
          </div>
        </div>
      )}

      <DirectMarketOrderSection currentCoords={currentCoords} />

      <CompletedJobsRatingSection completedJobs={completedJobs} onRateWorker={onRateWorker} />

      <PendingReservationsSection
        jobsWithPendingReservations={jobsWithPendingReservations}
        onInspectWorker={(jobId, workerId) => setInspectingRef({ jobId, workerId })}
        onApproveWorker={onApproveWorker}
        onRejectWorker={onRejectWorker}
      />

      {showInProgressModal && (
        <InProgressJobsModal
          inProgressJobs={inProgressJobs}
          ordersByJobId={ordersByJobId}
          onToggleShowMarkets={onToggleShowMarkets}
          onReopenJob={onReopenJob}
          onCancelJob={onCancelJob}
          onClose={() => setShowInProgressModal(false)}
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

      {showCrewModal && (
        <CreateCrewJobModal
          onCreateCrewJob={onCreateCrewJob}
          onClose={() => setShowCrewModal(false)}
        />
      )}
    </div>
  );
}
