import { useMemo } from 'react';
import {
  Archive,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Lock,
  MapPin,
  MessageCircle,
  Package,
  Store,
  Wrench,
} from 'lucide-react';
import { getActiveCountry, type Coordinates, type PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { calculateDistanceKm } from '../../services/mobilityService.ts';
import {
  MARKET_STORES,
  confirmMaterialReceivedByWorker,
  createMaterialOrder,
  formatJobPrice,
  loadMarketOrders,
  type JobListing,
  type MaterialDeliveryMethod,
  type MaterialOrder,
  type ProfessionId,
} from '../../services/worklifeStore.ts';
import { EmptyState } from '../../shared/components/EmptyState.tsx';
import { useAuth } from '../auth/AuthModule.tsx';
import { CreateJobWizard, type DraftJobPayload } from '../employer/components/CreateJobWizard.tsx';
import { InProgressJobsModal } from '../employer/components/InProgressJobsModal.tsx';
import { CourierTrackingModal } from '../market/components/CourierTrackingModal.tsx';
import { MarketArchiveView } from '../market/components/MarketArchiveView.tsx';
import { MarketWorkerRequestsModal } from '../market/components/MarketWorkerRequestsModal.tsx';
import { MarketModule } from '../market/MarketModule.tsx';
import { ProfessionsModule } from '../professions/ProfessionsModule.tsx';
import { WorkerMaterialOrderPicker } from '../worker/components/WorkerMaterialOrderPicker.tsx';
import { WorkerMaterialOrdersList } from '../worker/components/WorkerMaterialOrdersList.tsx';

export type MenuSubView =
  | 'hub'
  | 'markets'
  | 'professions'
  | 'company'
  | 'market_archive'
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
  userCoords?: Coordinates;
  selectedProfession: ProfessionId | 'all';
  openCountsByProfession: Record<string, number>;
  draftPersistenceKey?: string;
  focusedJobId?: string | null;
  onClearFocusedJobId?: () => void;
  onSelectProfession: (prof: ProfessionId | 'all') => void;
  onOrdersChanged: (next: MaterialOrder[]) => void;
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
  userCoords,
  selectedProfession,
  openCountsByProfession,
  draftPersistenceKey,
  focusedJobId,
  onClearFocusedJobId,
  onSelectProfession,
  onOrdersChanged,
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

  const accountUid = account?.uid;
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

  if (subView === 'market_requests') {
    const requestedOrders = orders.filter((o) => o.status === 'requested');
    return (
      <div data-testid="menu-market-requests-view" className="p-4 space-y-3">
        <button
          type="button"
          onClick={backToHub}
          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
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
      </div>
    );
  }

  if (subView === 'markets') {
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

  const cards: Array<{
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
          <button
            type="button"
            data-testid="menu-employer-inprogress-card"
            onClick={() => {
              onClearFocusedJobId?.();
              onChangeSubView('in_progress_jobs');
            }}
            className="w-full text-left p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-700 hover:border-amber-500 transition-all flex items-center justify-between gap-3 cursor-pointer"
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
        )}

        {activePortal === 'market' && (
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
