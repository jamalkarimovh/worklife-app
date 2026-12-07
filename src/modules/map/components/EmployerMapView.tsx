import { CheckCircle2, X } from 'lucide-react';
import type { Coordinates } from '../../../core/countryConfig.ts';
import type { JobListing, ProfessionId } from '../../../services/worklifeStore.ts';
import {
  CreateJobWizard,
  EmployerControlSection,
  type DraftJobPayload,
} from '../../employer/EmployerPanel.tsx';

interface EmployerMapViewProps {
  employerMyJobs: JobListing[];
  selectedProfession: ProfessionId | 'all';
  onSelectProfession?: (p: ProfessionId | 'all') => void;
  draftPersistenceKey?: string;
  userPos: Coordinates;
  pickingBoltLocation: boolean;
  pickedCenter: Coordinates;
  pendingDraft: DraftJobPayload | null;
  showCreateWizard: boolean;
  onOpenCreateWizard: () => void;
  onOpenCreateJobInMenu?: () => void;
  onOpenInProgressInMenu?: (jobId: string) => void;
  onAcknowledgeWorkerArrival?: (jobId: string) => void;
  onCloseCreateWizard: () => void;
  onStartBoltMapPick: (draft: DraftJobPayload) => void;
  onCancelBoltMapPick: () => void;
  onConfirmBoltLocation: () => void;
  onConfirmAndPublish: (draft: DraftJobPayload, coords: Coordinates) => void;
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
  renderMapCanvas: () => React.ReactNode;
}

export function EmployerMapView({
  employerMyJobs,
  selectedProfession,
  onSelectProfession,
  draftPersistenceKey,
  userPos,
  pickingBoltLocation,
  pickedCenter,
  pendingDraft,
  showCreateWizard,
  onOpenCreateWizard,
  onOpenCreateJobInMenu,
  onOpenInProgressInMenu,
  onAcknowledgeWorkerArrival,
  onCloseCreateWizard,
  onStartBoltMapPick,
  onCancelBoltMapPick,
  onConfirmBoltLocation,
  onConfirmAndPublish,
  onCancelJob,
  onApproveWorker,
  onRejectWorker,
  onReopenJob,
  onToggleShowMarkets,
  onRateWorker,
  renderMapCanvas,
}: EmployerMapViewProps) {
  const activeCount = employerMyJobs.filter(
    (j) => j.status === 'open' || j.status === 'assigned'
  ).length;

  return (
    <div className="space-y-3 pb-4">
      <div className="mx-3 p-2.5 rounded-2xl bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between text-xs">
        <span className="font-bold text-indigo-800 dark:text-indigo-200">
          Mənim aktiv elanlarım: {activeCount}
        </span>
        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
          Yalnız İşçilər görür
        </span>
      </div>

      {pickingBoltLocation && pendingDraft && (
        <div className="mx-3 p-3 rounded-2xl bg-indigo-600 text-white shadow-md space-y-2">
          <p className="text-xs font-extrabold">
            Xəritəni sürüşdürərək dəqiq ünvanı mərkəzə gətirin
          </p>
          <p className="font-mono text-[10.5px] text-indigo-100">
            {pickedCenter.lat.toFixed(5)}, {pickedCenter.lng.toFixed(5)}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onConfirmBoltLocation}
              className="flex-1 min-h-9 rounded-xl bg-white text-indigo-700 text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Təsdiqlə və elanı paylaş</span>
            </button>
            <button
              type="button"
              onClick={onCancelBoltMapPick}
              aria-label="Xəritə seçimini ləğv et"
              className="min-h-9 px-3 rounded-xl bg-indigo-500 text-white text-xs font-bold inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {renderMapCanvas()}

      {/* Inline CreateJobWizard placed right below map so all fields & buttons remain visible */}
      {showCreateWizard && (
        <CreateJobWizard
          inline
          draftKey={draftPersistenceKey ?? 'employer_create_wizard'}
          currentCoords={userPos}
          defaultProfession={selectedProfession === 'all' ? 'electrician' : selectedProfession}
          onClose={onCloseCreateWizard}
          onStartBoltMapPick={onStartBoltMapPick}
          onConfirmAndPublish={onConfirmAndPublish}
        />
      )}

      <div className="px-3">
        <EmployerControlSection
          myJobs={employerMyJobs}
          currentCoords={userPos}
          selectedProfession={selectedProfession}
          onSelectProfession={onSelectProfession}
          onCreateNewClick={onOpenCreateJobInMenu ?? onOpenCreateWizard}
          onOpenInProgressInMenu={onOpenInProgressInMenu}
          onAcknowledgeWorkerArrival={onAcknowledgeWorkerArrival}
          onCancelJob={onCancelJob}
          onApproveWorker={onApproveWorker}
          onRejectWorker={onRejectWorker}
          onReopenJob={onReopenJob}
          onToggleShowMarkets={onToggleShowMarkets}
          onRateWorker={onRateWorker}
        />
      </div>
    </div>
  );
}
