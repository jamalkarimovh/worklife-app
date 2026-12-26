import { useEffect, useState, type ReactNode } from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PortalId } from '../../core/countryConfig.ts';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { MenuScreen, type MenuSubView } from '../../modules/menu/MenuScreen.tsx';
import {
  NotificationsModule,
  buildWorkLifeNotifications,
} from '../../modules/notifications/NotificationsModule.tsx';
import {
  MARKET_STORES,
  approveWorkerForJob,
  completeMaterialDelivery,
  createCourierCallout,
  createJobListing,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  loadCourierCallouts,
  loadJobs,
  loadMarketOrders,
  loadPersonalCouriers,
  markCourierArrived,
  markWorkerArrivedAtJob,
  reserveJobByWorker,
  subscribeWorkLifeState,
  type CourierCallout,
  type WalletState,
} from '../../services/worklifeStore.ts';

function Shell({
  portal = 'market',
  children,
}: {
  portal?: PortalId;
  children: ReactNode;
}) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider instanceId={`v7_test_${portal}`} defaultPresetPortal={portal} allowMultiPortalDemo>
          {children}
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('WorkLife v7: Market–Courier 3-Step Handover, Şəxsi Kuryerlərim, X Persistence & Isolation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1. Market–Courier 3-step sequential handover inside Market Menyu (Çatdım -> Malı kuryerə təhvil ver -> QR skan et -> Mal kuryerə təhvil verildi)', async () => {
    const user = userEvent.setup();
    const store = MARKET_STORES[0];

    const created = createCourierCallout({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storeCoords: store.coords,
      storePhone: store.phone,
    });
    const calloutId = created[0].id;
    markCourierArrived(calloutId);

    function Harness() {
      const [subView, setSubView] = useState<MenuSubView>('hub');
      const [callouts, setCallouts] = useState<CourierCallout[]>(() => loadCourierCallouts());
      useEffect(() => subscribeWorkLifeState(() => setCallouts(loadCourierCallouts())), []);
      return (
        <Shell portal="market">
          <MenuScreen
            subView={subView}
            onChangeSubView={setSubView}
            activePortal="market"
            jobs={[]}
            orders={[]}
            callouts={callouts}
            selectedProfession="all"
            openCountsByProfession={{}}
            onSelectProfession={vi.fn()}
            onOrdersChanged={vi.fn()}
            onCalloutsChanged={setCallouts}
            onProceedToMap={vi.fn()}
            onShowToast={vi.fn()}
          />
        </Shell>
      );
    }

    render(<Harness />);

    const arrivedCard = screen.getByTestId(`market-menu-arrived-card-${calloutId}`);
    expect(within(arrivedCard).getByText('Çatdı')).toBeInTheDocument();

    // Step 1: Malı kuryerə təhvil ver
    const step1Btn = screen.getByTestId(`handover-step1-btn-${calloutId}`);
    expect(step1Btn).toHaveTextContent(/Malı kuryerə təhvil ver/i);
    await user.click(step1Btn);

    // Step 2: QR skan et appears
    const step2Btn = screen.getByTestId(`handover-step2-qr-btn-${calloutId}`);
    expect(step2Btn).toHaveTextContent(/QR skan et/i);
    expect(screen.queryByTestId(`handover-step1-btn-${calloutId}`)).not.toBeInTheDocument();
    await user.click(step2Btn);

    // Scan QR inside QrScannerModal
    const scanActionBtn = screen.getByRole('button', { name: /QR Kodu Skan Et/i });
    await user.click(scanActionBtn);

    // Step 3: Mal kuryerə təhvil verildi active
    const step3Done = screen.getByTestId(`handover-step3-done-${calloutId}`);
    expect(step3Done).toHaveTextContent(/Mal kuryerə təhvil verildi/i);

    const persisted = loadCourierCallouts().find((c) => c.id === calloutId);
    expect(persisted?.handoverStage).toBe('handed_over');
    expect(persisted?.courierQrCode).toBeTruthy();
  });

  it('2. Şəxsi Kuryerlərim: Market adds courier via + Şəxsi kuryerə əlavə et, calls via Çağır without listing, and runs same 3-step flow', async () => {
    const user = userEvent.setup();
    const store = MARKET_STORES[0];

    const initial = createCourierCallout({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storeCoords: store.coords,
    });
    const firstCallId = initial[0].id;
    markCourierArrived(firstCallId);

    function Harness() {
      const [subView, setSubView] = useState<MenuSubView>('hub');
      const [callouts, setCallouts] = useState<CourierCallout[]>(() => loadCourierCallouts());
      useEffect(() => subscribeWorkLifeState(() => setCallouts(loadCourierCallouts())), []);
      return (
        <Shell portal="market">
          <MenuScreen
            subView={subView}
            onChangeSubView={setSubView}
            activePortal="market"
            jobs={[]}
            orders={[]}
            callouts={callouts}
            selectedProfession="all"
            openCountsByProfession={{}}
            onSelectProfession={vi.fn()}
            onOrdersChanged={vi.fn()}
            onCalloutsChanged={setCallouts}
            onProceedToMap={vi.fn()}
            onShowToast={vi.fn()}
          />
        </Shell>
      );
    }

    render(<Harness />);

    // Add courier to personal couriers from arrived card button
    const addPersonalBtn = screen.getByTestId(`menu-add-personal-courier-${firstCallId}`);
    expect(addPersonalBtn).toHaveTextContent(/\+ Şəxsi kuryerə əlavə et/i);
    await user.click(addPersonalBtn);

    expect(loadPersonalCouriers().length).toBeGreaterThanOrEqual(1);
    const savedCourier = loadPersonalCouriers()[0];

    // Navigate to Şəxsi Kuryerlərim
    await user.click(screen.getByTestId('menu-market-personal-couriers-card'));
    expect(screen.getByTestId('menu-personal-couriers-view')).toBeInTheDocument();

    // Directly call personal courier via "Çağır" without creating any job/order listing
    const callDirectBtn = screen.getByTestId(`personal-courier-call-btn-${savedCourier.id}`);
    expect(callDirectBtn).toHaveTextContent(/Çağır/i);
    await user.click(callDirectBtn);

    const allCallouts = loadCourierCallouts();
    const directCallout = allCallouts.find((c) => c.id !== firstCallId && c.isPersonalCourier);
    expect(directCallout).toBeDefined();
    expect(directCallout?.status).toBe('calling');
    expect(directCallout?.courierName).toBe(savedCourier.courierName);

    // Personal courier presses "Çatdım"
    act(() => {
      markCourierArrived(directCallout!.id);
    });

    // Return to Menyu hub and complete same 3-step handover for the personal courier callout
    await user.click(screen.getByRole('button', { name: /← Menyu/i }));
    await user.click(screen.getByTestId(`handover-step1-btn-${directCallout!.id}`));
    await user.click(screen.getByTestId(`handover-step2-qr-btn-${directCallout!.id}`));
    await user.click(screen.getByRole('button', { name: /QR Kodu Skan Et/i }));
    expect(screen.getByTestId(`handover-step3-done-${directCallout!.id}`)).toHaveTextContent(
      /Mal kuryerə təhvil verildi/i
    );
  });

  it('3. Map X dismiss removes arrived courier alert ONLY from MarketMapView while Market Menyu retains it', async () => {
    const user = userEvent.setup();
    const store = MARKET_STORES[0];

    const created = createCourierCallout({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storeCoords: store.coords,
    });
    const callId = created[0].id;
    markCourierArrived(callId);

    render(
      <Shell portal="market">
        <MarketMapView
          accountUid="demo_market_01"
          contactPhone="+994 50 555 55 55"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId={store.id}
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={[]}
          marketPromos={[]}
          onPromosUpdated={vi.fn()}
          marketOrders={[]}
          onOrdersUpdated={vi.fn()}
          courierCallouts={loadCourierCallouts()}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="mock-map-canvas" />}
        />
        <MenuScreen
          subView="hub"
          onChangeSubView={vi.fn()}
          activePortal="market"
          jobs={[]}
          orders={[]}
          callouts={loadCourierCallouts()}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Shell>
    );

    // Initially visible on both Map (flashing Çatdı) and Market Menyu
    expect(screen.getByTestId(`market-map-arrived-card-${callId}`)).toBeInTheDocument();
    expect(screen.getByTestId(`market-map-arrived-blink-${callId}`)).toHaveClass('wl-arrived-blink');
    expect(screen.getByTestId(`market-menu-arrived-card-${callId}`)).toBeInTheDocument();

    // Click X on the map card -> disappears from Map, STILL present in Market Menyu
    await user.click(screen.getByTestId(`dismiss-market-callout-${callId}`));
    expect(screen.queryByTestId(`market-map-arrived-card-${callId}`)).not.toBeInTheDocument();
    expect(screen.getByTestId(`market-menu-arrived-card-${callId}`)).toBeInTheDocument();
    expect(screen.getByTestId(`handover-step1-btn-${callId}`)).toBeInTheDocument();
  });

  it('4. Notification strict role and user isolation: Worker notifications never appear for Market or Courier, and vice versa', () => {
    const jobA = createJobListing({
      professionId: 'electrician',
      title: 'İşsahibi A işi',
      exactAddressNote: 'Nərimanov',
      exactCoords: { lat: 40.41, lng: 49.86 },
      price: 80,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_owner_A',
      employerName: 'Əli A',
    });
    reserveJobByWorker(jobA.id, {
      workerId: 'wrk_u1',
      workerName: 'Rəşad Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 10,
      verified: true,
      etaMinutes: 8,
      maskedProxy: 'WL-W1',
    });
    approveWorkerForJob(jobA.id, 'emp_owner_A', 'wrk_u1');
    markWorkerArrivedAtJob(jobA.id, 'wrk_u1');

    const store = MARKET_STORES[0];
    // Order 1: Worker awaiting Market approval (Market notification)
    createMaterialOrder({
      jobId: jobA.id,
      jobNumber: jobA.jobNumber,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Rəşad Usta',
      employerName: 'Əli A',
      itemsSummary: '3x Kabel',
      totalAmount: 45,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_u1',
    });

    // Order 2: Courier delivered parcel -> Worker must confirm (Worker notification)
    const afterReq2 = createMaterialOrder({
      jobId: jobA.id,
      jobNumber: jobA.jobNumber,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Rəşad Usta',
      employerName: 'Əli A',
      itemsSummary: '1x Açar dəsti',
      totalAmount: 60,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_u1',
    });
    const ord2Id = afterReq2[0].id;
    dispatchMaterialOrderToCourier(ord2Id, 'Rəşad Kuryer', 'WL-KRY-TEST');
    completeMaterialDelivery(ord2Id);

    // Order 3: Dispatched to courier (Courier notification)
    const afterReq3 = createMaterialOrder({
      jobId: jobA.id,
      jobNumber: jobA.jobNumber,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Rəşad Usta',
      employerName: 'Əli A',
      itemsSummary: '2x Lampa',
      totalAmount: 30,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_u1',
    });
    dispatchMaterialOrderToCourier(afterReq3[0].id, 'Rəşad Kuryer', 'WL-KRY-TEST');

    // Callout 1: calling (Courier notification); Callout 2: arrived (Market notification)
    const c1 = createCourierCallout({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storeCoords: store.coords,
    })[0];
    const c2List = createCourierCallout({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storeCoords: store.coords,
    });
    const c2 = c2List[0];
    markCourierArrived(c2.id);

    const allJobs = loadJobs();
    const allOrders = loadMarketOrders();
    const allCallouts = loadCourierCallouts();
    const emptyWallet: WalletState = {
      escrowLocked: 0,
      workerNetBalance: 0,
      marketPayable: 0,
      transactions: [],
    };

    const workerNotifs = buildWorkLifeNotifications({
      jobs: allJobs,
      marketOrders: allOrders,
      callouts: allCallouts,
      wallet: emptyWallet,
      activePortal: 'worker',
      userUid: 'wrk_u1',
    });
    const marketNotifs = buildWorkLifeNotifications({
      jobs: allJobs,
      marketOrders: allOrders,
      callouts: allCallouts,
      wallet: emptyWallet,
      activePortal: 'market',
      userUid: 'mkt_u1',
    });
    const courierNotifs = buildWorkLifeNotifications({
      jobs: allJobs,
      marketOrders: allOrders,
      callouts: allCallouts,
      wallet: emptyWallet,
      activePortal: 'delivery',
      userUid: 'kry_u1',
    });
    const otherEmployerNotifs = buildWorkLifeNotifications({
      jobs: allJobs,
      marketOrders: allOrders,
      callouts: allCallouts,
      wallet: emptyWallet,
      activePortal: 'employer',
      userUid: 'emp_other_B',
    });

    expect(workerNotifs.every((n) => n.targetRole === 'worker')).toBe(true);
    expect(workerNotifs.some((n) => n.id.includes(`notif-ord-${ord2Id}-courier_delivered`))).toBe(true);
    // Worker notifications must NOT show up for Market or Courier
    expect(marketNotifs.some((n) => n.targetRole === 'worker')).toBe(false);
    expect(marketNotifs.some((n) => n.id.includes(`notif-ord-${ord2Id}-courier_delivered`))).toBe(false);
    expect(courierNotifs.some((n) => n.targetRole === 'worker')).toBe(false);
    expect(courierNotifs.some((n) => n.id.includes(`notif-ord-${ord2Id}-courier_delivered`))).toBe(false);
    // Market must NOT see courier-calling notification
    expect(marketNotifs.some((n) => n.id === `notif-call-${c1.id}-calling`)).toBe(false);
    expect(marketNotifs.some((n) => n.id === `notif-call-${c2.id}-arrived`)).toBe(true);
    // Courier sees dispatched-courier notification; calling c1 is locked while Courier has an active dispatched order (v49 Item #7)
    expect(courierNotifs.every((n) => n.targetRole === 'delivery')).toBe(true);
    expect(
      courierNotifs.some((n) => n.id === `notif-ord-${afterReq3[0].id}-dispatched-courier`)
    ).toBe(true);
    expect(courierNotifs.some((n) => n.id === `notif-call-${c1.id}-calling`)).toBe(false);
    // Employer B must NOT see Employer A's job notification
    expect(otherEmployerNotifs.some((n) => n.id === `notif-job-${jobA.id}`)).toBe(false);

    // UI Verification inside NotificationsModule as Market
    render(
      <Shell portal="market">
        <NotificationsModule
          activePortal="market"
          jobs={allJobs}
          marketOrders={allOrders}
          callouts={allCallouts}
          wallet={emptyWallet}
          onNavigateTarget={vi.fn()}
        />
      </Shell>
    );
    expect(screen.queryByText(/Usta artıq ünvana çatdı/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Ustanın təsdiqi gözlənilir/i)).not.toBeInTheDocument();
  });

  it('5. Courier Menyu isolation: Courier NEVER sees active material lists (Aktiv Material Siyahıları) and sees only courier callouts, deliveries & history', () => {
    const store = MARKET_STORES[0];
    const orders = createMaterialOrder({
      jobId: 'job_c1',
      jobNumber: 707,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Elnur Usta',
      employerName: 'Vaqif',
      itemsSummary: '10m Kabel',
      totalAmount: 55,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_c1',
    });

    const callouts = createCourierCallout({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storeCoords: store.coords,
    });

    const { rerender } = render(
      <Shell portal="delivery">
        <MenuScreen
          subView="hub"
          onChangeSubView={vi.fn()}
          activePortal="delivery"
          jobs={[]}
          orders={orders}
          callouts={callouts}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Shell>
    );

    expect(screen.getByTestId('courier-menu-section')).toBeInTheDocument();
    expect(screen.getByTestId('courier-menu-active-list')).toBeInTheDocument();
    expect(screen.getByTestId('menu-history-card')).toBeInTheDocument();
    expect(screen.queryByTestId('courier-menu-history-list')).not.toBeInTheDocument();
    expect(screen.queryByTestId('courier-menu-notifications')).not.toBeInTheDocument();

    // Must NEVER render Market material lists or other roles' Menyu cards
    expect(screen.queryByText(/Aktiv Material Siyahıları/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId('menu-card-markets')).not.toBeInTheDocument();
    expect(screen.queryByTestId('menu-card-professions')).not.toBeInTheDocument();
    expect(screen.queryByTestId('menu-market-archive-card')).not.toBeInTheDocument();

    // Even if subView is accidentally set to 'markets', Courier Menyu MUST still isolate and hide Market material lists
    rerender(
      <Shell portal="delivery">
        <MenuScreen
          subView="markets"
          onChangeSubView={vi.fn()}
          activePortal="delivery"
          jobs={[]}
          orders={orders}
          callouts={callouts}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Shell>
    );
    expect(screen.getByTestId('courier-menu-section')).toBeInTheDocument();
    expect(screen.queryByText(/Aktiv Material Siyahıları/i)).not.toBeInTheDocument();
  });
});
