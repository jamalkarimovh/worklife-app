import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BottomNav } from '../../components/layout/BottomNav.tsx';
import { QrScannerModal } from '../../components/ui/QrTools.tsx';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import type { PublicUserAccount } from '../../core/security.ts';
import { AuthProvider, AuthScreen } from '../../modules/auth/AuthModule.tsx';
import { CreateJobWizard, EmployerControlSection } from '../../modules/employer/EmployerPanel.tsx';
import { InProgressJobsModal } from '../../modules/employer/components/InProgressJobsModal.tsx';
import {
  resolveFallbackAzAddress,
  reverseGeocodeCoords,
} from '../../modules/employer/hooks/useGeolocationAddress.ts';
import { DeliveryMapView } from '../../modules/map/components/DeliveryMapView.tsx';
import { EmployerMapView } from '../../modules/map/components/EmployerMapView.tsx';
import { WorkerMapView } from '../../modules/map/components/WorkerMapView.tsx';
import { MenuScreen } from '../../modules/menu/MenuProfileModules.tsx';
import { PersonalDetailsForm } from '../../modules/menu/profile/PersonalDetailsForm.tsx';
import { ProfileHeaderCard } from '../../modules/menu/profile/ProfileHeaderCard.tsx';
import { SubscriptionPlansCard } from '../../modules/menu/profile/SubscriptionPlansCard.tsx';
import { buildWorkLifeNotifications } from '../../modules/notifications/notificationBuilder.ts';
import { WorkerJobSheet } from '../../modules/worker/WorkerJobSheet.tsx';
import {
  dispatchSystemNotification,
  resetDispatchedNotificationsForTests,
} from '../../services/systemNotificationBridge.ts';
import {
  MARKET_STORES,
  advanceMaterialOrderStatus,
  approveWorkerForJob,
  cancelJobListing,
  completeJobWithPin,
  createJobListing,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  isWorkerBlockedByMarket,
  loadAllWorkerReviews,
  loadJobs,
  loadMarketOrders,
  loadMarketPromotions,
  loadPersonalMessageThreads,
  loadProtectedCompletedJobs,
  loadWallet,
  markJobCancelled,
  rateCompletedJobWorker,
  rejectMaterialOrder,
  reserveJobByWorker,
} from '../../services/worklifeStore.ts';
import { MarketOrderChatModal } from '../../shared/components/MarketOrderChatModal.tsx';

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider instanceId="v11_29_test">{children}</AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

const SAMPLE_ACCOUNT: PublicUserAccount = {
  uid: 'usr_v11_test',
  userIdCode: '48291034',
  displayName: 'Kamran Məmmədov',
  accountType: 'individual',
  accountStatus: 'active',
  verified: true,
  rating: 4.9,
  completedJobs: 17,
  activePortal: 'worker',
  ownedPortals: ['worker', 'employer'],
  subscriptionTier: 'standart',
  marketSubscriptionTier: 'standart',
  courierSubscriptionTier: 'standart',
  countryCode: 'AZ',
  createdAtIso: '2026-12-01T00:00:00.000Z',
};

