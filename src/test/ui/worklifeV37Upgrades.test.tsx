import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import {
  AuthProvider,
  DEMO_UNLOCKED_PORTALS,
  DEMO_USER_EMAIL,
  normalizeUserOwnedPortals,
  useAuth,
} from '../../modules/auth/AuthContext.tsx';
import { HomeModule } from '../../modules/portals/HomeModule.tsx';
import { MenuScreen } from '../../modules/menu/MenuScreen.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { DeliveryMapView } from '../../modules/map/components/DeliveryMapView.tsx';
import {
  MARKET_STORES,
  loadCourierCallouts,
  type CourierCallout,
  type JobListing,
  type MaterialOrder,
} from '../../services/worklifeStore.ts';
import type { PortalId } from '../../core/countryConfig.ts';
import { useState } from 'react';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

const sampleOpenJob: JobListing = {
  id: 'job_open_v37',
  jobNumber: 701,
  employerId: 'emp_other_1',
  employerName: 'Kərim İşsahibi',
  employerMaskedProxy: '+994 ** *** ** 01',
  professionId: 'electrician',
  title: 'Elektrik lövhəsi quraşdırılması',
  exactAddressNote: 'Nərimanov rayonu, Atatürk pr. 45',
  approxCoords: { lat: 40.4093, lng: 49.8671 },
  exactCoords: { lat: 40.4093, lng: 49.8671 },
  price: 180,
  currencySymbol: '₼',
  paymentMethod: 'cash',
  urgent: false,
  status: 'open',
  selectedWorkerId: null,
  handoverPin: '4829',
  reservations: [],
  createdAtIso: '2026-12-21T08:00:00.000Z',
};

const sampleAssignedJob: JobListing = {
  ...sampleOpenJob,
  id: 'job_assigned_v37',
  jobNumber: 702,
  title: 'Kabel xəttinin çəkilməsi',
  status: 'assigned',
  selectedWorkerId: 'demo_worker_01',
};

const sampleOrder: MaterialOrder = {
  id: 'ord_v37_1',
  jobId: sampleAssignedJob.id,
  jobNumber: 702,
  storeId: MARKET_STORES[0].id,
  storeName: MARKET_STORES[0].name,
  workerId: 'demo_worker_01',
  workerName: 'Rəşad Usta',
  employerName: 'Kərim İşsahibi',
  jobAddress: 'Atatürk pr. 45',
  itemsSummary: '100m mis kabel',
  totalAmount: 140,
  deliveryMethod: 'delivery',
  status: 'dispatched',
  messages: [],
  createdAtIso: '2026-12-21T09:00:00.000Z',
};

const sampleCallout: CourierCallout = {
  id: 'call_v37_1',
  callNumber: 1,
  storeId: MARKET_STORES[0].id,
  storeName: MARKET_STORES[0].name,
  storeAddress: MARKET_STORES[0].address,
  storeCoords: MARKET_STORES[0].coords,
  storePhone: '+994 50 000 00 01',
  vehicleType: 'pickup',
  courierName: 'Tural Kuryer',
  courierPhone: '+994 50 000 00 02',
  courierPlate: '90-XX-123',
  courierCoords: { lat: 40.405, lng: 49.87 },
  status: 'calling',
  createdAtIso: '2026-12-21T09:10:00.000Z',
};

function DemoPortalHarness() {
  const { account, signInWithCredentials, setActivePortal } = useAuth();
  const [selected, setSelected] = useState<PortalId>('employer');
  const [switchStatus, setSwitchStatus] = useState('');

  return (
    <div>
      <button
        type="button"
        data-testid="trigger-demo-signin"
        onClick={() => {
          void signInWithCredentials({
            identifier: DEMO_USER_EMAIL,
            fullName: 'Demo İstifadəçi',
            phone: '+994 50 111 22 33',
            portal: 'employer',
            ownedPortals: [...DEMO_UNLOCKED_PORTALS],
          });
        }}
      >
        Demo
      </button>
      <button
        type="button"
        data-testid="switch-to-market"
        onClick={() => {
          const res = setActivePortal('market');
          setSwitchStatus(res.ok ? 'market_ok' : res.error || 'err');
        }}
      >
        Switch Market
      </button>
      <button
        type="button"
        data-testid="switch-to-delivery"
        onClick={() => {
          const res = setActivePortal('delivery');
          setSwitchStatus(res.ok ? 'delivery_ok' : res.error || 'err');
        }}
      >
        Switch Delivery
      </button>
      <span data-testid="demo-owned">{(account?.ownedPortals ?? []).join(',')}</span>
      <span data-testid="demo-active">{account?.activePortal ?? ''}</span>
      <span data-testid="demo-switch-status">{switchStatus}</span>
      <HomeModule
        activePortal={selected}
        onSelectPortal={setSelected}
        onOpenMarkets={vi.fn()}
      />
    </div>
  );
}

