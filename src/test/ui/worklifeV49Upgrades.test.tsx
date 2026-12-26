import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { createBakuCanvasTileLayer } from '../../modules/map/bakuFallbackTileLayer.ts';
import { DeliveryMapView } from '../../modules/map/components/DeliveryMapView.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { WorkerMapView } from '../../modules/map/components/WorkerMapView.tsx';
import { buildWorkLifeNotifications } from '../../modules/notifications/notificationBuilder.ts';
import { NotificationsModule } from '../../modules/notifications/NotificationsModule.tsx';
import { WorkerMarketPrivateOrderPanel } from '../../modules/worker/components/WorkerMarketPrivateOrderPanel.tsx';
import {
  MARKET_STORES,
  advanceMaterialOrderStatus,
  completeMaterialDelivery,
  createCourierCallout,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  loadCourierCallouts,
  loadMarketOrders,
  loadWallet,
  markCourierArrived,
  openCourierCalloutDetails,
  resetCourierBusyLock,
  updateMaterialOrderDetails,
  type CourierCallout,
  type JobListing,
  type MaterialOrder,
} from '../../services/worklifeStore.ts';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

const sampleAssignedJob: JobListing = {
  id: 'job_v49_1',
  jobNumber: 949,
  employerId: 'emp_v49_1',
  employerName: 'Əli İşsahibi',
  employerMaskedProxy: '+994 ** *** ** 49',
  professionId: 'electrician',
  title: 'Elektrik kabel xətti',
  exactAddressNote: 'Bakı, Yasamal, İnşaatçılar pr. 14',
  approxCoords: { lat: 40.3912, lng: 49.8211 },
  exactCoords: { lat: 40.3912, lng: 49.8211 },
  price: 120,
  currencySymbol: '₼',
  paymentMethod: 'cash',
  urgent: false,
  status: 'assigned',
  selectedWorkerId: 'demo_worker_01',
  showMarketsToWorker: true,
  handoverPin: '4949',
  reservations: [],
  createdAtIso: '2026-12-23T10:00:00.000Z',
};

