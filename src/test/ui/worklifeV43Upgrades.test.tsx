import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BottomNav } from '../../components/layout/BottomNav.tsx';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { CustomWorkLifeMap } from '../../modules/map/CustomWorkLifeMap.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { MaterialOrdersTab } from '../../modules/market/components/MaterialOrdersTab.tsx';
import { buildWorkLifeNotifications } from '../../modules/notifications/notificationBuilder.ts';
import { NotificationsModule } from '../../modules/notifications/NotificationsModule.tsx';
import { WorkerMarketPrivateOrderPanel } from '../../modules/worker/components/WorkerMarketPrivateOrderPanel.tsx';
import {
  advanceMaterialOrderStatus,
  createMaterialOrder,
  loadCourierCallouts,
  loadMarketOrders,
  rejectMaterialOrder,
  saveAdminConfig,
  loadAdminConfig,
  updateMaterialOrderDetails,
  upsertRegisteredMarketStore,
  type CourierCallout,
  type MaterialOrder,
  type WalletState,
} from '../../services/worklifeStore.ts';

const EMPTY_WALLET: WalletState = {
  escrowLocked: 0,
  workerNetBalance: 0,
  marketPayable: 0,
  transactions: [],
};

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

describe('WorkLife v43 Upgrades', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('1. Places Əməliyyatlar tab strictly between Xəritə and Menyu (even with legacy sectionOrder) and splits map vs operations views', () => {
    const cfg = loadAdminConfig();
    saveAdminConfig({
      ...cfg,
      sectionOrder: ['home', 'map', 'menu', 'account'],
    });

    const { container } = render(
      <Wrapper>
        <BottomNav activeTab="map" onSelectTab={vi.fn()} operationsBadgeCount={3} />
      </Wrapper>
    );

    const buttons = Array.from(container.querySelectorAll('nav button')).map((el) =>
      el.getAttribute('data-testid')
    );
    expect(buttons).toEqual([
      'bottom-nav-home',
      'bottom-nav-map',
      'bottom-nav-operations',
      'bottom-nav-menu',
      'bottom-nav-profile',
    ]);
    expect(screen.getByTestId('nav-badge-operations')).toHaveTextContent('3');

    // viewMode="map" hides below-map operations
    const mapOnly = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v43_map_only"
          activePortal="market"
          viewMode="map"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onOpenOperationsTab={vi.fn()}
          onOpenMapTab={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByTestId('market-open-operations-btn')).toBeInTheDocument();
    expect(screen.queryByTestId('operations-open-map-btn')).not.toBeInTheDocument();
    mapOnly.unmount();

    // viewMode="operations" shows operations header with Xəritəyə bax button
    render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v43_ops_only"
          activePortal="market"
          viewMode="operations"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onOpenOperationsTab={vi.fn()}
          onOpenMapTab={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByTestId('operations-open-map-btn')).toBeInTheDocument();
  });

  it('2. Shows ONLY registered markets on the map (0 demo stores by default)', () => {
    const emptyMap = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v43_no_markets"
          activePortal="worker"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(emptyMap.container.querySelectorAll('.wl-market-store-pin').length).toBe(0);
    emptyMap.unmount();

    upsertRegisteredMarketStore({
      ownerUid: 'usr_real_market_43',
      name: 'Real Qeydiyyatlı Market',
      address: 'Bakı, Gənclik m.',
      coords: { lat: 40.401, lng: 49.852 },
      phone: '+994 50 000 11 22',
    });

    const regMap = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v43_one_market"
          activePortal="worker"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(regMap.container.querySelectorAll('.wl-market-store-pin').length).toBe(1);
    regMap.unmount();
  });

  it('3. Displays an X dismiss button on ALL cancelled/rejected orders in MarketMapView, MaterialOrdersTab, and NotificationsModule', () => {
    const created = createMaterialOrder({
      jobId: 'job_v43_rej',
      jobNumber: 901,
      storeId: 'mkt_v43',
      storeName: 'Test Market',
      workerName: 'Orxan Usta',
      employerName: 'Elçin',
      itemsSummary: '10m kabel',
      totalAmount: 20,
      deliveryMethod: 'delivery',
      actorUid: 'usr_v43_worker',
    })[0];
    const rejectedOrders = rejectMaterialOrder(created.id, 'employer', 'Usta sifarişi ləğv etdi.');

    // MarketMapView shows X button and removes order cleanly when clicked
    const mktView = render(
      <Wrapper>
        <MarketMapView
          contactPhone="+994 50 000 00 00"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId="mkt_v43"
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={[]}
          marketPromos={[]}
          onPromosUpdated={vi.fn()}
          marketOrders={rejectedOrders}
          onOrdersUpdated={vi.fn()}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </Wrapper>
    );
    expect(screen.getByTestId(`market-order-notif-card-${created.id}`)).toBeInTheDocument();
    expect(screen.getByTestId('market-clear-all-rejected-btn')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId(`dismiss-market-notif-${created.id}`));
    expect(screen.queryByTestId(`market-order-notif-card-${created.id}`)).not.toBeInTheDocument();
    mktView.unmount();

    // Clear dismissed state and verify MaterialOrdersTab + NotificationsModule also expose X buttons
    window.localStorage.removeItem('wl_draft_v4:market_dismissed_notif_ids');
    const tabView = render(
      <Wrapper>
        <MaterialOrdersTab
          activePortal="market"
          isMarketOwner
          orders={rejectedOrders}
          requestedOrders={[]}
          callouts={[]}
          standbyCourier={{
            qrCode: 'QR1',
            courierName: 'Kuryer',
            courierAvatarUrl: '',
            courierPhone: '',
            courierVehicle: 'Sedan',
            courierVehicleBrand: 'Prius',
            courierVehicleColor: 'Ağ',
            courierVehiclePlate: '99-XX-001',
            courierVehiclePhotoUrl: '',
            courierRating: 5,
            courierCoords: { lat: 40.4, lng: 49.86 },
            updatedAtIso: new Date().toISOString(),
          }}
          marketLimitReached={false}
          onApproveOrder={vi.fn()}
          onRejectOrder={vi.fn()}
          onDispatchPickup={vi.fn()}
          onDispatchCourierDirect={vi.fn()}
          onOpenQrScanner={vi.fn()}
          onSendMessage={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByTestId(`dismiss-material-order-${created.id}`)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId(`dismiss-material-order-${created.id}`));
    expect(screen.queryByTestId(`dismiss-material-order-${created.id}`)).not.toBeInTheDocument();
    tabView.unmount();

    // NotificationsModule includes rejected order notification with visible X button
    const notifView = render(
      <Wrapper>
        <NotificationsModule
          activePortal="market"
          jobs={[]}
          marketOrders={rejectedOrders}
          callouts={[]}
          wallet={EMPTY_WALLET}
          onNavigateTarget={vi.fn()}
        />
      </Wrapper>
    );
    expect(
      screen.getByTestId(`notif-dismiss-btn-notif-mkt-rejected-${created.id}`)
    ).toBeInTheDocument();
    notifView.unmount();
  });

  it('4. Renders all-in-one per-worker accepted-order workspace with items, inline chat, vehicle picker, and isolated courier callout', () => {
    const o1 = createMaterialOrder({
      jobId: 'job_v43_w1',
      jobNumber: 910,
      storeId: 'mkt_v43_ws',
      storeName: 'Usta Market',
      workerName: 'Kamran Usta',
      employerName: 'Aynur',
      itemsSummary: '3 ədəd avtomat, 20m kabel',
      totalAmount: 45,
      deliveryMethod: 'delivery',
      actorUid: 'usr_v43_worker_1',
    })[0];
    updateMaterialOrderDetails(o1.id, {
      itemsList: ['3 ədəd avtomat', '20m kabel'],
      deliveryMethodSelectedByWorker: false,
    });
    advanceMaterialOrderStatus(o1.id, 'employer_approved', 'market', 'Qəbul edildi');

    function MarketHarness() {
      const [orders, setOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());
      const [callouts, setCallouts] = useState<CourierCallout[]>(() => loadCourierCallouts());
      return (
        <MarketMapView
          contactPhone="+994 50 111 22 33"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId="mkt_v43_ws"
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={[]}
          marketPromos={[]}
          onPromosUpdated={vi.fn()}
          marketOrders={orders}
          onOrdersUpdated={setOrders}
          courierCallouts={callouts}
          onCalloutsUpdated={setCallouts}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      );
    }

    render(
      <Wrapper>
        <MarketHarness />
      </Wrapper>
    );

    const ws = screen.getByTestId(`market-worker-workspace-${o1.id}`);
    expect(ws).toHaveTextContent('3 ədəd avtomat');
    expect(ws).toHaveTextContent('20m kabel');

    // Inline private chat works inside that worker's card
    fireEvent.change(screen.getByTestId(`market-order-chat-input-${o1.id}`), {
      target: { value: 'Mallar hazırdır' },
    });
    fireEvent.click(screen.getByTestId(`market-order-chat-send-${o1.id}`));
    expect(ws).toHaveTextContent('Mallar hazırdır');

    // Select vehicle & call courier directly from inside that worker's card
    fireEvent.click(screen.getByTestId(`market-order-vehicle-${o1.id}-truck`));
    fireEvent.click(screen.getByTestId(`market-order-call-courier-btn-${o1.id}`));

    const callouts = loadCourierCallouts();
    expect(callouts.length).toBe(1);
    expect(callouts[0].linkedOrderId).toBe(o1.id);
    expect(callouts[0].vehicleType).toBe('truck');
  });

  it('5. Notifies Market immediately when Worker clicks "Kuryerlə göndər" or "Özüm götürəcəm"', () => {
    const o = createMaterialOrder({
      jobId: 'job_v43_deliv',
      jobNumber: 920,
      storeId: 'mkt_v43_d',
      storeName: 'Bakı Market',
      workerName: 'Tural Usta',
      employerName: 'Vüqar',
      itemsSummary: '15m boru',
      totalAmount: 30,
      deliveryMethod: 'pickup',
      actorUid: 'usr_v43_worker_2',
    })[0];
    const approved = advanceMaterialOrderStatus(o.id, 'employer_approved', 'market', 'Təsdiqləndi');
    const target = approved.find((x) => x.id === o.id)!;

    const workerView = render(
      <Wrapper>
        <WorkerMarketPrivateOrderPanel
          order={target}
          storeName="Bakı Market"
          onOrdersUpdated={vi.fn()}
          onBack={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    // Worker selects "Kuryerlə göndər"
    fireEvent.click(screen.getByTestId('worker-delivery-courier-btn'));
    const afterCourier = loadMarketOrders();
    const updatedOrder = afterCourier.find((x) => x.id === o.id)!;
    expect(updatedOrder.deliveryMethod).toBe('delivery');
    expect(updatedOrder.deliveryMethodSelectedByWorker).toBe(true);

    // Verify notification builder emits delivery choice notification for Market
    const mktNotifs = buildWorkLifeNotifications({
      jobs: [],
      marketOrders: afterCourier,
      callouts: [],
      wallet: EMPTY_WALLET,
      activePortal: 'market',
    });
    expect(mktNotifs.some((n) => n.id === `notif-mkt-delivery-choice-${o.id}-delivery`)).toBe(true);

    // MarketMapView renders top alert banner AND per-card notice
    const mktView = render(
      <Wrapper>
        <MarketMapView
          contactPhone="+994 50 000 00 00"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId="mkt_v43_d"
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={[]}
          marketPromos={[]}
          onPromosUpdated={vi.fn()}
          marketOrders={afterCourier}
          onOrdersUpdated={vi.fn()}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </Wrapper>
    );
    expect(screen.getByTestId(`market-courier-needed-banner-${o.id}`)).toBeInTheDocument();
    expect(screen.getByTestId(`market-order-delivery-notice-${o.id}`)).toHaveTextContent(
      'Usta malı kuryerlə göndərməyi seçdi'
    );
    mktView.unmount();

    // Switching to "Özüm götürəcəm" flips Market's notice
    fireEvent.click(screen.getByTestId('worker-delivery-pickup-btn'));
    const afterPickup = loadMarketOrders();
    const mktPickupView = render(
      <Wrapper>
        <MarketMapView
          contactPhone="+994 50 000 00 00"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId="mkt_v43_d"
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={[]}
          marketPromos={[]}
          onPromosUpdated={vi.fn()}
          marketOrders={afterPickup}
          onOrdersUpdated={vi.fn()}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </Wrapper>
    );
    expect(screen.queryByTestId(`market-courier-needed-banner-${o.id}`)).not.toBeInTheDocument();
    expect(screen.getByTestId(`market-order-delivery-notice-${o.id}`)).toHaveTextContent(
      'Usta özü götürəcək'
    );
    mktPickupView.unmount();
    workerView.unmount();
  });
});
