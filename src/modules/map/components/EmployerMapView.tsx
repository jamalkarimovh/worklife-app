import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, X } from 'lucide-react';
import type { Coordinates } from '../../../core/countryConfig.ts';
import type { JobListing, ProfessionId } from '../../../services/worklifeStore.ts';
import {
  CreateJobWizard,
  EmployerControlSection,
  type DraftJobPayload,
} from '../../employer/EmployerPanel.tsx';
import {
  resolveFallbackAzAddress,
  reverseGeocodeCoords,
} from '../../employer/hooks/useGeolocationAddress.ts';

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
  editingJob?: JobListing | null;
  onOpenCreateWizard: () => void;
  onEditJob?: (job: JobListing) => void;
  onSaveEditedJob?: (jobId: string, draft: DraftJobPayload, coords: Coordinates) => void;
  onOpenCreateJobInMenu?: () => void;
  onOpenInProgressInMenu?: (jobId: string) => void;
  onAcknowledgeWorkerArrival?: (jobId: string) => void;
  onCloseCreateWizard: () => void;
  onStartBoltMapPick: (draft: DraftJobPayload) => void;
  onCancelBoltMapPick: () => void;
  onConfirmBoltLocation: (resolvedAddress?: string) => void;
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
  showMap?: boolean;
  showOperations?: boolean;
  isDesktopSplit?: boolean;
  nearbyWorkersCount?: number;
  desktopMapMode?: 'workers' | 'orders' | 'couriers';
  onChangeDesktopMapMode?: (mode: 'workers' | 'orders' | 'couriers') => void;
  focusedJobId?: string | null;
  onFocusJobOnMap?: (job: JobListing) => void;
  onOpenMapTab?: () => void;
  onOpenOperationsTab?: () => void;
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
  editingJob = null,
  onOpenCreateWizard,
  onEditJob,
  onSaveEditedJob,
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
  showMap = true,
  showOperations = true,
  isDesktopSplit = false,
  nearbyWorkersCount = 0,
  desktopMapMode,
  onChangeDesktopMapMode,
  focusedJobId = null,
  onFocusJobOnMap,
  onOpenMapTab,
  onOpenOperationsTab,
  renderMapCanvas,
}: EmployerMapViewProps) {
  const coordsKey = `${pickedCenter.lat.toFixed(5)},${pickedCenter.lng.toFixed(5)}`;
  const [resolvedEntry, setResolvedEntry] = useState<{ key: string; address: string } | null>(null);

  useEffect(() => {
    if (!pickingBoltLocation) return;
    let active = true;
    const targetCoords = { lat: pickedCenter.lat, lng: pickedCenter.lng };
    const key = `${targetCoords.lat.toFixed(5)},${targetCoords.lng.toFixed(5)}`;
    void reverseGeocodeCoords(targetCoords).then((addr) => {
      if (active && addr) {
        setResolvedEntry({ key, address: addr });
      }
    });
    return () => {
      active = false;
    };
  }, [pickingBoltLocation, pickedCenter.lat, pickedCenter.lng]);

  const pickedAddressLabel =
    resolvedEntry?.key === coordsKey ? resolvedEntry.address : resolveFallbackAzAddress(pickedCenter);

  return (
    <div
      data-testid={
        isDesktopSplit
          ? 'desktop-map-split-view'
          : !showMap && showOperations
            ? 'desktop-operations-standalone'
            : undefined
      }
      className={
        isDesktopSplit
          ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(390px,1fr)] xl:grid-cols-[minmax(0,1.5fr)_minmax(420px,1fr)] gap-0 lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden'
          : !showMap && showOperations
            ? 'space-y-4 pb-8 lg:max-w-6xl lg:mx-auto lg:p-6'
            : 'space-y-3 pb-4'
      }
    >
      <div className={isDesktopSplit ? 'flex flex-col lg:h-full lg:min-h-0' : showMap ? 'space-y-3' : 'hidden'}>
      <div data-testid="employer-map-top-slot" className={isDesktopSplit ? 'hidden' : 'mx-3 min-h-2'} />

      {pickingBoltLocation && pendingDraft && (
        <div
          data-testid="map-pick-address-banner"
          className={`${isDesktopSplit ? '' : 'mx-3'} p-3 rounded-2xl bg-indigo-600 text-white shadow-md flex items-center justify-between gap-2`}
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-extrabold truncate">
              Xəritəni sürüşdürərək dəqiq ünvanı seçin
            </p>
            <p
              data-testid="map-pick-resolved-address"
              className="text-[11px] font-semibold text-indigo-100 truncate"
            >
              {pickedAddressLabel}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="map-pick-confirm-address-btn"
              onClick={() => onConfirmBoltLocation(pickedAddressLabel)}
              className="min-h-8 px-3 rounded-xl bg-white text-indigo-700 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Təsdiqlə</span>
            </button>
            <button
              type="button"
              onClick={onCancelBoltMapPick}
              aria-label="Xəritə seçimini ləğv et"
              className="min-h-8 px-2 rounded-xl bg-indigo-500 text-white text-xs font-bold inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className={showMap ? (isDesktopSplit ? 'flex-1 min-h-[480px] lg:min-h-0' : 'block') : 'hidden'}>{renderMapCanvas()}</div>
      </div>

      <div className={isDesktopSplit ? 'lg:h-full lg:min-h-0 lg:overflow-y-auto wl-desktop-scroll bg-slate-50/70 dark:bg-[#0D1523]/85 lg:border-l lg:border-slate-200 dark:lg:border-slate-800/80 lg:py-4 lg:px-1 space-y-3' : 'space-y-3'}>

      {!showOperations && onOpenOperationsTab && (
        <div className="px-3">
          <button
            type="button"
            data-testid="employer-open-operations-btn"
            onClick={onOpenOperationsTab}
            className="w-full min-h-10 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-extrabold flex items-center justify-between px-3 cursor-pointer"
          >
            <span>Əməliyyatlar</span>
            <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-black">
              {employerMyJobs.length}
            </span>
          </button>
        </div>
      )}

      {showOperations && (
        <>
          {!showMap && onOpenMapTab && (
            <div className="px-3 pt-2 flex flex-col gap-2">
              <div className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>Əsas səhifə</span>
                <span className="text-slate-400 dark:text-slate-600">/</span>
                <span className="text-slate-700 dark:text-slate-200">Əməliyyatlar</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-display text-xs lg:text-2xl font-extrabold text-slate-900 dark:text-white block truncate">
                    Əməliyyatlar · İşsahibi
                  </span>
                  <span className="hidden lg:block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Elanlar, rezervasiyalar və aktiv əməliyyatların xəritəsiz idarəetmə paneli.
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="operations-open-map-btn"
                  onClick={onOpenMapTab}
                  className="min-h-9 px-3.5 rounded-xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-700 hover:border-teal-500/60 text-slate-700 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-teal-500" />
                  <span>Xəritəyə bax</span>
                </button>
              </div>
            </div>
          )}

          {/* Inline CreateJobWizard placed right below map so all fields & buttons remain visible */}
      {(showCreateWizard || editingJob) && (
        <CreateJobWizard
          key={editingJob?.id ?? 'create-new'}
          inline
          editingJob={editingJob}
          draftKey={draftPersistenceKey ?? 'employer_create_wizard'}
          currentCoords={userPos}
          defaultProfession={selectedProfession === 'all' ? 'electrician' : selectedProfession}
          onClose={onCloseCreateWizard}
          onStartBoltMapPick={onStartBoltMapPick}
          onConfirmAndPublish={(draft, coords) => {
            if (editingJob && onSaveEditedJob) {
              onSaveEditedJob(editingJob.id, draft, coords);
            } else {
              onConfirmAndPublish(draft, coords);
            }
          }}
        />
      )}

      <div className="px-3">
        <EmployerControlSection
          myJobs={employerMyJobs}
          currentCoords={userPos}
          selectedProfession={selectedProfession}
          focusedJobId={focusedJobId}
          isDesktopSplit={isDesktopSplit}
          isDesktopOperations={!showMap && showOperations}
          nearbyWorkersCount={nearbyWorkersCount}
          desktopMapMode={desktopMapMode}
          onChangeDesktopMapMode={onChangeDesktopMapMode}
          onFocusJobOnMap={onFocusJobOnMap}
          onSelectProfession={onSelectProfession}
          onCreateNewClick={onOpenCreateJobInMenu ?? onOpenCreateWizard}
          onOpenInProgressInMenu={onOpenInProgressInMenu}
          onAcknowledgeWorkerArrival={onAcknowledgeWorkerArrival}
          onCancelJob={onCancelJob}
          onEditJob={onEditJob}
          onApproveWorker={onApproveWorker}
          onRejectWorker={onRejectWorker}
          onReopenJob={onReopenJob}
          onToggleShowMarkets={onToggleShowMarkets}
          onRateWorker={onRateWorker}
        />
      </div>
        </>
      )}
      </div>
    </div>
  );
}
