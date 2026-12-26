import { useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { DeliveryMapView } from '../../modules/map/components/DeliveryMapView.tsx';
import { WorkerMapView } from '../../modules/map/components/WorkerMapView.tsx';
import { NotificationsModule } from '../../modules/notifications/NotificationsModule.tsx';
import {
  MARKET_STORES,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  loadCourierCallouts,
  loadMarketOrders,
  loadWallet,
  subscribeWorkLifeState,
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
  id: 'job_v40_1',
  jobNumber: 950,
  employerId: 'emp_v40_1',
  employerName: 'Vüqar İşsahibi',
  employerMaskedProxy: '+994 ** *** ** 40',
  professionId: 'electrician',
  title: 'Elektrik quraşdırma',
  exactAddressNote: 'Bakı, Nərimanov, Təbriz 20',
  approxCoords: { lat: 40.4028, lng: 49.8698 },
  exactCoords: { lat: 40.4028, lng: 49.8698 },
  price: 150,
  currencySymbol: '₼',
  paymentMethod: 'cash',
  urgent: false,
  status: 'assigned',
  selectedWorkerId: 'demo_worker_01',
  showMarketsToWorker: true,
  handoverPin: '7284',
  reservations: [],
  createdAtIso: '2026-12-21T15:00:00.000Z',
};

function DualRealtimeMarketWorkerHarness() {
  const [orders, setOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());
  const [marketLayer, setMarketLayer] = useState<'promos' | 'deliveries' | 'demand'>('deliveries');

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setOrders(loadMarketOrders());
    });
  }, []);

  return (
    <Wrapper>
      <div data-testid="dual-market-pane">
        <NotificationsModule
          activePortal="market"
          jobs={[sampleAssignedJob]}
          marketOrders={orders}
          callouts={[]}
          wallet={loadWallet()}
          onNavigateTarget={vi.fn()}
          onMarketOrdersChanged={setOrders}
          onShowToast={vi.fn()}
        />
        <MarketMapView
          contactPhone="+994 50 100 20 30"
          dailyOrderLimit={null}
          marketLayer={marketLayer}
          onChangeMarketLayer={setMarketLayer}
          selectedStoreId={MARKET_STORES[0].id}
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={[sampleAssignedJob]}
          marketPromos={[]}
          onPromosUpdated={vi.fn()}
          marketOrders={orders}
          onOrdersUpdated={setOrders}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="mkt-map" />}
        />
      </div>
      <div data-testid="dual-worker-pane">
        <WorkerMapView
          currentUid="demo_worker_01"
          currentName="Rəşad Usta"
          contactPhone="+994 50 111 22 33"
          whatsappPhone="+994 50 111 22 33"
          email="usta.v40@worklife.az"
          userPos={sampleAssignedJob.exactCoords}
          isOnline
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
          workerApprovedMarketJobs={[sampleAssignedJob]}
          selectedWorkerMarketId={MARKET_STORES[0].id}
          onCloseSelectedMarket={vi.fn()}
          marketOrders={orders}
          onOrdersUpdated={setOrders}
          onReserveJob={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={vi.fn(() => true)}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="wrk-map" />}
        />
      </div>
    </Wrapper>
  );
}

