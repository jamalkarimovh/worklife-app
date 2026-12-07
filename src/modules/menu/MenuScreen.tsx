import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  History,
  Lock,
  MapPin,
  MessageCircle,
  Package,
  PhoneCall,
  PlusCircle,
  QrCode,
  Star,
  Store,
  Trash2,
  Truck,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { QrScannerModal } from '../../components/ui/QrTools.tsx';
import { getActiveCountry, type Coordinates, type PortalId } from '../../core/countryConfig.ts';
import { usePersistedState } from '../../core/draftPersistence.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { calculateDistanceKm } from '../../services/mobilityService.ts';
import {
  MARKET_STORES,
  addPersonalCourier,
  completeCalloutQrHandover,
  confirmMaterialReceivedByWorker,
  createCourierCallout,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  formatJobPrice,
  getAvailableCourierCatalog,
  initiateCalloutHandover,
  loadCourierCallouts,
  loadMarketOrders,
  loadPersonalCouriers,
  loadWallet,
  removePersonalCourier,
  subscribeWorkLifeState,
  type CourierCallout,
  type JobListing,
  type MaterialDeliveryMethod,
  type MaterialOrder,
  type PersonalCourierItem,
  type ProfessionId,
} from '../../services/worklifeStore.ts';
import { EmptyState } from '../../shared/components/EmptyState.tsx';
import { useAuth } from '../auth/AuthModule.tsx';
import { CreateJobWizard, type DraftJobPayload } from '../employer/components/CreateJobWizard.tsx';
import { InProgressJobsModal } from '../employer/components/InProgressJobsModal.tsx';
import { OpenJobCard } from '../employer/components/OpenJobCard.tsx';
import { CourierTrackingModal } from '../market/components/CourierTrackingModal.tsx';
import { MarketArchiveView } from '../market/components/MarketArchiveView.tsx';
import { MarketWorkerRequestsModal } from '../market/components/MarketWorkerRequestsModal.tsx';
import { MarketModule } from '../market/MarketModule.tsx';
import { buildWorkLifeNotifications } from '../notifications/notificationBuilder.ts';
import { ProfessionsModule } from '../professions/ProfessionsModule.tsx';
import { WorkerMaterialOrderPicker } from '../worker/components/WorkerMaterialOrderPicker.tsx';
import { WorkerMaterialOrdersList } from '../worker/components/WorkerMaterialOrdersList.tsx';

export type MenuSubView =
  | 'hub'
  | 'markets'
  | 'professions'
  | 'company'
  | 'market_archive'
  | 'personal_couriers'
  | 'published_jobs'
  | 'in_progress_jobs'
  | 'create_job'
  | 'worker_materials'
  | 'market_requests'
  | 'courier_tracking';

interface MenuScreenProps {
  subView: MenuSubView;
  onChangeSubView: (v: MenuSubView) => void;
  activePortal: PortalId;
  jobs: JobListing[];
  orders: MaterialOrder[];
  callouts?: CourierCallout[];
  userCoords?: Coordinates;
  selectedProfession: ProfessionId | 'all';
  openCountsByProfession: Record<string, number>;
  draftPersistenceKey?: string;
  focusedJobId?: string | null;
  onClearFocusedJobId?: () => void;
  onSelectProfession: (prof: ProfessionId | 'all') => void;
  onOrdersChanged: (next: MaterialOrder[]) => void;
  onCalloutsChanged?: (next: CourierCallout[]) => void;
  onStartBoltMapPick?: (draft: DraftJobPayload) => void;
  onConfirmAndPublishJob?: (draft: DraftJobPayload, coords: Coordinates) => void;
  onCancelJob?: (jobId: string) => void;
  onToggleShowMarkets?: (jobId: string, show: boolean) => void;
  onAcknowledgeWorkerArrival?: (jobId: string) => void;
  onSendWorkerMaterialOrder?: (
    job: JobListing,
    storeId: string,
    storeName: string,
    itemsSummary: string,
    totalAmount: number,
    deliveryMethod: MaterialDeliveryMethod,
    paymentMethod: 'wallet' | 'm10' | 'gpay' | 'card' | 'cash'
  ) => void;
  onProceedToMap: () => void;
  onShowToast: (msg: string) => void;
}

