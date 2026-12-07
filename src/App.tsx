import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { getActiveCountry, type Coordinates, type PortalId } from './core/countryConfig.ts';
import { usePersistedState } from './core/draftPersistence.ts';
import { I18nProvider, useI18n } from './core/locales/i18n.tsx';
import { installGlobalButtonClickSound } from './core/soundAndVibration.ts';
import { ThemeProvider } from './core/theme.tsx';
import { BottomNav, type MainTab } from './components/layout/BottomNav.tsx';
import { TopBar } from './components/layout/TopBar.tsx';
import { DualAndroidStage } from './components/ui/AndroidPhoneFrame.tsx';
import { SplashScreen } from './components/ui/SplashScreen.tsx';
import { AuthProvider, AuthScreen, useAuth } from './modules/auth/AuthModule.tsx';
import type { DraftJobPayload } from './modules/employer/EmployerPanel.tsx';
import { CustomWorkLifeMap } from './modules/map/CustomWorkLifeMap.tsx';
import {
  AccountScreen,
  MenuScreen,
  type AccountSubView,
  type MenuSubView,
} from './modules/menu/MenuProfileModules.tsx';
import {
  NotificationsModule,
  buildWorkLifeNotifications,
  loadReadNotificationIds,
  type NotificationTarget,
} from './modules/notifications/NotificationsModule.tsx';
import { HomeModule } from './modules/portals/HomeModule.tsx';
import { BellRing } from 'lucide-react';
import { EmployerAutoRatingModal } from './modules/employer/components/EmployerAutoRatingModal.tsx';
import {
  acknowledgeWorkerArrivalByEmployer,
  cancelJobListing,
  createJobListing,
  createMaterialOrder,
  getTotalUnreadChatCount,
  getUnifiedChatThreads,
  loadCourierCallouts,
  loadJobs,
  loadMarketOrders,
  loadWallet,
  markJobCancelled,
  rateCompletedJobWorker,
  subscribeWorkLifeState,
  toggleJobShowMarkets,
  type CourierCallout,
  type JobListing,
  type MaterialOrder,
  type ProfessionId,
  type WalletState,
} from './services/worklifeStore.ts';
import { ErrorBoundary } from './shared/components/ErrorBoundary.tsx';
import { NetworkStatusBanner } from './shared/components/NetworkStatusBanner.tsx';
import { UnifiedChatHubModal } from './shared/components/UnifiedChatHubModal.tsx';

// Exact 5.0 km apart in Baku:
// Employer (Nərimanov / Gənclik) <-> Worker (Yasamal / Elmlər)
const EMPLOYER_COORDS: Coordinates = { lat: 40.4093, lng: 49.8671 };
const WORKER_COORDS: Coordinates = { lat: 40.3768, lng: 49.8262 };
const THIRD_DEVICE_COORDS: Coordinates = { lat: 40.3832, lng: 49.8985 };
const FOURTH_DEVICE_COORDS: Coordinates = { lat: 40.3794, lng: 49.8481 };

interface WorkspaceProps {
  persistenceScope?: string;
  initialTab?: MainTab;
  defaultPosition: Coordinates;
  peerPosition?: Coordinates;
  peerLabel?: string;
}

