import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TopBar } from '../../components/layout/TopBar.tsx';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { EmployerAutoRatingModal } from '../../modules/employer/components/EmployerAutoRatingModal.tsx';
import { PendingReservationsSection } from '../../modules/employer/components/PendingReservationsSection.tsx';
import { DeliveryMapView } from '../../modules/map/components/DeliveryMapView.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { MenuScreen } from '../../modules/menu/MenuScreen.tsx';
import { ProfileScreen } from '../../modules/menu/profile/ProfileScreen.tsx';
import { buildWorkLifeNotifications } from '../../modules/notifications/notificationBuilder.ts';
import { WorkerJobSheet } from '../../modules/worker/WorkerJobSheet.tsx';
import {
  MARKET_STORES,
  approveWorkerForJob,
  completeJobWithPin,
  completeMaterialDelivery,
  confirmMaterialReceivedByWorker,
  createJobListing,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  getOrCreateCourierQrSession,
  getUnifiedChatThreads,
  loadJobs,
  loadMarketOrders,
  loadMarketPromotions,
  loadWallet,
  rateCompletedJobWorker,
  reserveJobByWorker,
  sendMaterialOrderMessage,
  sendUnifiedChatMessage,
  verifyJobHandoverPin,
  workerWithdrawFromJob,
} from '../../services/worklifeStore.ts';
import { UnifiedChatHubModal } from '../../shared/components/UnifiedChatHubModal.tsx';

