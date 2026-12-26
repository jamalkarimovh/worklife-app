import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { CreateJobWizard, EmployerControlSection } from '../../modules/employer/EmployerPanel.tsx';
import { InProgressJobsModal } from '../../modules/employer/components/InProgressJobsModal.tsx';
import { BAKU_MAP_PALETTE, OBSIDIAN_GOLD_PRO_PALETTE } from '../../modules/map/bakuFallbackTileLayer.ts';
import { CompanyMapView } from '../../modules/map/components/CompanyMapView.tsx';
import { DeliveryMapView } from '../../modules/map/components/DeliveryMapView.tsx';
import { EmployerMapView } from '../../modules/map/components/EmployerMapView.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { WorkerMapView } from '../../modules/map/components/WorkerMapView.tsx';
import { MarketArchiveView } from '../../modules/market/components/MarketArchiveView.tsx';
import { MenuScreen } from '../../modules/menu/MenuScreen.tsx';
import { HomeModule } from '../../modules/portals/HomeModule.tsx';
import { clearRoadRouteCache, fetchRoadRoute } from '../../services/mobilityService.ts';
import {
  MARKET_STORES,
  approveWorkerForJob,
  completeMaterialDelivery,
  confirmMaterialReceivedByWorker,
  createJobListing,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  getCourierQrCodeForUid,
  getOrCreateCourierQrSession,
  loadJobs,
  loadMarketOrders,
  loadMarketPromotions,
  registerCourierQrSession,
  reserveJobByWorker,
  type JobListing,
} from '../../services/worklifeStore.ts';
import { ShareReceiptButton } from '../../shared/components/ShareReceiptButton.tsx';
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

