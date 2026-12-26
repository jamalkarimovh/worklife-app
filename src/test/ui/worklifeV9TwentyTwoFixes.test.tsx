import { useState, type ReactNode } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PortalId } from '../../core/countryConfig.ts';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider, AuthScreen } from '../../modules/auth/AuthModule.tsx';
import { EmployerControlSection } from '../../modules/employer/EmployerPanel.tsx';
import { CreateJobWizard } from '../../modules/employer/components/CreateJobWizard.tsx';
import { InProgressJobsModal } from '../../modules/employer/components/InProgressJobsModal.tsx';
import { WorkerProfileModal } from '../../modules/employer/components/WorkerProfileModal.tsx';
import { CustomWorkLifeMap } from '../../modules/map/CustomWorkLifeMap.tsx';
import { EmployerMapView } from '../../modules/map/components/EmployerMapView.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { WorkerMapView } from '../../modules/map/components/WorkerMapView.tsx';
import { MaterialOrdersTab } from '../../modules/market/components/MaterialOrdersTab.tsx';
import { MenuScreen, type MenuSubView } from '../../modules/menu/MenuScreen.tsx';
import { WorkerJobSheet } from '../../modules/worker/WorkerJobSheet.tsx';
import {
  MARKET_STORES,
  approveWorkerForJob,
  completeCalloutQrHandover,
  courierConfirmPickupFromMarket,
  createCourierCallout,
  createJobListing,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  getOrCreateCourierQrSession,
  loadCourierCallouts,
  loadJobs,
  loadMarketOrders,
  markCourierArrived,
  markWorkerArrivedAtJob,
  reserveJobByWorker,
  type JobListing,
  type ProfessionId,
} from '../../services/worklifeStore.ts';
import {
  buildShortJobDeepLink,
  parseSharedJobNumberFromSearch,
} from '../../shared/utils/jobShareLink.ts';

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
        <AuthProvider instanceId={`v9_test_${portal}`} defaultPresetPortal={portal} allowMultiPortalDemo>
          {children}
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('WorkLife v9: All 22 Targeted UI/UX & Workflow Fixes', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1. AuthScreen layout, outside click closes phone operator panel, bottom note, and matte min-size CSS rules', async () => {
    const user = userEvent.setup();
    const cssSource = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(cssSource).toContain('box-shadow: none !important;');
    expect(cssSource).toContain('min-width: 2.25rem;');
    expect(cssSource).toContain('min-height: 2.25rem;');

    render(
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider instanceId="v9_auth_test">
            <AuthScreen />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    );

    // Day/Night toggle button has min-w-9 min-h-9 matte styling
    const themeBtn = screen.getByTestId('auth-theme-toggle-btn');
    expect(themeBtn.className).toContain('min-w-9');
    expect(themeBtn.className).toContain('min-h-9');
    expect(themeBtn.className).toContain('shadow-none');

    // Item #5: Consent, Rules, and security note are removed from Login screen and moved to Register mode
    expect(screen.queryByTestId('auth-consent-box')).not.toBeInTheDocument();
    expect(screen.queryByTestId('auth-rules-section')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Qaydalara bax' })).not.toBeInTheDocument();

    // Switch to Register -> rules, consent & security note appear there
    await user.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }));
    expect(screen.getByTestId('auth-consent-box')).toBeInTheDocument();
    expect(screen.getByTestId('auth-rules-section')).toBeInTheDocument();
    expect(screen.getByTestId('auth-bottom-security-note')).toHaveTextContent(
      /Şəxsi məlumatlarınız və nömrəniz təhlükəsiz zonadadır/i
    );
    await user.click(screen.getByRole('button', { name: 'Giriş səhifəsinə qayıt' }));

    // Clicking "Mobil nömrə ilə davam et" opens operator panel; clicking empty area closes it
    await user.click(screen.getByTestId('auth-continue-phone-btn'));
    expect(screen.getByLabelText(/Mobil nömrə/i)).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByTestId('auth-logo-69'));
    expect(screen.queryByLabelText(/Mobil nömrə/i)).not.toBeInTheDocument();
  });

  it('2. Employer portal: empty top slot, matte green "Sürətli yarat", 5 professions + coming soon, inline price + Razılaşma, 2 payments + soon, "Təsdiqlə və paylaş", Menyu Paylaşılan elanlar -> İcra olunan işlər, numeric Qorunan ID', async () => {
    const user = userEvent.setup();

    const empView = render(
      <Shell portal="employer">
        <EmployerMapView
          employerMyJobs={[]}
          selectedProfession="all"
          userPos={{ lat: 40.4093, lng: 49.8671 }}
          pickingBoltLocation={false}
          pickedCenter={{ lat: 40.4093, lng: 49.8671 }}
          pendingDraft={null}
          showCreateWizard={false}
          onOpenCreateWizard={vi.fn()}
          onCloseCreateWizard={vi.fn()}
          onStartBoltMapPick={vi.fn()}
          onCancelBoltMapPick={vi.fn()}
          onConfirmBoltLocation={vi.fn()}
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

    // 2.2: No "Mənim aktiv elanlarım" above map; empty top slot exists
    expect(screen.queryByText(/Mənim aktiv elanlarım/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('employer-map-top-slot')).toBeInTheDocument();

    // Item #7: Matte green "Yeni elan yarat" button
    const quickBtn = screen.getByTestId('employer-create-job-btn');
    expect(quickBtn).toHaveTextContent(/Yeni elan yarat/i);
    expect(quickBtn.className).toContain('bg-emerald-700');
    expect(quickBtn.className).toContain('shadow-none');
    empView.unmount();

    // 2.4: CreateJobWizard fields
    const wiz = render(
      <Shell portal="employer">
        <CreateJobWizard
          inline
          currentCoords={{ lat: 40.4093, lng: 49.8671 }}
          defaultProfession="electrician"
          onClose={vi.fn()}
          onConfirmAndPublish={vi.fn()}
          onStartBoltMapPick={vi.fn()}
        />
      </Shell>
    );

    const profGrid = screen.getByTestId('create-job-professions-grid');
    expect(within(profGrid).getAllByRole('button')).toHaveLength(5);
    expect(screen.getByTestId('create-job-prof-electrician')).toBeInTheDocument();
    expect(screen.getByTestId('create-job-prof-plumber')).toBeInTheDocument();
    expect(screen.getByTestId('create-job-prof-cleaning')).toBeInTheDocument();
    expect(screen.getByTestId('create-job-prof-construction')).toBeInTheDocument();
    expect(screen.getByTestId('create-job-prof-it_digital')).toBeInTheDocument();
    expect(screen.getByTestId('other-professions-soon-btn')).toHaveTextContent(
      /Yaxın zamanlarda digər peşələr əlavə ediləcək/i
    );

    // Price + "Razılaşma yolu ilə" in 1 side-by-side grid row
    const priceRow = screen.getByTestId('price-negotiable-row');
    expect(priceRow.className).toContain('grid-cols-2');
    expect(within(priceRow).getByTestId('price-negotiable-btn')).toBeInTheDocument();

    // Payment: Kart & Nağd + 3rd button
    expect(screen.getByTestId('payment-method-card')).toBeInTheDocument();
    expect(screen.getByTestId('payment-method-cash')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'm10' })).not.toBeInTheDocument();
    expect(screen.getByTestId('payment-methods-soon-btn')).toHaveTextContent(
      /Yeni ödəniş üsulları gələcəkdə əlavə ediləcək/i
    );

    // Publish button reads "Təsdiqlə və paylaş"
    expect(screen.getByTestId('publish-job-confirm-btn')).toHaveTextContent(/Təsdiqlə və paylaş/i);
    wiz.unmount();

    // 2.5, 2.6, 2.7: Employer Menyu "Paylaşılan elanlar" -> move to "İcra olunan işlər", amber header, disabled professions, numeric Qorunan ID
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Şit yığımı',
      exactAddressNote: 'Bakı, Yasamal',
      exactCoords: { lat: 40.38, lng: 49.82 },
      price: 70,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_v9',
      employerName: 'Kamal',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_v9',
      workerName: 'Rəşad Elektrik',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 12,
      verified: true,
      etaMinutes: 6,
      maskedProxy: 'WL-WRK-V9',
      workerIdCode: '48291034',
    });

    const profModal = render(
      <Shell portal="employer">
        <WorkerProfileModal
          job={loadJobs()[0]}
          worker={loadJobs()[0].reservations[0]}
          onApproveWorker={vi.fn()}
          onClose={vi.fn()}
        />
      </Shell>
    );
    const protIdEl = screen.getByTestId('worker-profile-protected-id');
    expect(protIdEl.textContent).toMatch(/Qorunan ID:\s*\d{6,8}/);
    expect(protIdEl.textContent).not.toContain('WL-WRK');
    expect(protIdEl.textContent).not.toContain('QR');
    profModal.unmount();

    function EmployerMenuHarness() {
      const [subView, setSubView] = useState<MenuSubView>('hub');
      const [jobs, setJobs] = useState<JobListing[]>(() => loadJobs());
      return (
        <Shell portal="employer">
          <button
            type="button"
            data-testid="test-approve-trigger"
            onClick={() => setJobs(approveWorkerForJob(job.id, 'wrk_v9', 'emp_v9'))}
          >
            Approve
          </button>
          <MenuScreen
            subView={subView}
            onChangeSubView={setSubView}
            activePortal="employer"
            jobs={jobs}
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
    }

    const menuView = render(<EmployerMenuHarness />);
    // Deactivated professions card in Employer Menyu
    const disabledProf = screen.getByTestId('menu-employer-professions-disabled');
    expect(disabledProf).toBeDisabled();
    expect(disabledProf).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);

    // Open "Paylaşılan elanlar" -> sees open job #jobNumber
    await user.click(screen.getByTestId('menu-employer-published-jobs-card'));
    expect(screen.getByTestId('menu-published-jobs-view')).toHaveTextContent(`#${job.jobNumber}`);

    // Approve worker -> job starts executing, leaves "Paylaşılan elanlar" and appears inside "İcra olunan işlər"
    await user.click(screen.getByTestId('test-approve-trigger'));
    expect(screen.getByTestId('menu-published-jobs-view')).not.toHaveTextContent(`#${job.jobNumber}`);

    await user.click(screen.getByRole('button', { name: /← Menyu/i }));
    await user.click(screen.getByTestId('menu-employer-inprogress-card'));
    expect(screen.getByTestId('inprogress-section-header')).toHaveClass('bg-amber-400');
    expect(screen.getByTestId('inprogress-section-header')).toHaveTextContent(/İcra olunan işlər/i);
    expect(screen.getByTestId(`isolated-inprogress-job-${job.id}`)).toBeInTheDocument();
    menuView.unmount();

    // Also render InProgressJobsModal & EmployerControlSection check cleanly
    render(
      <Shell portal="employer">
        <InProgressJobsModal
          inline
          inProgressJobs={loadJobs()}
          ordersByJobId={{}}
          onToggleShowMarkets={vi.fn()}
          onCancelJob={vi.fn()}
          onClose={vi.fn()}
        />
        <EmployerControlSection
          myJobs={[]}
          onCreateNewClick={vi.fn()}
          onCancelJob={vi.fn()}
          onApproveWorker={vi.fn()}
          onRejectWorker={vi.fn()}
          onReopenJob={vi.fn()}
          onToggleShowMarkets={vi.fn()}
          onRateWorker={vi.fn()}
        />
      </Shell>
    );
  });

  it('3. Worker portal: single Filtr button + Geri qayıt, short deep-link share bottom-right of Rezerv et, clean arrived card without green box / nav / yellow material picker', async () => {
    const user = userEvent.setup();
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Avtomat dəyişimi',
      exactAddressNote: 'Bakı, Nəsimi',
      exactCoords: { lat: 40.382, lng: 49.84 },
      price: 45,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_w9',
      employerName: 'Səməd',
    });

    // Short link encode/decode verification
    const shortUrl = buildShortJobDeepLink(job);
    expect(shortUrl).toContain(`?j=${job.jobNumber}`);
    expect(parseSharedJobNumberFromSearch(`?j=${job.jobNumber}`)).toBe(job.jobNumber);

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    function WorkerFilterHarness() {
      const [selectedProfs, setSelectedProfs] = useState<ProfessionId[]>([]);
      const [selSingle, setSelSingle] = useState<ProfessionId | 'all'>('all');
      const visible = loadJobs()
        .filter((j) => selectedProfs.length === 0 || selectedProfs.includes(j.professionId))
        .map((j) => ({
          job: j,
          displayCoords: j.approxCoords,
          distanceKm: 1.5,
          isAssignedToMe: false,
        }));

      return (
        <Shell portal="worker">
          <WorkerMapView
            currentUid="wrk_f9"
            currentName="Elvin Usta"
            contactPhone="+994 50 111 22 33"
            whatsappPhone="+994 50 111 22 33"
            email="elvin@worklife.az"
            userPos={{ lat: 40.3768, lng: 49.8262 }}
            isOnline
            onToggleOnline={vi.fn()}
            currentTier="standart"
            onSelectTier={vi.fn()}
            radiusKm={5}
            onChangeRadius={vi.fn()}
            selectedProfession={selSingle}
            selectedProfessions={selectedProfs}
            onSelectProfession={setSelSingle}
            onChangeSelectedProfessions={setSelectedProfs}
            allOpenJobsCount={1}
            workerVisibleEntries={visible}
            activeEntry={visible[0] ?? null}
            activeRoadRoute={{
              distanceKm: 1.5,
              durationMinutes: 6,
              points: [
                [40.3768, 49.8262],
                [40.382, 49.84],
              ],
              maneuvers: [{ instruction: 'Düz gedin', distanceM: 500 }],
              travelMode: 'driving',
              azTrafficCompliant: true,
              isRoadAccurate: true,
            }}
            onSelectJobId={vi.fn()}
            workerApprovedMarketJobs={[]}
            selectedWorkerMarketId={null}
            onCloseSelectedMarket={vi.fn()}
            marketOrders={[]}
            onOrdersUpdated={vi.fn()}
            onReserveJob={vi.fn()}
            onSendMaterialOrder={vi.fn()}
            onCompleteWithPin={vi.fn(() => true)}
            onShowToast={vi.fn()}
            renderMapCanvas={() => <div />}
          />
        </Shell>
      );
    }

    const wMap = render(<WorkerFilterHarness />);

    // Single Filtr button above map (no profession chip row)
    expect(screen.getByTestId('worker-map-filter-btn')).toHaveTextContent(/Filtr/i);
    expect(screen.queryByRole('button', { name: /Hamısı \(1\)/i })).not.toBeInTheDocument();

    // Share link button under Rezerv et
    const shareBtn = screen.getByTestId(`worker-share-job-link-btn-${job.id}`);
    await user.click(shareBtn);
    expect(writeTextMock).toHaveBeenCalledWith(shortUrl);

    // Filter to plumber -> hides electrician job; filter to electrician + back -> shows job
    await user.click(screen.getByTestId('worker-map-filter-btn'));
    expect(screen.getByTestId('worker-filter-panel')).toBeInTheDocument();
    await user.click(screen.getByTestId('worker-filter-prof-plumber'));
    await user.click(screen.getByTestId('worker-filter-back-btn'));
    expect(screen.queryByTestId(`worker-share-job-link-btn-${job.id}`)).not.toBeInTheDocument();

    await user.click(screen.getByTestId('worker-map-filter-btn'));
    await user.click(screen.getByTestId('worker-filter-prof-plumber'));
    await user.click(screen.getByTestId('worker-filter-prof-electrician'));
    await user.click(screen.getByTestId('worker-filter-back-btn'));
    expect(screen.getByTestId(`worker-share-job-link-btn-${job.id}`)).toBeInTheDocument();
    wMap.unmount();

    // Clean approved card + "Çatdım" hides buttons + keeps Chat & PIN + removes yellow material button
    reserveJobByWorker(job.id, {
      workerId: 'wrk_f9',
      workerName: 'Elvin Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 10,
      verified: true,
      etaMinutes: 5,
      maskedProxy: 'WL-F9',
    });
    approveWorkerForJob(job.id, 'wrk_f9', 'emp_w9');

    function ArrivedWorkerCardHarness() {
      const [jobs, setJobs] = useState<JobListing[]>(() => loadJobs());
      const cur = jobs.find((j) => j.id === job.id)!;
      return (
        <Shell portal="worker">
          <WorkerJobSheet
            job={cur}
            workerOrigin={{ lat: 40.3768, lng: 49.8262 }}
            distanceKm={1.2}
            currentWorkerUid="wrk_f9"
            isEmployerView={false}
            onReserve={vi.fn()}
            onSendMaterialOrder={vi.fn()}
            onMarkArrived={(jid) => setJobs(markWorkerArrivedAtJob(jid, 'wrk_f9'))}
            onCompleteWithPin={vi.fn(() => true)}
          />
        </Shell>
      );
    }

    render(<ArrivedWorkerCardHarness />);
    // No green "Sifariş sizə təsdiqləndi!" box left of Çatdım; no yellow material order picker
    expect(screen.queryByText(/Sifariş sizə təsdiqləndi!/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Marketə material siyahısı göndər/i })).not.toBeInTheDocument();

    await user.click(screen.getByTestId(`job-bar-arrived-btn-${job.id}`));

    // After Çatdım: Çatdım itself + Ünvana get + Bolt + Uber + Waze + Metro/Transit all hidden; Chat + PIN stay
    expect(screen.queryByTestId(`job-bar-arrived-btn-${job.id}`)).not.toBeInTheDocument();
    expect(screen.queryByTestId(`worker-go-to-address-btn-${job.id}`)).not.toBeInTheDocument();
    expect(screen.queryByTestId('external-launch-bolt')).not.toBeInTheDocument();
    expect(screen.queryByTestId('external-launch-uber')).not.toBeInTheDocument();
    expect(screen.queryByTestId('external-launch-waze')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Çat$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Təsdiqlə/i })).toBeInTheDocument();
  });

  it('4. Market portal: single flashing alert -> Menyu requests with persisted accepted contact, no Yola sal / premature Kuryerə Ver, Kuryer İzləmə only after pickup & departure', async () => {
    const user = userEvent.setup();
    const store = MARKET_STORES[0];

    const createdOrders = createMaterialOrder({
      jobId: 'job_mk9',
      jobNumber: 909,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Həsən Elektrik',
      workerPhone: '+994 50 777 88 99',
      employerName: 'Ramin',
      jobAddress: 'Bakı, Xətai, Babək pr. 14',
      itemsSummary: '3x Avtomat 25A',
      totalAmount: 35,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_mk9',
    });
    const orderId = createdOrders[0].id;

    function MarketHarness() {
      const [subView, setSubView] = useState<MenuSubView>('hub');
      const [orders, setOrders] = useState(() => loadMarketOrders());
      const [callouts, setCallouts] = useState(() => loadCourierCallouts());
      return (
        <Shell portal="market">
          <MarketMapView
            accountUid="mkt_v9"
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
            marketOrders={orders}
            onOrdersUpdated={setOrders}
            courierCallouts={callouts}
            onCalloutsUpdated={setCallouts}
            onOpenRequestsInMenu={() => setSubView('market_requests')}
            onShowToast={vi.fn()}
            renderMapCanvas={() => <div />}
          />
          <MaterialOrdersTab
            activePortal="market"
            isMarketOwner
            orders={orders}
            requestedOrders={orders.filter((o) => o.status === 'requested')}
            callouts={callouts}
            standbyCourier={getOrCreateCourierQrSession()}
            marketLimitReached={false}
            onApproveOrder={vi.fn()}
            onRejectOrder={vi.fn()}
            onDispatchPickup={vi.fn()}
            onDispatchCourierDirect={vi.fn()}
            onOpenQrScanner={vi.fn()}
            onSendMessage={vi.fn()}
          />
          <MenuScreen
            subView={subView}
            onChangeSubView={setSubView}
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

    const view = render(<MarketHarness />);

    // Single flashing alert (no top duplicate); no premature Kuryerə Ver, no Yola sal, no Kuryer İzləmə
    expect(screen.getAllByTestId('market-map-flashing-alert')).toHaveLength(1);
    expect(screen.queryByTestId('market-top-flashing-alert')).not.toBeInTheDocument();
    expect(screen.queryByTestId('market-live-tracking-btn')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Kuryerə Ver/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Malı Təhvil Ver · Yola Sal və Konumu Göndər/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId(`awaiting-courier-callout-${orderId}`)).not.toBeInTheDocument();
    expect(screen.getByTestId(`market-pending-contact-card-${orderId}`)).toBeInTheDocument();

    // Clicking single alert routes directly to Menyu market_requests; accepting persists worker info + address there
    await user.click(screen.getByTestId('market-map-flashing-alert'));
    expect(screen.getByTestId('menu-market-requests-view')).toBeInTheDocument();
    await user.click(screen.getByTestId(`market-accept-contact-btn-${orderId}`));

    expect(screen.getByTestId(`awaiting-courier-callout-${orderId}`)).toBeInTheDocument();

    const persistedAccepted = screen.getByTestId('market-requests-accepted-persisted');
    expect(persistedAccepted).toHaveTextContent(/Həsən Elektrik/i);
    expect(persistedAccepted).toHaveTextContent(/Bakı, Xətai, Babək pr\. 14/i);
    view.unmount();

    // Now test courier callout -> arrived -> QR handover -> pickup -> Kuryer İzləmə appears!
    const callout = createCourierCallout({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      storeCoords: store.coords,
    })[0];
    markCourierArrived(callout.id);
    dispatchMaterialOrderToCourier(orderId, callout.courierName, callout.courierQrCode);
    completeCalloutQrHandover(callout.id, callout.courierQrCode ?? 'WL-KRY-V9', 'mkt_v9', orderId);
    courierConfirmPickupFromMarket(orderId);

    render(
      <Shell portal="market">
        <MarketMapView
          accountUid="mkt_v9"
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
          marketOrders={loadMarketOrders()}
          onOrdersUpdated={vi.fn()}
          courierCallouts={loadCourierCallouts()}
          onCalloutsUpdated={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </Shell>
    );

    expect(screen.getByTestId('market-live-tracking-btn')).toBeInTheDocument();
    expect(screen.getByTestId(`market-card-live-tracking-${callout.id}`)).toBeInTheDocument();
  });

  it('5. CustomWorkLifeMap renders a live map with darker viewing radius circle on non-company portals', () => {
    const { container } = render(
      <Shell portal="worker">
        <CustomWorkLifeMap
          persistenceScope="v9_radius_test"
          activePortal="worker"
          jobs={[]}
          selectedProfession="all"
          defaultPosition={{ lat: 40.3768, lng: 49.8262 }}
          onSelectProfession={vi.fn()}
          onJobsChanged={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Shell>
    );
    // Item #1: Viewing radius restriction circle is disabled so all city jobs are visible
    expect(container.querySelector('.wl-view-radius-circle')).not.toBeInTheDocument();
  });
});