describe('WorkLife v40 Upgrades Verification', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1 & 3 & 4. Hides Market order panel until contact accepted, moves accepted notice to Bildirişlər, and transforms Worker panel into Özəl Çat və Sifariş in real time', async () => {
    const created = createMaterialOrder({
      jobId: sampleAssignedJob.id,
      jobNumber: sampleAssignedJob.jobNumber,
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      workerId: 'demo_worker_01',
      workerName: 'Rəşad Usta',
      workerPhone: '+994 50 111 22 33',
      employerName: sampleAssignedJob.employerName,
      jobAddress: sampleAssignedJob.exactAddressNote,
      itemsSummary: 'Usta ilə ilkin əlaqə',
      totalAmount: 25,
      deliveryMethod: 'delivery',
      paymentMethod: 'cash',
      workerConfirmed: true,
      actorUid: 'demo_worker_01',
    });
    const ordId = created[0].id;

    render(<DualRealtimeMarketWorkerHarness />);

    // Before acceptance: pending contact card IS visible below map, order panel is HIDDEN
    expect(screen.getByTestId(`market-pending-contact-card-${ordId}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`market-order-notif-card-${ordId}`)).not.toBeInTheDocument();
    expect(screen.queryByTestId(`worker-private-order-panel-${ordId}`)).not.toBeInTheDocument();

    // Market accepts contact
    fireEvent.click(screen.getByTestId(`market-pending-accept-btn-${ordId}`));

    // Real-time transition with zero refresh:
    await waitFor(() => {
      expect(screen.queryByTestId(`market-pending-contact-card-${ordId}`)).not.toBeInTheDocument();
      expect(screen.getByTestId(`market-order-notif-card-${ordId}`)).toBeInTheDocument();
      expect(screen.getByTestId(`notif-card-notif-mkt-accepted-${ordId}`)).toBeInTheDocument();
      expect(screen.getByTestId(`worker-private-order-panel-${ordId}`)).toBeInTheDocument();
    });

    // Worker private panel includes items list, private chat, delivery toggles, Back/Confirm/Cancel
    expect(screen.getByTestId('worker-material-items-list')).toBeInTheDocument();
    expect(screen.getByTestId('worker-private-chat-box')).toBeInTheDocument();
    expect(screen.getByTestId('worker-delivery-pickup-btn')).toHaveTextContent(/Özüm götürəcəm/i);
    expect(screen.getByTestId('worker-delivery-courier-btn')).toHaveTextContent(/Kuryerlə göndər/i);
    expect(screen.getByTestId('worker-private-order-back-btn')).toBeInTheDocument();
    expect(screen.getByTestId('worker-private-order-confirm-btn')).toBeInTheDocument();
    expect(screen.getByTestId('worker-private-order-cancel-btn')).toBeInTheDocument();

    // Add item + switch to pickup + send chat -> updates Market in real time!
    fireEvent.change(screen.getByTestId('worker-material-item-input'), {
      target: { value: '3 ədəd 25A avtomat' },
    });
    fireEvent.click(screen.getByTestId('worker-material-item-add-btn'));
    fireEvent.click(screen.getByTestId('worker-delivery-pickup-btn'));
    fireEvent.change(screen.getByTestId('worker-private-chat-input'), {
      target: { value: 'Saat 16:00-da götürəcəm' },
    });
    fireEvent.click(screen.getByTestId('worker-private-chat-send-btn'));

    await waitFor(() => {
      const mktCard = screen.getByTestId(`market-order-notif-card-${ordId}`);
      expect(mktCard).toHaveTextContent('3 ədəd 25A avtomat');
      expect(mktCard).toHaveTextContent('Özüm götürəcəm');
      expect(screen.getByTestId('worker-private-chat-box')).toHaveTextContent(
        'Saat 16:00-da götürəcəm'
      );
    });
  });

  it('2. Propagates Market selected vehicle type to Courier pending callout card, selected card, AND dispatched order card', () => {
    let latestCallouts: CourierCallout[] = [];
    const onCalloutsUpdated = vi.fn((next: CourierCallout[]) => {
      latestCallouts = next;
    });

    const mktView = render(
      <Wrapper>
        <MarketMapView
          contactPhone="+994 50 100 20 30"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId={MARKET_STORES[0].id}
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={[]}
          marketPromos={[]}
          onPromosUpdated={vi.fn()}
          marketOrders={[]}
          onOrdersUpdated={vi.fn()}
          courierCallouts={[]}
          onCalloutsUpdated={onCalloutsUpdated}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="mkt-map" />}
        />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('market-vehicle-type-truck'));
    fireEvent.click(screen.getByTestId('market-call-courier-btn'));
    const call = latestCallouts[0] ?? loadCourierCallouts()[0];
    expect(call.vehicleType).toBe('truck');
    mktView.unmount();

    // Create & dispatch a material order -> automatically inherits callout's 'truck' vehicleType!
    const ords = createMaterialOrder({
      jobId: sampleAssignedJob.id,
      jobNumber: sampleAssignedJob.jobNumber,
      storeId: call.storeId,
      storeName: call.storeName,
      workerId: 'demo_worker_01',
      workerName: 'Rəşad Usta',
      employerName: sampleAssignedJob.employerName,
      itemsSummary: 'Ağır kabel barabanı',
      totalAmount: 200,
      deliveryMethod: 'delivery',
      actorUid: 'demo_worker_01',
    });
    const dispatched = dispatchMaterialOrderToCourier(
      ords[0].id,
      call.courierName,
      call.courierQrCode
    );
    expect(dispatched.ok).toBe(true);
    const dispatchedOrd = dispatched.orders.find((o) => o.id === ords[0].id)!;
    expect(dispatchedOrd.vehicleType).toBe('truck');

    // Courier sees 'Yük maşını' on pending callout BEFORE dispatching (while idle)!
    const idleCourierView = render(
      <Wrapper>
        <DeliveryMapView
          courierTier="standart"
          userPos={call.storeCoords}
          courierCallouts={[call]}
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

    expect(screen.getByTestId(`courier-pending-callout-card-${call.id}`)).toBeInTheDocument();
    const callBadge = screen.getByTestId(`courier-callout-vehicle-icon-${call.id}`);
    expect(callBadge).toHaveAttribute('data-vehicle-type', 'truck');
    expect(callBadge).toHaveTextContent(/Yük maşını/i);
    idleCourierView.unmount();

    // After dispatch, Courier is locked onto the active order and sees 'Yük maşını' on the order card!
    const dispatchedCourierView = render(
      <Wrapper>
        <DeliveryMapView
          courierTier="standart"
          userPos={call.storeCoords}
          courierCallouts={[call]}
          onCalloutsUpdated={vi.fn()}
          selectedCourierCalloutStoreId={null}
          onSelectCalloutStoreId={vi.fn()}
          courierDispatchedOrders={[dispatchedOrd]}
          onOrdersUpdated={vi.fn()}
          courierRoadRoutes={{}}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="cur-map" />}
        />
      </Wrapper>
    );

    const ordBadge = screen.getByTestId(`courier-order-vehicle-icon-${dispatchedOrd.id}`);
    expect(ordBadge).toHaveAttribute('data-vehicle-type', 'truck');
    expect(ordBadge).toHaveTextContent(/Yük maşını/i);
    expect(screen.getByTestId('courier-busy-lock-banner')).toBeInTheDocument();
    dispatchedCourierView.unmount();
  });
});