function TestShell({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>{children}</AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('WorkLife 4-role workflow upgrades (Chat, Grouping, Withdraw, QR & Sequential Handover, 2-Stage PIN)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('fixes cross-role chat across Worker, Courier, Market & Employer + TopBar chat badge', async () => {
    const user = userEvent.setup();
    const firstStore = MARKET_STORES[0];
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Kabel çəkilişi',
      exactAddressNote: 'Yasamal r., İnşaatçılar pr. 14',
      exactCoords: { lat: 40.39, lng: 49.82 },
      price: 85,
      paymentMethod: 'card',
      urgent: true,
      employerId: 'emp_chat_1',
      employerName: 'Kamran İşəgötürən',
    });

    reserveJobByWorker(job.id, {
      workerId: 'wrk_chat_1',
      workerName: 'Rəşad Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 18,
      verified: true,
      etaMinutes: 12,
      maskedProxy: 'WL-WRK-CHAT',
    });
    approveWorkerForJob(job.id, 'wrk_chat_1', 'emp_chat_1');

    const ordersAfterCreate = createMaterialOrder({
      jobId: job.id,
      jobNumber: job.jobNumber,
      storeId: firstStore.id,
      storeName: firstStore.name,
      workerName: 'Rəşad Usta',
      workerPhone: '+994501112233',
      workerProfession: 'electrician',
      employerName: 'Kamran İşəgötürən',
      jobAddress: job.exactAddressNote,
      jobCoords: job.exactCoords,
      itemsSummary: '3x Schneider 25A',
      totalAmount: 42,
      deliveryMethod: 'delivery',
      paymentMethod: 'cash',
      workerConfirmed: true,
      actorUid: 'wrk_chat_1',
    });
    const order = ordersAfterCreate[0];

    // Step 1 QR dispatch so Courier receives the active order
    const qrSession = getOrCreateCourierQrSession();
    const qrDispatch = dispatchMaterialOrderToCourier(
      order.id,
      qrSession.courierName,
      qrSession.qrCode
    );
    expect(qrDispatch.ok).toBe(true);

    // Worker sends a message to Courier via unified chat store
    const workerOrderThread = getUnifiedChatThreads({
      activePortal: 'worker',
      userUid: 'wrk_chat_1',
      jobs: loadJobs(),
      marketOrders: loadMarketOrders(),
    }).find((th) => th.refId === order.id)!;

    expect(workerOrderThread).toBeDefined();
    sendUnifiedChatMessage({
      thread: workerOrderThread,
      senderId: 'wrk_chat_1',
      senderName: 'Rəşad Usta',
      senderRole: 'worker',
      text: 'Salam kuryer, blokun girişində zəng edin.',
    });

    const threadsForCourier = getUnifiedChatThreads({
      activePortal: 'delivery',
      userUid: 'courier_01',
      jobs: loadJobs(),
      marketOrders: loadMarketOrders(),
    });
    expect(threadsForCourier.length).toBeGreaterThan(0);
    expect(
      threadsForCourier.some((th) =>
        th.messages.some((m) => m.text.includes('Salam kuryer, blokun girişində zəng edin.'))
      )
    ).toBe(true);

    // Render TopBar + UnifiedChatHubModal + DeliveryMapView to verify bidirectional messaging
    const onOpenChat = vi.fn();
    const onOrdersUpdated = vi.fn();
    render(
      <TestShell>
        <TopBar
          pendingReservationsCount={0}
          unreadChatCount={2}
          onOpenChat={onOpenChat}
          onBack={vi.fn()}
        />
        <DeliveryMapView
          courierTier="standart"
          userPos={{ lat: 40.39, lng: 49.85 }}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          selectedCourierCalloutStoreId={null}
          onSelectCalloutStoreId={vi.fn()}
          courierDispatchedOrders={loadMarketOrders()}
          onOrdersUpdated={onOrdersUpdated}
          courierRoadRoutes={{}}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="mock-map" />}
        />
        <UnifiedChatHubModal
          activePortal="worker"
          userUid="wrk_chat_1"
          userName="Rəşad Usta"
          jobs={loadJobs()}
          marketOrders={loadMarketOrders()}
          onClose={vi.fn()}
        />
      </TestShell>
    );

    expect(screen.getByTestId('topbar-chat-btn')).toBeInTheDocument();
    expect(screen.getByTestId('topbar-chat-badge')).toHaveTextContent('2');
    await user.click(screen.getByTestId('topbar-chat-btn'));
    expect(onOpenChat).toHaveBeenCalledTimes(1);

    // Courier sees Worker's message inside DeliveryMapView!
    const courierMsgBox = screen.getByTestId(`courier-order-messages-${order.id}`);
    expect(courierMsgBox).toHaveTextContent('Salam kuryer, blokun girişində zəng edin.');

    // Courier replies -> persisted in MaterialOrder & visible in Worker's UnifiedChatHub
    await user.type(screen.getByTestId('courier-chat-input'), '5 dəqiqəyə blokun qarşısındayam.');
    await user.click(screen.getByTestId('courier-chat-send-btn'));

    expect(onOrdersUpdated).toHaveBeenCalled();
    const updatedOrder = loadMarketOrders().find((o) => o.id === order.id)!;
    expect(
      updatedOrder.messages.some(
        (m) => m.sender === 'delivery' && m.text === '5 dəqiqəyə blokun qarşısındayam.'
      )
    ).toBe(true);
  });

  it('displays first 3 reservations directly and collapses excess into expandable +N rezerv card', async () => {
    const user = userEvent.setup();
    const job = createJobListing({
      professionId: 'plumber',
      title: 'Kombi təmiri',
      exactAddressNote: 'Nərimanov r.',
      exactCoords: { lat: 40.409, lng: 49.867 },
      price: 60,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_grp',
      employerName: 'Leyla',
    });

    for (let i = 1; i <= 5; i += 1) {
      reserveJobByWorker(job.id, {
        workerId: `wrk_${i}`,
        workerName: `Usta ${i}`,
        professionId: 'plumber',
        rating: 4.8,
        completedJobs: 10 + i,
        verified: true,
        etaMinutes: 8 + i,
        maskedProxy: `WL-W-${i}`,
      });
    }

    const latestJob = loadJobs().find((j) => j.id === job.id)!;
    render(
      <TestShell>
        <PendingReservationsSection
          jobsWithPendingReservations={[latestJob]}
          onInspectWorker={vi.fn()}
          onApproveWorker={vi.fn()}
          onRejectWorker={vi.fn()}
        />
      </TestShell>
    );

    // First 3 directly visible
    expect(screen.getByTestId('reservation-row-wrk_1')).toBeInTheDocument();
    expect(screen.getByTestId('reservation-row-wrk_2')).toBeInTheDocument();
    expect(screen.getByTestId('reservation-row-wrk_3')).toBeInTheDocument();
    // 4 and 5 are collapsed until clicked
    expect(screen.queryByTestId('reservation-row-wrk_4')).not.toBeInTheDocument();
    expect(screen.getByTestId('overflow-reservations-card')).toHaveTextContent('+2 rezerv');

    await user.click(screen.getByTestId('overflow-reservations-card'));
    expect(screen.getByTestId('overflow-reservations-list')).toBeInTheDocument();
    expect(screen.getByTestId('reservation-row-wrk_4')).toBeInTheDocument();
    expect(screen.getByTestId('reservation-row-wrk_5')).toBeInTheDocument();
  });

  it('separates Bağla (close sheet only) from red İmtina (withdraws worker, reopens job, notifies employer)', async () => {
    const user = userEvent.setup();
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Şit yığılması',
      exactAddressNote: 'Xətai r.',
      exactCoords: { lat: 40.38, lng: 49.87 },
      price: 120,
      paymentMethod: 'card',
      urgent: false,
      employerId: 'emp_wd',
      employerName: 'Orxan',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_wd',
      workerName: 'Elnur Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 20,
      verified: true,
      etaMinutes: 10,
      maskedProxy: 'WL-WD',
    });
    approveWorkerForJob(job.id, 'wrk_wd', 'emp_wd');

    const onClose = vi.fn();
    const onWithdraw = vi.fn((jobId: string) => {
      workerWithdrawFromJob(jobId, 'wrk_wd', 'Elnur Usta');
    });

    const assignedJob = loadJobs().find((j) => j.id === job.id)!;
    render(
      <TestShell>
        <WorkerJobSheet
          job={assignedJob}
          workerOrigin={{ lat: 40.385, lng: 49.865 }}
          distanceKm={0.8}
          currentWorkerUid="wrk_wd"
          isEmployerView={false}
          onReserve={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={vi.fn()}
          onWithdrawJob={onWithdraw}
          onClose={onClose}
        />
      </TestShell>
    );

    // 1. Bağla only closes UI sheet, does NOT withdraw
    await user.click(screen.getByTestId('worker-close-sheet-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onWithdraw).not.toHaveBeenCalled();
    expect(loadJobs().find((j) => j.id === job.id)?.status).toBe('assigned');

    // 2. Red İmtina button requires confirm and withdraws job cleanly
    await user.click(screen.getByTestId('worker-withdraw-btn'));
    await user.click(screen.getByTestId('confirm-worker-withdraw-btn'));
    expect(onWithdraw).toHaveBeenCalledWith(job.id);

    const reopened = loadJobs().find((j) => j.id === job.id)!;
    expect(reopened.status).toBe('open');
    expect(reopened.selectedWorkerId).toBeNull();
    expect(reopened.lastWithdrawnWorkerName).toBe('Elnur Usta');

    const empNotifs = buildWorkLifeNotifications({
      jobs: loadJobs(),
      marketOrders: [],
      callouts: [],
      wallet: loadWallet(),
    });
    expect(
      empNotifs.some((n) => n.id.includes('notif-withdrawn-') && n.summary.includes('Elnur Usta'))
    ).toBe(true);
  });

  it('shows nearby markets in Menu, Market flashing alert, enlarged Courier QR, and 3-step sequential handover', async () => {
    const user = userEvent.setup();
    const firstStore = MARKET_STORES[0];
    const job = createJobListing({
      professionId: 'plumber',
      title: 'Su borusu dəyişimi',
      exactAddressNote: '28 May küç.',
      exactCoords: { lat: 40.379, lng: 49.848 },
      price: 75,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_m3',
      employerName: 'Səməd',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_m3',
      workerName: 'Murad Usta',
      professionId: 'plumber',
      rating: 4.7,
      completedJobs: 15,
      verified: true,
      etaMinutes: 9,
      maskedProxy: 'WL-M3',
    });
    approveWorkerForJob(job.id, 'wrk_m3', 'emp_m3');
    localStorage.setItem(
      'worklife_public_account_main_v3',
      JSON.stringify({
        uid: 'wrk_m3',
        displayName: 'Murad Usta',
        userIdCode: '11223344',
        primaryPortal: 'worker',
        ownedPortals: ['worker'],
        rating: 4.7,
        completedJobs: 15,
        subscriptionTier: 'standart',
        createdAtIso: new Date().toISOString(),
      })
    );

    // 1. Menu shows nearby markets with m/km distances + Əlaqə button
    const onOrdersChanged = vi.fn();
    const { rerender } = render(
      <TestShell>
        <MenuScreen
          subView="hub"
          onChangeSubView={vi.fn()}
          activePortal="worker"
          jobs={loadJobs()}
          orders={loadMarketOrders()}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={onOrdersChanged}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </TestShell>
    );

    const nearbyBox = screen.getByTestId('menu-nearby-markets');
    expect(nearbyBox).toBeInTheDocument();
    expect(nearbyBox.textContent).toMatch(/(\d+\s*m|\d+\.\d\s*km)/);

    await user.click(screen.getByTestId(`menu-market-contact-${firstStore.id}`));
    expect(onOrdersChanged).toHaveBeenCalled();

    const createdOrder = loadMarketOrders()[0];
    expect(createdOrder.status).toBe('requested');

    // 2. MarketMapView displays flashing alert banner and opens worker card on tap
    const onSelectWorkerOrder = vi.fn();
    rerender(
      <TestShell>
        <MarketMapView
          contactPhone="+994501111111"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId={firstStore.id}
          selectedMarketWorkerOrderId={createdOrder.id}
          onSelectWorkerOrder={onSelectWorkerOrder}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={loadJobs()}
          marketPromos={loadMarketPromotions()}
          onPromosUpdated={vi.fn()}
          marketOrders={loadMarketOrders()}
          onOrdersUpdated={vi.fn()}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </TestShell>
    );

    const flashAlert = screen.getByTestId('market-map-flashing-alert');
    expect(flashAlert.className).toContain('wl-alert-blink');
    await user.click(flashAlert);
    expect(onSelectWorkerOrder).toHaveBeenCalledWith(createdOrder.id);
    expect(screen.getByTestId('market-selected-worker-card')).toBeInTheDocument();

    // 3. Step 1 Market QR Scan -> Worker CANNOT click "Təhvil aldım" yet!
    const qrSession = getOrCreateCourierQrSession();
    const step1 = dispatchMaterialOrderToCourier(
      createdOrder.id,
      qrSession.courierName,
      qrSession.qrCode
    );
    expect(step1.ok).toBe(true);
    expect(loadMarketOrders()[0].status).toBe('dispatched');

    // Also Courier can tap QR to enlarge
    const assignedJob = loadJobs().find((j) => j.id === job.id)!;
    rerender(
      <TestShell>
        <DeliveryMapView
          courierTier="standart"
          userPos={{ lat: 40.39, lng: 49.85 }}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          selectedCourierCalloutStoreId={null}
          onSelectCalloutStoreId={vi.fn()}
          courierDispatchedOrders={loadMarketOrders()}
          onOrdersUpdated={onOrdersChanged}
          courierRoadRoutes={{}}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
        <WorkerJobSheet
          job={assignedJob}
          workerOrigin={{ lat: 40.38, lng: 49.85 }}
          distanceKm={0.5}
          currentWorkerUid="wrk_m3"
          isEmployerView={false}
          onReserve={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={vi.fn()}
        />
      </TestShell>
    );

    await user.click(screen.getByTestId('courier-qr-enlarge-btn'));
    expect(screen.getByTestId('courier-qr-enlarged-modal')).toHaveTextContent(qrSession.qrCode);

    // Before Step 2 (Courier handover), Worker confirm button MUST be disabled
    expect(screen.getByTestId(`worker-confirm-received-${createdOrder.id}`)).toBeDisabled();

    // Step 2: Courier clicks "Təhvil verdim" -> status becomes courier_delivered
    await user.click(screen.getByTestId('courier-handover-btn'));
    expect(loadMarketOrders()[0].status).toBe('courier_delivered');

    // Re-render Worker view -> NOW Worker confirm button is ENABLED!
    rerender(
      <TestShell>
        <WorkerJobSheet
          job={assignedJob}
          workerOrigin={{ lat: 40.38, lng: 49.85 }}
          distanceKm={0.5}
          currentWorkerUid="wrk_m3"
          isEmployerView={false}
          onReserve={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={vi.fn()}
        />
      </TestShell>
    );

    const confirmBtn = screen.getByTestId(`worker-confirm-received-${createdOrder.id}`);
    expect(confirmBtn).toBeEnabled();
    await user.click(confirmBtn);
    expect(loadMarketOrders()[0].status).toBe('delivered');
  });

  it('enforces 2-stage PIN ("Təsdiqlə" -> "İşi bitir"), adds job to worker profile, and triggers auto employer rating', async () => {
    const user = userEvent.setup();
    const job = createJobListing({
      professionId: 'construction',
      title: 'Divar boyama',
      exactAddressNote: 'Səbail r., Nizami küç. 5',
      exactCoords: { lat: 40.37, lng: 49.84 },
      price: 150,
      paymentMethod: 'card',
      urgent: false,
      employerId: 'emp_fin',
      employerName: 'Tural',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_fin',
      workerName: 'Kənan Boyaçı',
      professionId: 'construction',
      rating: 4.9,
      completedJobs: 12,
      verified: true,
      etaMinutes: 15,
      maskedProxy: 'WL-FIN',
    });
    approveWorkerForJob(job.id, 'wrk_fin', 'emp_fin');
    localStorage.setItem(
      'worklife_public_account_main_v3',
      JSON.stringify({
        uid: 'wrk_fin',
        displayName: 'Kənan Boyaçı',
        userIdCode: '55667788',
        primaryPortal: 'worker',
        ownedPortals: ['worker'],
        rating: 4.9,
        completedJobs: 12,
        subscriptionTier: 'standart',
        createdAtIso: new Date().toISOString(),
      })
    );

    const assignedJob = loadJobs().find((j) => j.id === job.id)!;
    const onCompleteWithPin = vi.fn((jId: string, pin: string) => {
      return completeJobWithPin(jId, pin, 'wrk_fin').ok;
    });

    const { rerender } = render(
      <TestShell>
        <WorkerJobSheet
          job={assignedJob}
          workerOrigin={{ lat: 40.37, lng: 49.84 }}
          distanceKm={0.4}
          currentWorkerUid="wrk_fin"
          isEmployerView={false}
          onReserve={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onVerifyPin={(jId, pin) => verifyJobHandoverPin(jId, pin, 'wrk_fin')}
          onCompleteWithPin={onCompleteWithPin}
        />
      </TestShell>
    );

    const pinInput = screen.getByLabelText(/Təhvil PIN-i ilə işi bitir/i);

    // 1. Wrong PIN is rejected cleanly
    await user.type(pinInput, '0000');
    await user.click(screen.getByTestId('pin-verify-btn'));
    expect(screen.getByRole('alert')).toHaveTextContent(/yanlışdır/i);
    expect(screen.queryByTestId('finish-job-btn')).not.toBeInTheDocument();
    expect(onCompleteWithPin).not.toHaveBeenCalled();

    // 2. Correct PIN transitions to "İşi bitir" WITHOUT completing yet
    await user.clear(pinInput);
    await user.type(pinInput, assignedJob.handoverPin);
    await user.click(screen.getByTestId('pin-verify-btn'));
    expect(screen.getByTestId('finish-job-btn')).toBeInTheDocument();
    expect(onCompleteWithPin).not.toHaveBeenCalled();

    // 3. Clicking "İşi bitir" completes the job
    await user.click(screen.getByTestId('finish-job-btn'));
    expect(onCompleteWithPin).toHaveBeenCalledWith(assignedJob.id, assignedJob.handoverPin);

    const completedJob = loadJobs().find((j) => j.id === job.id)!;
    expect(completedJob.status).toBe('completed');
    expect(completedJob.completedAtIso).toBeTruthy();

    // 4. Employer Auto Rating Modal pops up and rates 5 stars
    const onSubmitRating = vi.fn((jId: string, stars: number, comment: string, wId?: string) => {
      rateCompletedJobWorker(jId, 'emp_fin', stars, comment, wId);
    });

    rerender(
      <TestShell>
        <EmployerAutoRatingModal
          job={completedJob}
          onSubmitRating={onSubmitRating}
          onDismiss={vi.fn()}
        />
      </TestShell>
    );
    expect(screen.getByTestId('employer-auto-rating-modal')).toBeInTheDocument();
    await user.click(screen.getByLabelText('Avto 5 ulduz'));
    await user.type(screen.getByPlaceholderText(/Rəyiniz/i), 'Əla iş!');
    await user.click(screen.getByTestId('auto-rating-submit-btn'));
    expect(onSubmitRating).toHaveBeenCalledWith(assignedJob.id, 5, 'Əla iş!', 'wrk_fin');

    // 5. Worker's ProfileScreen displays completed history + rating
    rerender(
      <TestShell>
        <ProfileScreen activePortal="worker" onChangePortal={vi.fn()} />
      </TestShell>
    );
    const historyCard = screen.getByTestId('worker-completed-history');
    expect(historyCard).toHaveTextContent('Divar boyama');
    expect(historyCard).toHaveTextContent('5');
  });
});

// Keep explicit usage references clean for store smoke verification
void completeMaterialDelivery;
void confirmMaterialReceivedByWorker;
void sendMaterialOrderMessage;
