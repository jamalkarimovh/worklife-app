import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getActiveCountry, type Coordinates, type PortalId } from './core/countryConfig.ts';
import { usePersistedState } from './core/draftPersistence.ts';
import { I18nProvider, useI18n } from './core/locales/i18n.tsx';
import { installGlobalButtonClickSound } from './core/soundAndVibration.ts';
import { ThemeProvider } from './core/theme.tsx';
import { DesktopAuthWrapper } from './components/desktop/DesktopAuthWrapper.tsx';
import { DesktopSidebar } from './components/desktop/DesktopSidebar.tsx';
import { DesktopTopHeader } from './components/desktop/DesktopTopHeader.tsx';
import { WebLandingPage, type ActivePortalId } from './components/desktop/WebLandingPage.tsx';
import { BottomNav, type MainTab } from './components/layout/BottomNav.tsx';
import { TopBar } from './components/layout/TopBar.tsx';
import { DualAndroidStage } from './components/ui/AndroidPhoneFrame.tsx';
import { SplashScreen } from './components/ui/SplashScreen.tsx';
import {
  isSimulatorQueryEnabled,
  useViewportMode,
} from './hooks/useViewportMode.ts';
import {
  DEMO_UNLOCKED_PORTALS,
  DEMO_USER_EMAIL,
  isDemoUserIdentifier,
} from './modules/auth/AuthContext.tsx';
import { AuthProvider, AuthScreen, useAuth } from './modules/auth/AuthModule.tsx';
import { CategoryOnboardingModal } from './modules/auth/components/CategoryOnboardingModal.tsx';
import { GlobalDesignStudioOverlay } from './modules/admin/GlobalDesignStudioOverlay.tsx';
import type { UniversalActionSpec } from './modules/admin/universalLayoutStore.ts';
import type { DraftJobPayload } from './modules/employer/EmployerPanel.tsx';
import { CustomWorkLifeMap } from './modules/map/CustomWorkLifeMap.tsx';
import { MessagesHubView } from './modules/messages/MessagesHubView.tsx';
import {
  AccountScreen,
  MenuScreen,
  type AccountSubView,
  type MenuSubView,
} from './modules/menu/MenuProfileModules.tsx';
import {
  NotificationsModule,
  buildWorkLifeNotifications,
  loadDismissedNotificationIds,
  loadReadNotificationIds,
  type NotificationTarget,
} from './modules/notifications/NotificationsModule.tsx';
import { HomeModule } from './modules/portals/HomeModule.tsx';
import { EmployerAutoRatingModal } from './modules/employer/components/EmployerAutoRatingModal.tsx';
import {
  acknowledgeWorkerArrivalByEmployer,
  cancelJobListing,
  completeJobWithPin,
  createJobListing,
  createMaterialOrder,
  getTotalUnreadChatCount,
  getUnifiedChatThreads,
  loadAdminConfig,
  loadCourierCallouts,
  loadJobs,
  loadMarketOrders,
  loadPersonalMessageThreadsForUser,
  loadStaffAccounts,
  loadWallet,
  markWorkerArrivedAtJob,
  rateCompletedJobWorker,
  subscribeWorkLifeState,
  toggleJobShowMarkets,
  updateJobListing,
  verifyJobHandoverPin,
  type CourierCallout,
  type JobListing,
  type MaterialOrder,
  type ProfessionId,
  type WalletState,
} from './services/worklifeStore.ts';
import {
  sanitizeLegacyDemoArrayJson,
  startCloudSync,
  triggerManualCloudRefresh,
} from './services/cloudSync.ts';
import {
  dispatchSystemNotification,
  syncNativeNotificationSettings,
} from './services/systemNotificationBridge.ts';
import { ErrorBoundary } from './shared/components/ErrorBoundary.tsx';
import { AdminDashboardModal } from './modules/admin/AdminDashboardModal.tsx';
import { StaffRolePortalView } from './modules/admin/StaffRolePortalView.tsx';
import { MarketOrderChatModal } from './shared/components/MarketOrderChatModal.tsx';
import { NetworkStatusBanner } from './shared/components/NetworkStatusBanner.tsx';
import { UnifiedChatHubModal } from './shared/components/UnifiedChatHubModal.tsx';
import { parseSharedJobNumberFromSearch } from './shared/utils/jobShareLink.ts';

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
  onOpenSimulator?: () => void;
}

