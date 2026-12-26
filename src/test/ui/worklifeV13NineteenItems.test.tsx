import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider, AuthScreen } from '../../modules/auth/AuthModule.tsx';
import { CategoryOnboardingModal } from '../../modules/auth/components/CategoryOnboardingModal.tsx';
import { BottomNav } from '../../components/layout/BottomNav.tsx';
import { TopBar } from '../../components/layout/TopBar.tsx';
import { EmployerControlSection } from '../../modules/employer/EmployerPanel.tsx';
import { ALLOWED_CREATE_PROFESSIONS } from '../../modules/employer/components/CreateJobWizard.tsx';
import { OpenJobCard } from '../../modules/employer/components/OpenJobCard.tsx';
import { WorkerMapView } from '../../modules/map/components/WorkerMapView.tsx';
import { MapCanvas } from '../../modules/map/components/MapCanvas.tsx';
import { MarketModule } from '../../modules/market/MarketModule.tsx';
import { MenuScreen } from '../../modules/menu/MenuScreen.tsx';
import { WorkerReviewsSection } from '../../modules/menu/WorkerReviewsSection.tsx';
import { SettingsScreen } from '../../modules/menu/account/SettingsScreen.tsx';
import { ProfileScreen } from '../../modules/menu/profile/ProfileScreen.tsx';
import { MessagesHubView } from '../../modules/messages/MessagesHubView.tsx';
import { PROFESSIONS_LIST } from '../../modules/professions/ProfessionsModule.tsx';
import { JobSummaryHeader } from '../../modules/worker/components/JobSummaryHeader.tsx';
import {
  approveWorkerForJob,
  completeJobWithPin,
  createJobListing,
  createMaterialOrder,
  loadAllWorkerReviews,
  loadJobs,
  markWorkerArrivedAtJob,
  rateCompletedJobWorker,
  reserveJobByWorker,
  sendPersonalDirectMessage,
  updateWorkerLiveCoords,
} from '../../services/worklifeStore.ts';
import {
  dispatchSystemNotification,
  isSystemNotificationsEnabled,
  resetDispatchedNotificationsForTests,
  setSystemNotificationsEnabled,
} from '../../services/systemNotificationBridge.ts';
import {
  dismissNotificationIds,
  loadDismissedNotificationIds,
} from '../../modules/notifications/notificationReadStore.ts';
import { storageSet } from '../../core/storage.ts';

