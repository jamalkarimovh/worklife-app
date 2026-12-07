import type { ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AZERBAIJAN_REGIONS,
  findNearestAzRegion,
  isWithinAzerbaijan,
} from '../../core/countryConfig.ts';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import {
  getAudioClickCountForTest,
  installGlobalButtonClickSound,
  loadSoundVibrationSettings,
  resetAudioClickCountForTest,
} from '../../core/soundAndVibration.ts';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider, useAuth } from '../../modules/auth/AuthModule.tsx';
import { CreateJobWizard, EmployerControlSection } from '../../modules/employer/EmployerPanel.tsx';
import { OpenJobCard } from '../../modules/employer/components/OpenJobCard.tsx';
import { EmployerMapView } from '../../modules/map/components/EmployerMapView.tsx';
import { MarketMapView } from '../../modules/map/components/MarketMapView.tsx';
import { SettingsScreen } from '../../modules/menu/account/SettingsScreen.tsx';
import { MenuScreen, type MenuSubView } from '../../modules/menu/MenuScreen.tsx';
import { ProfileScreen } from '../../modules/menu/profile/ProfileScreen.tsx';
import { WorkerJobSheet } from '../../modules/worker/WorkerJobSheet.tsx';
import {
  acknowledgeWorkerArrivalByEmployer,
  approveWorkerForJob,
  cancelJobListing,
  createJobListing,
  loadJobs,
  reserveJobByWorker,
  workerWithdrawFromJob,
} from '../../services/worklifeStore.ts';
import { NetworkStatusBanner } from '../../shared/components/NetworkStatusBanner.tsx';