function WorkLifeWorkspace({
  persistenceScope = 'main',
  initialTab = 'home',
  defaultPosition,
  peerPosition,
  peerLabel,
  onOpenSimulator,
}: WorkspaceProps) {
  const { t, locale } = useI18n();
  const {
    account,
    contactPhone,
    email,
    setActivePortal,
    updateProfileInfo,
    signInWithCredentials,
    signOut,
  } = useAuth();
  const { isMobileLayout, isDesktopWeb, isWebShell } = useViewportMode();
  const isNativeLayout = isMobileLayout;
  const [desktopAuthView, setDesktopAuthView] = useState<'landing' | 'login' | 'register'>('landing');
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);
  const isManagementAccount =
    account?.accountType === 'admin' || account?.accountType === 'super_admin';
  const [previewUserView, setPreviewUserView] = useState(false);
  const [adminAuthPreview, setAdminAuthPreview] = useState(false);
  const [adminSectionKey, setAdminSectionKey] = useState('overview');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onAdminSection = (ev: Event) => {
      const next = (ev as CustomEvent<string>).detail;
      if (next) setAdminSectionKey(next);
    };
    window.addEventListener('worklife:admin-tab-changed', onAdminSection);
    return () => window.removeEventListener('worklife:admin-tab-changed', onAdminSection);
  }, []);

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
  const [activeMarketChatOrderId, setActiveMarketChatOrderId] = useState<string | null>(null);
  const [focusedMarketOrderId, setFocusedMarketOrderId] = useState<string | null>(null);
  const [mapFocusedJobId, setMapFocusedJobId] = useState<string | null>(null);
  const [mapFocusedExternalTarget, setMapFocusedExternalTarget] = useState<{
    coords: Coordinates;
    zoom?: number;
    label?: string;
    nonce: number;
  } | null>(null);
  const [menuFocusedJobId, setMenuFocusedJobId] = useState<string | null>(null);
  const [pendingMenuBoltDraft, setPendingMenuBoltDraft] = useState<DraftJobPayload | null>(null);
  const [pickingBoltFromMenu, setPickingBoltFromMenu] = useState(false);
  const [pickingMarketFromOnboarding, setPickingMarketFromOnboarding] = useState(false);
  const [onboardingPickedMarketCoords, setOnboardingPickedMarketCoords] =
    useState<Coordinates | null>(null);
  const [onboardingPickedMarketAddress, setOnboardingPickedMarketAddress] = useState<string | null>(
    null
  );
  const [dismissedAutoRatingJobIds, setDismissedAutoRatingJobIds] = useState<string[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const cancelTimersRef = useRef<number[]>([]);
  const backPressCountRef = useRef(0);
  const prevChatCountsRef = useRef<Record<string, number>>({});
  const mainScrollRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [activeTab, menuSubView, accountSubView]);

  const [jobs, setJobs] = useState<JobListing[]>(() => loadJobs());
  const [marketOrders, setMarketOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());
  const [callouts, setCallouts] = useState<CourierCallout[]>(() => loadCourierCallouts());
  const [wallet, setWallet] = useState<WalletState>(() => loadWallet());
  const [readVersion, setReadVersion] = useState(0);

  const sharedDeepLinkJobNumber = useMemo(
    () =>
      typeof window !== 'undefined' ? parseSharedJobNumberFromSearch(window.location.search) : null,
    []
  );
  const sharedDeepLinkJob = useMemo(
    () =>
      sharedDeepLinkJobNumber
        ? jobs.find((j) => j.jobNumber === sharedDeepLinkJobNumber) ?? null
        : null,
    [jobs, sharedDeepLinkJobNumber]
  );
  const appliedDeepLinkRef = useRef(false);

  useEffect(() => {
    if (sharedDeepLinkJob && !appliedDeepLinkRef.current) {
      appliedDeepLinkRef.current = true;
      setMountedTabs((prev) => (prev.includes('map') ? prev : [...prev, 'map']));
      setActiveTab('map');
    }
  }, [sharedDeepLinkJob, setActiveTab]);

  const readNotifIds = useMemo(
    () => {
      void readVersion;
      return loadReadNotificationIds(account?.uid);
    },
    [account?.uid, readVersion]
  );

  const dismissedNotifIds = useMemo(
    () => {
      void readVersion;
      return loadDismissedNotificationIds(account?.uid);
    },
    [account?.uid, readVersion]
  );

  const adminConfig = useMemo(() => {
    void readVersion;
    return loadAdminConfig();
  }, [readVersion]);
  const [dismissedBannerText, setDismissedBannerText] = useState<string | null>(null);

  const syncAll = useCallback(() => {
    setJobs(loadJobs());
    setMarketOrders(loadMarketOrders());
    setCallouts(loadCourierCallouts());
    setWallet(loadWallet());
    setReadVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    const unsubState = subscribeWorkLifeState(syncAll);
    const stopCloud = startCloudSync();
    return () => {
      unsubState();
      stopCloud();
    };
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

  // Item #16: TopBar manual refresh button pulls cloud updates + refreshes local views
  const handleManualRefresh = useCallback(async () => {
    await triggerManualCloudRefresh();
    syncAll();
    const msg =
      locale === 'en'
        ? 'Updated successfully'
        : locale === 'ru'
          ? 'Данные обновлены'
          : locale === 'tr'
            ? 'Guncellendi'
            : 'Məlumatlar yeniləndi';
    showToast(msg);
  }, [locale, showToast, syncAll]);

  const navigateToTab = useCallback(
    (next: MainTab) => {
      backPressCountRef.current = 0;
      setMountedTabs((prev) => (prev.includes(next) ? prev : [...prev, next]));
      if (next === activeTab) {
        if (next === 'menu') setMenuSubView('hub');
        if (next === 'profile') setAccountSubView('hub');
        return;
      }
      setTabHistory((prev) => [...prev.slice(-2), activeTab]);
      setActiveTab(next);
      if (next === 'map' && typeof window !== 'undefined') {
        window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      }
    },
    [activeTab, setAccountSubView, setActiveTab, setMenuSubView]
  );

  // Item #15: Back button steps back at most 1-2 times; 3rd touch jumps directly to Home and stops.
  const handleBack = useCallback((): boolean => {
    if (showChatHub) {
      setShowChatHub(false);
      return true;
    }
    if (activeMarketChatOrderId) {
      setActiveMarketChatOrderId(null);
      return true;
    }

    if (activeTab === 'home' && menuSubView === 'hub' && accountSubView === 'hub') {
      backPressCountRef.current = 0;
      setTabHistory([]);
      return false;
    }

    const nextCount = backPressCountRef.current + 1;
    if (nextCount >= 3) {
      backPressCountRef.current = 0;
      setTabHistory([]);
      setMenuSubView('hub');
      setAccountSubView('hub');
      setActiveTab('home');
      return true;
    }

    backPressCountRef.current = nextCount;

    if (activeTab === 'menu' && menuSubView !== 'hub') {
      setMenuSubView('hub');
      return true;
    }
    if (activeTab === 'profile' && accountSubView !== 'hub') {
      setAccountSubView('hub');
      return true;
    }
    if (tabHistory.length > 0) {
      const prevTab = tabHistory[tabHistory.length - 1];
      setTabHistory((prev) => prev.slice(0, -1));
      setActiveTab(prevTab);
      if (prevTab === 'home') {
        backPressCountRef.current = 0;
      }
      return true;
    }

    backPressCountRef.current = 0;
    setTabHistory([]);
    setActiveTab('home');
    return true;
  }, [
    showChatHub,
    activeMarketChatOrderId,
    activeTab,
    menuSubView,
    accountSubView,
    tabHistory,
    setAccountSubView,
    setActiveTab,
    setMenuSubView,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.__worklifeHandleBack = handleBack;
    return () => {
      if (window.__worklifeHandleBack === handleBack) {
        delete window.__worklifeHandleBack;
      }
    };
  }, [handleBack]);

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

  const builtNotifications = useMemo(
    () =>
      buildWorkLifeNotifications({
        jobs,
        marketOrders,
        callouts,
        wallet,
        activePortal,
        userUid: accountUid,
      }).filter((n) => !dismissedNotifIds.includes(n.id)),
    [jobs, marketOrders, callouts, wallet, activePortal, accountUid, dismissedNotifIds]
  );

  const unreadNotificationsCount = useMemo(
    () => builtNotifications.filter((n) => !readNotifIds.includes(n.id)).length,
    [builtNotifications, readNotifIds]
  );

  useEffect(() => {
    if (!accountUid) return;
    syncNativeNotificationSettings(accountUid, activePortal);
  }, [accountUid, activePortal]);

  // Item #10: Each notification fires strictly ONCE (dismissed & already-read IDs are never re-fired)
  useEffect(() => {
    if (!accountUid) return;
    for (const notif of builtNotifications) {
      if (notif.id.startsWith('notif-welcome-worklife-')) continue;
      if (readNotifIds.includes(notif.id) || dismissedNotifIds.includes(notif.id)) continue;
      dispatchSystemNotification({
        id: `${accountUid}:${notif.id}`,
        title: notif.title,
        body: notif.summary,
        category: notif.category,
        userUid: accountUid,
        portal: activePortal,
      });
    }
  }, [builtNotifications, readNotifIds, dismissedNotifIds, accountUid, activePortal]);

  useEffect(() => {
    if (!accountUid) return;
    const threads = getUnifiedChatThreads({
      activePortal,
      userUid: accountUid,
      jobs,
      marketOrders,
    });
    for (const thread of threads) {
      const prev = prevChatCountsRef.current[thread.id];
      const lastMsg = thread.messages[thread.messages.length - 1];
      if (prev !== undefined && thread.unreadCount > prev && lastMsg?.text) {
        const stableMsgKey = lastMsg.id || thread.lastTime;
        dispatchSystemNotification({
          id: `${accountUid}:chat:${thread.id}:${stableMsgKey}`,
          title: `Yeni mesaj · ${thread.title}`,
          body: lastMsg.text,
          category: 'chat',
          userUid: accountUid,
          portal: activePortal,
        });
      }
      prevChatCountsRef.current[thread.id] = thread.unreadCount;
    }
  }, [activePortal, accountUid, jobs, marketOrders]);

  // Item #21: Accurate active/in-progress jobs counter for red Menyu badge across all portals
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
    const workerAssignedJobs = jobs.filter(
      (j) =>
        j.status === 'assigned' &&
        (!accountUid ||
          j.selectedWorkerId === accountUid ||
          j.approvedWorkerIds?.includes(accountUid) ||
          j.reservations.some((r) => r.workerId === accountUid && r.status === 'approved'))
    ).length;
    const workerDeliveredMaterials = marketOrders.filter(
      (o) => o.status === 'courier_delivered'
    ).length;
    return workerAssignedJobs + workerDeliveredMaterials;
  }, [activePortal, marketOrders, callouts, jobs, accountUid]);

  const isStaffAccount = Boolean(account?.accountType === 'staff');
  const activeStaffAccount = useMemo(() => {
    if (!isStaffAccount || !account?.staffAccountId) return null;
    void readVersion;
    return loadStaffAccounts().find((s) => s.id === account.staffAccountId) ?? null;
  }, [account?.staffAccountId, isStaffAccount, readVersion]);

  const handleDesktopDemoSignIn = useCallback(
    async (portal: ActivePortalId) => {
      const res = await signInWithCredentials({
        identifier: DEMO_USER_EMAIL,
        fullName: 'Demo İstifadəçi',
        phone: '+994 50 111 22 33',
        portal,
        ownedPortals: [...DEMO_UNLOCKED_PORTALS],
      });
      if (!res.ok) {
        showToast(res.error || t('auth.invalidCredentials'));
        return;
      }
      setMountedTabs((prev) => (prev.includes('map') ? prev : [...prev, 'map']));
      setActiveTab('map');
    },
    [setActiveTab, showToast, signInWithCredentials, t]
  );

  if (!account) {
    if (isWebShell) {
      return (
        <>
          <div className="min-h-screen w-full flex flex-col">
            <NetworkStatusBanner />
            {desktopAuthView === 'landing' ? (
              <WebLandingPage
                onOpenLogin={() => setDesktopAuthView('login')}
                onOpenRegister={() => setDesktopAuthView('register')}
                onDemoSignIn={handleDesktopDemoSignIn}
                onOpenSimulator={onOpenSimulator}
              />
            ) : (
              <DesktopAuthWrapper
                initialRegisterMode={desktopAuthView === 'register'}
                onBackToLanding={() => setDesktopAuthView('landing')}
                onDemoSignIn={handleDesktopDemoSignIn}
              />
            )}
          </div>
          <GlobalDesignStudioOverlay
            isManagementAccount={false}
            accountUid=""
            inAdminPanel={false}
            activeContextLabel="Veb Ana Səhifə"
            activeContextKey="auth:register"
            onShowToast={showToast}
          />
        </>
      );
    }

    return (
      <>
        <div
          className={
            isNativeLayout
              ? 'h-full w-full flex flex-col overflow-y-auto overflow-x-hidden wl-scroll-area'
              : 'min-h-full w-full flex flex-col'
          }
        >
          <NetworkStatusBanner />
          <AuthScreen />
        </div>
        <GlobalDesignStudioOverlay
          isManagementAccount={false}
          accountUid=""
          inAdminPanel={false}
          activeContextLabel="Qeydiyyat"
          activeContextKey="auth:register"
          onShowToast={showToast}
        />
      </>
    );
  }

  const unifiedThreads = getUnifiedChatThreads({
    activePortal,
    userUid: account.uid,
    jobs,
    marketOrders,
  });
  const personalUnreadCount = loadPersonalMessageThreadsForUser(account.uid).reduce(
    (sum, thread) =>
      sum +
      thread.messages.filter(
        (m) => m.senderId !== account.uid && !m.readBy?.includes(account.uid)
      ).length,
    0
  );
  const unreadChatCount = getTotalUnreadChatCount(unifiedThreads) + personalUnreadCount;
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
    backPressCountRef.current = 0;
    setMenuFocusedJobId(jobId ?? null);
    setMenuSubView(subView);
    if (activeTab !== 'menu') {
      navigateToTab('menu');
    }
  };

  const activeMarketChatOrder = activeMarketChatOrderId
    ? marketOrders.find((o) => o.id === activeMarketChatOrderId) ?? null
    : null;

  const isInAdminShell = Boolean(
    isManagementAccount && account && !previewUserView && !adminAuthPreview
  );
  const designContextLabel = isManagementAccount && adminAuthPreview
    ? 'Qeydiyyat Ekranı'
    : isInAdminShell
      ? account?.accountType === 'super_admin'
        ? 'Super Admin'
        : 'Admin Paneli'
      : `${activePortal} · ${activeTab}`;
  const designContextKey = isManagementAccount && adminAuthPreview
    ? 'auth:register'
    : isInAdminShell
      ? `admin:${adminSectionKey}`
      : isStaffAccount
        ? `staff:${account?.staffRoleId || 'portal'}`
        : `user:${activePortal}:${activeTab}:${menuSubView}:${accountSubView}`;

  const handleExecuteUniversalAction = (spec: UniversalActionSpec) => {
    setAdminAuthPreview(false);
    if (spec.kind === 'user_portal') {
      setPreviewUserView(true);
      const res = setActivePortal(spec.value as PortalId);
      if (!res.ok) {
        showToast(res.error || t('portal.activateHint'));
        return;
      }
      navigateToTab('home');
      showToast(t('portal.switchedToast'));
      return;
    }
    if (spec.kind === 'user_tab') {
      setPreviewUserView(true);
      navigateToTab(spec.value as MainTab);
      return;
    }
    if (spec.kind === 'user_menu_sub') {
      setPreviewUserView(true);
      setMenuSubView(spec.value as MenuSubView);
      navigateToTab('menu');
      return;
    }
    if (spec.kind === 'user_account_sub') {
      setPreviewUserView(true);
      setAccountSubView(spec.value as AccountSubView);
      navigateToTab('profile');
      return;
    }
    if (spec.kind === 'admin_tab') {
      setPreviewUserView(false);
      window.setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent('worklife:admin-select-tab', { detail: spec.value })
        );
      }, 20);
      return;
    }
    if (spec.kind === 'toggle_admin_user') {
      setPreviewUserView((v) => !v);
      return;
    }
    if (spec.kind === 'click_selector' && typeof document !== 'undefined') {
      const btn = document.querySelector<HTMLElement>(
        `[data-testid="${spec.value}"]`
      );
      btn?.click();
    }
  };

  const designOverlayNode = account && !isStaffAccount ? (
    <GlobalDesignStudioOverlay
      isManagementAccount={isManagementAccount}
      accountUid={account.uid}
      inAdminPanel={isInAdminShell}
      inAuthPreview={adminAuthPreview}
      activeContextLabel={designContextLabel}
      activeContextKey={designContextKey}
      onToggleAdminUserView={
        isManagementAccount
          ? () => {
              setAdminAuthPreview(false);
              setPreviewUserView((v) => !v);
            }
          : undefined
      }
      onToggleAuthPreview={
        isManagementAccount
          ? () => {
              setPreviewUserView(false);
              setAdminAuthPreview((v) => !v);
            }
          : undefined
      }
      onExecuteAction={handleExecuteUniversalAction}
      onShowToast={showToast}
    />
  ) : null;

  const operationsBadgeCount =
    activePortal === 'market'
      ? marketOrders.filter((o) => o.status === 'requested' || o.status === 'employer_approved').length +
        callouts.filter((c) => c.status === 'arrived').length
      : activePortal === 'delivery'
        ? callouts.filter((c) => c.status !== 'arrived').length +
          marketOrders.filter(
            (o) =>
              (o.status === 'dispatched' || o.status === 'courier_delivered') &&
              o.deliveryMethod !== 'pickup'
          ).length
        : activePortal === 'employer'
          ? pendingReservationsCount +
            jobs.filter((j) => j.employerId === account.uid && j.status === 'assigned').length
          : marketOrders.filter(
              (o) =>
                (o.status === 'employer_approved' || o.status === 'dispatched') &&
                (!o.workerId || o.workerId === account.uid)
            ).length +
            jobs.filter(
              (j) =>
                j.status === 'assigned' &&
                (j.selectedWorkerId === account.uid || j.approvedWorkerIds?.includes(account.uid))
            ).length;

  const effectiveOwnedPortals: PortalId[] =
    isManagementAccount || isDemoUserIdentifier(email)
      ? [...DEMO_UNLOCKED_PORTALS]
      : Array.from(
          new Set<PortalId>([
            'employer',
            ...((account.ownedPortals ?? [activePortal]) as PortalId[]).filter(
              (p) => p !== 'company'
            ),
          ])
        ).slice(0, 2);

  const handleDesktopPortalSwitch = (portal: PortalId) => {
    const res = setActivePortal(portal);
    if (!res.ok) {
      showToast(res.error || t('portal.activateHint'));
      return;
    }
    setMenuSubView(portal === 'market' ? 'markets' : 'hub');
    showToast(t('portal.switchedToast'));
  };

  const statusBannersNode = (
    <>
      <NetworkStatusBanner />

      {adminConfig.systemSettings.maintenanceBanner &&
        adminConfig.systemSettings.maintenanceBanner !== dismissedBannerText && (
          <div
            data-testid="app-admin-maintenance-banner"
            className="mx-3 mt-1.5 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/50 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center justify-between gap-2 shrink-0"
          >
            <span className="truncate">{adminConfig.systemSettings.maintenanceBanner}</span>
            <button
              type="button"
              onClick={() => setDismissedBannerText(adminConfig.systemSettings.maintenanceBanner)}
              className="!min-w-0 !min-h-6 px-2 rounded bg-amber-500/20 text-[10px] font-extrabold shrink-0 cursor-pointer"
            >
              Gizlət
            </button>
          </div>
        )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={
            isWebShell
              ? 'fixed bottom-5 right-5 z-[80] max-w-sm px-4 py-2.5 rounded-xl bg-[#0B1F3A] dark:bg-[#0D9488] text-white border border-white/15 text-xs font-bold pointer-events-none'
              : 'sticky top-14 z-50 mx-3 mt-1 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg text-center shrink-0'
          }
        >
          {toast}
        </div>
      )}
    </>
  );

  const workspaceScreen =
    isManagementAccount && adminAuthPreview ? (
      <div
        key="admin-auth-preview-shell"
        data-testid="admin-auth-preview-shell"
        className={
          isNativeLayout
            ? 'h-full min-h-screen w-full max-w-full flex flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#0B1120] relative'
            : 'min-h-screen w-full flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] relative'
        }
      >
        <AuthScreen
          initialRegisterMode
          onExitPreview={() => setAdminAuthPreview(false)}
        />
      </div>
    ) : isStaffAccount && account ? (
      <div
        key="staff-portal-shell"
        data-testid="staff-portal-shell"
        className={
          isNativeLayout
            ? 'wl-admin-cockpit h-full min-h-screen w-full max-w-full flex flex-col overflow-y-auto bg-[#060B15] text-slate-100 relative'
            : 'wl-admin-cockpit min-h-screen w-full flex flex-col bg-[#060B15] text-slate-100 relative'
        }
      >
        <NetworkStatusBanner />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-2 left-3 right-3 z-[70] pointer-events-none px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold text-center"
          >
            {toast}
          </div>
        )}
        {activeStaffAccount && activeStaffAccount.status === 'active' ? (
          <StaffRolePortalView
            staffAccount={activeStaffAccount}
            onSignOut={() => void signOut()}
            onShowToast={showToast}
          />
        ) : (
          <div className="m-4 p-4 rounded-2xl bg-[#111B2E] border-2 border-[#EF4444] text-center space-y-3">
            <p className="text-sm font-black text-rose-200">
              {activeStaffAccount ? 'Bu vəzifə hesabı İdarə Heyəti tərəfindən dayandırılıb.' : 'Vəzifə hesabı tapılmadı.'}
            </p>
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-4 py-2 rounded-xl bg-[#2A121B] border border-[#EF4444] text-rose-200 text-xs font-extrabold cursor-pointer"
            >
              Çıxış
            </button>
          </div>
        )}
      </div>
    ) : isInAdminShell && account ? (
      <div
        key="admin-shell"
        data-testid="management-standalone-shell"
        className={
          isWebShell
            ? 'wl-admin-cockpit h-screen max-h-screen w-full flex flex-col overflow-hidden bg-[#060B15] text-slate-100 p-2 relative'
            : isNativeLayout
              ? 'wl-admin-cockpit h-full min-h-screen w-full max-w-full flex flex-col overflow-y-auto bg-[#060B15] text-slate-100 p-1 relative'
              : 'wl-admin-cockpit min-h-screen w-full flex flex-col bg-[#060B15] text-slate-100 p-2 relative'
        }
      >
        <NetworkStatusBanner />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-2 left-3 right-3 z-[70] pointer-events-none px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold text-center"
          >
            {toast}
          </div>
        )}
        <AdminDashboardModal
          accountUid={account.uid}
          accountType={account.accountType}
          subAdminId={account.subAdminId}
          standalone
          onSwitchToUserView={() => setPreviewUserView(true)}
          onSignOut={() => void signOut()}
          onClose={() => setPreviewUserView(true)}
          onShowToast={showToast}
        />
      </div>
    ) : (
      <div
        key="user-shell"
        className={
          isWebShell
            ? 'h-screen w-full flex flex-row overflow-hidden bg-[#F8FAFC] dark:bg-[#09111E] wl-desktop-shell relative'
            : isNativeLayout
              ? 'h-full max-h-full w-full max-w-full flex flex-col overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1120] relative'
              : 'min-h-full w-full flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] relative'
        }
      >
      {isWebShell && (
        <DesktopSidebar
          activeTab={activeTab}
          onSelectTab={navigateToTab}
          activePortal={activePortal}
          collapsed={desktopSidebarCollapsed}
          onToggleCollapse={() => setDesktopSidebarCollapsed((v) => !v)}
          menuBadgeCount={menuBadgeCount}
          operationsBadgeCount={operationsBadgeCount}
          unreadNotificationsCount={unreadNotificationsCount}
          unreadChatCount={unreadChatCount}
          isManagementAccount={isManagementAccount}
          onOpenAdminPanel={isManagementAccount ? () => setPreviewUserView(false) : undefined}
          onSignOut={() => void signOut()}
          userDisplayName={account.displayName}
          userIdCode={account.userIdCode}
          avatarUrl={account.avatarUrl}
        />
      )}

      <div
        className={
          isWebShell
            ? 'flex-1 min-w-0 flex flex-col h-full overflow-hidden'
            : 'flex-1 min-h-0 flex flex-col w-full'
        }
      >
      {isWebShell ? (
        <DesktopTopHeader
          activePortal={activePortal}
          ownedPortals={effectiveOwnedPortals}
          onChangePortal={handleDesktopPortalSwitch}
          activeTab={activeTab}
          onNavigateTab={navigateToTab}
          jobs={jobs}
          onFocusJobOnMap={(jobId) => {
            setMapFocusedJobId(jobId);
            navigateToTab('map');
          }}
          onFocusCoordsOnMap={(coords, zoom, label) => {
            setMapFocusedExternalTarget({ coords, zoom, label, nonce: Date.now() });
            navigateToTab('map');
          }}
          unreadNotificationsCount={unreadNotificationsCount}
          unreadChatCount={unreadChatCount}
          pendingReservationsCount={pendingReservationsCount}
          onRefresh={handleManualRefresh}
          userDisplayName={account.displayName}
          userIdCode={account.userIdCode}
          avatarUrl={account.avatarUrl}
          onOpenSimulator={onOpenSimulator}
          onSignOut={() => void signOut()}
        />
      ) : (
        <TopBar
          pendingReservationsCount={activePortal === 'employer' ? pendingReservationsCount : 0}
          unreadNotificationsCount={unreadNotificationsCount}
          unreadChatCount={unreadChatCount}
          activeTab={activeTab}
          onOpenNotifications={() => navigateToTab('notifications')}
          onOpenChat={() => navigateToTab('messages')}
          onRefresh={handleManualRefresh}
          onBack={handleBack}
        />
      )}

      {statusBannersNode}

      <main
        ref={mainScrollRef}
        className={
          isWebShell
            ? 'flex-1 min-h-0 w-full overflow-y-auto lg:overflow-y-scroll overflow-x-hidden wl-desktop-scroll wl-desktop-blueprint-bg'
            : isNativeLayout
              ? 'flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden wl-scroll-area pb-4'
              : 'flex-1 w-full'
        }
      >
        {(() => {
          const matchingBlocks = (adminConfig.customBlocks || [])
            .filter(
              (blk) =>
                blk.active &&
                (blk.targetRole === 'all' || blk.targetRole === activePortal) &&
                (blk.placement === 'banner' ||
                  (blk.placement === 'home' && activeTab === 'home') ||
                  (blk.placement === 'menu' && activeTab === 'menu'))
            )
            .sort((a, b) => a.order - b.order);
          if (matchingBlocks.length === 0) return null;
          const accentTone: Record<string, string> = {
            amber: 'border-amber-500/50 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-100',
            emerald: 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100',
            sky: 'border-sky-500/50 bg-sky-50 dark:bg-sky-950/30 text-sky-900 dark:text-sky-100',
            rose: 'border-rose-500/50 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-100',
            violet: 'border-violet-500/50 bg-violet-50 dark:bg-violet-950/30 text-violet-900 dark:text-violet-100',
          };
          return (
            <div data-testid="app-admin-custom-blocks" className="px-3 pt-2 space-y-1.5">
              {matchingBlocks.map((blk) => (
                <div
                  key={blk.id}
                  className={`p-2.5 rounded-xl border ${accentTone[blk.accent] || accentTone.amber}`}
                >
                  <p className="text-xs font-extrabold">{blk.title}</p>
                  {blk.description && (
                    <p className="text-[11px] opacity-85 mt-0.5">{blk.description}</p>
                  )}
                </div>
              ))}
            </div>
          );
        })()}
        {(activeTab === 'home' || mountedTabs.includes('home')) && (
          <div className={activeTab === 'home' ? 'block min-h-full' : 'hidden'}>
            <ErrorBoundary key={`home:${activePortal}`}>
              <HomeModule
                activePortal={activePortal}
                activeJobsCount={
                  jobs.filter(
                    (j) =>
                      j.employerId === account.uid &&
                      (j.status === 'open' || j.status === 'assigned')
                  ).length
                }
                onSelectPortal={(portal) => {
                  const res = setActivePortal(portal);
                  if (!res.ok) {
                    showToast(res.error || t('portal.activateHint'));
                    return;
                  }
                  if (portal !== 'market') {
                    setMenuSubView('hub');
                    navigateToTab('map');
                  }
                }}
                onOpenMarkets={() => {
                  setMenuSubView('markets');
                  navigateToTab('menu');
                }}
              />
            </ErrorBoundary>
          </div>
        )}

        {(activeTab === 'map' ||
          activeTab === 'operations' ||
          mountedTabs.includes('map') ||
          mountedTabs.includes('operations')) && (
          <div
            className={
              activeTab === 'map' || activeTab === 'operations' ? 'block min-h-full' : 'hidden'
            }
          >
            <ErrorBoundary key={`map:${activePortal}`}>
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
                focusedJobId={mapFocusedJobId}
                onClearFocusedJobId={() => setMapFocusedJobId(null)}
                focusedExternalTarget={mapFocusedExternalTarget}
                onClearFocusedExternalTarget={() => setMapFocusedExternalTarget(null)}
                initialSharedJobId={sharedDeepLinkJob?.id ?? null}
                externalPendingDraft={pendingMenuBoltDraft}
                externalPickingBoltLocation={pickingBoltFromMenu}
                onClearExternalBoltPick={() => {
                  setPendingMenuBoltDraft(null);
                  setPickingBoltFromMenu(false);
                }}
                externalPickingMarketLocation={pickingMarketFromOnboarding}
                onConfirmExternalMarketLocation={(coords, address) => {
                  setOnboardingPickedMarketCoords(coords);
                  setOnboardingPickedMarketAddress(address);
                  setPickingMarketFromOnboarding(false);
                  showToast(`Marketin dəqiq yeri seçildi: ${address}`);
                }}
                onCancelExternalMarketLocation={() => setPickingMarketFromOnboarding(false)}
                onClearFocusedMarketOrder={() => setFocusedMarketOrderId(null)}
                onOpenMenuSubView={openMenuSubView}
                viewMode={
                  isDesktopWeb && activeTab === 'map'
                    ? 'split'
                    : activeTab === 'operations'
                      ? 'operations'
                      : 'map'
                }
                onOpenOperationsTab={() => navigateToTab('operations')}
                onOpenMapTab={() => navigateToTab('map')}
                onSelectProfession={setSelectedProfession}
                onJobsChanged={setJobs}
                onShowToast={showToast}
              />
            </ErrorBoundary>
          </div>
        )}

        {(activeTab === 'notifications' || mountedTabs.includes('notifications')) && (
          <div className={activeTab === 'notifications' ? 'block min-h-full' : 'hidden'}>
            <ErrorBoundary key={`notifications:${activePortal}`}>
              <NotificationsModule
                activePortal={activePortal}
                jobs={jobs}
                marketOrders={marketOrders}
                callouts={callouts}
                wallet={wallet}
                onReadChanged={() => setReadVersion((v) => v + 1)}
                onMarketOrdersChanged={setMarketOrders}
                onCalloutsChanged={setCallouts}
                accountMarketName={account?.marketName}
                accountMarketAddress={account?.marketAddress}
                contactPhone={contactPhone}
                onShowToast={showToast}
                onNavigateTarget={(target: NotificationTarget) => {
                  if (target.tab === 'market_chat') {
                    setActiveMarketChatOrderId(target.orderId);
                  } else if (target.tab === 'map') {
                    navigateToTab('map');
                  } else if (target.tab === 'operations') {
                    navigateToTab('operations');
                  } else if (target.tab === 'menu') {
                    setMenuSubView(target.subView);
                    if (activeTab !== 'menu') {
                      navigateToTab('menu');
                    }
                  } else if (target.tab === 'profile') {
                    setAccountSubView(target.subView);
                    if (activeTab !== 'profile') {
                      navigateToTab('profile');
                    }
                  }
                }}
              />
            </ErrorBoundary>
          </div>
        )}

        {(activeTab === 'messages' || mountedTabs.includes('messages')) && (
          <div className={activeTab === 'messages' ? 'block min-h-full' : 'hidden'}>
            <ErrorBoundary key={`messages:${activePortal}`}>
              <MessagesHubView
                activePortal={activePortal}
                userUid={account.uid}
                userName={account.displayName}
                jobs={jobs}
                marketOrders={marketOrders}
                onShowToast={showToast}
              />
            </ErrorBoundary>
          </div>
        )}

        {(activeTab === 'menu' || mountedTabs.includes('menu')) && (
          <div className={activeTab === 'menu' ? (isWebShell ? 'block min-h-full lg:max-w-6xl lg:mx-auto lg:px-2' : 'block min-h-full') : 'hidden'}>
            <ErrorBoundary key={`menu:${activePortal}:${menuSubView}`}>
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
                    photoDataUrls: draft.photoDataUrls,
                    employerId: account.uid,
                    employerName: account.displayName,
                    countryCode: country.code,
                  });
                  setJobs(loadJobs());
                  showToast(`#${created.jobNumber} elan xəritədə paylaşıldı`);
                }}
                onUpdateJob={(jobId, draft, coords) => {
                  const nextJobs = updateJobListing(jobId, account.uid, {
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
                    photoDataUrls: draft.photoDataUrls,
                  });
                  setJobs(nextJobs);
                  showToast('Elan uğurla yeniləndi');
                }}
                onCancelJob={(jobId) => {
                  setJobs(cancelJobListing(jobId, account.uid));
                  showToast('Elan avtomatik bağlandı və sistemdən silindi.');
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
                unreadChatCount={unreadChatCount}
                onOpenMessages={() => navigateToTab('messages')}
                onRateWorker={(jobId, stars, comment, workerId) => {
                  setJobs(rateCompletedJobWorker(jobId, account.uid, stars, comment, workerId));
                  showToast(`Ustaya ${stars}/5 ulduz və rəy yadda saxlanıldı!`);
                }}
                onFocusJobOnMap={(jobId) => {
                  setMapFocusedJobId(jobId);
                  navigateToTab('map');
                }}
                onMarkWorkerArrived={(jobId) => {
                  setJobs(markWorkerArrivedAtJob(jobId, account.uid));
                  showToast(`${t('worker.arrivedBtn')} · ${t('emp.workerArrivedFlashingBtn')}`);
                }}
                onVerifyJobPin={(jobId, pin) => verifyJobHandoverPin(jobId, pin, account.uid)}
                onCompleteJobWithPin={(jobId, pin) => {
                  const res = completeJobWithPin(jobId, pin, account.uid);
                  if (res.ok) {
                    setJobs(res.jobs);
                    showToast('Təhvil PIN-i təsdiqləndi! Ödəniş hesabınıza işləndi.');
                    return true;
                  }
                  return false;
                }}
                onProceedToMap={() => navigateToTab('map')}
                onOpenOperations={({ focusOrderId } = {}) => {
                  if (focusOrderId) setFocusedMarketOrderId(focusOrderId);
                  navigateToTab('operations');
                }}
                onShowToast={showToast}
              />
            </ErrorBoundary>
          </div>
        )}

        {(activeTab === 'profile' || mountedTabs.includes('profile')) && (
          <div className={activeTab === 'profile' ? (isWebShell ? 'block min-h-full lg:max-w-5xl lg:mx-auto lg:px-2' : 'block min-h-full') : 'hidden'}>
            <ErrorBoundary key={`profile:${activePortal}`}>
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
                  setMenuSubView(portal === 'market' ? 'markets' : 'hub');
                  showToast(t('portal.switchedToast'));
                }}
                onReturnToAdminPanel={isManagementAccount ? () => setPreviewUserView(false) : undefined}
                onShowToast={showToast}
              />
            </ErrorBoundary>
          </div>
        )}
      </main>

      {!isWebShell && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={navigateToTab}
          menuBadgeCount={menuBadgeCount}
          operationsBadgeCount={operationsBadgeCount}
        />
      )}
      </div>

      {/* Item #8: Automatic category-specific profile onboarding right after registration */}
      {account.categoryOnboardingCompleted === false && !pickingMarketFromOnboarding && (
        <CategoryOnboardingModal
          account={account}
          activePortal={activePortal}
          contactPhone={contactPhone}
          email={email}
          pickedMarketCoords={onboardingPickedMarketCoords}
          pickedMarketAddress={onboardingPickedMarketAddress}
          onPickMarketLocationOnMap={() => {
            setPickingMarketFromOnboarding(true);
            navigateToTab('map');
          }}
          onSave={(payload) =>
            updateProfileInfo({
              ...payload,
              ...(activePortal === 'market'
                ? { marketCoords: payload.marketCoords ?? onboardingPickedMarketCoords ?? defaultPosition }
                : {}),
            })
          }
          onComplete={() => {
            setOnboardingPickedMarketCoords(null);
            setOnboardingPickedMarketAddress(null);
            showToast('Kateqoriya və şəxsi məlumatlarınız yadda saxlanıldı!');
          }}
        />
      )}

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

      {activeMarketChatOrder && (
        <MarketOrderChatModal
          order={activeMarketChatOrder}
          senderRole={activePortal === 'market' ? 'market' : 'worker'}
          onOrdersUpdated={setMarketOrders}
          onClose={() => setActiveMarketChatOrderId(null)}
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

  return (
    <>
      {workspaceScreen}
      {designOverlayNode}
    </>
  );
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  const [simulatorMode, setSimulatorMode] = useState<boolean>(() => isSimulatorQueryEnabled());
  const { isMobileLayout, isNativeShell } = useViewportMode();

  useEffect(() => {
    const isTest = typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';
    if (!isTest && typeof window !== 'undefined') {
      try {
        const purgeFlag = 'worklife_v11_demo_purge_v3';
        if (!window.localStorage.getItem(purgeFlag)) {
          window.localStorage.removeItem('worklife_wallet_v1');
          window.localStorage.removeItem('worklife_active_courier_qr_v1');
          window.localStorage.removeItem('worklife_read_notif_ids_v1');
          window.localStorage.removeItem('worklife_personal_messages_v4');
          for (const arrayKey of [
            'worklife_jobs_v3',
            'worklife_persistent_inprogress_jobs_v1',
            'worklife_persistent_completed_jobs_v1',
            'worklife_market_orders_v1',
            'worklife_courier_callouts_v1',
            'worklife_market_promos_v1',
          ]) {
            const raw = window.localStorage.getItem(arrayKey);
            if (raw) {
              window.localStorage.setItem(arrayKey, sanitizeLegacyDemoArrayJson(raw));
            }
          }
          const cachedGmail = window.localStorage.getItem('worklife_device_gmail_profile_v1') || '';
          if (
            cachedGmail.includes('worklife.user@gmail.com') ||
            cachedGmail.includes('gmail.account@gmail.com')
          ) {
            window.localStorage.removeItem('worklife_device_gmail_profile_v1');
          }
          window.localStorage.setItem(purgeFlag, '1');
        }
      } catch {
        // Ignore storage unavailable
      }
    }
    return installGlobalButtonClickSound();
  }, []);

  if (!isMobileLayout && !isNativeShell && !simulatorMode) {
    return (
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider instanceId="web_desktop" defaultPresetPortal="employer" allowMultiPortalDemo>
            <WorkLifeWorkspace
              persistenceScope="web_desktop"
              initialTab="home"
              defaultPosition={EMPLOYER_COORDS}
              peerPosition={WORKER_COORDS}
              peerLabel="Canlı Xəritə"
              onOpenSimulator={() => setSimulatorMode(true)}
            />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <I18nProvider>
        {!splashDone && (isMobileLayout || isNativeShell) && (
          <SplashScreen onComplete={() => setSplashDone(true)} />
        )}
        {simulatorMode && !isNativeShell && !isMobileLayout && (
          <button
            type="button"
            data-testid="exit-simulator-mode-btn"
            onClick={() => setSimulatorMode(false)}
            className="fixed bottom-3 left-3 z-[999] px-3.5 h-9 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-extrabold cursor-pointer transition-colors"
          >
            ← Kompüter Veb Rejiminə Qayıt
          </button>
        )}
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
            <AuthProvider instanceId="native_android" defaultPresetPortal="employer">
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