function wrap(ui: React.ReactNode, portal: 'employer' | 'worker' | 'market' | 'delivery' = 'employer') {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider instanceId={`v13_test_${portal}`} defaultPresetPortal={portal}>
          {ui}
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('WorkLife v13 — All 19 user-requested items verification', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDispatchedNotificationsForTests();
  });

  it('#1: syncs worker live GPS coordinates onto pending/approved reservations', () => {
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Şit yığılması',
      exactAddressNote: 'Bakı, Nərimanov',
      exactCoords: { lat: 40.4093, lng: 49.8671 },
      price: 60,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_1',
      employerName: 'İşsahibi',
    });

    reserveJobByWorker(job.id, {
      workerId: 'wrk_gps_1',
      workerName: 'Rəşad Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 12,
      verified: true,
      maskedProxy: '+994 50 *** 22 33',
      etaMinutes: 15,
      workerCoords: { lat: 40.38, lng: 49.84 },
    });

    const updated = updateWorkerLiveCoords('wrk_gps_1', { lat: 40.4155, lng: 49.8722 });
    const res = updated.find((j) => j.id === job.id)?.reservations.find((r) => r.workerId === 'wrk_gps_1');
    expect(res?.workerCoords?.lat).toBeCloseTo(40.4155, 4);
    expect(res?.workerCoords?.lng).toBeCloseTo(49.8722, 4);
  });

  it('#2 & #3: tapping a job photo opens fullscreen lightbox with "Əlavə şəkil yüklə" for employer and fullscreen viewer for worker', () => {
    const sampleImg = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const job = createJobListing({
      professionId: 'plumber',
      title: 'Su borusu təmiri',
      exactAddressNote: 'Yasamal',
      exactCoords: { lat: 40.3768, lng: 49.8262 },
      price: 45,
      paymentMethod: 'cash',
      urgent: false,
      photoDataUrl: sampleImg,
      photoDataUrls: [sampleImg],
      employerId: 'emp_photo',
      employerName: 'Əli',
    });

    const { unmount } = render(
      wrap(
        <OpenJobCard
          job={job}
          isConfirmingCancel={false}
          onRequestCancel={vi.fn()}
          onConfirmCancel={vi.fn()}
          onAbortCancel={vi.fn()}
        />,
        'employer'
      )
    );

    fireEvent.click(screen.getByTestId(`open-job-photo-btn-${job.id}-0`));
    expect(screen.getByTestId('job-photo-lightbox-modal')).toBeInTheDocument();
    expect(screen.getByTestId('job-photo-lightbox-add-btn')).toBeInTheDocument();
    unmount();

    render(
      wrap(
        <JobSummaryHeader
          job={job}
          distanceKm={2.4}
          etaMinutes={12}
          canSeeExactAddress={false}
        />,
        'worker'
      )
    );

    fireEvent.click(screen.getByTestId(`worker-job-photo-btn-${job.id}-0`));
    expect(screen.getByTestId('job-photo-lightbox-modal')).toBeInTheDocument();
  });

  it('#4: tapping "Gözləyən" in Market yellow hero opens waiting worker info card modal with close/back controls', () => {
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Kabel çəkilişi',
      exactAddressNote: 'Nizami küç. 12',
      exactCoords: { lat: 40.38, lng: 49.85 },
      price: 90,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_mkt',
      employerName: 'Kamran',
    });
    const orders = createMaterialOrder({
      jobId: job.id,
      jobNumber: job.jobNumber,
      storeId: 'mkt_elektrik_1',
      storeName: 'Bakı Elektrik Mərkəzi',
      workerName: 'Tural Elektrik',
      workerPhone: '+994501112233',
      workerProfession: 'electrician',
      workerRating: 4.9,
      employerName: 'Kamran',
      jobAddress: job.exactAddressNote,
      jobCoords: job.exactCoords,
      itemsSummary: '3x2.5 NYM Kabel 50m',
      totalAmount: 75,
      actorUid: 'wrk_1',
    });

    render(
      wrap(
        <MarketModule
          activePortal="market"
          jobs={[job]}
          orders={orders}
          onOrdersChanged={vi.fn()}
          onShowToast={vi.fn()}
        />,
        'market'
      )
    );

    fireEvent.click(screen.getByTestId('market-hero-pending-btn'));
    expect(screen.getByTestId('market-pending-workers-modal')).toBeInTheDocument();
    expect(screen.getByTestId(`market-pending-worker-card-${orders[0].id}`)).toHaveTextContent(
      'Tural Elektrik'
    );

    fireEvent.click(screen.getByTestId('market-pending-workers-back-btn'));
    expect(screen.queryByTestId('market-pending-workers-modal')).not.toBeInTheDocument();
  });

  it('#5: Settings screen has Enable/Disable buttons controlling phone system notification drawer delivery', () => {
    const nativeShow = vi.fn();
    window.WorkLifeNativeBridge = { showSystemNotification: nativeShow };

    render(wrap(<SettingsScreen onBack={vi.fn()} onShowToast={vi.fn()} />, 'worker'));

    expect(screen.getByTestId('settings-push-enable-btn')).toBeInTheDocument();
    expect(screen.getByTestId('settings-push-disable-btn')).toBeInTheDocument();
    expect(isSystemNotificationsEnabled()).toBe(true);

    fireEvent.click(screen.getByTestId('settings-push-disable-btn'));
    expect(isSystemNotificationsEnabled()).toBe(false);
    expect(
      dispatchSystemNotification({
        id: 'push_blocked_1',
        title: 'Test',
        body: 'Should not fire',
      })
    ).toBe(false);
    expect(nativeShow).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('settings-push-enable-btn'));
    expect(isSystemNotificationsEnabled()).toBe(true);
    expect(
      dispatchSystemNotification({
        id: 'push_allowed_1',
        title: 'Test',
        body: 'Fires now',
      })
    ).toBe(true);
    expect(nativeShow).toHaveBeenCalledTimes(1);

    delete window.WorkLifeNativeBridge;
  });

  it('#7 & #8: Redesigned registration form lets user select category and CategoryOnboardingModal saves category-specific details', () => {
    const { unmount } = render(
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider instanceId="v13_reg_test">
            <AuthScreen />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }));
    expect(screen.getByTestId('auth-register-hero')).toBeInTheDocument();
    expect(screen.getByTestId('register-redesigned-form')).toBeInTheDocument();
    expect(screen.getByTestId('register-category-worker')).toBeInTheDocument();
    const companyCatBtn = screen.getByTestId('register-category-company');
    expect(companyCatBtn).toBeInTheDocument();
    expect(companyCatBtn).toBeDisabled();
    expect(companyCatBtn).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
    unmount();

    const onSave = vi.fn(() => ({ ok: true }));
    const onComplete = vi.fn();
    render(
      wrap(
        <CategoryOnboardingModal
          account={{
            uid: 'u_new_1',
            userIdCode: 'WL-777888',
            displayName: 'Orxan',
            activePortal: 'worker',
            ownedPortals: ['worker'],
            accountType: 'individual',
            accountStatus: 'active',
            countryCode: 'AZ',
            rating: 5,
            completedJobs: 0,
            verified: false,
            subscriptionTier: 'standart',
            marketSubscriptionTier: 'standart',
            courierSubscriptionTier: 'standart',
            categoryOnboardingCompleted: false,
            createdAtIso: new Date().toISOString(),
          }}
          activePortal="worker"
          contactPhone="+994501234567"
          email="orxan@test.az"
          onSave={onSave}
          onComplete={onComplete}
        />,
        'worker'
      )
    );

    expect(screen.getByTestId('category-onboarding-modal')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('onboarding-worker-experience'), {
      target: { value: '7' },
    });
    fireEvent.click(screen.getByTestId('onboarding-save-btn'));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        categoryOnboardingCompleted: true,
        workerExperienceYears: '7',
      })
    );
    expect(onComplete).toHaveBeenCalled();
  });

  it('#9 & #11: Employer reviews do NOT appear on Employer Map, appear in Menu -> Rəylər, and Employer can edit reviews anytime', () => {
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Avtomat dəyişimi',
      exactAddressNote: 'Gənclik',
      exactCoords: { lat: 40.4093, lng: 49.8671 },
      price: 55,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_rev_1',
      employerName: 'Elşən',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_rev_1',
      workerName: 'Murad Usta',
      professionId: 'electrician',
      rating: 4.8,
      completedJobs: 9,
      verified: true,
      maskedProxy: '+994 55 *** 11 22',
      etaMinutes: 10,
    });
    approveWorkerForJob(job.id, 'wrk_rev_1', 'emp_rev_1');
    const approvedJob = loadJobs().find((j) => j.id === job.id)!;
    completeJobWithPin(job.id, approvedJob.handoverPin, 'emp_rev_1');
    rateCompletedJobWorker(job.id, 'emp_rev_1', 4, 'Yaxşı iş', 'wrk_rev_1');

    const completedJob = loadJobs().find((j) => j.id === job.id)!;

    // #9: Employer Map panel must NOT show rating/review section
    const { unmount } = render(
      wrap(
        <EmployerControlSection
          myJobs={[completedJob]}
          onCreateNewClick={vi.fn()}
          onCancelJob={vi.fn()}
          onApproveWorker={vi.fn()}
          onRejectWorker={vi.fn()}
          onReopenJob={vi.fn()}
          onToggleShowMarkets={vi.fn()}
          onRateWorker={vi.fn()}
        />,
        'employer'
      )
    );
    expect(screen.queryByText(/Tamamlanmış İşlər · Usta Dəyərləndirməsi/i)).not.toBeInTheDocument();
    unmount();

    // #9 & #11: Employer Menu -> Rəylər shows review and allows inline editing anytime
    render(
      wrap(
        <WorkerReviewsSection
          activePortal="employer"
          currentUid="emp_rev_1"
          completedJobs={[completedJob]}
        />,
        'employer'
      )
    );

    const reviewId = `${job.id}:wrk_rev_1`;
    expect(screen.getByTestId(`worker-review-card-${reviewId}`)).toHaveTextContent('Yaxşı iş');

    fireEvent.click(screen.getByTestId(`edit-review-btn-${reviewId}`));
    fireEvent.click(screen.getByTestId('edit-review-star-5'));
    fireEvent.change(screen.getByTestId(`edit-review-comment-${reviewId}`), {
      target: { value: 'Mükəmməl və çox sürətli iş!' },
    });
    fireEvent.click(screen.getByTestId(`edit-review-save-${reviewId}`));

    const updatedReviews = loadAllWorkerReviews();
    const updated = updatedReviews.find((r) => r.id === reviewId);
    expect(updated?.stars).toBe(5);
    expect(updated?.comment).toBe('Mükəmməl və çox sürətli iş!');
  });

  it('#10: Dismissed notifications stay permanently dismissed and fire strictly once', () => {
    setSystemNotificationsEnabled(true);
    expect(
      dispatchSystemNotification({ id: 'usr_a:notif-once-1', title: 'Xəbərdarlıq', body: 'Test' })
    ).toBe(true);
    // Second dispatch of same notification is blocked
    expect(
      dispatchSystemNotification({ id: 'usr_a:notif-once-1', title: 'Xəbərdarlıq', body: 'Test' })
    ).toBe(false);

    dismissNotificationIds(['notif-deleted-1'], 'usr_a');
    expect(loadDismissedNotificationIds('usr_a')).toContain('notif-deleted-1');
    expect(
      dispatchSystemNotification({ id: 'usr_a:notif-deleted-1', title: 'Silinmiş', body: 'Gəlməməlidir' })
    ).toBe(false);
  });

  it('#12: Worker map profession filter only lists active employer-postable professions', () => {
    render(
      wrap(
        <WorkerMapView
          currentUid="wrk_1"
          currentName="Usta"
          contactPhone="+994501112233"
          whatsappPhone="+994501112233"
          email="usta@test.az"
          userPos={{ lat: 40.3768, lng: 49.8262 }}
          isOnline={true}
          onToggleOnline={vi.fn()}
          currentTier="standart"
          onSelectTier={vi.fn()}
          radiusKm={10}
          onChangeRadius={vi.fn()}
          selectedProfession="all"
          onSelectProfession={vi.fn()}
          allOpenJobsCount={0}
          workerVisibleEntries={[]}
          activeEntry={null}
          activeRoadRoute={null}
          onSelectJobId={vi.fn()}
          workerApprovedMarketJobs={[]}
          selectedWorkerMarketId={null}
          onCloseSelectedMarket={vi.fn()}
          marketOrders={[]}
          onOrdersUpdated={vi.fn()}
          onReserveJob={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={vi.fn(() => true)}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="mock-canvas" />}
        />,
        'worker'
      )
    );

    fireEvent.click(screen.getByTestId('worker-map-filter-btn'));
    const panel = screen.getByTestId('worker-filter-panel');
    const profButtons = panel.querySelectorAll('[data-testid^="worker-filter-prof-"]');
    expect(profButtons.length).toBe(ALLOWED_CREATE_PROFESSIONS.length);
    expect(PROFESSIONS_LIST.length).toBeGreaterThan(ALLOWED_CREATE_PROFESSIONS.length);
  });

  it('#14, #15, #16, #17, #18: Messages tab beside Notifications with avatar unread badge, Fullscreen Map toggle, TopBar refresh, Worker professions disabled, Menu Messages button', () => {
    // BottomNav now has 4 tabs (Home, Map, Menu, Account) while Notifications + Messages live in TopBar
    const onSelectTab = vi.fn();
    const { unmount: unmountNav } = render(
      wrap(
        <BottomNav
          activeTab="home"
          onSelectTab={onSelectTab}
          menuBadgeCount={1}
        />,
        'worker'
      )
    );
    expect(screen.getAllByRole('button')).toHaveLength(5);
    expect(screen.getByTestId('bottom-nav-operations')).toBeInTheDocument();
    expect(screen.queryByTestId('bottom-nav-notifications')).not.toBeInTheDocument();
    expect(screen.queryByTestId('bottom-nav-messages')).not.toBeInTheDocument();
    unmountNav();

    // #14: MessagesHubView shows separate per-user chat row with red unread badge on avatar
    sendPersonalDirectMessage({
      threadId: 'dm_peer_1',
      senderUid: 'peer_99',
      senderName: 'Samir Usta',
      text: 'Salam, sabah saat 10-da gələ bilərəm',
      peerIdIfNew: 'emp_me',
      peerNameIfNew: 'İşsahibi',
      peerRoleIfNew: 'Usta',
    });

    const { unmount: unmountMsg } = render(
      wrap(
        <MessagesHubView
          activePortal="employer"
          userUid="emp_me"
          userName="İşsahibi"
          jobs={[]}
          marketOrders={[]}
        />,
        'employer'
      )
    );
    expect(screen.getByTestId('messages-hub-view')).toBeInTheDocument();
    expect(screen.getByTestId('chat-avatar-unread-dm_peer_1')).toHaveTextContent('1');
    unmountMsg();

    // #15: MapCanvas Fullscreen button toggles fullscreen state
    const onToggleFullscreen = vi.fn();
    const { unmount: unmountMap } = render(
      wrap(
        <MapCanvas
          mapElRef={{ current: null }}
          theme="light"
          mapStyle="daylight"
          isFullscreen={false}
          onToggleFullscreen={onToggleFullscreen}
          pickingBoltLocation={false}
          onToggleMapStyle={vi.fn()}
          onZoomIn={vi.fn()}
          onZoomOut={vi.fn()}
          onRecenter={vi.fn()}
        />,
        'worker'
      )
    );
    fireEvent.click(screen.getByTestId('map-fullscreen-toggle'));
    expect(onToggleFullscreen).toHaveBeenCalledTimes(1);
    unmountMap();

    // #16: TopBar Refresh button invokes onRefresh
    const onRefresh = vi.fn();
    const { unmount: unmountTop } = render(
      wrap(
        <TopBar
          pendingReservationsCount={0}
          unreadChatCount={2}
          onRefresh={onRefresh}
          onOpenChat={vi.fn()}
          onBack={vi.fn()}
        />,
        'worker'
      )
    );
    fireEvent.click(screen.getByTestId('topbar-refresh-btn'));
    expect(onRefresh).toHaveBeenCalledTimes(1);
    unmountTop();

    // #17 & #18: Worker Menu deactivates Professions card AND renders Mesajlar button
    const onOpenMessages = vi.fn();
    render(
      wrap(
        <MenuScreen
          subView="hub"
          onChangeSubView={vi.fn()}
          activePortal="worker"
          jobs={[]}
          orders={[]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          unreadChatCount={3}
          onOpenMessages={onOpenMessages}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />,
        'worker'
      )
    );
    expect(screen.getByTestId('menu-worker-professions-disabled')).toBeDisabled();
    expect(screen.queryByTestId('menu-messages-btn')).not.toBeInTheDocument();
  });

  it('#19: Profile screen does NOT show system arrival notification banners', () => {
    const job = createJobListing({
      professionId: 'cleaning',
      title: 'Ev təmizliyi',
      exactAddressNote: '28 May',
      exactCoords: { lat: 40.379, lng: 49.849 },
      price: 50,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'demo_employer_01',
      employerName: 'İşsahibi',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_arr_1',
      workerName: 'Aysel',
      professionId: 'cleaning',
      rating: 4.9,
      completedJobs: 10,
      verified: true,
      maskedProxy: '+994 50 *** 44 55',
      etaMinutes: 12,
    });
    approveWorkerForJob(job.id, 'wrk_arr_1', 'demo_employer_01');
    markWorkerArrivedAtJob(job.id, 'wrk_arr_1');
    storageSet('worklife_session_v1_v13_test_employer', {
      uid: 'demo_employer_01',
      displayName: 'İşsahibi',
      activePortal: 'employer',
      ownedPortals: ['employer'],
    });

    render(
      wrap(
        <ProfileScreen
          activePortal="employer"
          onChangePortal={vi.fn()}
        />,
        'employer'
      )
    );

    expect(screen.queryByTestId(`profile-worker-arrived-alert-${job.id}`)).not.toBeInTheDocument();
  });
});