function WorkLifeWorkspace({
  persistenceScope = 'main',
  initialTab = 'home',
  defaultPosition,
  peerPosition,
  peerLabel,
}: WorkspaceProps) {
  const { t } = useI18n();
  const { account, setActivePortal, signOut } = useAuth();

  const [activeTab, setActiveTab] = usePersistedState<MainTab>(
    `${persistenceScope}:activeTab`,
    initialTab
  );
  const [mountedTabs, setMountedTabs] = useState<MainTab[]>(() => [initialTab]);
  const [tabHistory, setTabHistory] = useState<MainTab[]>([]);
  const [menuSubView, setMenuSubView] = usePersistedState<MenuSubView>(
    `${persistenceScope}:menuSubView`,
    'hub'
  );
  const [accountSubView, setAccountSubView] = usePersistedState<AccountSubView>(
    `${persistenceScope}:accountSubView`,
    'hub'
  );
  const [selectedProfession, setSelectedProfession] = usePersistedState<ProfessionId | 'all'>(
    `${persistenceScope}:selectedProfession`,
    'all'
  );
  const [toast, setToast] = useState<string | null>(null);
  const [showChatHub, setShowChatHub] = useState(false);
  const [focusedMarketOrderId, setFocusedMarketOrderId] = useState<string | null>(null);
  const [menuFocusedJobId, setMenuFocusedJobId] = useState<string | null>(null);
  const [pendingMenuBoltDraft, setPendingMenuBoltDraft] = useState<DraftJobPayload | null>(null);
  const [pickingBoltFromMenu, setPickingBoltFromMenu] = useState(false);
  const [dismissedAutoRatingJobIds, setDismissedAutoRatingJobIds] = useState<string[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const cancelTimersRef = useRef<number[]>([]);

  const [jobs, setJobs] = useState<JobListing[]>(() => loadJobs());
  const [marketOrders, setMarketOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());
  const [callouts, setCallouts] = useState<CourierCallout[]>(() => loadCourierCallouts());
  const [wallet, setWallet] = useState<WalletState>(() => loadWallet());
  const [readVersion, setReadVersion] = useState(0);

  const readNotifIds = useMemo(
    () => {
      void readVersion;
      return loadReadNotificationIds(account?.uid);
    },
    [account?.uid, readVersion]
  );

  const syncAll = useCallback(() => {
    setJobs(loadJobs());
    setMarketOrders(loadMarketOrders());
    setCallouts(loadCourierCallouts());
    setWallet(loadWallet());
    setReadVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    return subscribeWorkLifeState(syncAll);
  }, [syncAll]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      cancelTimersRef.current.forEach((id) => window.clearTimeout(id));
      cancelTimersRef.current = [];
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const navigateToTab = useCallback(
    (next: MainTab) => {
      setMountedTabs((prev) => (prev.includes(next) ? prev : [...prev, next]));
      if (next === activeTab) {
        if (next === 'menu') setMenuSubView('hub');
        if (next === 'profile') setAccountSubView('hub');
        return;
      }
      setTabHistory((prev) => [...prev.slice(-12), activeTab]);
      setActiveTab(next);
      if (next === 'map' && typeof window !== 'undefined') {
        window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      }
    },
    [activeTab, setAccountSubView, setActiveTab, setMenuSubView]
  );

  const handleBack = useCallback(() => {
    if (activeTab === 'menu' && menuSubView !== 'hub') {
      setMenuSubView('hub');
      return;
    }
    if (activeTab === 'profile' && accountSubView !== 'hub') {
      setAccountSubView('hub');
      return;
    }
    if (tabHistory.length > 0) {
      const prevTab = tabHistory[tabHistory.length - 1];
      setTabHistory((prev) => prev.slice(0, -1));
      setActiveTab(prevTab);
      return;
    }
    if (activeTab !== 'home') {
      setActiveTab('home');
      return;
    }
    signOut();
  }, [activeTab, menuSubView, accountSubView, tabHistory, signOut, setAccountSubView, setActiveTab, setMenuSubView]);

  const openCountsByProfession = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const j of jobs) {
      if (j.status === 'open') {
        counts[j.professionId] = (counts[j.professionId] || 0) + 1;
      }
    }
    return counts;
  }, [jobs]);

  const pendingReservationsCount = useMemo(
    () =>
      jobs.reduce(
        (acc, j) =>
          j.status === 'open'
            ? acc + j.reservations.filter((r) => r.status === 'pending').length
            : acc,
        0
      ),
    [jobs]
  );

  const activePortal = ((account?.activePortal as PortalId) || 'worker') as PortalId;
  const accountUid = account?.uid;

  const unreadNotificationsCount = useMemo(
    () =>
      buildWorkLifeNotifications({
        jobs,
        marketOrders,
        callouts,
        wallet,
        activePortal,
        userUid: accountUid,
      }).filter((n) => !readNotifIds.includes(n.id)).length,
    [jobs, marketOrders, callouts, wallet, readNotifIds, activePortal, accountUid]
  );

  const menuBadgeCount = useMemo(() => {
    if (activePortal === 'market') {
      const pendingOrders = marketOrders.filter(
        (o) => o.status === 'requested' || o.status === 'employer_approved'
      ).length;
      const arrivedCallouts = callouts.filter(
        (c) => c.status === 'arrived' && c.handoverStage !== 'handed_over'
      ).length;
      return pendingOrders + arrivedCallouts;
    }
    if (activePortal === 'delivery') {
      const activeCalls = callouts.filter(
        (c) => c.status === 'calling' || c.status === 'accepted_viewing' || c.status === 'en_route'
      ).length;
      const activeDeliveries = marketOrders.filter(
        (o) => o.deliveryMethod !== 'pickup' && o.status === 'dispatched'
      ).length;
      return activeCalls + activeDeliveries;
    }
    if (activePortal === 'employer') {
      return jobs.filter(
        (j) => j.status === 'assigned' && (!accountUid || j.employerId === accountUid)
      ).length;
    }
    return marketOrders.filter((o) => o.status === 'courier_delivered').length;
  }, [activePortal, marketOrders, callouts, jobs, accountUid]);

  if (!account) {
    return (
      <div
        className={
          Capacitor.isNativePlatform()
            ? 'h-[100dvh] w-full flex flex-col overflow-y-auto overflow-x-hidden overscroll-y-contain'
            : 'min-h-full w-full flex flex-col'
        }
      >
        <NetworkStatusBanner />
        <AuthScreen />
      </div>
    );
  }

  const isNative = Capacitor.isNativePlatform();

  const unifiedThreads = getUnifiedChatThreads({
    activePortal,
    userUid: account.uid,
    jobs,
    marketOrders,
  });
  const unreadChatCount = getTotalUnreadChatCount(unifiedThreads);
  const pendingMarketRequests =
    activePortal === 'market' ? marketOrders.filter((o) => o.status === 'requested') : [];
  const arrivedEmployerJobs =
    activePortal === 'employer'
      ? jobs.filter(
          (j) =>
            j.employerId === account.uid &&
            j.status === 'assigned' &&
            Boolean(j.workerArrivedAtIso) &&
            !j.employerAckArrivalAtIso
        )
      : [];
  const pendingAutoRatingJob =
    activePortal === 'employer'
      ? jobs.find(
          (j) =>
            j.employerId === account.uid &&
            j.status === 'completed' &&
            !j.workerRatingGiven &&
            !dismissedAutoRatingJobIds.includes(j.id)
        ) ?? null
      : null;

  const openMenuSubView = (subView: MenuSubView, jobId?: string) => {
    setMenuFocusedJobId(jobId ?? null);
    setMenuSubView(subView);
    navigateToTab('menu');
  };

  return (
    <div
      className={
        isNative
          ? 'h-[100dvh] w-full max-w-full flex flex-col overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1120] relative'
          : 'min-h-full w-full flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] relative'
      }
    >
      <TopBar
        pendingReservationsCount={activePortal === 'employer' ? pendingReservationsCount : 0}
        unreadChatCount={unreadChatCount}
        onOpenChat={() => setShowChatHub(true)}
        onBack={handleBack}
      />

      {arrivedEmployerJobs.length > 0 && (
        <button
          type="button"
          data-testid="employer-top-worker-arrived-alert"
          onClick={() => {
            const targetJob = arrivedEmployerJobs[0];
            setJobs(acknowledgeWorkerArrivalByEmployer(targetJob.id, account.uid));
            showToast(t('emp.workerArrivedAckToast'));
          }}
          className="wl-alert-blink mx-3 mt-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer shrink-0"
        >
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            <BellRing className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {t('emp.workerArrivedFlashingBtn')} · #{arrivedEmployerJobs[0].jobNumber}
            </span>
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-950/20 text-[10px] font-black shrink-0">
            {t('common.confirm')}
          </span>
        </button>
      )}

      {pendingMarketRequests.length > 0 && (
        <button
          type="button"
          data-testid="market-top-flashing-alert"
          onClick={() => {
            setFocusedMarketOrderId(pendingMarketRequests[0].id);
            navigateToTab('map');
          }}
          className="wl-alert-blink mx-3 mt-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer shrink-0"
        >
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            <BellRing className="w-4 h-4 shrink-0" />
            <span className="truncate">
              Usta əlaqə sorğusu: {pendingMarketRequests[0].workerName} (#{pendingMarketRequests[0].jobNumber})
            </span>
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-950/20 text-[10px] font-black shrink-0">
            Aç →
          </span>
        </button>
      )}

      <NetworkStatusBanner />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-14 z-50 mx-3 mt-1 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg text-center shrink-0"
        >
          {toast}
        </div>
      )}

      <main
        className={
          isNative
            ? 'flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden overscroll-y-contain'
            : 'flex-1 w-full'
        }
      >
        <ErrorBoundary>
          {(activeTab === 'home' || mountedTabs.includes('home')) && (
            <div className={activeTab === 'home' ? 'block h-full' : 'hidden'}>
              <HomeModule
                activePortal={activePortal}
                onSelectPortal={(portal) => {
                  const res = setActivePortal(portal);
                  if (!res.ok) {
                    showToast(res.error || t('portal.activateHint'));
                    return;
                  }
                  if (portal !== 'market') {
                    navigateToTab('map');
                  }
                }}
                onOpenMarkets={() => {
                  setMenuSubView('markets');
                  navigateToTab('menu');
                }}
              />
            </div>
          )}

          {(activeTab === 'map' || mountedTabs.includes('map')) && (
            <div className={activeTab === 'map' ? 'block h-full' : 'hidden'}>
              <CustomWorkLifeMap
                key={`${persistenceScope}:${activePortal}`}
                persistenceScope={persistenceScope}
                activePortal={activePortal}
                jobs={jobs}
                selectedProfession={selectedProfession}
                defaultPosition={defaultPosition}
                peerPosition={peerPosition}
                peerLabel={peerLabel}
                focusedMarketOrderId={focusedMarketOrderId}
                externalPendingDraft={pendingMenuBoltDraft}
                externalPickingBoltLocation={pickingBoltFromMenu}
                onClearExternalBoltPick={() => {
                  setPendingMenuBoltDraft(null);
                  setPickingBoltFromMenu(false);
                }}
                onClearFocusedMarketOrder={() => setFocusedMarketOrderId(null)}
                onOpenMenuSubView={openMenuSubView}
                onSelectProfession={setSelectedProfession}
                onJobsChanged={setJobs}
                onShowToast={showToast}
              />
            </div>
          )}

          {(activeTab === 'notifications' || mountedTabs.includes('notifications')) && (
            <div className={activeTab === 'notifications' ? 'block h-full' : 'hidden'}>
              <NotificationsModule
                activePortal={activePortal}
                jobs={jobs}
                marketOrders={marketOrders}
                callouts={callouts}
                wallet={wallet}
                onReadChanged={() => setReadVersion((v) => v + 1)}
                onNavigateTarget={(target: NotificationTarget) => {
                  if (target.tab === 'map') {
                    navigateToTab('map');
                  } else if (target.tab === 'menu') {
                    setMenuSubView(target.subView);
                    navigateToTab('menu');
                  } else if (target.tab === 'profile') {
                    setAccountSubView(target.subView);
                    navigateToTab('profile');
                  }
                }}
              />
            </div>
          )}

          {(activeTab === 'menu' || mountedTabs.includes('menu')) && (
            <div className={activeTab === 'menu' ? 'block h-full' : 'hidden'}>
              <MenuScreen
                subView={menuSubView}
                onChangeSubView={setMenuSubView}
                activePortal={activePortal}
                jobs={jobs}
                orders={marketOrders}
                callouts={callouts}
                userCoords={defaultPosition}
                selectedProfession={selectedProfession}
                openCountsByProfession={openCountsByProfession}
                draftPersistenceKey={`${persistenceScope}:create_job_draft`}
                focusedJobId={menuFocusedJobId}
                onClearFocusedJobId={() => setMenuFocusedJobId(null)}
                onSelectProfession={setSelectedProfession}
                onOrdersChanged={setMarketOrders}
                onCalloutsChanged={setCallouts}
                onStartBoltMapPick={(draft) => {
                  setPendingMenuBoltDraft(draft);
                  setPickingBoltFromMenu(true);
                  setMenuSubView('hub');
                  navigateToTab('map');
                  showToast(t('map.pickCenterHint'));
                }}
                onConfirmAndPublishJob={(draft, coords) => {
                  const country = getActiveCountry(account.countryCode || 'AZ');
                  const created = createJobListing({
                    professionId: draft.professionId,
                    title: draft.title,
                    exactAddressNote: draft.exactAddressNote,
                    exactCoords: coords,
                    price: draft.price,
                    priceNegotiable: draft.priceNegotiable,
                    paymentMethod: draft.paymentMethod,
                    paymentMethods: draft.paymentMethods,
                    urgent: draft.urgent,
                    photoDataUrl: draft.photoDataUrl,
                    employerId: account.uid,
                    employerName: account.displayName,
                    countryCode: country.code,
                  });
                  setJobs(loadJobs());
                  showToast(`#${created.jobNumber} elan xəritədə paylaşıldı`);
                }}
                onCancelJob={(jobId) => {
                  setJobs(markJobCancelled(jobId, account.uid));
                  showToast('Elan ləğv edildi! İşçiyə 5 saniyəlik bildiriş göstərilir...');
                  const tid = window.setTimeout(() => {
                    setJobs(cancelJobListing(jobId, account.uid));
                  }, 5000);
                  cancelTimersRef.current.push(tid);
                }}
                onToggleShowMarkets={(jobId, show) => {
                  setJobs(toggleJobShowMarkets(jobId, account.uid, show));
                  showToast(show ? 'Marketlər aktiv edildi!' : 'Marketlər gizlədildi.');
                }}
                onAcknowledgeWorkerArrival={(jobId) => {
                  setJobs(acknowledgeWorkerArrivalByEmployer(jobId, account.uid));
                  showToast(t('emp.workerArrivedAckToast'));
                }}
                onSendWorkerMaterialOrder={(job, storeId, storeName, itemsSummary, totalAmount, deliveryMethod, paymentMethod) => {
                  const next = createMaterialOrder({
                    jobId: job.id,
                    jobNumber: job.jobNumber,
                    storeId,
                    storeName,
                    workerName: account.displayName,
                    workerPhone: '',
                    workerProfession: job.professionId,
                    workerRating: account.rating,
                    workerAvatarUrl: account.avatarUrl,
                    employerName: job.employerName,
                    jobAddress: job.exactAddressNote,
                    jobCoords: job.exactCoords,
                    itemsSummary,
                    totalAmount,
                    deliveryMethod,
                    paymentMethod,
                    workerConfirmed: true,
                    actorUid: account.uid,
                  });
                  setMarketOrders(next);
                  showToast(`${storeName} mağazasına sifariş göndərildi`);
                }}
                onProceedToMap={() => navigateToTab('map')}
                onShowToast={showToast}
              />
            </div>
          )}

          {(activeTab === 'profile' || mountedTabs.includes('profile')) && (
            <div className={activeTab === 'profile' ? 'block h-full' : 'hidden'}>
              <AccountScreen
                subView={accountSubView}
                onChangeSubView={setAccountSubView}
                activePortal={activePortal}
                wallet={wallet}
                onChangePortal={(portal) => {
                  const res = setActivePortal(portal);
                  if (!res.ok) {
                    showToast(res.error || t('portal.activateHint'));
                    return;
                }
                showToast(t('portal.switchedToast'));
              }}
              onShowToast={showToast}
            />
            </div>
          )}
        </ErrorBoundary>
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={navigateToTab}
        menuBadgeCount={menuBadgeCount}
        notificationsBadgeCount={unreadNotificationsCount}
      />

      {showChatHub && (
        <UnifiedChatHubModal
          activePortal={activePortal}
          userUid={account.uid}
          userName={account.displayName}
          jobs={jobs}
          marketOrders={marketOrders}
          onClose={() => setShowChatHub(false)}
        />
      )}

      {pendingAutoRatingJob && (
        <EmployerAutoRatingModal
          job={pendingAutoRatingJob}
          onSubmitRating={(jobId, stars, comment, workerId) => {
            setJobs(rateCompletedJobWorker(jobId, account.uid, stars, comment, workerId));
            setDismissedAutoRatingJobIds((prev) => [...prev, jobId]);
            showToast(`Ustaya ${stars}/5 ulduz və rəy verildi!`);
          }}
          onDismiss={() =>
            setDismissedAutoRatingJobIds((prev) => [...prev, pendingAutoRatingJob.id])
          }
        />
      )}
    </div>
  );
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    return installGlobalButtonClickSound();
  }, []);

  return (
    <ThemeProvider>
      <I18nProvider>
        {!splashDone && <SplashScreen onComplete={() => setSplashDone(true)} />}
        <DualAndroidStage
          leftPhone={
            <AuthProvider instanceId="device_1" defaultPresetPortal="employer" allowMultiPortalDemo>
              <WorkLifeWorkspace
                persistenceScope="device_1"
                initialTab="home"
                defaultPosition={EMPLOYER_COORDS}
                peerPosition={WORKER_COORDS}
                peerLabel="Cihaz 2"
              />
            </AuthProvider>
          }
          rightPhone={
            <AuthProvider instanceId="device_2" defaultPresetPortal="worker" allowMultiPortalDemo>
              <WorkLifeWorkspace
                persistenceScope="device_2"
                initialTab="home"
                defaultPosition={WORKER_COORDS}
                peerPosition={EMPLOYER_COORDS}
                peerLabel="Cihaz 1"
              />
            </AuthProvider>
          }
          thirdPhone={
            <AuthProvider instanceId="device_3" defaultPresetPortal="market" allowMultiPortalDemo>
              <WorkLifeWorkspace
                persistenceScope="device_3"
                initialTab="home"
                defaultPosition={THIRD_DEVICE_COORDS}
                peerPosition={EMPLOYER_COORDS}
                peerLabel="Cihaz 1"
              />
            </AuthProvider>
          }
          fourthPhone={
            <AuthProvider instanceId="device_4" defaultPresetPortal="delivery" allowMultiPortalDemo>
              <WorkLifeWorkspace
                persistenceScope="device_4"
                initialTab="home"
                defaultPosition={FOURTH_DEVICE_COORDS}
                peerPosition={THIRD_DEVICE_COORDS}
                peerLabel="Cihaz 3"
              />
            </AuthProvider>
          }
          nativeFallback={
            <AuthProvider instanceId="native_android" defaultPresetPortal="worker" allowMultiPortalDemo>
              <WorkLifeWorkspace
                persistenceScope="native_android"
                initialTab="home"
                defaultPosition={EMPLOYER_COORDS}
              />
            </AuthProvider>
          }
        />
      </I18nProvider>
    </ThemeProvider>
  );
}