describe('WorkLife v37 Upgrades Verification', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1. Unlocks employer, worker, market, and delivery for Demo user while keeping company locked and regular users capped at 2', async () => {
    // Regular user cap remains strictly 2 portals
    expect(normalizeUserOwnedPortals(['employer', 'worker', 'market', 'delivery'])).toEqual([
      'employer',
      'worker',
    ]);

    render(
      <Wrapper>
        <DemoPortalHarness />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('trigger-demo-signin'));

    await waitFor(() => {
      expect(screen.getByTestId('demo-owned').textContent).toBe('employer,worker,market,delivery');
    });

    expect(screen.getByTestId('home-portal-card-employer')).not.toBeDisabled();
    expect(screen.getByTestId('home-portal-card-worker')).not.toBeDisabled();
    expect(screen.getByTestId('home-portal-card-market')).not.toBeDisabled();
    expect(screen.getByTestId('home-portal-card-delivery')).not.toBeDisabled();
    expect(screen.getByTestId('home-portal-card-company')).toBeDisabled();
    expect(screen.getByTestId('home-portal-card-company')).toHaveTextContent(
      /Gələcəkdə mümkün olacaq/i
    );

    fireEvent.click(screen.getByTestId('switch-to-market'));
    await waitFor(() => {
      expect(screen.getByTestId('demo-switch-status').textContent).toBe('market_ok');
      expect(screen.getByTestId('demo-active').textContent).toBe('market');
    });

    fireEvent.click(screen.getByTestId('switch-to-delivery'));
    await waitFor(() => {
      expect(screen.getByTestId('demo-switch-status').textContent).toBe('delivery_ok');
      expect(screen.getByTestId('demo-active').textContent).toBe('delivery');
    });
  });

  it('2. Shows both Paylaşılan elanlar and İcra olunan işlər in Usta Menyu and opens both subviews', () => {
    const onChangeSubView = vi.fn();
    const { rerender } = render(
      <Wrapper>
        <MenuScreen
          subView="hub"
          onChangeSubView={onChangeSubView}
          activePortal="worker"
          jobs={[sampleOpenJob, sampleAssignedJob]}
          orders={[sampleOrder]}
          callouts={[sampleCallout]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('menu-worker-published-jobs-card'));
    expect(onChangeSubView).toHaveBeenCalledWith('published_jobs');

    fireEvent.click(screen.getByTestId('menu-worker-inprogress-card'));
    expect(onChangeSubView).toHaveBeenCalledWith('in_progress_jobs');

    rerender(
      <Wrapper>
        <MenuScreen
          subView="published_jobs"
          onChangeSubView={onChangeSubView}
          activePortal="worker"
          jobs={[sampleOpenJob, sampleAssignedJob]}
          orders={[sampleOrder]}
          callouts={[sampleCallout]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByTestId('menu-worker-published-jobs-list')).toBeInTheDocument();
    expect(screen.getByTestId(`worker-published-job-${sampleOpenJob.id}`)).toBeInTheDocument();

    rerender(
      <Wrapper>
        <MenuScreen
          subView="in_progress_jobs"
          onChangeSubView={onChangeSubView}
          activePortal="worker"
          jobs={[sampleOpenJob, sampleAssignedJob]}
          orders={[sampleOrder]}
          callouts={[sampleCallout]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByTestId('menu-worker-inprogress-list')).toBeInTheDocument();
    expect(screen.getByTestId(`worker-inprogress-job-${sampleAssignedJob.id}`)).toBeInTheDocument();
  });

  it('3. Activates İcra olunan işlər for Market and Kuryer Menyu and renders their active items', () => {
    const onChangeSubView = vi.fn();

    // Market hub + subview
    const { rerender } = render(
      <Wrapper>
        <MenuScreen
          subView="hub"
          onChangeSubView={onChangeSubView}
          activePortal="market"
          jobs={[sampleAssignedJob]}
          orders={[sampleOrder]}
          callouts={[sampleCallout]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    fireEvent.click(screen.getByTestId('menu-market-inprogress-card'));
    expect(onChangeSubView).toHaveBeenCalledWith('in_progress_jobs');

    rerender(
      <Wrapper>
        <MenuScreen
          subView="in_progress_jobs"
          onChangeSubView={onChangeSubView}
          activePortal="market"
          jobs={[sampleAssignedJob]}
          orders={[sampleOrder]}
          callouts={[sampleCallout]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByTestId('menu-market-inprogress-list')).toBeInTheDocument();
    expect(screen.getByTestId(`market-inprogress-callout-${sampleCallout.id}`)).toBeInTheDocument();
    expect(screen.getByTestId(`market-inprogress-order-${sampleOrder.id}`)).toBeInTheDocument();

    // Courier hub + subview
    rerender(
      <Wrapper>
        <MenuScreen
          subView="hub"
          onChangeSubView={onChangeSubView}
          activePortal="delivery"
          jobs={[sampleAssignedJob]}
          orders={[sampleOrder]}
          callouts={[sampleCallout]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    fireEvent.click(screen.getByTestId('menu-courier-inprogress-card'));
    expect(screen.getByTestId(`courier-menu-callout-vehicle-${sampleCallout.id}`)).toHaveAttribute(
      'data-vehicle-type',
      'pickup'
    );

    rerender(
      <Wrapper>
        <MenuScreen
          subView="in_progress_jobs"
          onChangeSubView={onChangeSubView}
          activePortal="delivery"
          jobs={[sampleAssignedJob]}
          orders={[sampleOrder]}
          callouts={[sampleCallout]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByTestId('menu-courier-inprogress-list')).toBeInTheDocument();
    expect(screen.getByTestId(`courier-inprogress-vehicle-${sampleCallout.id}`)).toHaveAttribute(
      'data-vehicle-type',
      'pickup'
    );
    expect(screen.getByTestId(`courier-inprogress-order-${sampleOrder.id}`)).toBeInTheDocument();
  });

  it('4. Deactivates Qaimə və Çeklər with Gələcəkdə mümkün olacaq across ALL 4 portals and locks direct subView', () => {
    for (const portal of ['employer', 'worker', 'market', 'delivery'] as const) {
      const { unmount } = render(
        <Wrapper>
          <MenuScreen
            subView="hub"
            onChangeSubView={vi.fn()}
            activePortal={portal}
            jobs={[]}
            orders={[]}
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

      const card = screen.getByTestId('menu-receipts-invoices-card');
      expect(card).toBeDisabled();
      expect(card).toHaveAttribute('data-locked', 'true');
      expect(card).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
      expect(card.nextElementSibling).toBeNull();
      unmount();
    }

    render(
      <Wrapper>
        <MenuScreen
          subView="receipts_invoices"
          onChangeSubView={vi.fn()}
          activePortal="employer"
          jobs={[]}
          orders={[]}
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

    const view = screen.getByTestId('menu-receipts-invoices-view');
    expect(view).toHaveAttribute('data-locked', 'true');
    expect(view).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
  });

  it('5. Lets Market choose a vehicle type icon button when calling a courier and shows that icon on the right side for Courier', () => {
    let latestCallouts: CourierCallout[] = [];
    const onCalloutsUpdated = vi.fn((next: CourierCallout[]) => {
      latestCallouts = next;
    });

    const { unmount } = render(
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
          renderMapCanvas={() => <div data-testid="mock-map" />}
        />
      </Wrapper>
    );

    expect(screen.getByTestId('market-vehicle-type-picker')).toBeInTheDocument();
    const truckBtn = screen.getByTestId('market-vehicle-type-truck');
    fireEvent.click(truckBtn);
    expect(truckBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByTestId('market-call-courier-btn'));

    expect(onCalloutsUpdated).toHaveBeenCalledTimes(1);
    const created = latestCallouts[0] ?? loadCourierCallouts()[0];
    expect(created.vehicleType).toBe('truck');
    unmount();

    render(
      <Wrapper>
        <DeliveryMapView
          courierTier="standart"
          userPos={MARKET_STORES[0].coords}
          courierCallouts={[created]}
          onCalloutsUpdated={vi.fn()}
          selectedCourierCalloutStoreId={created.storeId}
          onSelectCalloutStoreId={vi.fn()}
          courierDispatchedOrders={[]}
          onOrdersUpdated={vi.fn()}
          courierRoadRoutes={{}}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="mock-map" />}
        />
      </Wrapper>
    );

    const badge = screen.getByTestId(`courier-callout-vehicle-icon-${created.id}`);
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveAttribute('data-vehicle-type', 'truck');
    expect(badge).toHaveTextContent(/Yük maşını/i);
  });
});
