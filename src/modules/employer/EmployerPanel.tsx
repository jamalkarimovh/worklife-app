import { useEffect, useMemo, useState } from 'react';
import { BellRing, Lock, Plus, Search } from 'lucide-react';
import type { Coordinates } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import {
  loadMarketOrders,
  subscribeWorkLifeState,
  type JobListing,
  type MaterialOrder,
  type ProfessionId,
} from '../../services/worklifeStore.ts';
import { InProgressJobsModal } from './components/InProgressJobsModal.tsx';
import { OpenJobCard } from './components/OpenJobCard.tsx';
import { PendingReservationsSection } from './components/PendingReservationsSection.tsx';
import { WorkerProfileModal } from './components/WorkerProfileModal.tsx';

export { CreateJobWizard, type DraftJobPayload } from './components/CreateJobWizard.tsx';

interface EmployerPublishedSectionProps {
  myJobs: JobListing[];
  currentCoords?: Coordinates;
  selectedProfession?: ProfessionId | 'all';
  focusedJobId?: string | null;
  onFocusJobOnMap?: (job: JobListing) => void;
  onSelectProfession?: (prof: ProfessionId | 'all') => void;
  onCreateNewClick: () => void;
  onOpenInProgressInMenu?: (jobId: string) => void;
  onAcknowledgeWorkerArrival?: (jobId: string) => void;
  onCancelJob: (jobId: string) => void;
  onEditJob?: (job: JobListing) => void;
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
  focusedJobId = null,
  onFocusJobOnMap,
  onCreateNewClick,
  onOpenInProgressInMenu: _onOpenInProgressInMenu,
  onAcknowledgeWorkerArrival,
  onCancelJob,
  onEditJob,
  onApproveWorker,
  onRejectWorker,
  onReopenJob,
  onToggleShowMarkets,
  onRateWorker: _onRateWorker,
}: EmployerPublishedSectionProps) {
  const { t } = useI18n();
  const [confirmCancelJobId, setConfirmCancelJobId] = useState<string | null>(null);
  const [selectedInProgressJobId, setSelectedInProgressJobId] = useState<string | null>(null);
  const [openSearchQuery, setOpenSearchQuery] = useState('');
  const [openUrgentOnly, setOpenUrgentOnly] = useState(false);
  const [inspectingRef, setInspectingRef] = useState<{ jobId: string; workerId: string } | null>(
    null
  );
  const [marketOrders, setMarketOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setMarketOrders(loadMarketOrders());
    });
  }, []);

  const { openJobs, inProgressJobs, jobsWithPendingReservations, arrivedUnackedJobs } =
    useMemo(() => {
      const open = myJobs.filter((j) => j.status === 'open');
      const assigned = myJobs.filter((j) => j.status === 'assigned');
      return {
        openJobs: open,
        inProgressJobs: assigned,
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
          onClick={() => {
            onFocusJobOnMap?.(job);
            onAcknowledgeWorkerArrival?.(job.id);
          }}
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
        onInspectWorker={(jobId, workerId) => {
          const targetJob = myJobs.find((j) => j.id === jobId);
          if (targetJob) onFocusJobOnMap?.(targetJob);
          setInspectingRef({ jobId, workerId });
        }}
        onApproveWorker={onApproveWorker}
        onRejectWorker={onRejectWorker}
      />

      {/* Primary Employer Action: Yeni elan yarat (In-progress jobs live strictly in Menyu -> İcra olunan işlər) */}
      <button
        type="button"
        data-testid="employer-create-job-btn"
        onClick={onCreateNewClick}
        className="w-full min-h-11 px-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-display text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-none transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4 shrink-0" />
        <span>{t('emp.quickCreateBtn')}</span>
      </button>

      {openJobs.length > 0 && (() => {
        const q = openSearchQuery.trim().toLowerCase();
        const filteredOpenJobs = openJobs.filter((job) => {
          if (openUrgentOnly && !job.urgent) return false;
          if (!q) return true;
          return (
            job.title.toLowerCase().includes(q) ||
            job.exactAddressNote.toLowerCase().includes(q) ||
            String(job.jobNumber).includes(q)
          );
        });
        return (
          <div className="space-y-2.5">
            {openJobs.length > 1 && (
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    data-testid="employer-jobs-search-input"
                    value={openSearchQuery}
                    onChange={(e) => setOpenSearchQuery(e.target.value)}
                    placeholder="Elanlarda axtar..."
                    className="w-full min-h-9 pl-8 pr-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
                <button
                  type="button"
                  data-testid="employer-urgent-filter-btn"
                  aria-pressed={openUrgentOnly}
                  onClick={() => setOpenUrgentOnly((v) => !v)}
                  className={`min-h-9 px-2.5 rounded-xl text-[11px] font-bold border cursor-pointer shrink-0 ${
                    openUrgentOnly
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Təcili
                </button>
              </div>
            )}
            {filteredOpenJobs.length === 0 ? (
              <p className="text-center text-xs text-slate-500 dark:text-slate-400 py-2">
                Axtarışa uyğun elan tapılmadı.
              </p>
            ) : (
              filteredOpenJobs.map((job) => (
                <OpenJobCard
                  key={job.id}
                  job={job}
                  isConfirmingCancel={confirmCancelJobId === job.id}
                  isFocusedOnMap={focusedJobId === job.id}
                  onFocusOnMap={onFocusJobOnMap ? () => onFocusJobOnMap(job) : undefined}
                  onEditJob={onEditJob}
                  onRequestCancel={() => setConfirmCancelJobId(job.id)}
                  onConfirmCancel={() => {
                    setConfirmCancelJobId(null);
                    onCancelJob(job.id);
                  }}
                  onAbortCancel={() => setConfirmCancelJobId(null)}
                />
              ))
            )}
          </div>
        );
      })()}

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

      {/* Item #9: Employer worker reviews & star ratings appear strictly in Menyu -> Rəylər, never on the Map */}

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
