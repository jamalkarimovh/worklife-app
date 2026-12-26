import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BellRing,
  BriefcaseBusiness,
  HardHat,
  Lock,
  Map as MapIcon,
  PaintRoller,
  Plus,
  Search,
  SlidersHorizontal,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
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
  isDesktopSplit?: boolean;
  isDesktopOperations?: boolean;
  nearbyWorkersCount?: number;
  desktopMapMode?: 'workers' | 'orders' | 'couriers';
  onChangeDesktopMapMode?: (mode: 'workers' | 'orders' | 'couriers') => void;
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
  isDesktopSplit = false,
  isDesktopOperations = false,
  nearbyWorkersCount = 0,
  desktopMapMode: controlledMapMode,
  onChangeDesktopMapMode,
}: EmployerPublishedSectionProps) {
  const { t } = useI18n();
  const [confirmCancelJobId, setConfirmCancelJobId] = useState<string | null>(null);
  const [selectedInProgressJobId, setSelectedInProgressJobId] = useState<string | null>(null);
  const [openSearchQuery, setOpenSearchQuery] = useState('');
  const [openUrgentOnly, setOpenUrgentOnly] = useState(false);
  const [localMapMode, setLocalMapMode] = useState<'workers' | 'orders' | 'couriers'>('workers');
  const desktopMapMode = controlledMapMode ?? localMapMode;
  const setDesktopMapMode = (mode: 'workers' | 'orders' | 'couriers') => {
    setLocalMapMode(mode);
    onChangeDesktopMapMode?.(mode);
  };
  const showDesktopWidgets = isDesktopSplit || isDesktopOperations;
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

  const liveActivityText =
    desktopMapMode === 'orders'
      ? `Sifariş xəritəsi aktivdir · ${openJobs.length} açıq elan`
      : desktopMapMode === 'couriers'
        ? 'Kuryerlər xəritə rejimi seçilib'
        : `Yaxınlıqdakı aktiv fəaliyyət izlənilir (${nearbyWorkersCount})...`;

  return (
    <div
      className={
        isDesktopOperations
          ? 'space-y-3 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(340px,1fr)] lg:gap-5 lg:items-start'
          : 'space-y-3'
      }
    >
      <div className="space-y-3 min-w-0">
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
        className="w-full min-h-11 px-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 lg:bg-gradient-to-r lg:from-emerald-500 lg:to-teal-500 lg:hover:from-emerald-400 lg:hover:to-teal-400 text-white font-display text-xs md:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-none transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4 shrink-0" />
        <span>{t('emp.quickCreateBtn')}</span>
      </button>

      {showDesktopWidgets && (
        <div className="hidden lg:grid grid-cols-2 gap-2">
          <div className="px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-semibold truncate">
              <BriefcaseBusiness className="w-3.5 h-3.5 shrink-0" />
              <span>Aktiv elanlar:</span>
            </span>
            <span className="font-mono font-extrabold text-slate-900 dark:text-white">
              {openJobs.length}
            </span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-semibold truncate">
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Yaxınlıqdakı ustalar:</span>
            </span>
            <span className="font-mono font-extrabold text-slate-900 dark:text-white">
              {nearbyWorkersCount}
            </span>
          </div>
        </div>
      )}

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

      {isDesktopOperations && openJobs.length === 0 && (
        <div className="hidden lg:flex flex-col items-center justify-center p-6 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800/90 text-center space-y-1.5">
          <BriefcaseBusiness className="w-6 h-6 text-teal-500/80" />
          <p className="text-xs font-extrabold text-slate-900 dark:text-white">
            Hazırda açıq iş elanı yoxdur
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Yeni elan paylaşmaq üçün yuxarıdakı «Yeni elan yarat» düyməsinə toxunun.
          </p>
        </div>
      )}
      </div>

      <div className="space-y-3 min-w-0">
      {/* Future Notice replacing Profession buttons in Employer Portal */}
      <div
        data-testid="employer-professions-coming-soon"
        className="p-4 lg:p-5 rounded-2xl bg-amber-50/40 dark:bg-[#151A28] dark:bg-gradient-to-b dark:from-amber-500/[0.06] dark:to-[#111A2B] border border-amber-300/80 dark:border-amber-500/40 text-center space-y-2.5"
      >
        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-500/35 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
          <Lock className="w-3 h-3" />
          <span>{t('company.comingSoonBadge')}</span>
        </div>
        <h3 className="font-display text-xs lg:text-sm font-extrabold text-slate-900 dark:text-white">
          {t('emp.professionsComingSoonTitle')}
        </h3>
        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
          {t('emp.professionsComingSoonDesc')}
        </p>
        {showDesktopWidgets && (
          <div className="hidden lg:grid grid-cols-4 gap-2 pt-2">
            {[Wrench, Zap, HardHat, PaintRoller].map((Icon, i) => (
              <div
                key={i}
                aria-hidden="true"
                className="h-12 rounded-xl bg-slate-200/70 dark:bg-[#0D1523]/80 border border-slate-300/70 dark:border-slate-700/70 text-slate-400 dark:text-slate-500 flex items-center justify-center"
              >
                <Icon className="w-5 h-5" />
              </div>
            ))}
          </div>
        )}
      </div>

      {showDesktopWidgets && (
        <div className="hidden lg:block space-y-2.5">
          {/* Locked Filters preview */}
          <div
            data-testid="employer-desktop-filters-card"
            className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800/90 space-y-2.5"
          >
            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              <span>Usta Filtrləri (Tezliklə)</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {['Təmir', 'Elektrik', 'Santexnika', 'Tikinti'].map((lbl) => (
                <span
                  key={lbl}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#0D1523] border border-slate-200 dark:border-slate-800 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1"
                >
                  <Lock className="w-2.5 h-2.5 shrink-0" />
                  <span>{lbl}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Map Mode Segmented Switcher */}
          <div
            data-testid="employer-desktop-map-modes-card"
            className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800/90 space-y-2.5"
          >
            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <MapIcon className="w-3.5 h-3.5 text-slate-400" />
              <span>Xəritə rejimləri</span>
            </p>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0D1523] border border-slate-200 dark:border-slate-800">
              {(
                [
                  { id: 'workers', label: 'Usta xəritəsi' },
                  { id: 'orders', label: 'Sifariş xəritəsi' },
                  { id: 'couriers', label: 'Kuryerlər' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`desktop-map-mode-${m.id}`}
                  aria-pressed={desktopMapMode === m.id}
                  onClick={() => setDesktopMapMode(m.id)}
                  className={`!min-w-0 !min-h-8 px-2 rounded-lg text-[10.5px] font-bold cursor-pointer transition-colors truncate ${
                    desktopMapMode === m.id
                      ? 'bg-slate-900 text-white dark:bg-[#1C2A40] dark:text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Activity Card */}
          <div
            data-testid="employer-desktop-live-activity-card"
            className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800/90 space-y-1.5"
          >
            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-sky-500" />
              <span>Canlı fəaliyyət</span>
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse shrink-0" />
              <span>{liveActivityText}</span>
            </p>
          </div>
        </div>
      )}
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