describe('WorkLife v49 Upgrades (7 Technical & Functional Changes)', () => {
  beforeEach(() => {
    localStorage.clear();
    resetCourierBusyLock();
  });

  it('1. Configures offline fallback canvas tile layer to defer redraws during zoom', () => {
    const layer = createBakuCanvasTileLayer('dark');
    const opts = layer.options as {
      updateWhenZooming?: boolean;
      updateWhenIdle?: boolean;
      keepBuffer?: number;
    };
    expect(opts.updateWhenZooming).toBe(false);
    expect(opts.updateWhenIdle).toBe(true);
    expect(opts.keepBuffer).toBe(1);
  });

  it('2. Keeps Worker–Market approval notice strictly inside THAT Market section (not global)', () => {
    const created = createMaterialOrder({
      jobId: sampleAssignedJob.id,
      jobNumber: sampleAssignedJob.jobNumber,
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      workerName: 'Rəşad Usta',
      employerName: sampleAssignedJob.employerName,
      itemsSummary: 'İlkin əlaqə',
      totalAmount: 25,
      deliveryMethod: 'delivery',
      actorUid: 'demo_worker_01',
    });
    const ordId = created[0].id;
    const approvedOrders = advanceMaterialOrderStatus(
      ordId,
      'employer_approved',
      'market',
      'Market əlaqəni təsdiqlədi'
    );

    const baseProps = {
      currentUid: 'demo_worker_01',
      currentName: 'Rəşad Usta',
      contactPhone: '+994 50 111 22 33',
      whatsappPhone: '+994 50 111 22 33',
      email: 'worker@test.az',
      userPos: MARKET_STORES[0].coords,
      isOnline: true,
      onToggleOnline: vi.fn(),
      currentTier: 'standart' as const,
      onSelectTier: vi.fn(),
      radiusKm: 10,
      onChangeRadius: vi.fn(),
      selectedProfession: 'all' as const,
      onSelectProfession: vi.fn(),
      allOpenJobsCount: 0,
      workerVisibleEntries: [],
      activeEntry: null,
      activeRoadRoute: null,
      onSelectJobId: vi.fn(),
      workerApprovedMarketJobs: [sampleAssignedJob],
      onCloseSelectedMarket: vi.fn(),
      marketOrders: approvedOrders,
      onOrdersUpdated: vi.fn(),
      onReserveJob: vi.fn(),
      onSendMaterialOrder: vi.fn(),
      onCompleteWithPin: vi.fn(() => true),
      onShowToast: vi.fn(),
      renderMapCanvas: () => <div data-testid="mock-map" />,
    };

    // Global screen (no market selected) must NOT show approval notice banner
    const noMarketView = render(
      <Wrapper>
        <WorkerMapView {...baseProps} selectedWorkerMarketId={null} />
      </Wrapper>
    );
    expect(
      screen.queryByTestId(`worker-market-contact-approved-banner-${ordId}`)
    ).not.toBeInTheDocument();
    noMarketView.unmount();

    // Selecting Market B must NOT show Market A's approval notice
    const marketBView = render(
      <Wrapper>
        <WorkerMapView {...baseProps} selectedWorkerMarketId={MARKET_STORES[1].id} />
      </Wrapper>
    );
    expect(
      screen.queryByTestId(`worker-market-contact-approved-banner-${ordId}`)
    ).not.toBeInTheDocument();
    marketBView.unmount();

    // Selecting Market A MUST show Market A's approval notice inside Market A's card
    render(
      <Wrapper>
        <WorkerMapView {...baseProps} selectedWorkerMarketId={MARKET_STORES[0].id} />
      </Wrapper>
    );
    const card = screen.getByTestId('worker-selected-market-card');
    const banner = screen.getByTestId(`worker-market-contact-approved-banner-${ordId}`);
    expect(card).toContainElement(banner);
    expect(banner).toHaveTextContent(MARKET_STORES[0].name);
  });

  it('3. Dismisses ONLY the clicked Courier callout by ID, supports swipe-right, and shows "Hamısını təmizlə"', () => {
    createCourierCallout({
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      storeAddress: MARKET_STORES[0].address,
      storeCoords: MARKET_STORES[0].coords,
      vehicleType: 'sedan',
    });
    const callouts = createCourierCallout({
      storeId: MARKET_STORES[1].id,
      storeName: MARKET_STORES[1].name,
      storeAddress: MARKET_STORES[1].address,
      storeCoords: MARKET_STORES[1].coords,
      vehicleType: 'truck',
    });
    const [callA, callB] = callouts;

    function CourierHarness() {
      const [selected, setSelected] = useState<string | null>(null);
      return (
        <Wrapper>
          <DeliveryMapView
            courierTier="standart"
            userPos={MARKET_STORES[0].coords}
            courierCallouts={callouts}
            onCalloutsUpdated={vi.fn()}
            selectedCourierCalloutStoreId={selected}
            onSelectCalloutStoreId={setSelected}
            courierDispatchedOrders={[]}
            onOrdersUpdated={vi.fn()}
            courierRoadRoutes={{}}
            onShowToast={vi.fn()}
            renderMapCanvas={() => <div data-testid="cur-map" />}
          />
        </Wrapper>
      );
    }

    const view = render(<CourierHarness />);
    expect(screen.getByTestId(`courier-pending-callout-card-${callA.id}`)).toBeInTheDocument();
    expect(screen.getByTestId(`courier-pending-callout-card-${callB.id}`)).toBeInTheDocument();
    expect(screen.getByTestId('delivery-clear-all-callouts-btn')).toHaveTextContent(
      /Hamısını təmizlə/i
    );

    // Click X on callA -> ONLY callA disappears, callB stays!
    fireEvent.click(screen.getByTestId(`dismiss-courier-callout-${callA.id}`));
    expect(screen.queryByTestId(`courier-pending-callout-card-${callA.id}`)).not.toBeInTheDocument();
    expect(screen.getByTestId(`courier-pending-callout-card-${callB.id}`)).toBeInTheDocument();

    // Swipe right on callB -> callB disappears!
    const cardB = screen.getByTestId(`courier-pending-callout-card-${callB.id}`);
    fireEvent.touchStart(cardB, { touches: [{ clientX: 20, clientY: 20 }] });
    fireEvent.touchMove(cardB, { touches: [{ clientX: 140, clientY: 22 }] });
    fireEvent.touchEnd(cardB);
    expect(screen.queryByTestId(`courier-pending-callout-card-${callB.id}`)).not.toBeInTheDocument();
    view.unmount();

    // NotificationsModule label is "Hamısını təmizlə" and works across roles
    const notifView = render(
      <Wrapper>
        <NotificationsModule
          activePortal="worker"
          jobs={[sampleAssignedJob]}
          marketOrders={[]}
          callouts={callouts}
          wallet={loadWallet()}
          onNavigateTarget={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByTestId('notifications-clear-all-btn')).toHaveTextContent(
      /Hamısını təmizlə/i
    );
    notifView.unmount();
  });

  it('4 & 5. Strictly isolates Market courier callouts by linkedOrderId and renders unified 4-stage panel', () => {
    createMaterialOrder({
      jobId: 'job_a',
      jobNumber: 101,
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      workerName: 'Usta Bir',
      employerName: 'İşsahibi A',
      itemsSummary: 'Kabel 2x2.5',
      totalAmount: 40,
      deliveryMethod: 'delivery',
      actorUid: 'worker_a',
    });
    createMaterialOrder({
      jobId: 'job_b',
      jobNumber: 102,
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      workerName: 'Usta İki',
      employerName: 'İşsahibi B',
      itemsSummary: 'Boya 10L',
      totalAmount: 65,
      deliveryMethod: 'delivery',
      actorUid: 'worker_b',
    });
    const allOrders = loadMarketOrders();
    const ordA = allOrders.find((o) => o.jobNumber === 101)!;
    const ordB = allOrders.find((o) => o.jobNumber === 102)!;
    advanceMaterialOrderStatus(ordA.id, 'employer_approved', 'market', 'Qəbul edildi');
    advanceMaterialOrderStatus(ordB.id, 'employer_approved', 'market', 'Qəbul edildi');
    updateMaterialOrderDetails(ordA.id, {
      deliveryMethod: 'delivery',
      deliveryMethodSelectedByWorker: true,
    });
    const approvedOrders = updateMaterialOrderDetails(ordB.id, {
      deliveryMethod: 'delivery',
      deliveryMethodSelectedByWorker: true,
    });

    // Call courier STRICTLY for Order A and mark arrived
    const createdCalls = createCourierCallout({
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      storeAddress: MARKET_STORES[0].address,
      storeCoords: MARKET_STORES[0].coords,
      vehicleType: 'truck',
      linkedOrderId: ordA.id,
      linkedJobNumber: ordA.jobNumber,
      linkedWorkerName: ordA.workerName,
    });
    const callA = createdCalls.find((c) => c.linkedOrderId === ordA.id)!;
    const arrivedCalls = markCourierArrived(callA.id);

    render(
      <Wrapper>
        <MarketMapView
          contactPhone="+994 50 111 22 33"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId={MARKET_STORES[0].id}
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={[]}
          marketPromos={[]}
          onPromosUpdated={vi.fn()}
          marketOrders={approvedOrders}
          onOrdersUpdated={vi.fn()}
          courierCallouts={arrivedCalls}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="mkt-map" />}
        />
      </Wrapper>
    );

    // Order-linked arrived callout must NOT leak into global arrived banner
    expect(screen.queryByTestId('market-map-arrived-callouts')).not.toBeInTheDocument();

    // Order A workspace contains 4-stage stepper + courier info + arrived badge
    const wsA = screen.getByTestId(`market-worker-workspace-${ordA.id}`);
    expect(wsA).toContainElement(screen.getByTestId(`market-order-stages-${ordA.id}`));
    const courierInfoA = screen.getByTestId(`market-order-courier-info-${ordA.id}`);
    expect(wsA).toContainElement(courierInfoA);
    expect(courierInfoA).toHaveTextContent(/Kuryer çatdı/i);
    expect(wsA).toContainElement(screen.getByTestId(`market-order-chat-input-${ordA.id}`));

    // Order B workspace must NOT contain Order A's arrived courier info
    const wsB = screen.getByTestId(`market-worker-workspace-${ordB.id}`);
    expect(wsB).toContainElement(screen.getByTestId(`market-order-stages-${ordB.id}`));
    expect(screen.queryByTestId(`market-order-courier-info-${ordB.id}`)).not.toBeInTheDocument();
  });

  it('6. Requires delivery choice before Confirm (blink), prompts "Əminsinizmi?", and hides Confirm/Cancel after confirming', () => {
    const orders = createMaterialOrder({
      jobId: sampleAssignedJob.id,
      jobNumber: sampleAssignedJob.jobNumber,
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      workerName: 'Rəşad Usta',
      employerName: sampleAssignedJob.employerName,
      itemsSummary: 'Rozetka 10 ədəd',
      totalAmount: 50,
      deliveryMethod: 'delivery',
      actorUid: 'demo_worker_01',
    });
    const ord = advanceMaterialOrderStatus(
      orders[0].id,
      'employer_approved',
      'market',
      'Market əlaqəni təsdiqlədi'
    ).find((o) => o.id === orders[0].id)!;
    const onShowToast = vi.fn();

    render(
      <Wrapper>
        <WorkerMarketPrivateOrderPanel
          order={ord}
          storeName={MARKET_STORES[0].name}
          storeAddress={MARKET_STORES[0].address}
          onOrdersUpdated={vi.fn()}
          onBack={vi.fn()}
          onShowToast={onShowToast}
        />
      </Wrapper>
    );

    const pickupBtn = screen.getByTestId('worker-delivery-pickup-btn');
    const courierBtn = screen.getByTestId('worker-delivery-courier-btn');
    expect(pickupBtn).toHaveAttribute('data-blink', 'false');
    expect(courierBtn).toHaveAttribute('data-blink', 'false');

    // Click Confirm WITHOUT selecting delivery choice -> blocks and blinks both buttons!
    fireEvent.click(screen.getByTestId('worker-private-order-confirm-btn'));
    expect(pickupBtn).toHaveAttribute('data-blink', 'true');
    expect(courierBtn).toHaveAttribute('data-blink', 'true');
    expect(screen.getByTestId('worker-delivery-blink-hint')).toBeInTheDocument();
    expect(screen.queryByTestId('worker-confirm-order-dialog')).not.toBeInTheDocument();

    // Choose "Kuryerlə göndər" -> stops blinking
    fireEvent.click(courierBtn);
    expect(pickupBtn).toHaveAttribute('data-blink', 'false');
    expect(courierBtn).toHaveAttribute('data-blink', 'false');

    // Click Confirm -> shows "Əminsinizmi?" (Bəli / Xeyr)
    fireEvent.click(screen.getByTestId('worker-private-order-confirm-btn'));
    expect(screen.getByTestId('worker-confirm-order-dialog')).toHaveTextContent(/Əminsinizmi\?/i);

    // Click "Xeyr" -> closes dialog, buttons still visible
    fireEvent.click(screen.getByTestId('worker-confirm-no-btn'));
    expect(screen.queryByTestId('worker-confirm-order-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('worker-private-order-confirm-btn')).toBeInTheDocument();
    expect(screen.getByTestId('worker-private-order-cancel-btn')).toBeInTheDocument();

    // Click Confirm again -> click "Bəli" -> hides BOTH Confirm and Cancel, shows confirmed badge!
    fireEvent.click(screen.getByTestId('worker-private-order-confirm-btn'));
    fireEvent.click(screen.getByTestId('worker-confirm-yes-btn'));
    expect(screen.queryByTestId('worker-private-order-confirm-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('worker-private-order-cancel-btn')).not.toBeInTheDocument();
    expect(screen.getByTestId('worker-order-confirmed-badge')).toBeInTheDocument();
    expect(screen.getByTestId('worker-private-order-back-footer-btn')).toBeInTheDocument();
  });

  it('7. Locks busy Courier from seeing other callouts and hides stale callouts after delivery completion', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-23T12:00:00.000Z'));

      const ordList = createMaterialOrder({
        jobId: sampleAssignedJob.id,
        jobNumber: sampleAssignedJob.jobNumber,
        storeId: MARKET_STORES[0].id,
        storeName: MARKET_STORES[0].name,
        workerName: 'Rəşad Usta',
        employerName: sampleAssignedJob.employerName,
        itemsSummary: 'Ağır yük',
        totalAmount: 90,
        deliveryMethod: 'delivery',
        actorUid: 'demo_worker_01',
      });
      const ord1 = ordList[0];

      // Create Callout 1 and Courier accepts it
      const calls1 = createCourierCallout({
        storeId: MARKET_STORES[0].id,
        storeName: MARKET_STORES[0].name,
        storeAddress: MARKET_STORES[0].address,
        storeCoords: MARKET_STORES[0].coords,
        vehicleType: 'minivan',
        linkedOrderId: ord1.id,
      });
      const call1 = calls1[0];
      openCourierCalloutDetails(call1.id);

      // Callout 2 arrives 2 minutes later WHILE Courier is busy
      vi.setSystemTime(new Date('2026-12-23T12:02:00.000Z'));
      const callsWithBusyIncoming = createCourierCallout({
        storeId: MARKET_STORES[1].id,
        storeName: MARKET_STORES[1].name,
        storeAddress: MARKET_STORES[1].address,
        storeCoords: MARKET_STORES[1].coords,
        vehicleType: 'sedan',
      });
      const call2 = callsWithBusyIncoming.find((c) => c.id !== call1.id)!;

      // Busy Courier must NOT see Callout 2 in DeliveryMapView or notificationBuilder
      const busyNotifs = buildWorkLifeNotifications({
        jobs: [],
        marketOrders: loadMarketOrders(),
        callouts: callsWithBusyIncoming,
        wallet: loadWallet(),
      }).filter((n) => n.targetRole === 'delivery');
      expect(busyNotifs.some((n) => n.id.includes(call2.id))).toBe(false);

      const busyView = render(
        <Wrapper>
          <DeliveryMapView
            courierTier="standart"
            userPos={MARKET_STORES[0].coords}
            courierCallouts={callsWithBusyIncoming}
            onCalloutsUpdated={vi.fn()}
            selectedCourierCalloutStoreId={null}
            onSelectCalloutStoreId={vi.fn()}
            courierDispatchedOrders={[]}
            onOrdersUpdated={vi.fn()}
            courierRoadRoutes={{}}
            onShowToast={vi.fn()}
            renderMapCanvas={() => <div data-testid="cur-map" />}
          />
        </Wrapper>
      );
      expect(screen.getByTestId('courier-busy-lock-banner')).toBeInTheDocument();
      expect(screen.queryByTestId(`courier-pending-callout-card-${call2.id}`)).not.toBeInTheDocument();
      busyView.unmount();

      // Courier arrives, receives order, and COMPLETES delivery at 12:05
      vi.setSystemTime(new Date('2026-12-23T12:05:00.000Z'));
      markCourierArrived(call1.id);
      dispatchMaterialOrderToCourier(ord1.id, call1.courierName, call1.courierQrCode, 'minivan');
      const afterCompleteOrders: MaterialOrder[] = completeMaterialDelivery(ord1.id);
      const afterCompleteCallouts: CourierCallout[] = loadCourierCallouts().map((c) =>
        c.id === call1.id ? { ...c, handoverStage: 'handed_over' as const } : c
      );

      // Brand-new Callout 3 arrives at 12:06 (AFTER delivery completion)
      vi.setSystemTime(new Date('2026-12-23T12:06:00.000Z'));
      const callsAfterNew = [
        ...afterCompleteCallouts,
        {
          ...call2,
          id: 'callout_new_after_complete',
          storeId: MARKET_STORES[2]?.id ?? 'store_new_3',
          storeName: 'Yeni Market 3',
          createdAtIso: '2026-12-23T12:06:00.000Z',
        },
      ];

      const postNotifs = buildWorkLifeNotifications({
        jobs: [],
        marketOrders: afterCompleteOrders,
        callouts: callsAfterNew,
        wallet: loadWallet(),
      }).filter((n) => n.targetRole === 'delivery');

      // Stale Callout 2 (created while busy) MUST remain hidden; Callout 3 MUST be visible!
      expect(postNotifs.some((n) => n.id.includes(call2.id))).toBe(false);
      expect(postNotifs.some((n) => n.id.includes('callout_new_after_complete'))).toBe(true);

      render(
        <Wrapper>
          <DeliveryMapView
            courierTier="standart"
            userPos={MARKET_STORES[0].coords}
            courierCallouts={callsAfterNew}
            onCalloutsUpdated={vi.fn()}
            selectedCourierCalloutStoreId={null}
            onSelectCalloutStoreId={vi.fn()}
            courierDispatchedOrders={[]}
            onOrdersUpdated={vi.fn()}
            courierRoadRoutes={{}}
            onShowToast={vi.fn()}
            renderMapCanvas={() => <div data-testid="cur-map" />}
          />
        </Wrapper>
      );
      expect(screen.queryByTestId(`courier-pending-callout-card-${call2.id}`)).not.toBeInTheDocument();
      expect(
        screen.getByTestId('courier-pending-callout-card-callout_new_after_complete')
      ).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