function Shell({
  portal = 'employer',
  children,
}: {
  portal?: 'employer' | 'worker' | 'market';
  children: ReactNode;
}) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider instanceId="v6_test" defaultPresetPortal={portal} allowMultiPortalDemo>
          {children}
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('WorkLife v6 13-Point Upgrades Verification Suite', () => {
  beforeEach(() => {
    localStorage.clear();
    resetAudioClickCountForTest();
  });

  it('1. removes Employer profession buttons & "Komanda yığ" and shows future coming-soon notice', () => {
    render(
      <Shell portal="employer">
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

    expect(screen.queryByTestId('employer-select-profession-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('employer-profession-picker')).not.toBeInTheDocument();
    expect(screen.queryByText(/Market Kateqoriyaları/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Komanda Yığ/i })).not.toBeInTheDocument();

    const comingSoon = screen.getByTestId('employer-professions-coming-soon');
    expect(comingSoon).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
    expect(comingSoon).toHaveTextContent(/Peşələr/i);
  });

  it('2. supports "Razılaşma yolu ilə" price selection without entering digits and renders it on job card', async () => {
    const user = userEvent.setup();
    const published: Array<{ price: number; priceNegotiable?: boolean }> = [];

    const { rerender } = render(
      <Shell portal="employer">
        <CreateJobWizard
          currentCoords={{ lat: 40.4093, lng: 49.8671 }}
          defaultProfession="electrician"
          onClose={vi.fn()}
          onStartBoltMapPick={vi.fn()}
          onConfirmAndPublish={(draft, coords) => {
            const job = createJobListing({
              professionId: draft.professionId,
              title: draft.title,
              exactAddressNote: draft.exactAddressNote,
              exactCoords: coords,
              price: draft.price,
              priceNegotiable: draft.priceNegotiable,
              paymentMethod: draft.paymentMethod,
              urgent: draft.urgent,
              employerId: 'emp_neg',
              employerName: 'Elvin',
            });
            published.push({ price: job.price, priceNegotiable: job.priceNegotiable });
          }}
        />
      </Shell>
    );

    await user.click(screen.getByTestId('price-negotiable-btn'));
    expect(screen.getByTestId('price-negotiable-active-badge')).toHaveTextContent(/Razılaşma yolu ilə/i);
    await user.click(screen.getByTestId('publish-job-confirm-btn'));

    expect(published).toHaveLength(1);
    expect(published[0].priceNegotiable).toBe(true);
    expect(published[0].price).toBe(0);

    const created = loadJobs()[0];
    rerender(
      <Shell portal="employer">
        <OpenJobCard
          job={created}
          isConfirmingCancel={false}
          onRequestCancel={vi.fn()}
          onConfirmCancel={vi.fn()}
          onAbortCancel={vi.fn()}
        />
      </Shell>
    );
    expect(screen.getByTestId(`open-job-price-${created.id}`)).toHaveTextContent(
      /Razılaşma yolu ilə/i
    );
  });

  it('3. covers all Azerbaijan regions in coordinates & lookup and displays "İnternet bağlantısı yoxdur" when offline', () => {
    const names = AZERBAIJAN_REGIONS.map((r) => r.nameAz);
    expect(names).toEqual(
      expect.arrayContaining(['Bakı', 'Gəncə', 'Sumqayıt', 'Naxçıvan', 'Şəki', 'Lənkəran', 'Şuşa', 'Quba'])
    );
    expect(isWithinAzerbaijan({ lat: 40.6828, lng: 46.3606 })).toBe(true); // Ganja
    expect(isWithinAzerbaijan({ lat: 39.2089, lng: 45.4122 })).toBe(true); // Nakhchivan
    expect(isWithinAzerbaijan({ lat: 38.7536, lng: 48.8511 })).toBe(true); // Lankaran
    expect(findNearestAzRegion({ lat: 40.68, lng: 46.36 }).id).toBe('ganja');
    expect(findNearestAzRegion({ lat: 39.76, lng: 46.75 }).id).toBe('shusha');

    const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    render(
      <Shell>
        <NetworkStatusBanner />
      </Shell>
    );
    expect(screen.getByTestId('network-offline-banner')).toHaveTextContent(
      /İnternet bağlantısı yoxdur/i
    );
    onLineSpy.mockRestore();
  });

  it('4. persists active job across Employer signOut + re-login and terminates only on withdraw or explicit cancel', async () => {
    const user = userEvent.setup();
    function AuthPersistenceHarness() {
      const { account, signInWithCredentials, signOut } = useAuth();
      return (
        <div>
          <span data-testid="captured-uid">{account?.uid ?? ''}</span>
          <button
            type="button"
            data-testid="login-emp"
            onClick={() =>
              void signInWithCredentials({
                identifier: 'emp_persist@mail.com',
                fullName: 'Kamran İşsahibi',
                portal: 'employer',
              })
            }
          >
            Login
          </button>
          <button type="button" data-testid="logout-emp" onClick={signOut}>
            Logout
          </button>
          {account && <ProfileScreen activePortal="employer" onChangePortal={vi.fn()} />}
        </div>
      );
    }

    render(
      <Shell portal="employer">
        <AuthPersistenceHarness />
      </Shell>
    );

    await user.click(screen.getByTestId('login-emp'));
    expect(screen.getAllByText('Kamran İşsahibi').length).toBeGreaterThan(0);
    const capturedUid = screen.getByTestId('captured-uid').textContent || '';
    expect(capturedUid).not.toBe('');

    const job = createJobListing({
      professionId: 'electrician',
      title: 'Sayğac quraşdırılması',
      exactAddressNote: 'Gəncə ş., Atatürk pr. 12',
      exactCoords: { lat: 40.6828, lng: 46.3606 },
      price: 90,
      paymentMethod: 'cash',
      urgent: false,
      employerId: capturedUid,
      employerName: 'Kamran İşsahibi',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_ganja_1',
      workerName: 'Rəşad Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 12,
      verified: true,
      etaMinutes: 8,
      maskedProxy: 'WL-W9',
    });
    approveWorkerForJob(job.id, 'wrk_ganja_1', capturedUid);

    // Sign out -> account cleared -> even if primary jobs key were wiped, durable in-progress storage restores it!
    await user.click(screen.getByTestId('logout-emp'));
    expect(screen.queryByTestId('employer-profile-inprogress-jobs')).not.toBeInTheDocument();

    localStorage.removeItem('worklife_jobs_v3');
    await user.click(screen.getByTestId('login-emp'));
    expect(screen.getByTestId(`employer-profile-job-${job.id}`)).toHaveTextContent(
      /Sayğac quraşdırılması/i
    );
    expect(loadJobs().find((j) => j.id === job.id)?.status).toBe('assigned');

    // Reopen button is NOT rendered anymore on in-progress jobs; only cancel or worker withdraw ends it
    workerWithdrawFromJob(job.id, 'wrk_ganja_1', 'Rəşad Usta');
    expect(loadJobs().find((j) => j.id === job.id)?.status).toBe('open');

    // Approve again & cancel explicitly
    reserveJobByWorker(job.id, {
      workerId: 'wrk_ganja_2',
      workerName: 'Murad Usta',
      professionId: 'electrician',
      rating: 4.8,
      completedJobs: 9,
      verified: true,
      etaMinutes: 10,
      maskedProxy: 'WL-W10',
    });
    approveWorkerForJob(job.id, 'wrk_ganja_2', capturedUid);
    cancelJobListing(job.id, capturedUid);
    expect(loadJobs().find((j) => j.id === job.id)).toBeUndefined();
  });

  it('5. handles approve -> "İş icra olunur" -> Worker "Çatdım" -> Employer flashing alert -> acknowledge removes from map', async () => {
    const user = userEvent.setup();

    const job = createJobListing({
      professionId: 'plumber',
      title: 'Kombi xətti təmiri',
      exactAddressNote: 'Sumqayıt, Sülh küç. 5',
      exactCoords: { lat: 40.5855, lng: 49.6317 },
      price: 70,
      paymentMethod: 'cash',
      urgent: true,
      employerId: 'emp_arr_1',
      employerName: 'Elçin',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_arr_1',
      workerName: 'Tural Usta',
      professionId: 'plumber',
      rating: 4.9,
      completedJobs: 15,
      verified: true,
      etaMinutes: 12,
      maskedProxy: 'WL-ARR1',
    });
    approveWorkerForJob(job.id, 'wrk_arr_1', 'emp_arr_1');

    // Employer sees "İş icra olunur"
    const empInitial = render(
      <Shell portal="employer">
        <EmployerControlSection
          myJobs={loadJobs()}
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
    expect(screen.getByTestId(`job-in-progress-status-${job.id}`)).toHaveTextContent(
      /İş icra olunur/i
    );
    empInitial.unmount();

    // Worker signs in on Profile & clicks "Çatdım"
    localStorage.setItem(
      'worklife_public_account_v6_test_v3',
      JSON.stringify({
        uid: 'wrk_arr_1',
        userIdCode: '11223344',
        displayName: 'Tural Usta',
        accountType: 'individual',
        accountStatus: 'active',
        verified: true,
        rating: 4.9,
        completedJobs: 15,
        activePortal: 'worker',
        ownedPortals: ['worker'],
        subscriptionTier: 'ultra',
        countryCode: 'AZ',
        createdAtIso: '2026-12-01T00:00:00.000Z',
      })
    );

    const profileView = render(
      <Shell portal="worker">
        <ProfileScreen activePortal="worker" onChangePortal={vi.fn()} onShowToast={vi.fn()} />
      </Shell>
    );

    const arrivedBtn = screen.getByTestId(`worker-arrived-btn-${job.id}`);
    expect(arrivedBtn).toHaveTextContent(/Çatdım/i);
    await user.click(arrivedBtn);
    expect(screen.getByTestId(`worker-arrived-done-${job.id}`)).toBeInTheDocument();
    profileView.unmount();

    // Employer sees flashing "Usta artıq ünvana çatdı" alert, clicks it -> clears flashing & marks removedFromPublicMap
    const ackSpy = vi.fn((jobId: string) => {
      acknowledgeWorkerArrivalByEmployer(jobId, 'emp_arr_1');
    });

    const empView = render(
      <Shell portal="employer">
        <EmployerControlSection
          myJobs={loadJobs()}
          onAcknowledgeWorkerArrival={ackSpy}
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

    const flashingBtn = screen.getByTestId(`employer-worker-arrived-alert-${job.id}`);
    expect(flashingBtn.className).toContain('wl-alert-blink');
    expect(flashingBtn).toHaveTextContent(/Usta artıq ünvana çatdı/i);

    await user.click(flashingBtn);
    expect(ackSpy).toHaveBeenCalledWith(job.id);

    empView.rerender(
      <Shell portal="employer">
        <EmployerControlSection
          myJobs={loadJobs()}
          onAcknowledgeWorkerArrival={ackSpy}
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

    expect(screen.queryByTestId(`employer-worker-arrived-alert-${job.id}`)).not.toBeInTheDocument();
    const updatedJob = loadJobs().find((j) => j.id === job.id)!;
    expect(updatedJob.removedFromPublicMap).toBe(true);
    expect(updatedJob.status).toBe('assigned');
  });

  it('6. opens Employer "İcra olunan işlər" & Worker "Marketə material siyahısı göndər" & map modals inside Menyu', async () => {
    const user = userEvent.setup();
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Razetka və kabel işi',
      exactAddressNote: 'Şəki, H.Əliyev pr. 8',
      exactCoords: { lat: 41.1919, lng: 47.1706 },
      price: 65,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_menu_1',
      employerName: 'Orxan',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_menu_1',
      workerName: 'Rauf Usta',
      professionId: 'electrician',
      rating: 4.9,
      completedJobs: 18,
      verified: true,
      etaMinutes: 9,
      maskedProxy: 'WL-MN1',
    });
    approveWorkerForJob(job.id, 'wrk_menu_1', 'emp_menu_1');

    const openCreateSpy = vi.fn();
    const openInProgSpy = vi.fn();
    const empMap = render(
      <Shell portal="employer">
        <EmployerMapView
          employerMyJobs={loadJobs()}
          selectedProfession="all"
          userPos={{ lat: 41.1919, lng: 47.1706 }}
          pickingBoltLocation={false}
          pickedCenter={{ lat: 41.1919, lng: 47.1706 }}
          pendingDraft={null}
          showCreateWizard={false}
          onOpenCreateWizard={vi.fn()}
          onOpenCreateJobInMenu={openCreateSpy}
          onOpenInProgressInMenu={openInProgSpy}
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

    await user.click(screen.getByTestId('employer-create-job-btn'));
    expect(openCreateSpy).toHaveBeenCalledTimes(1);
    await user.click(screen.getByTestId(`inprogress-job-btn-${job.id}`));
    expect(openInProgSpy).toHaveBeenCalledWith(job.id);
    empMap.unmount();

    // v9 removes inline yellow material picker from WorkerJobSheet
    const workerView = render(
      <Shell portal="worker">
        <WorkerJobSheet
          job={loadJobs()[0]}
          workerOrigin={{ lat: 41.19, lng: 47.17 }}
          distanceKm={1.2}
          currentWorkerUid="wrk_menu_1"
          isEmployerView={false}
          onReserve={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={() => true}
        />
      </Shell>
    );
    expect(screen.queryByTestId('worker-open-material-menu-btn')).not.toBeInTheDocument();
    workerView.unmount();

    // Market tracking & archive buttons route to Menyu
    const trackSpy = vi.fn();
    const archSpy = vi.fn();
    const mktView = render(
      <Shell portal="market">
        <MarketMapView
          contactPhone="+994 50 111 22 33"
          dailyOrderLimit={10}
          marketLayer="promos"
          onChangeMarketLayer={vi.fn()}
          selectedStoreId="mkt_1"
          selectedMarketWorkerOrderId={null}
          onCloseSelectedWorkerOrder={vi.fn()}
          jobs={loadJobs()}
          marketPromos={[]}
          onPromosUpdated={vi.fn()}
          marketOrders={[
            {
              id: 'ord_track_v6',
              jobId: 'job_track_v6',
              jobNumber: 999,
              storeId: 'mkt_1',
              storeName: 'VoltPro',
              workerName: 'Murad Usta',
              employerName: 'Orxan',
              itemsSummary: 'Kabel',
              totalAmount: 40,
              deliveryMethod: 'delivery',
              status: 'dispatched',
              courierName: 'Rəşad Kuryer',
              courierPickedUpAtIso: new Date().toISOString(),
              messages: [],
              createdAtIso: new Date().toISOString(),
            },
          ]}
          onOrdersUpdated={vi.fn()}
          courierCallouts={[]}
          onCalloutsUpdated={vi.fn()}
          onOpenTrackingInMenu={trackSpy}
          onOpenArchiveInMenu={archSpy}
          onShowToast={vi.fn()}
          renderMapCanvas={() => <div />}
        />
      </Shell>
    );
    await user.click(screen.getByTestId('market-live-tracking-btn'));
    await user.click(screen.getByTestId('market-archive-btn'));
    expect(trackSpy).toHaveBeenCalledTimes(1);
    expect(archSpy).toHaveBeenCalledTimes(1);
    mktView.unmount();

    // Menyu directly opens Employer "İcra olunan işlər" & Worker "worker_materials"
    localStorage.setItem(
      'worklife_public_account_v6_test_v3',
      JSON.stringify({
        uid: 'emp_menu_1',
        userIdCode: '77889900',
        displayName: 'Orxan',
        accountType: 'individual',
        accountStatus: 'active',
        verified: true,
        rating: 4.9,
        completedJobs: 3,
        activePortal: 'employer',
        ownedPortals: ['employer'],
        subscriptionTier: 'pro',
        countryCode: 'AZ',
        createdAtIso: '2026-12-01T00:00:00.000Z',
      })
    );
    let currentSubView: MenuSubView = 'hub';
    const onSubViewChange = vi.fn((next: MenuSubView) => {
      currentSubView = next;
    });
    const menuRender = render(
      <Shell portal="employer">
        <MenuScreen
          subView={currentSubView}
          onChangeSubView={onSubViewChange}
          activePortal="employer"
          jobs={loadJobs()}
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
    await user.click(screen.getByTestId('menu-employer-inprogress-card'));
    expect(onSubViewChange).toHaveBeenCalledWith('in_progress_jobs');

    menuRender.rerender(
      <Shell portal="employer">
        <MenuScreen
          subView="in_progress_jobs"
          onChangeSubView={onSubViewChange}
          activePortal="employer"
          jobs={loadJobs()}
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
    expect(screen.getByTestId('inline-inprogress-jobs-panel')).toHaveTextContent(/Razetka və kabel işi/i);

    menuRender.rerender(
      <Shell portal="worker">
        <MenuScreen
          subView="worker_materials"
          onChangeSubView={onSubViewChange}
          activePortal="worker"
          jobs={loadJobs()}
          orders={[]}
          focusedJobId={job.id}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Shell>
    );
    expect(screen.getByTestId('menu-worker-materials-view')).toHaveTextContent(
      /Marketə material siyahısı göndər/i
    );
  });

  it('7. triggers click sound on buttons, persists all 5 Sound & Vibration toggles in Settings, and opens "Ünvana get" navigation on Worker card', async () => {
    const user = userEvent.setup();
    const uninstall = installGlobalButtonClickSound();

    const { unmount } = render(
      <Shell portal="worker">
        <SettingsScreen onBack={vi.fn()} onShowToast={vi.fn()} />
      </Shell>
    );

    const soundSection = screen.getByTestId('settings-sound-vibration-section');
    expect(soundSection).toHaveTextContent(/Səs və Vibrasiya/i);

    const beforeClicks = getAudioClickCountForTest();
    await user.click(screen.getByTestId('toggle-sound-messages'));
    expect(getAudioClickCountForTest()).toBeGreaterThan(beforeClicks);

    await user.click(screen.getByTestId('toggle-sound-notifications'));
    await user.click(screen.getByTestId('toggle-sound-calls'));
    await user.click(screen.getByTestId('toggle-vibration'));
    await user.click(screen.getByTestId('toggle-sound-buttons'));

    const persisted = loadSoundVibrationSettings();
    expect(persisted.messagesEnabled).toBe(false);
    expect(persisted.notificationsEnabled).toBe(false);
    expect(persisted.callsEnabled).toBe(false);
    expect(persisted.vibrationEnabled).toBe(false);
    expect(persisted.buttonsEnabled).toBe(false);

    // When buttonsEnabled is false, clicking must not trigger button sound
    const pausedCount = getAudioClickCountForTest();
    act(() => {
      fireEvent.click(screen.getByTestId('sound-tone-crisp_key'));
    });
    expect(getAudioClickCountForTest()).toBe(pausedCount);
    expect(loadSoundVibrationSettings().buttonTone).toBe('crisp_key');
    uninstall();
    unmount();

    // Verify Worker accepted job sheet "Ünvana get" button & navigation options
    const job = createJobListing({
      professionId: 'hvac',
      title: 'Kondisioner quraşdırılması',
      exactAddressNote: 'Lənkəran, Z.Əliyeva küç. 15',
      exactCoords: { lat: 38.7536, lng: 48.8511 },
      price: 110,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_nav_1',
      employerName: 'Samir',
    });
    reserveJobByWorker(job.id, {
      workerId: 'wrk_nav_1',
      workerName: 'Fərid Usta',
      professionId: 'hvac',
      rating: 4.9,
      completedJobs: 22,
      verified: true,
      etaMinutes: 14,
      maskedProxy: 'WL-NAV',
    });
    approveWorkerForJob(job.id, 'wrk_nav_1', 'emp_nav_1');

    const navSpy = vi.fn();
    render(
      <Shell portal="worker">
        <WorkerJobSheet
          job={loadJobs()[0]}
          workerOrigin={{ lat: 38.76, lng: 48.84 }}
          distanceKm={1.8}
          currentWorkerUid="wrk_nav_1"
          isEmployerView={false}
          onReserve={vi.fn()}
          onSendMaterialOrder={vi.fn()}
          onCompleteWithPin={() => true}
          onNavigateToAddress={navSpy}
        />
      </Shell>
    );

    const goBtn = screen.getByTestId(`worker-go-to-address-btn-${job.id}`);
    expect(goBtn).toHaveTextContent(/Ünvana get/i);
    await user.click(goBtn);
    expect(navSpy).toHaveBeenCalled();

    const navBox = screen.getByTestId(`worker-navigation-options-${job.id}`);
    expect(navBox).toHaveTextContent(/Google Maps/i);
    expect(navBox).toHaveTextContent(/Waze/i);
    expect(navBox).toHaveTextContent(/Bolt/i);
  });
});
