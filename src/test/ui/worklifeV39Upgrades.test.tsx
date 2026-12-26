import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { NotificationsModule } from '../../modules/notifications/NotificationsModule.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { WorkerMapView } from '../../modules/map/components/WorkerMapView.tsx';
import { MenuScreen } from '../../modules/menu/MenuScreen.tsx';
import {
  MARKET_STORES,
  createMaterialOrder,
  loadMarketOrders,
  loadWallet,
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
  id: 'job_v39_1',
  jobNumber: 901,
  employerId: 'emp_v39_1',
  employerName: 'Kamran İşsahibi',
  employerMaskedProxy: '+994 ** *** ** 91',
  professionId: 'electrician',
  title: 'Elektrik quraşdırma işi',
  exactAddressNote: 'Bakı, Nərimanov',
  approxCoords: { lat: 40.4028, lng: 49.8698 },
  exactCoords: { lat: 40.4028, lng: 49.8698 },
  price: 120,
  currencySymbol: '₼',
  paymentMethod: 'cash',
  urgent: false,
  status: 'assigned',
  selectedWorkerId: 'demo_worker_01',
  showMarketsToWorker: true,
  handoverPin: '6142',
  reservations: [],
  createdAtIso: '2026-12-21T11:00:00.000Z',
};

describe('WorkLife v39 Upgrades Verification', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1. Shows inline Əlaqəni qəbul et button in Market notification, approves contact, and notifies Usta immediately', () => {
    const ordersAfterCreate = createMaterialOrder({
      jobId: sampleAssignedJob.id,
      jobNumber: sampleAssignedJob.jobNumber,
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      workerId: 'demo_worker_01',
      workerName: 'Rəşad Usta',
      workerPhone: '+994 50 111 22 33',
      employerName: sampleAssignedJob.employerName,
      jobAddress: sampleAssignedJob.exactAddressNote,
      jobCoords: sampleAssignedJob.exactCoords,
      itemsSummary: 'Usta ilə ilkin əlaqə — material siyahısı hazırlanır',
      totalAmount: 25,
      deliveryMethod: 'delivery',
      paymentMethod: 'cash',
      workerConfirmed: true,
      actorUid: 'demo_worker_01',
    });

    const createdOrd = ordersAfterCreate[0];
    let latestOrders: MaterialOrder[] = ordersAfterCreate;
    const onOrdersChanged = vi.fn((next: MaterialOrder[]) => {
      latestOrders = next;
    });
    const onShowToast = vi.fn();

    const mktNotifView = render(
      <Wrapper>
        <NotificationsModule
          activePortal="market"
          jobs={[sampleAssignedJob]}
          marketOrders={ordersAfterCreate}
          callouts={[]}
          wallet={loadWallet()}
          onNavigateTarget={vi.fn()}
          onMarketOrdersChanged={onOrdersChanged}
          onShowToast={onShowToast}
        />
      </Wrapper>
    );

    const acceptBtn = screen.getByTestId(`notif-accept-contact-btn-${createdOrd.id}`);
    expect(acceptBtn).toHaveTextContent(/Əlaqəni qəbul et/i);
    expect(screen.getByTestId(`notif-reject-contact-btn-${createdOrd.id}`)).toBeInTheDocument();

    fireEvent.click(acceptBtn);

    expect(onOrdersChanged).toHaveBeenCalledTimes(1);
    const updatedOrd = latestOrders.find((o) => o.id === createdOrd.id)!;
    expect(updatedOrd.status).toBe('employer_approved');
    expect(updatedOrd.approvedAtIso).toBeTruthy();
    expect(onShowToast).toHaveBeenCalledWith(expect.stringContaining('əlaqə qəbul edildi'));
    mktNotifView.unmount();

    // Usta immediately sees "Market əlaqəni təsdiqlədi" notification with Marketlə chat button
    const workerNotifView = render(
      <Wrapper>
        <NotificationsModule
          activePortal="worker"
          jobs={[sampleAssignedJob]}
          marketOrders={loadMarketOrders()}
          callouts={[]}
          wallet={loadWallet()}
          onNavigateTarget={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByText(/Market əlaqəni təsdiqlədi/i)).toBeInTheDocument();
    expect(screen.getByTestId(`notif-open-market-chat-btn-${createdOrd.id}`)).toBeInTheDocument();
    workerNotifView.unmount();

    // Usta immediately sees green confirmation banner on WorkerMapView
    const workerMapView = render(
      <Wrapper>
        <WorkerMapView
          currentUid="demo_worker_01"
          currentName="Rəşad Usta"
          contactPhone="+994 50 111 22 33"
          whatsappPhone="+994 50 111 22 33"
          email="usta.v39@worklife.az"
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
          marketOrders={latestOrders}
          onOrdersUpdated={vi.fn()}
          onReserveJob={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={vi.fn(() => true)}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="mock-map" />}
        />
      </Wrapper>
    );
    const approvedBanner = screen.getByTestId(
      `worker-market-contact-approved-banner-${createdOrd.id}`
    );
    expect(approvedBanner).toHaveTextContent(/əlaqəni təsdiqlədi/i);
    expect(
      screen.getByTestId(`worker-approved-banner-chat-btn-${createdOrd.id}`)
    ).toBeInTheDocument();
    workerMapView.unmount();

    // Usta also sees "✓ Əlaqə təsdiqləndi" badge inside MenuScreen nearby markets
    render(
      <Wrapper>
        <MenuScreen
          subView="hub"
          onChangeSubView={vi.fn()}
          activePortal="worker"
          jobs={[sampleAssignedJob]}
          orders={latestOrders}
          callouts={[]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(
      screen.getByTestId(`menu-worker-market-approved-badge-${createdOrd.id}`)
    ).toHaveTextContent(/Əlaqə təsdiqləndi/i);
  });

  it('2. Allows Market to accept incoming contact directly from the MarketMapView flashing alert banner', () => {
    const ordersAfterCreate = createMaterialOrder({
      jobId: sampleAssignedJob.id,
      jobNumber: sampleAssignedJob.jobNumber,
      storeId: MARKET_STORES[0].id,
      storeName: MARKET_STORES[0].name,
      workerId: 'demo_worker_01',
      workerName: 'Rəşad Usta',
      employerName: sampleAssignedJob.employerName,
      itemsSummary: '15m kabel lazımdır',
      totalAmount: 30,
      deliveryMethod: 'delivery',
      paymentMethod: 'cash',
      workerConfirmed: true,
      actorUid: 'demo_worker_01',
    });
    const ord = ordersAfterCreate[0];
    let latestOrders = ordersAfterCreate;
    const onOrdersUpdated = vi.fn((next: MaterialOrder[]) => {
      latestOrders = next;
    });

    render(
      <Wrapper>
        <MarketMapView
          contactPhone="+994 50 100 20 30"
          dailyOrderLimit={null}
          marketLayer="promos"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId={MARKET_STORES[0].id}
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={[sampleAssignedJob]}
          marketPromos={[]}
          onPromosUpdated={vi.fn()}
          marketOrders={ordersAfterCreate}
          onOrdersUpdated={onOrdersUpdated}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="mock-map" />}
        />
      </Wrapper>
    );

    const bannerAcceptBtn = screen.getByTestId(`market-banner-accept-contact-btn-${ord.id}`);
    expect(bannerAcceptBtn).toHaveTextContent(/Əlaqəni qəbul et/i);
    fireEvent.click(bannerAcceptBtn);

    expect(onOrdersUpdated).toHaveBeenCalledTimes(1);
    expect(latestOrders.find((o) => o.id === ord.id)?.status).toBe('employer_approved');
  });
});