export function MenuScreen({
  subView,
  onChangeSubView,
  activePortal,
  jobs,
  orders,
  callouts,
  userCoords,
  selectedProfession,
  openCountsByProfession,
  draftPersistenceKey,
  focusedJobId,
  onClearFocusedJobId,
  onSelectProfession,
  onOrdersChanged,
  onCalloutsChanged,
  onStartBoltMapPick,
  onConfirmAndPublishJob,
  onCancelJob,
  onToggleShowMarkets,
  onAcknowledgeWorkerArrival,
  onSendWorkerMaterialOrder,
  onProceedToMap,
  onShowToast,
}: MenuScreenProps) {
  const { t } = useI18n();
  const { account, contactPhone } = useAuth();
  const currentUid = account?.uid ?? 'demo_worker_01';
  const currentName = account?.displayName ?? 'Usta';
  const marketOwnerUid = account?.uid ?? 'demo_market_01';

  const [storeCallouts, setStoreCallouts] = useState<CourierCallout[]>(() =>
    callouts ?? loadCourierCallouts()
  );
  const [personalCouriers, setPersonalCouriers] = useState<PersonalCourierItem[]>(() =>
    loadPersonalCouriers(marketOwnerUid)
  );
  const [qrScannerCallout, setQrScannerCallout] = useState<CourierCallout | null>(null);
  const [storeVersion, setStoreVersion] = useState(0);
  const [dismissedAcceptedOrderIds, setDismissedAcceptedOrderIds] = usePersistedState<string[]>(
    'market_menu_dismissed_accepted_order_ids',
    []
  );
  const [dismissedMenuArrivedCalloutIds, setDismissedMenuArrivedCalloutIds] = usePersistedState<
    string[]
  >('market_menu_dismissed_arrived_callout_ids', []);

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setStoreCallouts(loadCourierCallouts());
      setPersonalCouriers(loadPersonalCouriers(marketOwnerUid));
      setStoreVersion((v) => v + 1);
    });
  }, [marketOwnerUid]);

  const effectiveCallouts = callouts ?? storeCallouts;
  const courierCatalog = useMemo(() => getAvailableCourierCatalog(), []);
  const managedStore = MARKET_STORES[0];

  const syncCallouts = (next: CourierCallout[]) => {
    setStoreCallouts(next);
    onCalloutsChanged?.(next);
  };

  const isSavedAsPersonalCourier = (name: string, plate?: string) =>
    personalCouriers.some(
      (pc) =>
        pc.courierName.trim().toLowerCase() === name.trim().toLowerCase() &&
        (!plate || pc.courierPlate.trim().toUpperCase() === plate.trim().toUpperCase())
    );

  const handleSavePersonalCourier = (params: {
    courierName: string;
    courierPhone?: string;
    courierPlate: string;
    courierVehicleBrand?: string;
    courierVehicleColor?: string;
    courierAvatarUrl?: string;
    courierRating?: number;
    courierQrCode?: string;
  }) => {
    const next = addPersonalCourier({
      ownerUid: marketOwnerUid,
      ...params,
    });
    setPersonalCouriers(next);
    onShowToast(t('mkt.personalCourierAddedToast'));
  };

  const handleCallPersonalCourier = (pc: PersonalCourierItem) => {
    const next = createCourierCallout({
      storeId: managedStore.id,
      storeName: account?.marketName || managedStore.name,
      storeAddress: account?.marketAddress || managedStore.address,
      storeCoords: managedStore.coords,
      storePhone: contactPhone,
      targetCourier: {
        name: pc.courierName,
        phone: pc.courierPhone,
        plate: pc.courierPlate,
        brand: pc.courierVehicleBrand,
        avatar: pc.courierAvatarUrl,
        rating: pc.courierRating,
        qrCode: pc.courierQrCode,
        isPersonalCourier: true,
      },
    });
    syncCallouts(next);
    onShowToast(t('mkt.personalCourierCalledToast'));
  };

  const [confirmCancelPublishedId, setConfirmCancelPublishedId] = useState<string | null>(null);

  const accountUid = account?.uid;
  const employerOpenJobs = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.status === 'open' &&
          (!accountUid || j.employerId === accountUid)
      ),
    [jobs, accountUid]
  );
  const employerInProgressJobs = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.status === 'assigned' &&
          (!accountUid || j.employerId === accountUid)
      ),
    [jobs, accountUid]
  );

  const ordersByJobId = useMemo(() => {
    const grouped: Record<string, MaterialOrder[]> = {};
    for (const ord of orders) {
      if (!grouped[ord.jobId]) grouped[ord.jobId] = [];
      grouped[ord.jobId].push(ord);
    }
    return grouped;
  }, [orders]);

  const backToHub = () => {
    onClearFocusedJobId?.();
    onChangeSubView('hub');
  };

  if (subView === 'published_jobs') {
    return (
      <div data-testid="menu-published-jobs-view" className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline shadow-none cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <BriefcaseBusiness className="w-4 h-4 text-emerald-700" />
          <span>
            {t('menu.publishedJobsCard')} ({employerOpenJobs.length})
          </span>
        </h1>
        {employerOpenJobs.length === 0 ? (
          <EmptyState
            icon={<BriefcaseBusiness className="w-5 h-5" />}
            title="Hazırda paylaşılan açıq elan yoxdur"
            description="Elan icraya başladıqda avtomatik İcra olunan işlər bölməsinə köçürülür."
          />
        ) : (
          <div className="space-y-2.5" data-testid="menu-published-jobs-list">
            {employerOpenJobs.map((job) => (
              <OpenJobCard
                key={job.id}
                job={job}
                isConfirmingCancel={confirmCancelPublishedId === job.id}
                onRequestCancel={() => setConfirmCancelPublishedId(job.id)}
                onConfirmCancel={() => {
                  setConfirmCancelPublishedId(null);
                  onCancelJob?.(job.id);
                }}
                onAbortCancel={() => setConfirmCancelPublishedId(null)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (subView === 'in_progress_jobs') {
    return (
      <div data-testid="menu-in-progress-jobs-view" className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <InProgressJobsModal
          inline
          selectedJobId={focusedJobId}
          inProgressJobs={employerInProgressJobs}
          ordersByJobId={ordersByJobId}
          onToggleShowMarkets={(jobId, show) => onToggleShowMarkets?.(jobId, show)}
          onAcknowledgeWorkerArrival={onAcknowledgeWorkerArrival}
          onCancelJob={(jobId) => onCancelJob?.(jobId)}
          onClose={backToHub}
        />
      </div>
    );
  }

  if (subView === 'create_job') {
    return (
      <div data-testid="menu-create-job-view" className="py-3 space-y-3">
        <div className="px-4">
          <button
            type="button"
            onClick={backToHub}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
        </div>
        <CreateJobWizard
          inline
          draftKey={draftPersistenceKey ?? 'employer_create_wizard'}
          currentCoords={userCoords ?? getActiveCountry().defaultCenter}
          defaultProfession={selectedProfession === 'all' ? 'electrician' : selectedProfession}
          onClose={backToHub}
          onStartBoltMapPick={(draft) => {
            onStartBoltMapPick?.(draft);
          }}
          onConfirmAndPublish={(draft, coords) => {
            onConfirmAndPublishJob?.(draft, coords);
            onChangeSubView('hub');
            onProceedToMap();
          }}
        />
      </div>
    );
  }

  if (subView === 'worker_materials') {
    const approvedWorkerJobs = jobs.filter(
      (j) =>
        j.status === 'assigned' &&
        (j.selectedWorkerId === currentUid ||
          j.approvedWorkerIds?.includes(currentUid) ||
          j.reservations.some((r) => r.workerId === currentUid && r.status === 'approved'))
    );
    const targetJob =
      (focusedJobId ? jobs.find((j) => j.id === focusedJobId) : undefined) ??
      approvedWorkerJobs[0] ??
      jobs.find((j) => j.status === 'assigned') ??
      jobs[0];

    const targetOrders = targetJob ? orders.filter((o) => o.jobId === targetJob.id) : [];

    return (
      <div data-testid="menu-worker-materials-view" className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
          {t('menu.workerMaterialsTitle')}
        </h1>
        {!targetJob ? (
          <EmptyState
            icon={<Package className="w-5 h-5" />}
            title="Aktiv iş tapılmadı"
            description="Material sifarişi göndərmək üçün əvvəlcə aktiv iş seçin."
          />
        ) : (
          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
              <p className="font-extrabold text-slate-900 dark:text-white">
                #{targetJob.jobNumber} · {targetJob.title}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {targetJob.exactAddressNote} · {formatJobPrice(targetJob, t('emp.priceNegotiable'))}
              </p>
            </div>
            <WorkerMaterialOrderPicker
              job={targetJob}
              defaultOpen
              onSendMaterialOrder={(job, storeId, storeName, itemsSummary, totalAmount, deliveryMethod, paymentMethod) => {
                if (onSendWorkerMaterialOrder) {
                  onSendWorkerMaterialOrder(
                    job,
                    storeId,
                    storeName,
                    itemsSummary,
                    totalAmount,
                    deliveryMethod,
                    paymentMethod
                  );
                } else {
                  const next = createMaterialOrder({
                    jobId: job.id,
                    jobNumber: job.jobNumber,
                    storeId,
                    storeName,
                    workerName: currentName,
                    workerPhone: contactPhone,
                    workerProfession: job.professionId,
                    workerRating: account?.rating,
                    workerAvatarUrl: account?.avatarUrl,
                    employerName: job.employerName,
                    jobAddress: job.exactAddressNote,
                    jobCoords: job.exactCoords,
                    itemsSummary,
                    totalAmount,
                    deliveryMethod,
                    paymentMethod,
                    workerConfirmed: true,
                    actorUid: currentUid,
                  });
                  onOrdersChanged(next);
                  onShowToast(`${storeName} mağazasına sifariş göndərildi`);
                }
              }}
            />
            {targetOrders.length > 0 && (
              <WorkerMaterialOrdersList
                jobOrders={targetOrders}
                onOpenCargoModal={onProceedToMap}
                onConfirmReceived={(orderId) => {
                  confirmMaterialReceivedByWorker(orderId, currentUid);
                  onOrdersChanged(loadMarketOrders());
                  onShowToast(t('map.receivedNotifiedToast'));
                }}
              />
            )}
          </div>
        )}
      </div>
    );
  }

  if (subView === 'courier_tracking') {
    const activeCourierOrders = orders.filter(
      (o) =>
        o.deliveryMethod !== 'pickup' &&
        (o.status === 'dispatched' || o.status === 'courier_delivered')
    );
    return (
      <div data-testid="menu-courier-tracking-view" className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <CourierTrackingModal
          inline
          orders={activeCourierOrders}
          onProceedToMap={onProceedToMap}
          onClose={backToHub}
        />
      </div>
    );
  }

  const marketArrivedCallouts =
    activePortal === 'market'
      ? effectiveCallouts.filter(
          (c) => c.status === 'arrived' && !dismissedMenuArrivedCalloutIds.includes(c.id)
        )
      : [];
  const marketAcceptedContacts =
    activePortal === 'market'
      ? orders.filter(
          (o) =>
            o.status !== 'requested' &&
            o.status !== 'rejected' &&
            !dismissedAcceptedOrderIds.includes(o.id)
        )
      : [];

  if (subView === 'market_requests') {
    const requestedOrders = orders.filter((o) => o.status === 'requested');
    return (
      <div data-testid="menu-market-requests-view" className="p-4 space-y-4">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline shadow-none cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <MarketWorkerRequestsModal
          inline
          requestedOrders={requestedOrders}
          selectedStoreId={MARKET_STORES[0].id}
          onOrdersUpdated={onOrdersChanged}
          onShowToast={onShowToast}
          onClose={backToHub}
        />
        {marketAcceptedContacts.length > 0 && (
          <div
            data-testid="market-requests-accepted-persisted"
            className="p-3.5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/30 border-2 border-emerald-300 dark:border-emerald-700 space-y-2.5"
          >
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xs font-extrabold text-emerald-950 dark:text-emerald-100 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-emerald-600" />
                  <span>{t('mkt.acceptedContactsTitle')}</span>
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                  {marketAcceptedContacts.length}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-slate-300">
                {t('mkt.acceptedContactsDesc')}
              </p>
            </div>
            <div className="space-y-2">
              {marketAcceptedContacts.map((ord) => (
                <div
                  key={`req-accepted-${ord.id}`}
                  data-testid={`market-menu-accepted-contact-${ord.id}`}
                  className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-emerald-200 dark:border-emerald-800 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {ord.workerName} · #{ord.jobNumber}
                      </p>
                      {ord.workerPhone && (
                        <p className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
                          <PhoneCall className="w-3 h-3 text-teal-600 shrink-0" />
                          <span>{ord.workerPhone}</span>
                        </p>
                      )}
                      {ord.jobAddress && (
                        <p className="text-[10.5px] text-slate-700 dark:text-slate-200 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                          <span>{ord.jobAddress}</span>
                        </p>
                      )}
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {ord.itemsSummary}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid={`dismiss-market-menu-contact-${ord.id}`}
                      aria-label={t('common.close')}
                      onClick={() =>
                        setDismissedAcceptedOrderIds((prev) =>
                          prev.includes(ord.id) ? prev : [...prev, ord.id]
                        )
                      }
                      className="min-w-9 min-h-9 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 shadow-none cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (subView === 'personal_couriers' && activePortal === 'market') {
    return (
      <div data-testid="menu-personal-couriers-view" className="p-4 space-y-4">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>

        <div className="space-y-1">
          <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-sky-600" />
            <span>{t('mkt.personalCouriersTitle')}</span>
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t('mkt.personalCouriersDesc')}
          </p>
        </div>

        {personalCouriers.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title={t('mkt.personalCourierEmpty')}
            description={t('mkt.personalCouriersDesc')}
          />
        ) : (
          <div className="space-y-2.5" data-testid="personal-couriers-saved-list">
            {personalCouriers.map((pc) => (
              <div
                key={pc.id}
                data-testid={`personal-courier-row-${pc.id}`}
                className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-800 space-y-2 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {pc.courierName}
                    </p>
                    <p className="text-[10.5px] text-slate-600 dark:text-slate-300 truncate">
                      {pc.courierVehicleBrand || 'Avtomobil'} · {pc.courierPlate} ·{' '}
                      <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {pc.courierRating.toFixed(1)}
                      </span>
                    </p>
                    <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      QR: {pc.courierQrCode}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid={`personal-courier-remove-btn-${pc.id}`}
                    aria-label="Şəxsi kuryeri sil"
                    onClick={() => {
                      setPersonalCouriers(removePersonalCourier(marketOwnerUid, pc.id));
                      onShowToast('Kuryer şəxsi siyahıdan çıxarıldı');
                    }}
                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  data-testid={`personal-courier-call-btn-${pc.id}`}
                  onClick={() => handleCallPersonalCourier(pc)}
                  className="w-full min-h-9 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{t('mkt.personalCourierCallBtn')}</span>
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Əlçatan Kuryer Kataloqu
          </p>
          <div className="space-y-2">
            {courierCatalog.map((item, idx) => {
              const saved = isSavedAsPersonalCourier(item.name, item.plate);
              return (
                <div
                  key={`${item.name}-${item.plate}`}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {item.name}
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                      {item.brand} · {item.plate} · {item.phone}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid={`catalog-add-personal-courier-${idx}`}
                    disabled={saved}
                    onClick={() =>
                      handleSavePersonalCourier({
                        courierName: item.name,
                        courierPhone: item.phone,
                        courierPlate: item.plate,
                        courierVehicleBrand: item.brand,
                        courierVehicleColor: item.color,
                        courierAvatarUrl: item.avatar,
                        courierRating: item.rating,
                        courierQrCode: item.qrCode,
                      })
                    }
                    className={`min-h-8 px-2.5 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 border ${
                      saved
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-300 cursor-default'
                        : 'bg-white dark:bg-slate-800 border-sky-300 text-sky-700 dark:text-sky-300 hover:bg-sky-50 cursor-pointer'
                    }`}
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>{saved ? t('mkt.personalCourierAddedBadge') : t('mkt.addPersonalCourierBtn')}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (subView === 'markets' && activePortal !== 'delivery') {
    return (
      <div className="space-y-1">
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={backToHub}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
        </div>
        <MarketModule
          activePortal={activePortal}
          jobs={jobs}
          orders={orders}
          onOrdersChanged={onOrdersChanged}
          onProceedToMap={onProceedToMap}
          onShowToast={onShowToast}
        />
      </div>
    );
  }

  if (subView === 'professions') {
    return (
      <div className="space-y-1">
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={backToHub}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
        </div>
        <ProfessionsModule
          selectedProfession={selectedProfession}
          openCountsByProfession={openCountsByProfession}
          onSelectProfession={onSelectProfession}
          onProceedToMap={onProceedToMap}
        />
      </div>
    );
  }

  if (subView === 'market_archive') {
    return (
      <div className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
          Market Tarixçə / Arxiv
        </h1>
        <MarketArchiveView inline orders={orders} onShowToast={onShowToast} />
      </div>
    );
  }

  if (subView === 'company') {
    return (
      <div className="space-y-3 p-4">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          ← {t('nav.menu')}
        </button>
        <div
          data-testid="company-coming-soon-notice"
          className="p-5 rounded-2xl bg-slate-50 dark:bg-[#1E293B] border-2 border-dashed border-amber-300 dark:border-amber-700 text-center space-y-2"
        >
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10.5px] font-extrabold">
            <Lock className="w-3 h-3" />
            <span>{t('company.comingSoonBadge')}</span>
          </div>
          <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
            Şirkətlər Bölməsi Deaktivdir
          </h2>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            {t('company.comingSoonDesc')}
          </p>
        </div>
      </div>
    );
  }

  if (activePortal === 'delivery') {
    const activeCourierCallouts = effectiveCallouts.filter(
      (c) =>
        c.status === 'calling' ||
        c.status === 'accepted_viewing' ||
        c.status === 'en_route' ||
        (c.status === 'arrived' && c.handoverStage !== 'handed_over')
    );
    const completedCalloutHistory = effectiveCallouts.filter(
      (c) => c.status === 'arrived' && c.handoverStage === 'handed_over'
    );
    const activeCourierDeliveries = orders.filter(
      (o) =>
        o.deliveryMethod !== 'pickup' &&
        (o.status === 'dispatched' || o.status === 'courier_delivered')
    );
    const completedCourierDeliveries = orders.filter(
      (o) => o.deliveryMethod !== 'pickup' && o.status === 'delivered'
    );
    const courierOnlyNotifications = (() => {
      void storeVersion;
      return buildWorkLifeNotifications({
        jobs,
        marketOrders: orders,
        callouts: effectiveCallouts,
        wallet: loadWallet(),
        activePortal: 'delivery',
        userUid: currentUid,
      });
    })();

    return (
      <div className="p-4 space-y-4" data-testid="courier-menu-section">
        <div className="space-y-1">
          <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
            {t('menu.heading')}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {t('courier.menuActiveTitle')}
          </p>
        </div>

        <div className="space-y-2" data-testid="courier-menu-active-list">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" />
              <span>{t('courier.menuActiveTitle')}</span>
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-black">
              {activeCourierCallouts.length + activeCourierDeliveries.length}
            </span>
          </div>

          {activeCourierCallouts.length === 0 && activeCourierDeliveries.length === 0 ? (
            <EmptyState
              icon={<Truck className="w-5 h-5" />}
              title={t('courier.menuNoActive')}
            />
          ) : (
            <div className="space-y-2">
              {activeCourierCallouts.map((c) => (
                <div
                  key={c.id}
                  data-testid={`courier-menu-callout-${c.id}`}
                  className="p-3 rounded-2xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {c.storeName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold shrink-0">
                      {c.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {c.storeAddress}
                  </p>
                </div>
              ))}
              {activeCourierDeliveries.map((ord) => (
                <div
                  key={ord.id}
                  data-testid={`courier-menu-order-${ord.id}`}
                  className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-amber-200 dark:border-amber-800 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      Sifariş #{ord.jobNumber} · {ord.storeName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold shrink-0">
                      {ord.status === 'courier_delivered' ? 'Təhvil verilib' : 'Yoldadır'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    Usta: {ord.workerName} · {ord.jobAddress || ord.itemsSummary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2" data-testid="courier-menu-history-list">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" />
            <span>{t('courier.menuHistoryTitle')}</span>
          </h2>
          {completedCourierDeliveries.length === 0 && completedCalloutHistory.length === 0 ? (
            <EmptyState
              icon={<History className="w-5 h-5" />}
              title={t('courier.menuNoHistory')}
            />
          ) : (
            <div className="space-y-2">
              {completedCalloutHistory.map((c) => (
                <div
                  key={`hist-call-${c.id}`}
                  className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-[11px]"
                >
                  <p className="font-extrabold text-emerald-900 dark:text-emerald-200">
                    {c.storeName} · QR təhvil təsdiqləndi ({c.courierQrCode})
                  </p>
                </div>
              ))}
              {completedCourierDeliveries.map((ord) => (
                <div
                  key={`hist-ord-${ord.id}`}
                  className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-[11px]"
                >
                  <p className="font-extrabold text-emerald-900 dark:text-emerald-200">
                    #{ord.jobNumber} · {ord.storeName} → {ord.workerName}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2" data-testid="courier-menu-notifications">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-teal-600" />
            <span>{t('courier.menuNotifsTitle')}</span>
          </h2>
          <div className="space-y-1.5">
            {courierOnlyNotifications.map((n) => (
              <div
                key={n.id}
                data-testid={`courier-menu-notif-${n.id}`}
                className="p-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-xs"
              >
                <p className="font-extrabold text-slate-900 dark:text-white">{n.title}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{n.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const allCards: Array<{
    id: 'markets' | 'professions' | 'company';
    title: string;
    desc: string;
    icon: typeof Store;
    tone: string;
    badge?: number;
  }> = [
    {
      id: 'markets',
      title: t('menu.marketsCard'),
      desc: t('menu.marketsCardDesc'),
      icon: Store,
      tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
      badge: orders.filter((o) => o.status === 'requested' || o.status === 'employer_approved')
        .length,
    },
    {
      id: 'professions',
      title: t('menu.professionsCard'),
      desc: t('menu.professionsCardDesc'),
      icon: Wrench,
      tone: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    },
    {
      id: 'company',
      title: t('menu.companyCard'),
      desc: t('menu.companyCardDesc'),
      icon: Building2,
      tone: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    },
  ];

  // Role-based Menyu isolation: each portal sees only cards meant for that role
  const cards = allCards.filter((c) => {
    if (activePortal === 'market') return c.id === 'markets';
    if (activePortal === 'worker') return c.id === 'professions' || c.id === 'company';
    if (activePortal === 'employer') return c.id === 'company';
    return false;
  });

  const marketInFlightCallouts =
    activePortal === 'market'
      ? effectiveCallouts.filter((c) => c.status !== 'arrived')
      : [];

  const dispatchableOrderForStore = (storeId: string) =>
    orders.find(
      (o) =>
        o.storeId === storeId &&
        o.deliveryMethod !== 'pickup' &&
        (o.status === 'requested' || o.status === 'employer_approved')
    );

  const approvedMarketJob = jobs.find(
    (j) =>
      j.status === 'assigned' &&
      j.showMarketsToWorker !== false &&
      (j.selectedWorkerId === currentUid ||
        j.approvedWorkerIds?.includes(currentUid) ||
        j.reservations.some((r) => r.workerId === currentUid && r.status === 'approved'))
  );
  const originCoords =
    approvedMarketJob?.exactCoords ?? userCoords ?? getActiveCountry().defaultCenter;
  const nearbyMarkets = MARKET_STORES.map((store) => ({
    store,
    distKm: calculateDistanceKm(originCoords, store.coords),
  })).sort((a, b) => a.distKm - b.distKm);

  return (
    <div className="p-4 space-y-4">
      <div className="space-y-1">
        <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
          {t('menu.heading')}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">{t('menu.subheading')}</p>
      </div>

      {activePortal === 'worker' && approvedMarketJob && (
        <div
          data-testid="menu-nearby-markets"
          className="p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Store className="w-4 h-4 text-amber-600 shrink-0" />
              <h2 className="font-display text-xs font-extrabold text-amber-950 dark:text-amber-200 truncate">
                Yaxınlıqdakı Marketlər (#{approvedMarketJob.jobNumber})
              </h2>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold shrink-0">
              {nearbyMarkets.length}
            </span>
          </div>

          <div className="space-y-2">
            {nearbyMarkets.map(({ store, distKm }) => {
              const formattedDist =
                distKm < 1 ? `${Math.round(distKm * 1000)} m` : `${distKm.toFixed(1)} km`;
              const existingOrder = orders.find(
                (o) =>
                  o.jobId === approvedMarketJob.id &&
                  o.storeId === store.id &&
                  o.status !== 'rejected'
              );
              return (
                <div
                  key={store.id}
                  data-testid={`menu-market-item-${store.id}`}
                  className="p-2.5 rounded-xl bg-white dark:bg-[#1E293B] border border-amber-200/80 dark:border-slate-700 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {store.name}
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                      <span className="truncate">{store.address}</span>
                    </p>
                    <p className="text-[10.5px] font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                      Məsafə: {formattedDist} · ~{store.deliveryMinutes} dəq
                    </p>
                  </div>

                  {existingOrder ? (
                    <span className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-bold shrink-0">
                      {existingOrder.status === 'requested' ? 'Göndərildi' : 'Təsdiqləndi'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid={`menu-market-contact-${store.id}`}
                      onClick={() => {
                        const next = createMaterialOrder({
                          jobId: approvedMarketJob.id,
                          jobNumber: approvedMarketJob.jobNumber,
                          storeId: store.id,
                          storeName: store.name,
                          workerName: currentName,
                          workerPhone: contactPhone,
                          workerProfession: approvedMarketJob.professionId,
                          workerRating: account?.rating,
                          workerAvatarUrl: account?.avatarUrl,
                          employerName: approvedMarketJob.employerName,
                          jobAddress: approvedMarketJob.exactAddressNote,
                          jobCoords: approvedMarketJob.exactCoords,
                          itemsSummary: 'Usta ilə ilkin əlaqə — material siyahısı hazırlanır',
                          totalAmount: 25,
                          deliveryMethod: 'delivery',
                          paymentMethod: 'cash',
                          workerConfirmed: true,
                          actorUid: currentUid,
                        });
                        onOrdersChanged(next);
                        onShowToast(`${store.name} marketinə əlaqə bildirişi göndərildi!`);
                      }}
                      className="min-h-9 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Əlaqəyə gir</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        {activePortal === 'employer' && (
          <>
            <button
              type="button"
              data-testid="menu-employer-published-jobs-card"
              onClick={() => onChangeSubView('published_jobs')}
              className="w-full text-left p-4 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/30 border-2 border-emerald-300 dark:border-emerald-700 hover:border-emerald-500 transition-all flex items-center justify-between gap-3 shadow-none cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl border bg-emerald-700 text-white border-emerald-600 flex items-center justify-center shrink-0">
                  <BriefcaseBusiness className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                      {t('menu.publishedJobsCard')}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-black">
                      {employerOpenJobs.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    {t('menu.publishedJobsDesc')}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
            </button>

            <button
              type="button"
              data-testid="menu-employer-inprogress-card"
              onClick={() => {
                onClearFocusedJobId?.();
                onChangeSubView('in_progress_jobs');
              }}
              className="w-full text-left p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-700 hover:border-amber-500 transition-all flex items-center justify-between gap-3 shadow-none cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl border bg-amber-500 text-slate-950 border-amber-400 flex items-center justify-center shrink-0">
                  <BriefcaseBusiness className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                      {t('menu.inProgressJobsCard')}
                    </h2>
                    {employerInProgressJobs.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                        {employerInProgressJobs.length} · {t('emp.jobInProgressBtn')}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    {t('menu.inProgressJobsDesc')}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
            </button>

            <button
              type="button"
              data-testid="menu-employer-create-job-card"
              onClick={() => onChangeSubView('create_job')}
              className="w-full text-left p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-teal-200 dark:border-teal-800 hover:border-teal-500 transition-all flex items-center justify-between gap-3 shadow-none cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl border bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800 flex items-center justify-center shrink-0">
                  <PlusCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {t('menu.createJobTitle')}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('emp.professionsComingSoonTitle')}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              disabled
              data-testid="menu-employer-professions-disabled"
              className="w-full text-left p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 opacity-80 flex items-center justify-between gap-3 shadow-none cursor-not-allowed"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl border bg-slate-200 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm font-bold text-slate-800 dark:text-slate-200">
                      {t('menu.professionsCard')}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9.5px] font-extrabold inline-flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" />
                      <span>{t('company.comingSoonBadge')}</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('emp.professionsComingSoonDesc')}
                  </p>
                </div>
              </div>
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            </button>
          </>
        )}

        {activePortal === 'market' && marketAcceptedContacts.length > 0 && (
          <div
            data-testid="market-menu-accepted-contacts"
            className="p-3.5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/30 border-2 border-emerald-300 dark:border-emerald-700 space-y-2.5"
          >
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xs font-extrabold text-emerald-950 dark:text-emerald-100 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-emerald-600" />
                  <span>{t('mkt.acceptedContactsTitle')}</span>
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                  {marketAcceptedContacts.length}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-slate-300">
                {t('mkt.acceptedContactsDesc')}
              </p>
            </div>

            <div className="space-y-2">
              {marketAcceptedContacts.map((ord) => (
                <div
                  key={`accepted-contact-${ord.id}`}
                  data-testid={`market-menu-accepted-contact-${ord.id}`}
                  className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-emerald-200 dark:border-emerald-800 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {ord.workerName} · #{ord.jobNumber}
                      </p>
                      {ord.workerPhone && (
                        <p className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
                          <PhoneCall className="w-3 h-3 text-teal-600 shrink-0" />
                          <span>{ord.workerPhone}</span>
                        </p>
                      )}
                      {ord.jobAddress && (
                        <p className="text-[10.5px] text-slate-700 dark:text-slate-200 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                          <span>{ord.jobAddress}</span>
                        </p>
                      )}
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {ord.itemsSummary}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid={`dismiss-market-menu-contact-${ord.id}`}
                      aria-label={t('common.close')}
                      onClick={() =>
                        setDismissedAcceptedOrderIds((prev) =>
                          prev.includes(ord.id) ? prev : [...prev, ord.id]
                        )
                      }
                      className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activePortal === 'market' && marketArrivedCallouts.length > 0 && (
          <div
            data-testid="market-menu-arrived-couriers"
            className="p-3.5 rounded-2xl bg-sky-50/90 dark:bg-sky-950/30 border-2 border-sky-400 dark:border-sky-600 space-y-2.5"
          >
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xs font-extrabold text-sky-950 dark:text-sky-100 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-sky-600" />
                  <span>{t('mkt.arrivedCouriersTitle')}</span>
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-black">
                  {marketArrivedCallouts.length}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-slate-300">
                {t('mkt.arrivedCouriersDesc')}
              </p>
            </div>

            <div className="space-y-2.5">
              {marketArrivedCallouts.map((call, idx) => {
                const stage = call.handoverStage ?? 'none';
                const isSaved = isSavedAsPersonalCourier(call.courierName, call.courierPlate);
                return (
                  <div
                    key={call.id}
                    data-testid={`market-menu-arrived-card-${call.id}`}
                    className="p-3 rounded-xl bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {call.courierName}
                          </span>
                          {stage !== 'handed_over' ? (
                            <span className="wl-arrived-blink px-2 py-0.5 rounded-full text-[9.5px] font-black">
                              Çatdı
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-extrabold">
                              Təhvil verildi ✓
                            </span>
                          )}
                          {call.isPersonalCourier && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[9.5px] font-bold">
                              Şəxsi kuryer
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          Çağırış #{call.callNumber ?? idx + 1} · {call.storeName} ·{' '}
                          {call.courierVehicleBrand || 'Avto'} ({call.courierPlate})
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-testid={`menu-add-personal-courier-${call.id}`}
                          disabled={isSaved}
                          onClick={() =>
                            handleSavePersonalCourier({
                              courierName: call.courierName,
                              courierPhone: call.courierPhone,
                              courierPlate: call.courierPlate,
                              courierVehicleBrand: call.courierVehicleBrand,
                              courierAvatarUrl: call.courierAvatarUrl,
                              courierRating: call.courierRating,
                              courierQrCode: call.courierQrCode,
                            })
                          }
                          className={`min-h-7 px-2 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0 border ${
                            isSaved
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-300 cursor-default'
                              : 'bg-sky-50 dark:bg-sky-950/50 border-sky-300 text-sky-800 dark:text-sky-200 hover:bg-sky-100 cursor-pointer'
                          }`}
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>
                            {isSaved
                              ? t('mkt.personalCourierAddedBadge')
                              : t('mkt.addPersonalCourierBtn')}
                          </span>
                        </button>
                        <button
                          type="button"
                          data-testid={`dismiss-market-menu-arrived-${call.id}`}
                          aria-label={t('common.close')}
                          onClick={() =>
                            setDismissedMenuArrivedCalloutIds((prev) =>
                              prev.includes(call.id) ? prev : [...prev, call.id]
                            )
                          }
                          className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {stage === 'none' && (
                      <button
                        type="button"
                        data-testid={`handover-step1-btn-${call.id}`}
                        onClick={() => {
                          const next = initiateCalloutHandover(call.id, marketOwnerUid);
                          syncCallouts(next);
                          onShowToast('Addım 1: İndi kuryerin QR kodunu skan edin');
                        }}
                        className="w-full min-h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>{t('mkt.handoverStep1Btn')}</span>
                      </button>
                    )}

                    {stage === 'ready_for_qr' && (
                      <button
                        type="button"
                        data-testid={`handover-step2-qr-btn-${call.id}`}
                        onClick={() => setQrScannerCallout(call)}
                        className="w-full min-h-9 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>{t('mkt.handoverStep2QrBtn')}</span>
                      </button>
                    )}

                    {stage === 'handed_over' && (
                      <div
                        data-testid={`handover-step3-done-${call.id}`}
                        className="w-full min-h-9 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-between gap-2"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{t('mkt.handoverStep3DoneBtn')}</span>
                        </span>
                        {call.courierQrCode && (
                          <span className="font-mono text-[10px] bg-white/20 px-2 py-0.5 rounded">
                            {call.courierQrCode}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activePortal === 'market' && marketInFlightCallouts.length > 0 && (
          <div
            data-testid="market-menu-inflight-callouts"
            className="p-3 rounded-2xl bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-800 space-y-2"
          >
            <p className="text-[11px] font-extrabold text-sky-800 dark:text-sky-200">
              Aktiv Kuryer Çağırışları ({marketInFlightCallouts.length})
            </p>
            {marketInFlightCallouts.map((call) => (
              <div
                key={`inflight-${call.id}`}
                className="p-2 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-[11px] flex items-center justify-between gap-2"
              >
                <span className="font-bold text-slate-900 dark:text-white truncate">
                  {call.courierName} ({call.courierPlate})
                  {call.isPersonalCourier ? ' · Şəxsi kuryer' : ''}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-bold shrink-0">
                  {call.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {activePortal === 'market' && (
          <>
            <button
              type="button"
              data-testid="menu-market-personal-couriers-card"
              onClick={() => onChangeSubView('personal_couriers')}
              className="w-full text-left p-4 rounded-2xl bg-sky-50/90 dark:bg-sky-950/30 border-2 border-sky-300 dark:border-sky-700 hover:border-sky-500 transition-all flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl border bg-sky-600 text-white border-sky-500 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                      {t('mkt.personalCouriersTitle')}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-black">
                      {personalCouriers.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    {t('mkt.personalCouriersDesc')}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-sky-700 dark:text-sky-300 shrink-0" />
            </button>

            <button
              type="button"
              data-testid="menu-market-archive-card"
              onClick={() => onChangeSubView('market_archive')}
              className="w-full text-left p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-700 hover:border-amber-500 transition-all flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl border bg-amber-500 text-slate-950 border-amber-400 flex items-center justify-center shrink-0">
                  <Archive className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                    Tarixçə / Arxiv (Yalnız Market)
                  </h2>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Sifarişlər, göndərilən mallar, kuryerlər, ustalar və tarix/saat filtri.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
            </button>
          </>
        )}

        {qrScannerCallout && (
          <QrScannerModal
            orderNumber={qrScannerCallout.callNumber ?? 1}
            workerName={qrScannerCallout.storeName}
            jobAddress={qrScannerCallout.storeAddress}
            courierNameOverride={qrScannerCallout.courierName}
            onClose={() => setQrScannerCallout(null)}
            onScanned={(qrCode) => {
              const dispatchable = dispatchableOrderForStore(qrScannerCallout.storeId);
              const res = completeCalloutQrHandover(
                qrScannerCallout.id,
                qrCode,
                marketOwnerUid,
                dispatchable?.id
              );
              if (!res.ok) {
                onShowToast(res.error || 'QR skan xətası');
                return;
              }
              syncCallouts(res.callouts);
              if (dispatchable) {
                const disp = dispatchMaterialOrderToCourier(
                  dispatchable.id,
                  qrScannerCallout.courierName,
                  qrCode
                );
                if (disp.ok) onOrdersChanged(disp.orders);
              }
              setQrScannerCallout(null);
              onShowToast(t('mkt.handoverStep3DoneBtn'));
            }}
          />
        )}

        {cards.map((c) => {
          const Icon = c.icon;
          const isCompanyDeactivated = c.id === 'company';
          return (
            <button
              key={c.id}
              type="button"
              data-testid={`menu-card-${c.id}`}
              onClick={() => {
                if (isCompanyDeactivated) {
                  onShowToast(t('company.comingSoonBadge'));
                  onChangeSubView(c.id);
                  return;
                }
                onChangeSubView(c.id);
              }}
              className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                isCompanyDeactivated
                  ? 'bg-slate-100/80 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-80'
                  : 'bg-white dark:bg-[#1E293B] border-slate-200/90 dark:border-slate-800 hover:border-teal-400'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${c.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {c.title}
                    </h2>
                    {isCompanyDeactivated && (
                      <span
                        data-testid="menu-company-coming-soon-badge"
                        className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9.5px] font-extrabold inline-flex items-center gap-1"
                      >
                        <Lock className="w-2.5 h-2.5" />
                        <span>{t('company.comingSoonBadge')}</span>
                      </span>
                    )}
                    {!isCompanyDeactivated && c.badge !== undefined && c.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                        {c.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {isCompanyDeactivated ? t('company.menuSoonDesc') : c.desc}
                  </p>
                </div>
              </div>
              {isCompanyDeactivated ? (
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              ) : (
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
