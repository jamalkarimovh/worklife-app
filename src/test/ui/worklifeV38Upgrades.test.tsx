import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider, useAuth } from '../../modules/auth/AuthContext.tsx';
import { CustomWorkLifeMap } from '../../modules/map/CustomWorkLifeMap.tsx';
import { WorkerMapView } from '../../modules/map/components/WorkerMapView.tsx';
import { MenuScreen, type MenuSubView } from '../../modules/menu/MenuScreen.tsx';
import {
  MARKET_STORES,
  createCustomMarketStore,
  type JobListing,
  type MaterialOrder,
} from '../../services/worklifeStore.ts';
import { useEffect, useState } from 'react';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

const openJob: JobListing = {
  id: 'job_open_v38',
  jobNumber: 801,
  employerId: 'emp_v38_1',
  employerName: 'Elçin İşsahibi',
  employerMaskedProxy: '+994 ** *** ** 11',
  professionId: 'electrician',
  title: 'Lüstr montajı və xətt yoxlaması',
  exactAddressNote: 'Yasamal rayonu, Şərifzadə 12',
  approxCoords: { lat: 40.3912, lng: 49.8455 },
  exactCoords: { lat: 40.3912, lng: 49.8455 },
  price: 95,
  currencySymbol: '₼',
  paymentMethod: 'cash',
  urgent: true,
  status: 'open',
  selectedWorkerId: null,
  handoverPin: '5190',
  reservations: [],
  createdAtIso: '2026-12-21T10:00:00.000Z',
};

const assignedJob: JobListing = {
  ...openJob,
  id: 'job_assigned_v38',
  jobNumber: 802,
  title: 'Avtomat qutusunun yenilənməsi',
  exactAddressNote: 'Nərimanov rayonu, Təbriz 44',
  status: 'assigned',
  selectedWorkerId: 'demo_worker_01',
};

const linkedOrder: MaterialOrder = {
  id: 'ord_v38_1',
  jobId: assignedJob.id,
  jobNumber: 802,
  storeId: MARKET_STORES[0].id,
  storeName: MARKET_STORES[0].name,
  workerId: 'demo_worker_01',
  workerName: 'Rəşad Usta',
  employerName: 'Elçin İşsahibi',
  jobAddress: 'Nərimanov rayonu, Təbriz 44',
  itemsSummary: '4 ədəd avtomat açar',
  totalAmount: 65,
  deliveryMethod: 'delivery',
  status: 'dispatched',
  messages: [],
  createdAtIso: '2026-12-21T10:15:00.000Z',
};

function SignedInWorkerMenuHarness({
  jobs,
  orders,
}: {
  jobs: JobListing[];
  orders: MaterialOrder[];
}) {
  const { account, signInWithCredentials } = useAuth();
  const [subView, setSubView] = useState<MenuSubView>('hub');

  useEffect(() => {
    if (!account) {
      void signInWithCredentials({
        identifier: 'usta.v38@worklife.az',
        fullName: 'Rəşad Usta',
        phone: '+994 50 555 44 33',
        portal: 'worker',
        ownedPortals: ['employer', 'worker'],
      });
    }
  }, [account, signInWithCredentials]);

  if (!account) return null;

  const jobsForWorker = jobs.map((j) =>
    j.id === assignedJob.id
      ? { ...j, selectedWorkerId: account.uid }
      : j.id === openJob.id
        ? {
            ...j,
            reservations: [
              {
                workerId: account.uid,
                workerName: account.displayName,
                professionId: j.professionId,
                rating: 4.9,
                completedJobs: 12,
                verified: true,
                etaMinutes: 10,
                maskedProxy: 'WL-TST',
                status: 'pending' as const,
                reservedAtIso: '2026-12-21T10:10:00.000Z',
              },
            ],
          }
        : j
  );

  return (
    <MenuScreen
      subView={subView}
      onChangeSubView={setSubView}
      activePortal="worker"
      jobs={jobsForWorker}
      orders={orders}
      callouts={[]}
      selectedProfession="all"
      openCountsByProfession={{ electrician: 1 }}
      onSelectProfession={vi.fn()}
      onOrdersChanged={vi.fn()}
      onFocusJobOnMap={vi.fn()}
      onMarkWorkerArrived={vi.fn()}
      onVerifyJobPin={vi.fn(() => true)}
      onCompleteJobWithPin={vi.fn(() => true)}
      onProceedToMap={vi.fn()}
      onShowToast={vi.fn()}
    />
  );
}

