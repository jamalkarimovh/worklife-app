import { useState, type ReactNode } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PortalId } from '../../core/countryConfig.ts';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider, useAuth } from '../../modules/auth/AuthModule.tsx';
import {
  CustomWorkLifeMap,
  getEmployerApprovedWorkerMarkers,
} from '../../modules/map/CustomWorkLifeMap.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { MarketWorkerRequestsModal } from '../../modules/market/components/MarketWorkerRequestsModal.tsx';
import { MenuScreen } from '../../modules/menu/MenuScreen.tsx';
import { WorkerJobSheet } from '../../modules/worker/WorkerJobSheet.tsx';
import {
  MARKET_STORES,
  approveWorkerForJob,
  createCourierCallout,
  createJobListing,
  createMaterialOrder,
  loadCourierCallouts,
  loadJobs,
  loadMarketOrders,
  markCourierArrived,
  markWorkerArrivedAtJob,
  reserveJobByWorker,
  type CourierCallout,
  type JobListing,
  type MaterialOrder,
} from '../../services/worklifeStore.ts';

function Shell({
  portal = 'employer',
  children,
}: {
  portal?: PortalId;
  children: ReactNode;
}) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider instanceId={`v8_test_${portal}`} defaultPresetPortal={portal} allowMultiPortalDemo>
          {children}
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('WorkLife v8: 5 Targeted Minimal Fixes', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1. Employer map displays ONLY the approved worker location and hides unrelated workers/pins', () => {
    function EmployerMapTestHarness() {
      const { account } = useAuth();
      const [jobs] = useState<JobListing[]>(() => {
        const employerUid = account?.uid ?? 'usr_guest';
        const job = createJobListing({
          professionId: 'electrician',
          title: 'Panel təmiri',
          exactAddressNote: 'Nərimanov, Atatürk pr. 12',
          exactCoords: { lat: 40.4093, lng: 49.8671 },
          price: 90,
          paymentMethod: 'cash',
          urgent: false,
          employerId: employerUid,
          employerName: 'Kamal bəy',
        });

        reserveJobByWorker(job.id, {
          workerId: 'wrk_approved_1',
          workerName: 'Rəşad Usta',
          professionId: 'electrician',
          rating: 4.9,
          completedJobs: 40,
          verified: true,
          etaMinutes: 7,
          maskedProxy: 'WL-A1',
          workerCoords: { lat: 40.3888, lng: 49.8444 },
        });
        reserveJobByWorker(job.id, {
          workerId: 'wrk_unrelated_2',
          workerName: 'Orxan Kənar',
          professionId: 'electrician',
          rating: 4.4,
          completedJobs: 5,
          verified: true,
          etaMinutes: 15,
          maskedProxy: 'WL-U2',
          workerCoords: { lat: 40.3711, lng: 49.8111 },
        });
        approveWorkerForJob(job.id, 'wrk_approved_1', employerUid);
        return loadJobs();
      });

      const approvedMarkers = getEmployerApprovedWorkerMarkers(jobs);
      expect(approvedMarkers).toHaveLength(1);
      expect(approvedMarkers[0].workerId).toBe('wrk_approved_1');
      expect(approvedMarkers[0].coords).toEqual({ lat: 40.3888, lng: 49.8444 });

      return (
        <CustomWorkLifeMap
          persistenceScope="v8_emp_map"
          activePortal="employer"
          jobs={jobs}
          selectedProfession="all"
          defaultPosition={{ lat: 40.4093, lng: 49.8671 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onShowToast={vi.fn()}
        />
      );
    }

    const { container } = render(
      <Shell portal="employer">
        <EmployerMapTestHarness />
      </Shell>
    );

    const approvedPins = container.querySelectorAll('.wl-approved-worker-pin');
    expect(approvedPins).toHaveLength(1);
    expect(approvedPins[0].textContent).toContain('Rəşad');
    expect(approvedPins[0].textContent).not.toContain('Orxan');
    expect(container.querySelectorAll('.wl-emp-pin')).toHaveLength(0);
    expect(container.querySelectorAll('.wl-job-pin')).toHaveLength(0);
  });

  it('2. Worker clicking "Çatdım" hides "Ünvana get", Google Maps, and Taxi (Bolt/Uber/Waze) buttons', async () => {
    const user = userEvent.setup();
    const job = createJobListing({
      professionId: 'plumber',
      title: 'Kran quraşdırılması',
      exactAddressNote: 'Yasamal, Şərifzadə 44',
      exactCoords: { lat: 40.3768, lng: 49.8262 },
      price: 55,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_w2',
      employerName: 'Səməd',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_w2',
      workerName: 'Murad Usta',
      professionId: 'plumber',
      rating: 4.8,
      completedJobs: 18,
      verified: true,
      etaMinutes: 8,
      maskedProxy: 'WL-W2',
    });
    approveWorkerForJob(job.id, 'wrk_w2', 'emp_w2');

    function WorkerHarness() {
      const [jobs, setJobs] = useState<JobListing[]>(() => loadJobs());
      const currentJob = jobs.find((j) => j.id === job.id)!;
      return (
        <Shell portal="worker">
          <WorkerJobSheet
            job={currentJob}
            workerOrigin={{ lat: 40.37, lng: 49.82 }}
            distanceKm={1.4}
            currentWorkerUid="wrk_w2"
            isEmployerView={false}
            onReserve={vi.fn()}
            onSendMaterialOrder={vi.fn()}
            onMarkArrived={(jid) => {
              setJobs(markWorkerArrivedAtJob(jid, 'wrk_w2'));
            }}
            onCompleteWithPin={vi.fn(() => true)}
            onClose={vi.fn()}
          />
        </Shell>
      );
    }

    render(<WorkerHarness />);

    // Before arrival: "Ünvana get", GMap (after toggle), and Bolt/Uber/Waze are visible
    const goToBtn = screen.getByTestId(`worker-go-to-address-btn-${job.id}`);
    expect(goToBtn).toBeInTheDocument();
    await user.click(goToBtn);
    expect(screen.getByTestId(`worker-navigation-options-${job.id}`)).toBeInTheDocument();
    expect(screen.getByText(/Google Maps/i)).toBeInTheDocument();
    expect(screen.getByTestId('external-launch-bolt')).toBeInTheDocument();
    expect(screen.getByTestId('external-launch-uber')).toBeInTheDocument();
    expect(screen.getByTestId('external-launch-waze')).toBeInTheDocument();

    // Press "Çatdım" -> "Çatdım" disappears, as do navigation buttons
    await user.click(screen.getByTestId(`job-bar-arrived-btn-${job.id}`));
    expect(screen.queryByTestId(`job-bar-arrived-btn-${job.id}`)).not.toBeInTheDocument();
    expect(screen.queryByTestId(`job-bar-arrived-done-${job.id}`)).not.toBeInTheDocument();

    // After arrival: "Ünvana get", Google Maps, Bolt, Uber, Waze MUST be hidden
    expect(screen.queryByTestId(`worker-go-to-address-btn-${job.id}`)).not.toBeInTheDocument();
    expect(screen.queryByTestId(`worker-navigation-options-${job.id}`)).not.toBeInTheDocument();
    expect(screen.queryByText(/Google Maps/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId('external-launch-bolt')).not.toBeInTheDocument();
    expect(screen.queryByTestId('external-launch-uber')).not.toBeInTheDocument();
    expect(screen.queryByTestId('external-launch-waze')).not.toBeInTheDocument();
  });

  it('3. Market "Əlaqədən imtina et" button rejects contact and removes notification in both MarketMapView and MarketWorkerRequestsModal', async () => {
    const user = userEvent.setup();
    const store = MARKET_STORES[0];
    createMaterialOrder({
      jobId: 'job_r1',
      jobNumber: 801,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Kamil Usta',
      workerPhone: '+994 50 111 22 33',
      employerName: 'Elvin',
      jobAddress: 'Bakı, Nizami 15',
      itemsSummary: 'Usta əlaqə sorğusu',
      totalAmount: 25,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_r1',
    });
    createMaterialOrder({
      jobId: 'job_r2',
      jobNumber: 802,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Tural Usta',
      workerPhone: '+994 55 222 33 44',
      employerName: 'Rauf',
      jobAddress: 'Bakı, Xətai 8',
      itemsSummary: 'Usta əlaqə sorğusu 2',
      totalAmount: 25,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_r2',
    });

    function MarketRejectHarness() {
      const [orders, setOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());
      const [selectedId, setSelectedId] = useState<string | null>(() => orders[0]?.id ?? null);
      const requested = orders.filter((o) => o.status === 'requested');

      return (
        <Shell portal="market">
          <MarketMapView
            accountUid="demo_market_01"
            contactPhone="+994 50 555 55 55"
            dailyOrderLimit={null}
            marketLayer="deliveries"
            onChangeMarketLayer={vi.fn()}
            selectedStoreId={store.id}
            selectedMarketWorkerOrderId={selectedId}
            onSelectWorkerOrder={setSelectedId}
            onCloseSelectedWorkerOrder={() => setSelectedId(null)}
            jobs={[]}
            marketPromos={[]}
            onPromosUpdated={vi.fn()}
            marketOrders={orders}
            onOrdersUpdated={setOrders}
            courierCallouts={[]}
            onCalloutsUpdated={vi.fn()}
            onShowToast={vi.fn()}
            renderMapCanvas={() => <div />}
          />
          <MarketWorkerRequestsModal
            inline
            requestedOrders={requested}
            selectedStoreId={store.id}
            onOrdersUpdated={setOrders}
            onShowToast={vi.fn()}
            onClose={vi.fn()}
          />
        </Shell>
      );
    }

    render(<MarketRejectHarness />);

    const [ord2, ord1] = loadMarketOrders();

    // 3a: Reject from MarketMapView card beside "Əlaqəni qəbul et"
    expect(screen.getByTestId('market-approve-worker-order-btn')).toBeInTheDocument();
    const mapRejectBtn = screen.getByTestId('market-reject-worker-order-btn');
    expect(mapRejectBtn).toHaveTextContent(/Əlaqədən imtina et/i);
    await user.click(mapRejectBtn);

    expect(screen.queryByTestId('market-selected-worker-card')).not.toBeInTheDocument();
    expect(loadMarketOrders().find((o) => o.id === ord2.id)?.status).toBe('rejected');

    // 3b: Reject remaining request from MarketWorkerRequestsModal beside "Əlaqəni qəbul et"
    const modalRejectBtn = screen.getByTestId(`market-reject-contact-btn-${ord1.id}`);
    expect(screen.getByTestId(`market-accept-contact-btn-${ord1.id}`)).toBeInTheDocument();
    await user.click(modalRejectBtn);

    expect(screen.queryByTestId(`market-request-card-${ord1.id}`)).not.toBeInTheDocument();
    expect(loadMarketOrders().find((o) => o.id === ord1.id)?.status).toBe('rejected');
  });

  it('4 & 5. Accepted worker info & job address persist in Market Menyu and dismiss via X; arrived courier notification in Market Menyu dismisses via X', async () => {
    const user = userEvent.setup();
    const store = MARKET_STORES[0];

    const ordersAfterCreate = createMaterialOrder({
      jobId: 'job_m4',
      jobNumber: 904,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Rəşad Elektrik',
      workerPhone: '+994 50 444 55 66',
      employerName: 'Anar',
      jobAddress: 'Bakı, Yasamal, İnşaatçılar pr. 22',
      itemsSummary: 'Usta ilə əlaqə',
      totalAmount: 25,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_m4',
    });
    const orderId = ordersAfterCreate[0].id;

    const createdCallouts = createCourierCallout({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storeCoords: store.coords,
    });
    const calloutId = createdCallouts[0].id;
    markCourierArrived(calloutId);

    function MarketAcceptAndMenuHarness() {
      const [orders, setOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());
      const [selectedId, setSelectedId] = useState<string | null>(orderId);
      const [callouts, setCallouts] = useState<CourierCallout[]>(() => loadCourierCallouts());

      return (
        <Shell portal="market">
          <MarketMapView
            accountUid="demo_market_01"
            contactPhone="+994 50 555 55 55"
            dailyOrderLimit={null}
            marketLayer="deliveries"
            onChangeMarketLayer={vi.fn()}
            selectedStoreId={store.id}
            selectedMarketWorkerOrderId={selectedId}
            onSelectWorkerOrder={setSelectedId}
            onCloseSelectedWorkerOrder={() => setSelectedId(null)}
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
          <MenuScreen
            subView="hub"
            onChangeSubView={vi.fn()}
            activePortal="market"
            jobs={[]}
            orders={orders}
            callouts={callouts}
            selectedProfession="all"
            openCountsByProfession={{}}
            onSelectProfession={vi.fn()}
            onOrdersChanged={setOrders}
            onCalloutsChanged={setCallouts}
            onProceedToMap={vi.fn()}
            onShowToast={vi.fn()}
          />
        </Shell>
      );
    }

    render(<MarketAcceptAndMenuHarness />);

    // Market accepts contact from the notification card
    await user.click(screen.getByTestId('market-approve-worker-order-btn'));

    // Item 4: Worker details + job address appear actively inside Market Menyu
    const acceptedCard = screen.getByTestId(`market-menu-accepted-contact-${orderId}`);
    expect(within(acceptedCard).getByText(/Rəşad Elektrik/i)).toBeInTheDocument();
    expect(within(acceptedCard).getByText(/Bakı, Yasamal, İnşaatçılar pr\. 22/i)).toBeInTheDocument();

    // Dismissing accepted contact card with X removes it from Market Menyu
    await user.click(screen.getByTestId(`dismiss-market-menu-contact-${orderId}`));
    expect(screen.queryByTestId(`market-menu-accepted-contact-${orderId}`)).not.toBeInTheDocument();

    // Item 5: Arrived courier card inside Market Menyu has active X button that clears it from Menyu
    const menuArrivedCard = screen.getByTestId(`market-menu-arrived-card-${calloutId}`);
    expect(menuArrivedCard).toBeInTheDocument();
    await user.click(screen.getByTestId(`dismiss-market-menu-arrived-${calloutId}`));
    expect(screen.queryByTestId(`market-menu-arrived-card-${calloutId}`)).not.toBeInTheDocument();
  });
});
