import { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, Plus, Search, Users, Wrench, X } from 'lucide-react';
import type { Coordinates } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import {
  loadMarketOrders,
  subscribeWorkLifeState,
  type JobListing,
  type MaterialOrder,
  type ProfessionId,
} from '../../services/worklifeStore.ts';
import { PROFESSIONS_LIST } from '../professions/ProfessionsModule.tsx';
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
  selectedProfession?: ProfessionId | 'all';
  onSelectProfession?: (prof: ProfessionId | 'all') => void;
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
  selectedProfession = 'all',
  onSelectProfession,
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
  const [selectedInProgressJobId, setSelectedInProgressJobId] = useState<string | null>(null);
  const [showCrewModal, setShowCrewModal] = useState(false);
  const [showProfessionPicker, setShowProfessionPicker] = useState(false);
  const [profSearch, setProfSearch] = useState('');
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

  const filteredProfessions = useMemo(() => {
    const q = profSearch.trim().toLowerCase();
    if (!q) return PROFESSIONS_LIST;
    return PROFESSIONS_LIST.filter(
      (p) =>
        t(p.titleKey).toLowerCase().includes(q) ||
        t(p.descKey).toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
    );
  }, [profSearch, t]);

  return (
    <div className="space-y-3">
      {/* 1. Reservations appear FIRST directly beneath the map (max 3 + 4th overflow button) */}
      <PendingReservationsSection
        jobsWithPendingReservations={jobsWithPendingReservations}
        onInspectWorker={(jobId, workerId) => setInspectingRef({ jobId, workerId })}
        onApproveWorker={onApproveWorker}
        onRejectWorker={onRejectWorker}
      />

      {/* 2. Isolated 1..N In-Progress Job Buttons (zero cross-job mixing) */}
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
              onClick={() => setSelectedInProgressJobId(job.id)}
              className="w-full min-h-11 px-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-xs font-extrabold flex items-center justify-between gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <BriefcaseBusiness className="w-4 h-4 text-slate-900 shrink-0" />
                <span className="truncate">
                  {t('emp.inProgressJobs')} · İş {idx + 1} (#{job.jobNumber} · {job.title})
                </span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-950 text-amber-300 text-[10.5px] font-mono shrink-0">
                {job.price} {job.currencySymbol}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* 3. Primary Employer Action Row: Elan yarat + Peşə seç + Komanda Yığ */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          data-testid="employer-create-job-btn"
          onClick={onCreateNewClick}
          className="min-h-11 px-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-display text-[11px] font-extrabold flex items-center justify-center gap-1 shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{openJobs.length === 0 ? 'Elan yarat' : 'Yeni elan'}</span>
        </button>
        <button
          type="button"
          data-testid="employer-select-profession-btn"
          onClick={() => setShowProfessionPicker((v) => !v)}
          className={`min-h-11 px-2 rounded-2xl font-display text-[11px] font-extrabold flex items-center justify-center gap-1 border shadow-sm transition-colors cursor-pointer ${
            showProfessionPicker
              ? 'bg-teal-600 text-white border-teal-600'
              : 'bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 border-teal-300 dark:border-teal-800'
          }`}
        >
          <Wrench className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {selectedProfession !== 'all' ? t(`prof.${selectedProfession}`) : 'Peşə seç'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setShowCrewModal(true)}
          className="min-h-11 px-2 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-display text-[11px] font-extrabold flex items-center justify-center gap-1 shadow-sm transition-colors cursor-pointer"
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{t('emp.createCrewBtn')}</span>
        </button>
      </div>

      {/* Expandable 18-Profession Selector */}
      {showProfessionPicker && (
        <div
          data-testid="employer-profession-picker"
          className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-teal-300 dark:border-teal-700 shadow-sm space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-teal-600" />
              <span>Bütün Peşələr ({PROFESSIONS_LIST.length})</span>
            </span>
            <button
              type="button"
              aria-label={t('common.close')}
              onClick={() => setShowProfessionPicker(false)}
              className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={profSearch}
              onChange={(e) => setProfSearch(e.target.value)}
              placeholder="Peşə axtar..."
              className="w-full min-h-9 pl-8 pr-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-0.5">
            <button
              type="button"
              onClick={() => {
                onSelectProfession?.('all');
                setShowProfessionPicker(false);
              }}
              className={`min-h-9 px-2 rounded-xl border text-[11px] font-bold truncate cursor-pointer ${
                selectedProfession === 'all'
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {t('prof.sectorAll')}
            </button>
            {filteredProfessions.map((p) => {
              const active = selectedProfession === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`employer-prof-option-${p.id}`}
                  onClick={() => {
                    onSelectProfession?.(p.id);
                    setShowProfessionPicker(false);
                  }}
                  className={`min-h-9 px-2 rounded-xl border text-[11px] font-bold truncate cursor-pointer ${
                    active
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t(p.titleKey)}
                </button>
              );
            })}
          </div>
        </div>
      )}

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

      <DirectMarketOrderSection currentCoords={currentCoords} />

      <CompletedJobsRatingSection completedJobs={completedJobs} onRateWorker={onRateWorker} />

      {selectedInProgressJobId && (
        <InProgressJobsModal
          selectedJobId={selectedInProgressJobId}
          inProgressJobs={inProgressJobs}
          ordersByJobId={ordersByJobId}
          onToggleShowMarkets={onToggleShowMarkets}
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

      {showCrewModal && (
        <CreateCrewJobModal
          onCreateCrewJob={onCreateCrewJob}
          onClose={() => setShowCrewModal(false)}
        />
      )}
    </div>
  );
}