describe('WorkLife v38 Upgrades Verification', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1. Opens Usta İcra olunan işlər with full ongoing job details, material orders, controls, and pending reservations', async () => {
    render(
      <Wrapper>
        <SignedInWorkerMenuHarness jobs={[openJob, assignedJob]} orders={[linkedOrder]} />
      </Wrapper>
    );

    const card = await screen.findByTestId('menu-worker-inprogress-card');
    expect(card).toHaveTextContent('2');
    fireEvent.click(card);

    await waitFor(() => {
      expect(screen.getByTestId('menu-in-progress-jobs-view')).toBeInTheDocument();
    });

    const details = screen.getByTestId(`worker-inprogress-details-${assignedJob.id}`);
    expect(details).toHaveTextContent('Elçin İşsahibi');
    expect(details).toHaveTextContent('Nərimanov rayonu, Təbriz 44');
    expect(details).toHaveTextContent(MARKET_STORES[0].name);
    expect(details).toHaveTextContent('4 ədəd avtomat açar');
    expect(screen.getByTestId(`worker-inprogress-map-btn-${assignedJob.id}`)).toBeInTheDocument();
    expect(screen.getByTestId(`worker-inprogress-chat-btn-${assignedJob.id}`)).toBeInTheDocument();
    expect(screen.getByTestId(`worker-inprogress-arrived-btn-${assignedJob.id}`)).toBeInTheDocument();
    expect(
      screen.getByTestId(`worker-inprogress-materials-btn-${assignedJob.id}`)
    ).toBeInTheDocument();

    const pending = screen.getByTestId('menu-worker-pending-reservations');
    expect(pending).toHaveTextContent(openJob.title);
  });

  it('2. Renders published job icons AND registered market icons on ALL 4 portal maps (worker, employer, market, delivery)', () => {
    createCustomMarketStore({
      name: 'Qeydiyyatlı Usta Market',
      specialtyAz: 'Elektrik və santexnika',
      address: 'Bakı, Nərimanov',
      coords: { lat: 40.405, lng: 49.865 },
      ownerUid: 'usr_reg_mkt_v38',
    });

    // Worker map (with zero approved jobs!) shows BOTH job icon pins and registered market icon pins
    const workerView = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v38_worker"
          activePortal="worker"
          jobs={[openJob]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    const workerJobPins = workerView.container.querySelectorAll('.wl-job-pin');
    const workerMarketPins = workerView.container.querySelectorAll(
      '.wl-market-store-pin, .wl-market-promo-pin'
    );
    expect(workerJobPins.length).toBeGreaterThanOrEqual(1);
    expect(workerJobPins[0].querySelector('svg')).not.toBeNull();
    expect(workerMarketPins.length).toBe(1);
    expect(workerMarketPins[0].querySelector('svg')).not.toBeNull();
    workerView.unmount();

    // Employer map (no approved worker) shows BOTH open job icons and registered market icons
    const empView = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v38_emp"
          activePortal="employer"
          jobs={[openJob]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(empView.container.querySelectorAll('.wl-emp-pin').length).toBeGreaterThanOrEqual(1);
    expect(
      empView.container.querySelectorAll('.wl-market-store-pin, .wl-market-promo-pin').length
    ).toBe(1);
    empView.unmount();

    // Market map (default promos layer) shows BOTH open job icons and registered market icons
    const mktView = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v38_mkt"
          activePortal="market"
          jobs={[openJob]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(mktView.container.querySelectorAll('.wl-emp-pin').length).toBeGreaterThanOrEqual(1);
    expect(
      mktView.container.querySelectorAll('.wl-market-store-pin, .wl-market-promo-pin').length
    ).toBe(1);
    mktView.unmount();

    // Delivery map shows BOTH open job icons and registered market icons
    const delView = render(
      <Wrapper>
        <CustomWorkLifeMap
          persistenceScope="v38_del"
          activePortal="delivery"
          jobs={[openJob]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.395, lng: 49.855 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(delView.container.querySelectorAll('.wl-emp-pin').length).toBeGreaterThanOrEqual(1);
    expect(
      delView.container.querySelectorAll('.wl-market-store-pin, .wl-market-promo-pin').length
    ).toBe(1);
    delView.unmount();
  });

  it('3. Allows Worker to inspect selected market card without an approved job and open in-progress jobs from map bar', () => {
    const onOpenInProgress = vi.fn();
    render(
      <Wrapper>
        <WorkerMapView
          currentUid="wrk_v38"
          currentName="Rəşad Usta"
          contactPhone="+994 50 555 44 33"
          whatsappPhone="+994 50 555 44 33"
          email="usta.v38@worklife.az"
          userPos={{ lat: 40.395, lng: 49.855 }}
          isOnline
          onToggleOnline={vi.fn()}
          currentTier="standart"
          onSelectTier={vi.fn()}
          radiusKm={10}
          onChangeRadius={vi.fn()}
          selectedProfession="all"
          onSelectProfession={vi.fn()}
          allOpenJobsCount={1}
          workerInProgressCount={2}
          onOpenInProgressInMenu={onOpenInProgress}
          workerVisibleEntries={[]}
          activeEntry={null}
          activeRoadRoute={null}
          onSelectJobId={vi.fn()}
          workerApprovedMarketJobs={[]}
          selectedWorkerMarketId={MARKET_STORES[0].id}
          onCloseSelectedMarket={vi.fn()}
          marketOrders={[]}
          onOrdersUpdated={vi.fn()}
          onReserveJob={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={vi.fn(() => true)}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div data-testid="mock-map" />}
        />
      </Wrapper>
    );

    const mktCard = screen.getByTestId('worker-selected-market-card');
    expect(mktCard).toHaveTextContent(MARKET_STORES[0].name);
    expect(mktCard).toHaveTextContent(MARKET_STORES[0].address);
    expect(mktCard).toHaveTextContent(/Material sifarişi üçün aktiv iş qəbul edin/i);

    const inProgBtn = screen.getByTestId('worker-map-inprogress-btn');
    expect(inProgBtn).toHaveTextContent('2');
    fireEvent.click(inProgBtn);
    expect(onOpenInProgress).toHaveBeenCalledTimes(1);
  });
});