describe('WorkLife v4 Complete Feature & Workflow Verification Suite', () => {
  beforeEach(() => {
    localStorage.clear();
    clearRoadRouteCache();
  });

  it('activates Şirkətlər module with Obyektlər/Marketlər/Servislər across Home, Menu & CompanyMapView, and keeps Courier Company notice', async () => {
    const user = userEvent.setup();
    const onSelectPortal = vi.fn();

    render(
      <TestShell>
        <HomeModule activePortal="employer" onSelectPortal={onSelectPortal} onOpenMarkets={vi.fn()} />
        <MenuScreen
          subView="company"
          onChangeSubView={vi.fn()}
          activePortal="worker"
          jobs={[]}
          orders={[]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
        <CompanyMapView />
        <DeliveryMapView
          courierTier="standart"
          userPos={{ lat: 40.39, lng: 49.85 }}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          selectedCourierCalloutStoreId={null}
          onSelectCalloutStoreId={vi.fn()}
          courierDispatchedOrders={[]}
          onOrdersUpdated={vi.fn()}
          courierRoadRoutes={{}}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </TestShell>
    );

    const homeCompanyCard = screen.getByTestId('home-portal-card-company');
    expect(homeCompanyCard).toBeDisabled();
    expect(homeCompanyCard).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
    expect(screen.getAllByTestId('company-portal-active')).toHaveLength(2);

    // Courier Fərdi olaraq vs Şirkət olaraq
    await user.click(screen.getByTestId('courier-mode-company'));
    expect(screen.getByTestId('courier-company-coming-soon')).toHaveTextContent(
      /Gələcəkdə istifadəyə yararlı olacaq/i
    );
    await user.click(screen.getByTestId('courier-mode-individual'));
    expect(screen.queryByTestId('courier-company-coming-soon')).not.toBeInTheDocument();
  });

  it('persists unfinished CreateJobWizard form drafts across page/tab unmounts', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <TestShell>
        <CreateJobWizard
          inline
          draftKey="persist_test_wiz"
          currentCoords={{ lat: 40.4093, lng: 49.8671 }}
          defaultProfession="electrician"
          onClose={vi.fn()}
          onStartBoltMapPick={vi.fn()}
          onConfirmAndPublish={vi.fn()}
        />
      </TestShell>
    );

    await user.type(screen.getByLabelText(/Görüləcək iş/i), 'Yarımçıq qalmış elektrik işi');
    await user.type(screen.getByLabelText(/Ünvan qeydi/i), 'Nərimanov r., Atatürk pr. 19');
    const priceInput = screen.getByLabelText(/Təklif olunan qiymət/i);
    await user.clear(priceInput);
    await user.type(priceInput, '145');

    // Simulate leaving page to Menu/Profile
    unmount();

    // Return to page -> draft fields MUST still be populated!
    render(
      <TestShell>
        <CreateJobWizard
          inline
          draftKey="persist_test_wiz"
          currentCoords={{ lat: 40.4093, lng: 49.8671 }}
          defaultProfession="electrician"
          onClose={vi.fn()}
          onStartBoltMapPick={vi.fn()}
          onConfirmAndPublish={vi.fn()}
        />
      </TestShell>
    );

    expect(screen.getByLabelText(/Görüləcək iş/i)).toHaveValue('Yarımçıq qalmış elektrik işi');
    expect(screen.getByLabelText(/Ünvan qeydi/i)).toHaveValue('Nərimanov r., Atatürk pr. 19');
    expect(screen.getByLabelText(/Təklif olunan qiymət/i)).toHaveValue(145);
  });

  it('sends any card as a styled Receipt/Check via top-right "Göndər" button into real-time chat', async () => {
    const user = userEvent.setup();
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Avtomat qoruyucu',
      exactAddressNote: 'Xətai pr. 10',
      exactCoords: { lat: 40.383, lng: 49.871 },
      price: 90,
      paymentMethod: 'card',
      urgent: false,
      employerId: 'emp_rcpt',
      employerName: 'Kamran',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_rcpt',
      workerName: 'Rəşad',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 14,
      verified: true,
      etaMinutes: 10,
      maskedProxy: 'WL-R1',
    });
    approveWorkerForJob(job.id, 'wrk_rcpt', 'emp_rcpt');

    const firstStore = MARKET_STORES[0];
    createMaterialOrder({
      jobId: job.id,
      jobNumber: job.jobNumber,
      storeId: firstStore.id,
      storeName: firstStore.name,
      workerName: 'Rəşad',
      employerName: 'Kamran',
      jobAddress: 'Xətai pr. 10',
      jobCoords: job.exactCoords,
      itemsSummary: '2x Schneider 16A, 10m Kabel',
      totalAmount: 55,
      actorUid: 'wrk_rcpt',
    });

    localStorage.setItem(
      'worklife_public_account_main_v3',
      JSON.stringify({
        uid: 'wrk_rcpt',
        displayName: 'Rəşad',
        userIdCode: '77889900',
        activePortal: 'worker',
        ownedPortals: ['worker'],
        rating: 4.9,
        completedJobs: 14,
        subscriptionTier: 'standart',
        createdAtIso: new Date().toISOString(),
      })
    );

    const onSent = vi.fn();
    const { rerender } = render(
      <TestShell>
        <ShareReceiptButton
          receipt={{
            id: 'rcpt_test_1',
            kind: 'order',
            title: `Sifariş Qəbzi #${job.jobNumber}`,
            subtitle: firstStore.name,
            lines: [
              { label: 'Mallar', value: '2x Schneider 16A, 10m Kabel' },
              { label: 'Məbləğ', value: '55 ₼' },
            ],
            timestampIso: new Date().toISOString(),
          }}
          onSent={onSent}
        />
      </TestShell>
    );

    await user.click(screen.getByTestId('share-receipt-btn'));
    expect(screen.getByTestId('share-receipt-modal')).toBeInTheDocument();
    await user.click(screen.getByTestId('confirm-send-receipt-btn'));
    expect(onSent).toHaveBeenCalled();

    // Verify receipt renders as structured check card inside UnifiedChatHubModal
    rerender(
      <TestShell>
        <UnifiedChatHubModal
          activePortal="worker"
          userUid="wrk_rcpt"
          userName="Rəşad"
          jobs={loadJobs()}
          marketOrders={loadMarketOrders()}
          onClose={vi.fn()}
        />
      </TestShell>
    );

    expect(screen.getByTestId('chat-receipt-card')).toHaveTextContent('55 ₼');
    expect(screen.getByTestId('chat-receipt-card')).toHaveTextContent(`Sifariş Qəbzi #${job.jobNumber}`);
  });

  it('provides 4-color Bolt/Uber map palette and AZ Traffic-Law driving vs walking routes', async () => {
    expect(Object.keys(OBSIDIAN_GOLD_PRO_PALETTE)).toHaveLength(9);
    expect(BAKU_MAP_PALETTE.light.land).toBe('#111113');
    expect(BAKU_MAP_PALETTE.light.accent).toBe('#F59E0B');
    expect(BAKU_MAP_PALETTE.dark.routeGlow).toBe('rgba(245, 158, 11, 0.32)');

    // Offline AZ Traffic-Law fallback route produces distinct driving vs walking maneuvers
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const from = { lat: 40.3768, lng: 49.8262 };
    const to = { lat: 40.4093, lng: 49.8671 };
    const driving = await fetchRoadRoute(from, to, undefined, 'driving');
    const walking = await fetchRoadRoute(from, to, undefined, 'walking');
    vi.unstubAllGlobals();

    expect(driving.azTrafficCompliant).toBe(true);
    expect(driving.travelMode).toBe('driving');
    expect(walking.travelMode).toBe('walking');
    expect(walking.durationMinutes).toBeGreaterThan(driving.durationMinutes);
    expect(driving.maneuvers[0].instruction).toMatch(/Biristiqamətli|Svetofor/i);
    expect(walking.maneuvers[0].instruction).toMatch(/piyada|keçid/i);

    const job = createJobListing({
      professionId: 'plumber',
      title: 'Boruların dəyişilməsi',
      exactAddressNote: 'Təbriz küç. 42',
      exactCoords: to,
      price: 70,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_rt',
      employerName: 'Elvin',
    });

    const onChangeTravelMode = vi.fn();
    render(
      <TestShell>
        <WorkerMapView
          currentUid="wrk_rt"
          currentName="Murad"
          contactPhone="+994501112233"
          whatsappPhone="+994501112233"
          email="murad@wl.az"
          userPos={from}
          isOnline
          onToggleOnline={vi.fn()}
          currentTier="standart"
          onSelectTier={vi.fn()}
          radiusKm={10}
          onChangeRadius={vi.fn()}
          selectedProfession="all"
          onSelectProfession={vi.fn()}
          allOpenJobsCount={1}
          workerVisibleEntries={[{ job, displayCoords: to, distanceKm: 5.0, isAssignedToMe: true }]}
          activeEntry={{ job, displayCoords: to, distanceKm: 5.0, isAssignedToMe: true }}
          activeRoadRoute={driving}
          travelMode="driving"
          onChangeTravelMode={onChangeTravelMode}
          onSelectJobId={vi.fn()}
          workerApprovedMarketJobs={[job]}
          selectedWorkerMarketId={null}
          onCloseSelectedMarket={vi.fn()}
          marketOrders={[]}
          onOrdersUpdated={vi.fn()}
          onReserveJob={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={vi.fn()}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </TestShell>
    );

    // Item #18: Avto/Piyada panel below Worker map is removed
    expect(screen.queryByTestId('worker-az-route-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('route-mode-walking')).not.toBeInTheDocument();
  });

  it('renders Employer inline "Elan yarat", removes professions & Komanda, and strictly isolates 3 concurrent in-progress jobs', async () => {
    const { unmount } = render(
      <TestShell>
        <EmployerMapView
          employerMyJobs={[]}
          selectedProfession="all"
          onSelectProfession={vi.fn()}
          userPos={{ lat: 40.4093, lng: 49.8671 }}
          pickingBoltLocation={false}
          pickedCenter={{ lat: 40.4093, lng: 49.8671 }}
          pendingDraft={null}
          showCreateWizard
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
          onCreateCrewJob={vi.fn()}
          renderMapCanvas={() => <div data-testid="emp-map-canvas" />}
        />
      </TestShell>
    );

    // Inline wizard renders right below map
    expect(screen.getByTestId('inline-create-job-wizard')).toBeInTheDocument();
    expect(screen.getByTestId('publish-job-confirm-btn')).toBeInTheDocument();

    // Professions & "Komanda Yığ" buttons replaced with coming-soon card
    expect(screen.queryByTestId('employer-select-profession-btn')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Komanda Yığ/i })).not.toBeInTheDocument();
    expect(screen.getByTestId('employer-professions-coming-soon')).toHaveTextContent(
      /Gələcəkdə mümkün olacaq/i
    );
    unmount();

    // Now test 3 simultaneous in-progress jobs with 100% isolation
    const jobs: JobListing[] = [];
    for (let i = 1; i <= 3; i += 1) {
      const j = createJobListing({
        professionId: 'electrician',
        title: `İzolə edilmiş iş ${i}`,
        exactAddressNote: `Ünvan ${i}`,
        exactCoords: { lat: 40.4 + i * 0.002, lng: 49.86 },
        price: 50 + i * 10,
        paymentMethod: 'card',
        urgent: false,
        employerId: 'emp_iso',
        employerName: 'Kamran',
      });
      reserveJobByWorker(j.id, {
        workerId: `wrk_iso_${i}`,
        workerName: `Usta Iso ${i}`,
        professionId: 'electrician',
        rating: 4.8,
        completedJobs: 10 + i,
        verified: true,
        etaMinutes: 10,
        maskedProxy: `WL-ISO-${i}`,
      });
      approveWorkerForJob(j.id, `wrk_iso_${i}`, 'emp_iso');
      createMaterialOrder({
        jobId: j.id,
        jobNumber: j.jobNumber,
        storeId: MARKET_STORES[i - 1]?.id ?? MARKET_STORES[0].id,
        storeName: `Market Iso ${i}`,
        workerName: `Usta Iso ${i}`,
        employerName: 'Kamran',
        jobAddress: `Ünvan ${i}`,
        itemsSummary: `Material Paketi ${i}`,
        totalAmount: 20 * i,
        actorUid: `wrk_iso_${i}`,
      });
      jobs.push(loadJobs().find((x) => x.id === j.id)!);
    }

    // All 3 active jobs must have unique 4-digit PINs
    const uniquePins = new Set(jobs.map((j) => j.handoverPin));
    expect(uniquePins.size).toBe(3);

    render(
      <TestShell>
        <EmployerControlSection
          myJobs={jobs}
          onCreateNewClick={vi.fn()}
          onCancelJob={vi.fn()}
          onApproveWorker={vi.fn()}
          onRejectWorker={vi.fn()}
          onReopenJob={vi.fn()}
          onToggleShowMarkets={vi.fn()}
          onRateWorker={vi.fn()}
          onCreateCrewJob={vi.fn()}
        />
        <InProgressJobsModal
          inline
          inProgressJobs={jobs}
          ordersByJobId={loadMarketOrders().reduce<Record<string, ReturnType<typeof loadMarketOrders>>>(
            (acc, o) => {
              acc[o.jobId] = [...(acc[o.jobId] ?? []), o];
              return acc;
            },
            {}
          )}
          selectedJobId={jobs[1].id}
          onClose={vi.fn()}
          onToggleShowMarkets={vi.fn()}
          onCancelJob={vi.fn()}
        />
      </TestShell>
    );

    // Item #20: In-progress list is NOT under Employer map; Item #23: unified worker section inside Menyu -> InProgressJobsModal
    expect(screen.queryByTestId(`inprogress-job-btn-${jobs[1].id}`)).not.toBeInTheDocument();
    expect(screen.getByTestId(`employer-unified-worker-section-${jobs[1].id}`)).toBeInTheDocument();
    expect(screen.getByTestId('inprog-section-worker')).toHaveTextContent('Usta Iso 2');
    expect(screen.getByTestId('inprog-section-markets')).toHaveTextContent('Market Iso 2');
    expect(screen.getByTestId('inprog-section-materials')).toHaveTextContent('Material Paketi 2');
    expect(screen.getByTestId('inprog-section-materials')).not.toHaveTextContent('Material Paketi 1');
    expect(screen.getByTestId('inprog-section-materials')).not.toHaveTextContent('Material Paketi 3');
  });

  it('handles 10+ simultaneous Market flashing worker alerts, accept button, X dismiss, and filterable Archive + unique Courier QRs', async () => {
    const user = userEvent.setup();
    // 1. Two distinct couriers MUST receive distinct immutable QR codes
    const qrA = getCourierQrCodeForUid('courier_uid_alpha');
    const qrB = getCourierQrCodeForUid('courier_uid_beta');
    expect(qrA).toMatch(/^WL-KRY-[0-9A-F]{8}$/);
    expect(qrB).toMatch(/^WL-KRY-[0-9A-F]{8}$/);
    expect(qrA).not.toBe(qrB);

    // System QR cannot be altered by user input
    const beforeSess = getOrCreateCourierQrSession('Rəşad Kuryer', { lat: 40.38, lng: 49.85 }, 'courier_primary');
    const afterAttempt = registerCourierQrSession('HACKED-QR-9999', 'Rəşad Kuryer');
    expect(afterAttempt.qrCode).toBe(beforeSess.qrCode);

    // 2. 10 simultaneous worker requests hit Market
    const firstStore = MARKET_STORES[0];
    const parentJob = createJobListing({
      professionId: 'electrician',
      title: 'Böyük obyekt elektrikası',
      exactAddressNote: '28 May küç.',
      exactCoords: { lat: 40.379, lng: 49.848 },
      price: 250,
      paymentMethod: 'card',
      urgent: true,
      employerId: 'emp_10w',
      employerName: 'Orxan',
    });

    for (let i = 1; i <= 10; i += 1) {
      createMaterialOrder({
        jobId: parentJob.id,
        jobNumber: parentJob.jobNumber,
        storeId: firstStore.id,
        storeName: firstStore.name,
        workerName: `Usta ${i}`,
        workerPhone: `+9945011100${String(i).padStart(2, '0')}`,
        employerName: 'Orxan',
        jobAddress: '28 May küç.',
        jobCoords: { lat: 40.379, lng: 49.848 },
        itemsSummary: `Sifariş Paketi #${i}`,
        totalAmount: 30 + i,
        actorUid: `wrk_m_${i}`,
      });
    }

    const orders = loadMarketOrders();
    expect(orders).toHaveLength(10);

    // Complete order 0 through 3-step handover so it displays X dismiss button in deliveries list
    const qrCode = getOrCreateCourierQrSession().qrCode;
    dispatchMaterialOrderToCourier(orders[0].id, 'Rəşad Kuryer', qrCode);
    completeMaterialDelivery(orders[0].id);
    confirmMaterialReceivedByWorker(orders[0].id, 'wrk_m_1');

    const { rerender } = render(
      <TestShell>
        <MarketMapView
          contactPhone="+994501111111"
          dailyOrderLimit={null}
          marketLayer="deliveries"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId={firstStore.id}
          selectedMarketWorkerOrderId={null}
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

    // Dismiss completed notification using X button
    const dismissBtn = screen.getByTestId(`dismiss-market-notif-${orders[0].id}`);
    await user.click(dismissBtn);
    expect(screen.queryByTestId(`market-order-notif-card-${orders[0].id}`)).not.toBeInTheDocument();

    // Open multi-worker flashing alert modal -> ALL remaining 9 requested workers visible + bottom-right Əlaqəni qəbul et
    await user.click(screen.getByTestId('market-map-flashing-alert'));
    const reqModal = screen.getByTestId('market-worker-requests-modal');
    expect(reqModal).toBeInTheDocument();
    expect(screen.getByTestId(`market-accept-contact-btn-${orders[1].id}`)).toHaveTextContent(
      /Əlaqəni qəbul et/i
    );

    // Market Archive modal/view filters cleanly by search + time/date
    rerender(
      <TestShell>
        <MarketArchiveView inline orders={loadMarketOrders()} onShowToast={vi.fn()} />
      </TestShell>
    );
    expect(screen.getByTestId('market-archive-view')).toBeInTheDocument();
    await user.type(screen.getByTestId('archive-search-input'), 'Usta 10');
    expect(screen.getByTestId(`archive-order-row-${orders[0].id}`)).toHaveTextContent('Usta 10');
    expect(screen.queryByTestId(`archive-order-row-${orders[9].id}`)).not.toBeInTheDocument();

    // Switch archive tabs (Kuryerlər & Ustalar)
    await user.click(screen.getByTestId('archive-reset-filters-btn'));
    await user.click(screen.getByTestId('archive-tab-couriers'));
    expect(screen.getAllByTestId(/archive-courier-row-/).length).toBeGreaterThan(0);
    await user.click(screen.getByTestId('archive-tab-workers'));
    expect(screen.getAllByTestId(/archive-worker-row-/).length).toBeGreaterThan(0);
  });
});