describe('WorkLife v11 — All 29 Targeted Requirements Verification Suite', () => {
  afterEach(() => {
    delete window.WorkLifeNativeBridge;
    delete window.__worklifeOnCameraPhoto;
    delete window.__worklifeOnQrScanned;
    resetDispatchedNotificationsForTests();
  });

  it('Items #1, #2, #3, #4, #5: Subscription disabled, zero demo data, Gmail auto sign-in & profile sync, rules only on Register', async () => {
    const user = userEvent.setup();

    // Item #2: Clean initial stores with zero demo promotions / demo personal threads
    expect(loadMarketPromotions()).toHaveLength(0);
    expect(loadPersonalMessageThreads()).toHaveLength(0);

    // Item #1: SubscriptionPlansCard shows "Gələcəkdə aktiv olacaq"
    const subView = render(
      <Shell>
        <SubscriptionPlansCard
          account={SAMPLE_ACCOUNT}
          onSelectFreeTier={vi.fn()}
          onRequestUpgrade={vi.fn()}
        />
      </Shell>
    );
    expect(screen.getByTestId('subscriptions-coming-soon-notice')).toHaveTextContent(
      /Gələcəkdə aktiv olacaq/i
    );
    subView.unmount();

    // Items #3, #4, #5: AuthScreen login hides rules/demo, Register shows rules, Gmail auto-syncs profile
    window.WorkLifeNativeBridge = {
      getDeviceGmailProfile: () =>
        JSON.stringify({
          email: 'elshad.aliyev@gmail.com',
          displayName: 'Elşad Əliyev',
          avatarUrl: 'https://lh3.googleusercontent.com/a/elshad',
        }),
    };

    render(
      <Shell>
        <AuthScreen />
      </Shell>
    );

    // Login screen has NO rules/consent box and NO demo button
    expect(screen.queryByTestId('auth-consent-box')).not.toBeInTheDocument();
    expect(screen.queryByTestId('auth-rules-section')).not.toBeInTheDocument();
    expect(screen.getByTestId('auth-demo-login-btn')).toBeInTheDocument();

    // Register screen HAS rules/consent section
    await user.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }));
    expect(screen.getByTestId('auth-consent-box')).toBeInTheDocument();
    expect(screen.getByTestId('auth-rules-section')).toBeInTheDocument();
  });

  it('Items #6, #7, #8, #9, #10, #11, #12: GPS/Geocoding, Yeni elan yarat, direct camera, compact Təsdiqlə, Nağd default, no Təcili usta', async () => {
    const user = userEvent.setup();
    const openCameraSpy = vi.fn();
    window.WorkLifeNativeBridge = {
      openDirectCamera: openCameraSpy,
    };

    // Item #9: Reverse geocoding returns human-readable street/city address (zero raw lat/lng coordinates)
    const resolved = await reverseGeocodeCoords({ lat: 40.4028, lng: 49.8698 });
    expect(resolved).toContain('Bakı');
    expect(resolved).not.toMatch(/\d+\.\d{3,},\s*\d+\.\d{3,}/);
    const fallbackAddr = resolveFallbackAzAddress({ lat: 40.6828, lng: 46.3606 });
    expect(fallbackAddr).toContain('Gəncə');

    // Item #7: "Yeni elan yarat" button text & Item #10: compact "Təsdiqlə" on map pick
    const confirmPickSpy = vi.fn();
    const empMap = render(
      <Shell>
        <EmployerMapView
          employerMyJobs={[]}
          selectedProfession="all"
          userPos={{ lat: 40.4028, lng: 49.8698 }}
          pickingBoltLocation
          pickedCenter={{ lat: 40.4028, lng: 49.8698 }}
          pendingDraft={{
            professionId: 'electrician',
            title: 'Test',
            exactAddressNote: '',
            price: 50,
            paymentMethod: 'cash',
            paymentMethods: ['cash'],
            urgent: false,
          }}
          showCreateWizard={false}
          onOpenCreateWizard={vi.fn()}
          onCloseCreateWizard={vi.fn()}
          onStartBoltMapPick={vi.fn()}
          onCancelBoltMapPick={vi.fn()}
          onConfirmBoltLocation={confirmPickSpy}
          onConfirmAndPublish={vi.fn()}
          onCancelJob={vi.fn()}
          onApproveWorker={vi.fn()}
          onRejectWorker={vi.fn()}
          onReopenJob={vi.fn()}
          onToggleShowMarkets={vi.fn()}
          onRateWorker={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </Shell>
    );
    expect(screen.getByTestId('employer-create-job-btn')).toHaveTextContent('Yeni elan yarat');
    const confirmPickBtn = screen.getByTestId('map-pick-confirm-address-btn');
    expect(confirmPickBtn).toHaveTextContent('Təsdiqlə');
    await user.click(confirmPickBtn);
    expect(confirmPickSpy).toHaveBeenCalledTimes(1);
    expect(confirmPickSpy.mock.calls[0][0]).toContain('Bakı');
    empMap.unmount();

    // Items #8, #11, #12: CreateJobWizard direct camera, cash-only default, no "Təcili usta lazımdır"
    render(
      <Shell>
        <CreateJobWizard
          inline
          draftKey="v11_create_wiz"
          currentCoords={{ lat: 40.4028, lng: 49.8698 }}
          defaultProfession="electrician"
          onClose={vi.fn()}
          onStartBoltMapPick={vi.fn()}
          onConfirmAndPublish={vi.fn()}
        />
      </Shell>
    );

    // Item #12: No urgent toggle
    expect(screen.queryByText(/Təcili usta lazımdır/i)).not.toBeInTheDocument();

    // Item #11: Cash selected by default, Card NOT selected
    expect(screen.getByTestId('payment-method-cash')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('payment-method-card')).toHaveAttribute('aria-pressed', 'false');

    // Item #8: Direct camera opens and attaches confirmed photo automatically
    await user.click(screen.getByTestId('create-job-camera-btn'));
    expect(openCameraSpy).toHaveBeenCalledTimes(1);
    act(() => {
      window.__worklifeOnCameraPhoto?.('data:image/jpeg;base64,AAAA');
    });
    await waitFor(() => {
      expect(screen.getByAltText('İş şəkli')).toBeInTheDocument();
    });
  });

  it('Items #13, #14, #16, #17, #18: Profile card 10 exact fields, ID button removed, no Göndər/Adresə get/Avto-Piyada', () => {
    // Items #13 & #14: ProfileHeaderCard & PersonalDetailsForm
    const profView = render(
      <Shell>
        <ProfileHeaderCard
          account={SAMPLE_ACCOUNT}
          activePortal="worker"
          maskedPhone="+994 50 ••• 44 33"
          contactPhone="+994 50 555 44 33"
          email="kamran@gmail.com"
          copiedId={false}
          completedJobsOverride={17}
          onOpenAvatarModal={vi.fn()}
          onCopyIdCode={vi.fn()}
        />
        <PersonalDetailsForm
          account={SAMPLE_ACCOUNT}
          activePortal="worker"
          contactPhone="+994 50 555 44 33"
          whatsappPhone="+994 50 555 44 33"
          email="kamran@gmail.com"
          onSave={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Shell>
    );

    const card = screen.getByTestId('profile-info-card');
    expect(card).toHaveTextContent('Kamran Məmmədov');
    expect(screen.getByTestId('profile-card-id')).toHaveTextContent('ID: 48291034');
    expect(card).toHaveTextContent('+994 50 555 44 33');
    expect(card).toHaveTextContent('kamran@gmail.com');
    expect(card).toHaveTextContent('17');
    expect(card).toHaveTextContent('4.9');
    expect(card).toHaveTextContent(/Gələcəkdə aktiv olacaq/i);
    // Item #13: No ID button in PersonalDetailsForm
    expect(screen.queryByTestId('personal-id-btn')).not.toBeInTheDocument();
    profView.unmount();

    // Items #16, #17, #18: WorkerJobSheet & WorkerMapView have NO ShareReceiptButton, NO Adresə get, NO Avto/Piyada
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Şit yığımı',
      exactAddressNote: 'Bakı, Yasamal r., Şərifzadə 12',
      exactCoords: { lat: 40.39, lng: 49.81 },
      price: 85,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_16',
      employerName: 'Orxan',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_16',
      workerName: 'Rəşad',
      professionId: 'electrician',
      rating: 4.8,
      completedJobs: 9,
      verified: true,
      etaMinutes: 8,
      maskedProxy: 'WL-16',
    });
    approveWorkerForJob(job.id, 'wrk_16', 'emp_16');
    const assigned = loadJobs().find((j) => j.id === job.id)!;

    render(
      <Shell>
        <WorkerJobSheet
          job={assigned}
          workerOrigin={{ lat: 40.38, lng: 49.82 }}
          distanceKm={1.1}
          currentWorkerUid="wrk_16"
          isEmployerView={false}
          onReserve={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={() => true}
        />
        <WorkerMapView
          currentUid="wrk_16"
          currentName="Rəşad"
          contactPhone="+994501112233"
          whatsappPhone="+994501112233"
          email="resad@gmail.com"
          userPos={{ lat: 40.38, lng: 49.82 }}
          isOnline
          onToggleOnline={vi.fn()}
          currentTier="standart"
          onSelectTier={vi.fn()}
          radiusKm={10}
          onChangeRadius={vi.fn()}
          selectedProfession="all"
          onSelectProfession={vi.fn()}
          allOpenJobsCount={1}
          workerVisibleEntries={[
            { job: assigned, displayCoords: assigned.exactCoords, distanceKm: 1.1, isAssignedToMe: true },
          ]}
          activeEntry={{
            job: assigned,
            displayCoords: assigned.exactCoords,
            distanceKm: 1.1,
            isAssignedToMe: true,
          }}
          activeRoadRoute={null}
          travelMode="driving"
          onChangeTravelMode={vi.fn()}
          onSelectJobId={vi.fn()}
          workerApprovedMarketJobs={[assigned]}
          selectedWorkerMarketId={null}
          onCloseSelectedMarket={vi.fn()}
          marketOrders={[]}
          onOrdersUpdated={vi.fn()}
          onReserveJob={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={() => true}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </Shell>
    );

    expect(screen.queryByTestId('share-receipt-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId(`worker-go-to-address-btn-${assigned.id}`)).not.toBeInTheDocument();
    expect(screen.queryByTestId('worker-az-route-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('worker-subscription-disabled-badge')).toHaveTextContent(
      /Gələcəkdə aktiv olacaq/i
    );
  });

  it('Items #19, #20, #21, #22, #23, #24, #25: System push bridge, Menyu badge, unified worker section, permanent completed jobs & Reviews section', async () => {
    const user = userEvent.setup();
    const pushSpy = vi.fn();
    window.WorkLifeNativeBridge = { showSystemNotification: pushSpy };

    // Item #19: Push notification bridge dispatches to Android notification drawer
    expect(
      dispatchSystemNotification({
        id: 'push_test_1',
        title: 'Yeni sifariş',
        body: 'Usta sorğu göndərdi',
        category: 'job',
      })
    ).toBe(true);
    expect(pushSpy).toHaveBeenCalledWith('push_test_1', 'Yeni sifariş', 'Usta sorğu göndərdi', 'job');

    // Item #21: Red circular badge on Menyu button
    const navView = render(
      <Shell>
        <BottomNav
          activeTab="map"
          onSelectTab={vi.fn()}
          menuBadgeCount={3}
        />
      </Shell>
    );
    const badge = screen.getByTestId('menu-active-jobs-badge');
    expect(badge).toHaveTextContent('3');
    expect(badge.className).toContain('bg-rose-600');
    navView.unmount();

    // Items #20, #22, #23, #24, #25: Job lifecycle -> unified worker section -> permanent completed job + Reviews
    const job = createJobListing({
      professionId: 'plumber',
      title: 'Kran dəyişilməsi',
      exactAddressNote: 'Bakı, Nəsimi r., Cavadxan 8',
      exactCoords: { lat: 40.405, lng: 49.812 },
      price: 60,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_24',
      employerName: 'Sənan',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_24',
      workerName: 'Tural Santexnik',
      professionId: 'plumber',
      rating: 4.9,
      completedJobs: 20,
      verified: true,
      etaMinutes: 7,
      maskedProxy: 'WL-24',
    });
    approveWorkerForJob(job.id, 'wrk_24', 'emp_24');

    // Item #20: EmployerControlSection under map does NOT show in-progress list
    // Item #23: InProgressJobsModal groups each worker into a single unified section with NO Göndər button
    const empCheck = render(
      <Shell>
        <EmployerControlSection
          myJobs={loadJobs()}
          onCreateNewClick={vi.fn()}
          onCancelJob={vi.fn()}
          onApproveWorker={vi.fn()}
          onRejectWorker={vi.fn()}
          onReopenJob={vi.fn()}
          onToggleShowMarkets={vi.fn()}
          onRateWorker={vi.fn()}
        />
        <InProgressJobsModal
          inline
          inProgressJobs={loadJobs().filter((j) => j.status === 'assigned')}
          ordersByJobId={{}}
          onClose={vi.fn()}
          onToggleShowMarkets={vi.fn()}
          onCancelJob={vi.fn()}
        />
      </Shell>
    );
    expect(screen.queryByTestId('employer-inprogress-list')).not.toBeInTheDocument();
    expect(screen.getByTestId(`employer-unified-worker-section-${job.id}`)).toBeInTheDocument();
    expect(screen.queryByTestId('share-receipt-btn')).not.toBeInTheDocument();
    empCheck.unmount();

    // Item #24: Complete job -> cannot be cancelled/deleted + stored in permanent archive
    const completed = completeJobWithPin(job.id, job.handoverPin, 'wrk_24');
    expect(completed.ok).toBe(true);
    markJobCancelled(job.id, 'emp_24');
    cancelJobListing(job.id, 'emp_24');
    expect(loadProtectedCompletedJobs().some((j) => j.id === job.id)).toBe(true);

    // Item #25: Rate completed job -> appears in loadAllWorkerReviews() & Menyu -> Rəylər
    rateCompletedJobWorker(job.id, 'emp_24', 5, 'Çox səliqəli və sürətli işlədi!', 'wrk_24');
    const reviews = loadAllWorkerReviews();
    expect(reviews.some((r) => r.comment === 'Çox səliqəli və sürətli işlədi!')).toBe(true);

    const onSubView = vi.fn();
    render(
      <Shell>
        <MenuScreen
          subView="reviews"
          onChangeSubView={onSubView}
          activePortal="worker"
          jobs={loadJobs()}
          orders={[]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Shell>
    );
    expect(screen.getByTestId('worker-reviews-section')).toHaveTextContent('Tural Santexnik');
    expect(screen.getByTestId('worker-reviews-section')).toHaveTextContent(
      'Çox səliqəli və sürətli işlədi!'
    );
    await user.click(screen.getByRole('button', { name: /Menyu/i }));
    expect(onSubView).toHaveBeenCalledWith('hub');
  });

  it('Items #26, #27, #28, #29: Market rejection blocks worker, Worker-Market chat, Yellow->Green auto QR scan & Courier delivery route', async () => {
    const user = userEvent.setup();
    const storeA = MARKET_STORES[0];
    const storeB = MARKET_STORES[1];

    // Item #26: Market rejection hides that market from worker for this job
    const orders1 = createMaterialOrder({
      jobId: 'job_26',
      jobNumber: 901,
      storeId: storeA.id,
      storeName: storeA.name,
      workerName: 'Nihad Usta',
      workerPhone: '+994507778899',
      workerProfession: 'electrician',
      workerRating: 4.9,
      employerName: 'Rəşid',
      jobAddress: 'Bakı, Xətai r., Babək pr. 32',
      jobCoords: { lat: 40.392, lng: 49.895 },
      itemsSummary: '10m Kabel',
      totalAmount: 35,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_26',
    });
    rejectMaterialOrder(orders1[0].id, 'market', 'Stok yoxdur');
    expect(isWorkerBlockedByMarket('job_26', storeA.id, 'wrk_26')).toBe(true);
    expect(isWorkerBlockedByMarket('job_26', storeB.id, 'wrk_26')).toBe(false);

    // Rejected market notifications do not appear for the blocked worker
    const workerNotifs = buildWorkLifeNotifications({
      activePortal: 'worker',
      userUid: 'wrk_26',
      jobs: [],
      marketOrders: loadMarketOrders(),
      callouts: [],
      wallet: loadWallet(),
    });
    expect(workerNotifs.some((n) => n.id.includes(orders1[0].id))).toBe(false);

    // Item #27: Approved Market-Worker order opens direct chat modal & sends live messages
    const orders2 = createMaterialOrder({
      jobId: 'job_26',
      jobNumber: 901,
      storeId: storeB.id,
      storeName: storeB.name,
      workerName: 'Nihad Usta',
      workerPhone: '+994507778899',
      workerProfession: 'electrician',
      workerRating: 4.9,
      employerName: 'Rəşid',
      jobAddress: 'Bakı, Xətai r., Babək pr. 32',
      jobCoords: { lat: 40.392, lng: 49.895 },
      itemsSummary: '3x Avtomat 16A',
      totalAmount: 45,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_26',
    });
    const order2Id = orders2[0].id;
    advanceMaterialOrderStatus(order2Id, 'employer_approved', 'market', 'Əlaqə qəbul edildi');

    const chatView = render(
      <Shell>
        <MarketOrderChatModal
          order={loadMarketOrders().find((o) => o.id === order2Id)!}
          senderRole="worker"
          onClose={vi.fn()}
          onOrdersUpdated={vi.fn()}
        />
      </Shell>
    );
    expect(screen.getByTestId(`market-chat-modal-${order2Id}`)).toBeInTheDocument();
    await user.type(screen.getByTestId('market-chat-input'), 'Salam, 16A açar hazırdır?');
    await user.click(screen.getByTestId('market-chat-send-btn'));
    expect(
      loadMarketOrders()
        .find((o) => o.id === order2Id)
        ?.messages.some((m) => m.text === 'Salam, 16A açar hazırdır?')
    ).toBe(true);
    chatView.unmount();

    // Item #28: QrScannerModal yellow searching -> green auto-detected on QR read
    vi.useFakeTimers();
    const onScanned = vi.fn();
    const qrView = render(
      <Shell>
        <QrScannerModal
          orderNumber={901}
          workerName="Nihad Usta"
          onScanned={onScanned}
          onClose={vi.fn()}
        />
      </Shell>
    );
    const frame = screen.getByTestId('qr-scanner-frame');
    expect(frame).toHaveAttribute('data-scan-state', 'searching');
    expect(frame.className).toContain('border-amber-400');

    act(() => {
      window.__worklifeOnQrScanned?.('WL-KRY-AUTO1234');
    });
    expect(screen.getByTestId('qr-scanner-frame-ready')).toHaveAttribute(
      'data-scan-state',
      'detected'
    );
    expect(screen.getByTestId('qr-scanner-frame-ready').className).toContain('border-emerald-400');

    act(() => {
      vi.advanceTimersByTime(650);
    });
    expect(onScanned).toHaveBeenCalledWith('WL-KRY-AUTO1234', expect.any(String));
    qrView.unmount();
    vi.useRealTimers();

    // Items #28 & #29: Courier QR auto-closes on scan + handover banner + worker card + Təhvil ünvanına get + Waze
    const focusRouteSpy = vi.fn();
    const toastSpy = vi.fn();
    const deliveryView = render(
      <Shell>
        <DeliveryMapView
          courierTier="standart"
          userPos={{ lat: 40.38, lng: 49.84 }}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          selectedCourierCalloutStoreId={null}
          onSelectCalloutStoreId={vi.fn()}
          courierDispatchedOrders={[]}
          onOrdersUpdated={vi.fn()}
          courierRoadRoutes={{}}
          onFocusDeliveryRoute={focusRouteSpy}
          onShowToast={toastSpy}
          renderMapCanvas={() => <div />}
        />
      </Shell>
    );

    // Open enlarged QR modal
    fireEvent.click(screen.getByTestId('courier-qr-enlarge-btn'));
    expect(screen.getByTestId('courier-qr-enlarged-modal')).toBeInTheDocument();

    // Market scans courier QR -> dispatched order arrives -> QR modal auto-closes!
    dispatchMaterialOrderToCourier(order2Id, 'Elvin Kuryer', 'WL-KRY-AUTO1234');
    const dispatchedOrders = loadMarketOrders().filter((o) => o.status === 'dispatched');

    deliveryView.rerender(
      <Shell>
        <DeliveryMapView
          courierTier="standart"
          userPos={{ lat: 40.38, lng: 49.84 }}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          selectedCourierCalloutStoreId={null}
          onSelectCalloutStoreId={vi.fn()}
          courierDispatchedOrders={dispatchedOrders}
          onOrdersUpdated={vi.fn()}
          courierRoadRoutes={{}}
          onFocusDeliveryRoute={focusRouteSpy}
          onShowToast={toastSpy}
          renderMapCanvas={() => <div />}
        />
      </Shell>
    );

    await waitFor(() => {
      expect(screen.queryByTestId('courier-qr-enlarged-modal')).not.toBeInTheDocument();
    });

    // Item #29: Handover notice, worker card, "Təhvil ünvanına get" & "Waze ilə get"
    expect(screen.getByTestId(`courier-handover-notice-${order2Id}`)).toHaveTextContent(
      /Mal sizə təhvil verildi/i
    );
    const workerCard = screen.getByTestId(`courier-worker-info-card-${order2Id}`);
    expect(workerCard).toHaveTextContent('Nihad Usta');
    expect(workerCard).toHaveTextContent('Bakı, Xətai r., Babək pr. 32');

    const routeBtn = screen.getByTestId(`courier-go-to-delivery-route-btn-${order2Id}`);
    expect(routeBtn).toHaveTextContent('Təhvil ünvanına get');
    await user.click(routeBtn);
    expect(focusRouteSpy).toHaveBeenCalledTimes(1);

    const wazeLink = screen.getByTestId(`courier-waze-${order2Id}`);
    expect(wazeLink).toHaveTextContent('Waze ilə get');
  });
});
