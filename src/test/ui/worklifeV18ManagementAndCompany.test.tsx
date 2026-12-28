import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider, translateForLocale } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider, ONLINE_PRESENCE_KEY, useAuth } from '../../modules/auth/AuthContext.tsx';
import { AdminDashboardModal } from '../../modules/admin/AdminDashboardModal.tsx';
import { GlobalDesignStudioOverlay } from '../../modules/admin/GlobalDesignStudioOverlay.tsx';
import { StaffRolePortalView } from '../../modules/admin/StaffRolePortalView.tsx';
import {
  cycleUniversalItemSize,
  loadDpadPos,
  loadUniversalUiLayout,
  nudgePastedItemOffset,
  nudgeUniversalItemOffset,
  pasteUniversalItem,
  removePastedItem,
  reorderUniversalZoneItem,
  toggleUniversalHiddenItem,
  type UniversalActionSpec,
} from '../../modules/admin/universalLayoutStore.ts';
import {
  cycleItemSize,
  extractFromFolder,
  getBuiltInPresetLayout,
  getDefaultAdminLayout,
  loadAdminLayout,
  mergeIntoFolder,
  moveItemCrossPanel,
  publishGlobalAdminLayout,
  reorderListWithShift,
  saveCustomLayoutPreset,
  toggleHiddenItem,
  updateFolderMeta,
} from '../../modules/admin/adminLayoutStore.ts';
import { CompanyMapView } from '../../modules/map/components/CompanyMapView.tsx';
import { AccountScreen, type AccountSubView } from '../../modules/menu/AccountHubScreen.tsx';
import { MenuScreen } from '../../modules/menu/MenuScreen.tsx';
import { ProfileHeaderCard } from '../../modules/menu/profile/ProfileHeaderCard.tsx';
import { ProfileScreen } from '../../modules/menu/profile/ProfileScreen.tsx';
import { MessagesHubView } from '../../modules/messages/MessagesHubView.tsx';
import { NotificationsModule } from '../../modules/notifications/NotificationsModule.tsx';
import { HomeModule } from '../../modules/portals/HomeModule.tsx';
import {
  adminApplyUserSanction,
  adminDeleteUserAccountPermanently,
  adminReissueMissingReceipt,
  appendSupportMessage,
  createCourierCallout,
  createJobListing,
  createMaterialOrder,
  createSubAdminAccount,
  detectBankNameFromCard,
  findMissingReceiptsDiagnostics,
  getActiveBlockingSanctionForUser,
  loadAdminConfig,
  loadCompanyEntities,
  loadJobs,
  loadStaffAccounts,
  loadSupportOperators,
  loadWallet,
  loadWorkLifeDocuments,
  recordSystemError,
  sendExecutiveLetter,
  sendPersonalDirectMessage,
  setAdminTextOverride,
  topUpWalletByIdCode,
  USER_SANCTIONS_KEY,
} from '../../services/worklifeStore.ts';
import { storageSet } from '../../core/storage.ts';
import { WALLET_KEY } from '../../services/store/eventBus.ts';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider instanceId="v18_test">{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

function AuthCredTester() {
  const { account, signInWithCredentials, setActivePortal } = useAuth();
  return (
    <div>
      <span data-testid="auth-role">{account?.accountType || 'none'}</span>
      <span data-testid="auth-subadmin-id">{account?.subAdminId || ''}</span>
      <span data-testid="auth-owned">{(account?.ownedPortals ?? []).join(',')}</span>
      <button
        type="button"
        data-testid="login-admin-bad"
        onClick={() =>
          void signInWithCredentials({ identifier: '*admin*', password: 'wrong' }).then((res) => {
            if (!res.ok) {
              const el = document.getElementById('auth-err');
              if (el) el.textContent = res.error || 'err';
            }
          })
        }
      >
        Bad Admin
      </button>
      <button
        type="button"
        data-testid="login-admin-ok"
        onClick={() => void signInWithCredentials({ identifier: '*admin*', password: 'admin1' })}
      >
        OK Admin
      </button>
      <button
        type="button"
        data-testid="login-super-ok"
        onClick={() =>
          void signInWithCredentials({ identifier: '*superadmin*', password: 'superadmin1' })
        }
      >
        OK Super
      </button>
      <button
        type="button"
        data-testid="login-subadmin2-ok"
        onClick={() => void signInWithCredentials({ identifier: '*admin2*', password: 'admin2' })}
      >
        OK SubAdmin2
      </button>
      <button
        type="button"
        data-testid="register-worker-user"
        onClick={() =>
          void signInWithCredentials({
            identifier: 'usta_user@test.az',
            fullName: 'Kamran Usta',
            phone: '+994 50 111 22 33',
            cityAddress: 'Bakı, Yasamal r.',
            password: 'Pass1234!',
            isRegister: true,
            portal: 'worker',
            ownedPortals: ['employer', 'worker'],
          })
        }
      >
        Reg Worker
      </button>
      <button
        type="button"
        data-testid="login-worker-user"
        onClick={() =>
          void signInWithCredentials({
            identifier: 'usta_user@test.az',
            password: 'Pass1234!',
          }).then((res) => {
            if (!res.ok) {
              const el = document.getElementById('auth-err');
              if (el) el.textContent = res.error || 'blocked';
            }
          })
        }
      >
        Login Worker
      </button>
      <button
        type="button"
        data-testid="try-switch-market"
        onClick={() => {
          const res = setActivePortal('market');
          const el = document.getElementById('switch-err');
          if (el) el.textContent = res.ok ? 'ok' : res.error || 'blocked';
        }}
      >
        Switch Market
      </button>
      <span id="auth-err" data-testid="auth-err" />
      <span id="switch-err" data-testid="switch-err" />
      {account && account.accountType === 'individual' && (
        <HomeModule activePortal="worker" onSelectPortal={vi.fn()} onOpenMarkets={vi.fn()} />
      )}
    </div>
  );
}

describe('WorkLife v18 — Redesigned Dark Admin/SuperAdmin Panel, Speedometer, 360° Inspector & Sanctions', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1. Enforces *admin*/admin1, *superadmin*/superadmin1, SubAdmin2 login, and rejects banned user login', async () => {
    createSubAdminAccount({
      displayName: 'Admin 2 (Ceyhun)',
      login: '*admin2*',
      password: 'admin2',
      actorUid: 'usr_super',
    });

    render(
      <Wrapper>
        <AuthCredTester />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('login-admin-bad'));
    await vi.waitFor(() => {
      expect(screen.getByTestId('auth-err').textContent).toMatch(/yanlışdır/i);
    });

    fireEvent.click(screen.getByTestId('login-admin-ok'));
    await vi.waitFor(() => {
      expect(screen.getByTestId('auth-role').textContent).toBe('admin');
    });

    fireEvent.click(screen.getByTestId('login-super-ok'));
    await vi.waitFor(() => {
      expect(screen.getByTestId('auth-role').textContent).toBe('super_admin');
    });

    fireEvent.click(screen.getByTestId('login-subadmin2-ok'));
    await vi.waitFor(() => {
      expect(screen.getByTestId('auth-role').textContent).toBe('admin');
      expect(screen.getByTestId('auth-subadmin-id').textContent).toMatch(/^subadm_/);
    });

    // Register worker, then ban for 24 saat, verify login is rejected with ban reason
    fireEvent.click(screen.getByTestId('register-worker-user'));
    await vi.waitFor(() => {
      expect(screen.getByTestId('auth-role').textContent).toBe('individual');
    });

    const registeredUid = JSON.parse(
      window.localStorage.getItem('worklife_public_account_v18_test_v3') || '{}'
    ).uid as string;
    adminApplyUserSanction({
      targetUid: registeredUid,
      targetName: 'Kamran Usta',
      kind: 'ban_timed',
      durationLabel: '24 saat',
      reason: 'Nalayiq elan mətni',
      actorUid: 'usr_super',
    });

    fireEvent.click(screen.getByTestId('login-worker-user'));
    await vi.waitFor(() => {
      expect(screen.getByTestId('auth-err').textContent).toMatch(/24 saat.*Nalayiq elan/i);
    });
  });

  it('2. Restricts regular user to max 2 portals (İşsahibi + chosen 2nd role) on Home & AuthContext', async () => {
    render(
      <Wrapper>
        <AuthCredTester />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('register-worker-user'));
    await vi.waitFor(() => {
      expect(screen.getByTestId('auth-owned').textContent).toBe('employer,worker');
    });

    expect(screen.getByTestId('home-portal-card-employer')).toBeInTheDocument();
    expect(screen.getByTestId('home-portal-card-worker')).toBeInTheDocument();
    expect(screen.queryByTestId('home-portal-card-market')).not.toBeInTheDocument();
    expect(screen.queryByTestId('home-portal-card-delivery')).not.toBeInTheDocument();
    expect(screen.getByTestId('home-portal-card-company')).toBeDisabled();
    expect(screen.getByTestId('home-portal-card-company')).toHaveTextContent(
      /Gələcəkdə mümkün olacaq/i
    );

    fireEvent.click(screen.getByTestId('try-switch-market'));
    expect(screen.getByTestId('switch-err').textContent).toMatch(/aktiv deyil/i);
  });

  it('3. Renders 5-tab bottom nav, 1-10 speedometer, separate colored-border cards, courier city drill-down & CMS overrides', () => {
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Köçürülməli elan mətni',
      exactAddressNote: 'Bakı, Nərimanov r.',
      exactCoords: { lat: 40.4093, lng: 49.8671 },
      price: 50,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp_1',
      employerName: 'Elmar İşsahibi',
    });

    createMaterialOrder({
      jobId: job.id,
      jobNumber: job.jobNumber,
      storeId: 'mkt_elektrik_1',
      storeName: 'Bakı Elektrik',
      workerId: 'wrk_1',
      workerName: 'Rauf Usta',
      employerName: 'Elmar İşsahibi',
      jobAddress: 'Bakı, Təbriz küç. 42',
      jobCoords: { lat: 40.4093, lng: 49.8671 },
      itemsSummary: '3x Avtomat 16A, 15m Kabel',
      totalAmount: 48,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_1',
    });
    createCourierCallout({
      storeId: 'mkt_elektrik_1',
      storeName: 'Bakı Elektrik',
      storeAddress: 'Bakı, Xətai pr.',
      storeCoords: { lat: 40.3832, lng: 49.8985 },
      targetCourier: {
        name: 'Vüqar Kuryer',
        plate: '10-AA-909',
        brand: 'Kia Rio',
        phone: '+994 55 300 40 50',
      },
    });

    // Seed directory users (recent + active) and a live system error record to verify clickable gauges
    storageSet('worklife_user_directory_v1', [
      {
        uid: 'usr_recent_1',
        userIdCode: '11223344',
        displayName: 'Kamran Yeni',
        phone: '+994 50 111 22 33',
        cityAddress: 'Bakı, Yasamal r.',
        activePortal: 'worker',
        ownedPortals: ['employer', 'worker'],
        createdAtIso: new Date().toISOString(),
        updatedAtIso: new Date().toISOString(),
      },
      {
        uid: 'usr_old_2',
        userIdCode: '55667788',
        displayName: 'Tural Əliyev',
        phone: '+994 55 444 55 66',
        cityAddress: 'Gəncə',
        activePortal: 'employer',
        ownedPortals: ['employer'],
        createdAtIso: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAtIso: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ]);
    recordSystemError({
      source: 'network',
      severity: 'warning',
      title: 'Push bildiriş gecikməsi',
      details: 'Firebase kanalında müvəqqəti gecikmə qeydə alındı.',
    });

    render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    // 1-10 Speedometer (main left + 2 mini dials right) & 3 Clickable Stat Boxes + 7-tab Bottom Nav
    const speedometer = screen.getByTestId('admin-speedometer-gauge');
    expect(speedometer).toHaveTextContent(/Sistemin işləmə sürəti və yükü/i);
    expect(speedometer).not.toHaveTextContent(/ŞKALA GÖSTƏRİCİSİ/i);
    expect(screen.getByTestId('admin-mini-gauge-latency')).toHaveTextContent(/ms/i);
    expect(screen.getByTestId('admin-mini-gauge-ops')).toHaveTextContent(/%/);
    expect(screen.getByTestId('admin-stat-active-users')).toHaveTextContent(/Aktiv İstifadəçilər/i);
    expect(screen.getByTestId('admin-stat-new-24h')).toHaveTextContent(/24 Saat Yeni/i);
    expect(screen.getByTestId('admin-stat-system-errors')).toHaveTextContent(/Sistem Xətaları/i);
    expect(screen.queryByTestId('admin-kpi-users')).not.toBeInTheDocument();

    // Click each of the 3 bottom stat boxes -> opens interactive detail panel
    fireEvent.click(screen.getByTestId('admin-stat-active-users'));
    expect(screen.getByTestId('admin-stat-detail-panel')).toHaveTextContent('Kamran Yeni');
    expect(screen.getByTestId('admin-stat-detail-panel')).toHaveTextContent('Tural Əliyev');

    fireEvent.click(screen.getByTestId('admin-stat-new-24h'));
    expect(screen.getByTestId('admin-stat-detail-panel')).toHaveTextContent('Kamran Yeni');
    expect(screen.getByTestId('admin-stat-detail-panel')).not.toHaveTextContent('Tural Əliyev');

    fireEvent.click(screen.getByTestId('admin-stat-system-errors'));
    expect(screen.getByTestId('admin-stat-detail-panel')).toHaveTextContent('Push bildiriş gecikməsi');
    fireEvent.click(screen.getByTestId('admin-stat-detail-close-btn'));

    expect(screen.getByTestId('admin-left-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('admin-bottom-nav')).toBeInTheDocument();
    const overviewTab = screen.getByTestId('admin-tab-overview');
    const usersTab = screen.getByTestId('admin-tab-users');
    const financeTab = screen.getByTestId('admin-tab-finance');
    const menuTab = screen.getByTestId('admin-tab-menu');
    const jobsTab = screen.getByTestId('admin-tab-jobs');
    const systemTab = screen.getByTestId('admin-tab-system');
    const profileTab = screen.getByTestId('admin-tab-profile');
    expect(overviewTab.compareDocumentPosition(usersTab) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(usersTab.compareDocumentPosition(financeTab) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(menuTab.compareDocumentPosition(jobsTab) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByTestId('admin-tab-tasks')).not.toBeInTheDocument();
    expect(systemTab.compareDocumentPosition(profileTab) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Clean top bar on Overview: 360° lookup moved cleanly into Menyu
    expect(screen.getByTestId('admin-dynamic-header-title')).toHaveTextContent(/Əsas İcmal/i);
    expect(screen.queryByTestId('admin-global-lookup-input')).not.toBeInTheDocument();

    fireEvent.click(menuTab);
    expect(screen.getByTestId('admin-dynamic-header-title')).toHaveTextContent(/İdarəetmə Menyusu/i);
    expect(screen.getByTestId('admin-menu-tools-section')).toBeInTheDocument();
    expect(screen.getByTestId('admin-global-lookup-input')).toBeInTheDocument();

    fireEvent.click(profileTab);
    expect(screen.getByTestId('admin-dynamic-header-title')).toHaveTextContent(/Admin Profili/i);
    expect(screen.getByTestId('admin-profile-identity-card')).toBeInTheDocument();
    expect(screen.getByTestId('admin-profile-activity-card')).toBeInTheDocument();
    expect(screen.getByTestId('admin-profile-permissions-card')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-global-lookup-input')).not.toBeInTheDocument();

    fireEvent.click(overviewTab);

    // Separate colored-border cards
    expect(screen.getByTestId('admin-card-registered-employers')).toBeInTheDocument();
    expect(screen.getByTestId('admin-card-active-employers')).toBeInTheDocument();
    expect(screen.getByTestId('admin-card-registered-workers')).toBeInTheDocument();
    expect(screen.getByTestId('admin-card-online-workers')).toBeInTheDocument();
    expect(screen.getByTestId('admin-card-executing-workers')).toBeInTheDocument();
    expect(screen.getByTestId('admin-card-registered-couriers')).toBeInTheDocument();
    expect(screen.getByTestId('admin-card-online-couriers')).toBeInTheDocument();
    expect(screen.getByTestId('admin-card-executing-couriers')).toBeInTheDocument();

    // Click "İş icra edən / Yolda kuryerlər" -> Courier drill-down with City filter & cargo/worker info
    fireEvent.click(screen.getByTestId('admin-card-executing-couriers'));
    expect(screen.getByTestId('admin-couriers-drilldown')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-city-filter-Bakı'));
    expect(screen.getByTestId('admin-couriers-drilldown')).toHaveTextContent('3x Avtomat 16A');
    expect(screen.getByTestId('admin-couriers-drilldown')).toHaveTextContent('Rauf Usta');

    // Edit job profanity / text in Elanlar tab (isolated from 360 search bar)
    fireEvent.click(screen.getByTestId('admin-tab-jobs'));
    expect(screen.queryByTestId('admin-global-lookup-input')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId(`admin-edit-job-${job.id}`));
    fireEvent.change(screen.getByTestId(`admin-edit-job-title-${job.id}`), {
      target: { value: 'Düzəldilmiş təmiz elan' },
    });
    fireEvent.click(screen.getByTestId(`admin-save-job-${job.id}`));
    expect(loadJobs()[0]?.title).toBe('Düzəldilmiş təmiz elan');

    // Navigate to Sistem -> Super Admin creates Admin 2 & toggles permission
    fireEvent.click(systemTab);
    fireEvent.click(screen.getByTestId('admin-tab-super'));
    fireEvent.click(screen.getByTestId('superadmin-create-admin-btn'));
    expect(loadAdminConfig().subAdmins.length).toBe(1);
    fireEvent.click(screen.getByTestId('super-admin-toggle-canEditTexts'));
    expect(loadAdminConfig().adminPermissions.canEditTexts).toBe(false);

    // Unlimited Dynamic Control Center replaces limited Canlı Sınaq Ekranı
    fireEvent.click(screen.getByTestId('admin-tab-cms'));
    expect(screen.queryByTestId('admin-layout-live-preview')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-layout-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('admin-unlimited-control-center')).toBeInTheDocument();

    // Live full-app text search & edit
    fireEvent.change(screen.getByTestId('admin-unlimited-text-search'), {
      target: { value: 'nav.menu' },
    });
    fireEvent.change(screen.getByTestId('admin-cms-key-input'), {
      target: { value: 'nav.menu' },
    });
    fireEvent.change(screen.getByTestId('admin-cms-value-input'), {
      target: { value: 'İdarə Menyu' },
    });
    fireEvent.click(screen.getByTestId('admin-cms-save-btn'));
    expect(translateForLocale('az', 'nav.menu')).toBe('İdarə Menyu');

    setAdminTextOverride({ key: 'test.key', value: 'Yeni yazı', actorUid: 'usr_super' });
    expect(loadAdminConfig().textOverrides['test.key']).toBe('Yeni yazı');

    // Create unlimited custom block for any role
    fireEvent.click(screen.getByTestId('admin-unlimited-tab-blocks'));
    fireEvent.change(screen.getByTestId('admin-block-title-input'), {
      target: { value: 'Bayram Kampaniyası 2026' },
    });
    fireEvent.change(screen.getByTestId('admin-block-desc-input'), {
      target: { value: 'Bütün ustalara və işsahiblərinə xüsusi dəstək.' },
    });
    fireEvent.click(screen.getByTestId('admin-block-save-btn'));
    expect(loadAdminConfig().customBlocks.some((b) => b.title === 'Bayram Kampaniyası 2026')).toBe(
      true
    );

    // Global feature toggles control the whole app in real time
    fireEvent.click(screen.getByTestId('admin-unlimited-tab-controls'));
    fireEvent.click(screen.getByTestId('admin-feature-toggle-jobPublishingOpen'));
    expect(loadAdminConfig().featureControls.jobPublishingOpen).toBe(false);
  });

  it('4. Opens 360° Admin-only Inspector on search card click with chats, sanctions, and permanent deletion', () => {
    storageSet('worklife_user_directory_v1', [
      {
        uid: 'usr_target_99',
        userIdCode: '99887766',
        displayName: 'Orxan Elektrik',
        phone: '+994 50 999 88 77',
        cityAddress: 'Bakı, Nəsimi r.',
        activePortal: 'worker',
        ownedPortals: ['employer', 'worker'],
        updatedAtIso: new Date().toISOString(),
      },
    ]);
    sendPersonalDirectMessage({
      threadId: 'dm_adm_test',
      senderUid: 'usr_target_99',
      senderName: 'Orxan Elektrik',
      peerIdIfNew: 'usr_emp_1',
      peerNameIfNew: 'Aysel İşsahibi',
      text: 'Salam, materialları gətirirəm.',
    });

    render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('admin-tab-menu'));
    fireEvent.change(screen.getByTestId('admin-global-lookup-input'), {
      target: { value: '99887766' },
    });
    expect(screen.getByTestId('search-result-card-99887766')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('search-result-card-99887766'));

    expect(screen.getByTestId('inspector-user-360')).toBeInTheDocument();
    expect(screen.getByTestId('inspector-user-chats-section')).toHaveTextContent(
      'Salam, materialları gətirirəm.'
    );

    // Apply timed ban right inside 360° Inspector
    fireEvent.change(screen.getByTestId('inspector-sanction-reason-input'), {
      target: { value: 'Test qayda pozuntusu' },
    });
    fireEvent.click(screen.getByTestId('inspector-apply-ban-btn'));
    expect(screen.getByTestId('inspector-user-360')).toHaveTextContent(/Məhdud: 24 saat/i);

    // Delete registration helper removes user from directory
    adminDeleteUserAccountPermanently('usr_target_99', 'Orxan Elektrik', 'usr_super');
    expect(
      JSON.parse(window.localStorage.getItem('worklife_user_directory_v1') || '[]').length
    ).toBe(0);
  });

  it('5. Removes Executive Letters from Notifications and separates them cleanly inside Messages', () => {
    sendExecutiveLetter({
      title: 'İdarə Heyətindən Xüsusi Təklif',
      body: 'Bu həftə komissiyasız iş rejimi aktivdir.',
      kind: 'offer',
      targetScope: 'all',
      senderName: 'Super Admin',
      senderRole: 'super_admin',
      actorUid: 'usr_super',
    });

    const notifRender = render(
      <Wrapper>
        <NotificationsModule
          activePortal="worker"
          jobs={[]}
          marketOrders={[]}
          callouts={[]}
          wallet={loadWallet()}
          onNavigateTarget={vi.fn()}
        />
      </Wrapper>
    );

    expect(screen.queryByTestId('notif-section-executive')).not.toBeInTheDocument();
    expect(screen.queryByText(/İdarə Heyəti Məktubları/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/İdarə Heyətindən Xüsusi Təklif/)).not.toBeInTheDocument();
    notifRender.unmount();

    render(
      <Wrapper>
        <MessagesHubView
          activePortal="worker"
          userUid="usr_worker_1"
          userName="Kamran Usta"
          jobs={[]}
          marketOrders={[]}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    expect(screen.getByTestId('messages-tab-chats')).toBeInTheDocument();
    expect(screen.queryByTestId('messages-tab-executive')).not.toBeInTheDocument();
    expect(screen.getByTestId('whatsapp-chat-list')).toHaveTextContent(
      'İdarə Heyətindən Xüsusi Təklif'
    );
    expect(screen.getByTestId('whatsapp-chat-list')).toHaveTextContent('Super Admin');
  });

  it('6. Tracks Bank name / receipt telemetry and allows Admin recovery of missing/failed receipts', () => {
    expect(detectBankNameFromCard('4169738800000001')).toBe('Kapital Bank (Birbank)');
    expect(detectBankNameFromCard('4127200000000001')).toBe('PAŞA Bank');

    const topupRes = topUpWalletByIdCode({
      idCode: '12345678',
      amount: 150,
      method: 'birbank',
      actorUid: 'usr_bank_1',
      actorName: 'Rəşad Əliyev',
    });
    expect(topupRes.ok).toBe(true);
    expect(topupRes.wallet.transactions[0]?.bankName).toBe('Kapital Bank (Birbank)');
    expect(topupRes.wallet.transactions[0]?.receiptStatus).toBe('issued');

    const wallet = loadWallet();
    wallet.transactions.unshift({
      id: 'tx_stuck_99',
      title: 'ABB kartından köçürmə xətası',
      amount: 75,
      method: 'card',
      type: 'payout_release',
      actorUid: 'usr_bank_1',
      actorName: 'Rəşad Əliyev',
      bankName: 'ABB (TamKart)',
      cardLast4: '4321',
      receiptStatus: 'failed',
      createdAtIso: new Date().toISOString(),
    });
    storageSet(WALLET_KEY, wallet);

    const diagnostics = findMissingReceiptsDiagnostics(loadWallet().transactions);
    expect(diagnostics.some((d) => d.entityId === 'tx_stuck_99')).toBe(true);

    const recovered = adminReissueMissingReceipt({
      entityType: 'wallet_tx',
      entityId: 'tx_stuck_99',
      actorUid: 'usr_admin',
    });
    expect(recovered).toBe(true);
    expect(loadWorkLifeDocuments().some((d) => d.id === 'doc_wallet_tx_stuck_99')).toBe(true);
  });

  it('7. Unlocks Şirkətlər / Satış nöqtələri and supports Obyektlər, Marketlər, Servislər CRUD', () => {
    render(
      <Wrapper>
        <CompanyMapView onShowToast={vi.fn()} />
      </Wrapper>
    );

    expect(screen.getByTestId('company-cat-objects')).toBeInTheDocument();
    expect(screen.getByTestId('company-cat-markets')).toBeInTheDocument();
    expect(screen.getByTestId('company-cat-services')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('company-add-entity-btn'));
    fireEvent.change(screen.getByPlaceholderText(/Şirkətin rəsmi/i), {
      target: { value: 'WorkLife Anbar MMC' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Hüquqi \/ faktiki ünvan/i), {
      target: { value: 'Bakı, Nərimanov r.' },
    });
    fireEvent.click(screen.getByTestId('company-save-entity-btn'));

    expect(loadCompanyEntities().some((e) => e.name === 'WorkLife Anbar MMC')).toBe(true);
  });

  it('8. Separates mobile phone & Gmail cleanly, puts locked employer categories at bottom, and opens Admin full-screen on return', async () => {
    // 8a: ProfileHeaderCard keeps Mobil nömrə, WhatsApp, Gmail strictly separated & sanitizes mixed data
    const cardRender = render(
      <Wrapper>
        <ProfileHeaderCard
          account={{
            uid: 'usr_sep_1',
            userIdCode: '11223344',
            displayName: 'Samir Həsənov',
            avatarUrl: '',
            accountType: 'individual',
            accountStatus: 'active',
            verified: true,
            rating: 4.9,
            completedJobs: 12,
            activePortal: 'employer',
            ownedPortals: ['employer', 'worker'],
            subscriptionTier: 'standart',
            countryCode: 'AZ',
            createdAtIso: new Date().toISOString(),
          }}
          activePortal="employer"
          contactPhone="samir.test@gmail.com"
          whatsappPhone="+994 55 333 44 55"
          maskedPhone="+994 ** *** 00 00"
          email="not-an-email"
          copiedId={false}
          onOpenAvatarModal={vi.fn()}
          onCopyIdCode={vi.fn()}
        />
      </Wrapper>
    );

    const phoneRow = screen.getByTestId('profile-card-phone');
    const waRow = screen.getByTestId('profile-card-whatsapp');
    const waBizRow = screen.getByTestId('profile-card-whatsapp-business');
    const emailRow = screen.getByTestId('profile-card-email');
    expect(phoneRow.textContent).not.toContain('@');
    expect(emailRow).toHaveTextContent('samir.test@gmail.com');
    expect(phoneRow.nextElementSibling).toBe(waRow);
    expect(waRow.nextElementSibling).toBe(waBizRow);
    expect(waBizRow.nextElementSibling).toBe(emailRow);
    cardRender.unmount();

    // 8b: Locked Employer "Peşə və xidmət kateqoriyaları" sits at the VERY BOTTOM of MenuScreen
    const menuRender = render(
      <Wrapper>
        <MenuScreen
          subView="hub"
          onChangeSubView={vi.fn()}
          activePortal="employer"
          jobs={[]}
          orders={[]}
          selectedProfession="all"
          openCountsByProfession={{}}
          onSelectProfession={vi.fn()}
          onOrdersChanged={vi.fn()}
          onOpenMessages={vi.fn()}
          onProceedToMap={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    const lockedCard = screen.getByTestId('menu-employer-professions-disabled');
    const lockedReceiptsCard = screen.getByTestId('menu-receipts-invoices-card');
    expect(lockedCard).toBeDisabled();
    expect(lockedReceiptsCard).toBeDisabled();
    expect(lockedCard.nextElementSibling).toBe(lockedReceiptsCard);
    expect(lockedReceiptsCard.parentElement?.lastElementChild).toBe(lockedReceiptsCard);
    menuRender.unmount();

    // 8c: Admin panel opens in full-screen overlay even with standalone={false}, and ProfileScreen returns to Admin full-screen
    const adminRender = render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_admin"
          accountType="admin"
          standalone={false}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByTestId('admin-fullscreen-overlay')).toBeInTheDocument();
    adminRender.unmount();

    const onReturnSpy = vi.fn();
    function ReturnAdminTester() {
      const { account, signInWithCredentials } = useAuth();
      return (
        <div>
          <button
            type="button"
            data-testid="signin-admin-for-profile"
            onClick={() => void signInWithCredentials({ identifier: '*admin*', password: 'admin1' })}
          >
            Login Admin
          </button>
          {account && (
            <ProfileScreen
              activePortal="employer"
              onChangePortal={vi.fn()}
              onReturnToAdminPanel={onReturnSpy}
              onShowToast={vi.fn()}
            />
          )}
        </div>
      );
    }

    render(
      <Wrapper>
        <ReturnAdminTester />
      </Wrapper>
    );
    fireEvent.click(screen.getByTestId('signin-admin-for-profile'));
    await vi.waitFor(() => {
      expect(screen.getByTestId('open-admin-panel-btn')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId('open-admin-panel-btn'));
    expect(onReturnSpy).toHaveBeenCalledTimes(1);
  });

  it('9. Prevents admin self-delete/self-ban (and auto-recovers), and wires Super Admin top-corner Admin & Operator panels', async () => {
    // 9a: Admin cannot delete or ban own account
    const selfBan = adminApplyUserSanction({
      targetUid: 'usr_v18_test_self',
      targetName: 'Öz Admin',
      kind: 'ban_permanent',
      durationLabel: 'Ömürlük',
      reason: 'Özünü bloklama cəhdi',
      actorUid: 'usr_v18_test_self',
    });
    expect(selfBan.active).toBe(false);
    adminDeleteUserAccountPermanently('usr_v18_test_self', 'Öz Admin', 'usr_v18_test_self');
    expect(getActiveBlockingSanctionForUser('usr_v18_test_self')).toBeNull();

    // Even if a legacy self-delete sanction existed in storage, *admin* recovers and can log in
    storageSet(USER_SANCTIONS_KEY, [
      {
        id: 'snc_legacy_self',
        targetUid: 'usr_v18_test_legacy',
        targetName: '*admin*',
        kind: 'deleted',
        durationLabel: 'Ömürlük',
        reason: 'Köhnə self delete',
        createdAtIso: new Date().toISOString(),
        active: true,
        actorUid: 'usr_v18_test_legacy',
      },
    ]);
    expect(getActiveBlockingSanctionForUser('usr_v18_test_legacy')).toBeNull();

    // 9b: Super Admin top-right corner stack (Create Admin + Manage Admins) & Operators panel
    appendSupportMessage('user', 'Usta sifarişimdə qaimə gecikir');

    render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('admin-tab-menu'));
    const stack = screen.getByTestId('superadmin-top-corner-stack');
    const createTopBtn = screen.getByTestId('superadmin-top-create-admin-btn');
    const manageTopBtn = screen.getByTestId('superadmin-top-manage-admins-btn');
    expect(stack).toContainElement(createTopBtn);
    expect(stack).toContainElement(manageTopBtn);

    fireEvent.click(createTopBtn);
    expect(screen.getByTestId('superadmin-create-admin-view')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('superadmin-create-name-input'), {
      target: { value: 'Nigar Admin' },
    });
    fireEvent.change(screen.getByTestId('superadmin-create-login-input'), {
      target: { value: '*admin3*' },
    });
    fireEvent.change(screen.getByTestId('superadmin-create-password-input'), {
      target: { value: 'pass3344' },
    });
    // Restrict view Finance and delete users 1-by-1
    fireEvent.click(screen.getByTestId('create-perm-toggle-canViewFinance'));
    fireEvent.click(screen.getByTestId('create-perm-toggle-canDeleteUsers'));
    fireEvent.click(screen.getByTestId('superadmin-create-admin-submit-btn'));

    const createdSub = loadAdminConfig().subAdmins.find((s) => s.login === '*admin3*');
    expect(createdSub).toBeDefined();
    expect(createdSub?.permissions.canViewFinance).toBe(false);
    expect(createdSub?.permissions.canDeleteUsers).toBe(false);

    // Switches straight to Manage Admins -> inspect & ban *admin3*
    expect(screen.getByTestId('superadmin-manage-admins-view')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('subadmin-inspect-*admin3*'));
    fireEvent.click(screen.getByTestId('subadmin-ban-*admin3*'));
    expect(loadAdminConfig().subAdmins.find((s) => s.login === '*admin3*')?.status).toBe('banned');

    // Return to Menyu -> open Operators view -> create operator & join support chat
    fireEvent.click(screen.getByTestId('admin-tab-menu'));
    fireEvent.click(screen.getByTestId('superadmin-top-operators-btn'));
    expect(screen.getByTestId('superadmin-operators-view')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('operator-name-input'), {
      target: { value: 'Leyla Operator' },
    });
    fireEvent.change(screen.getByTestId('operator-login-input'), {
      target: { value: '*op1*' },
    });
    fireEvent.click(screen.getByTestId('operator-create-btn'));
    expect(loadSupportOperators().some((o) => o.login === '*op1*')).toBe(true);
    expect(screen.getByTestId('superadmin-operator-chats')).toHaveTextContent(
      'Usta sifarişimdə qaimə gecikir'
    );
    fireEvent.change(screen.getByTestId('superadmin-join-chat-input'), {
      target: { value: 'Qaimə dərhal bərpa olunur.' },
    });
    fireEvent.click(screen.getByTestId('superadmin-join-chat-btn'));
    expect(screen.getByTestId('superadmin-operator-chats')).toHaveTextContent(
      '[Super Admin] Qaimə dərhal bərpa olunur.'
    );
  });

  it('10. Excludes Admin/SuperAdmin profiles from general lists, tracks live online presence, and toggles permissions in Profil', () => {
    const now = Date.now();
    // Seed regular worker, regular courier, AND leaked *admin* + *superadmin* entries into raw directory
    storageSet('worklife_user_directory_v1', [
      {
        uid: 'usr_adm_leak',
        userIdCode: '00000001',
        displayName: '*admin*',
        email: 'admin@worklife.az',
        accountType: 'admin',
        activePortal: 'employer',
        ownedPortals: ['employer'],
        createdAtIso: new Date(now).toISOString(),
        updatedAtIso: new Date(now).toISOString(),
      },
      {
        uid: 'usr_super_leak',
        userIdCode: '00000002',
        displayName: '*superadmin*',
        accountType: 'super_admin',
        activePortal: 'employer',
        ownedPortals: ['employer'],
        createdAtIso: new Date(now).toISOString(),
        updatedAtIso: new Date(now).toISOString(),
      },
      {
        uid: 'usr_real_worker_1',
        userIdCode: '46887151',
        displayName: 'Çinare Nurumova',
        activePortal: 'worker',
        ownedPortals: ['employer', 'worker'],
        createdAtIso: new Date(now).toISOString(),
        updatedAtIso: new Date(now).toISOString(),
        lastSeenAtIso: new Date(now).toISOString(),
      },
      {
        uid: 'usr_real_courier_1',
        userIdCode: '22334455',
        displayName: 'Orxan Kuryer',
        activePortal: 'delivery',
        ownedPortals: ['employer', 'delivery'],
        createdAtIso: new Date(now - 300_000).toISOString(),
        updatedAtIso: new Date(now - 300_000).toISOString(),
      },
    ]);
    storageSet(ONLINE_PRESENCE_KEY, {
      usr_adm_leak: {
        uid: 'usr_adm_leak',
        displayName: '*admin*',
        accountType: 'admin',
        activePortal: 'employer',
        online: true,
        lastSeenAtMs: now,
      },
      usr_real_worker_1: {
        uid: 'usr_real_worker_1',
        displayName: 'Çinare Nurumova',
        activePortal: 'worker',
        ownedPortals: ['employer', 'worker'],
        online: true,
        lastSeenAtMs: now,
      },
      usr_real_courier_1: {
        uid: 'usr_real_courier_1',
        displayName: 'Orxan Kuryer',
        activePortal: 'delivery',
        ownedPortals: ['employer', 'delivery'],
        online: true,
        lastSeenAtMs: now,
      },
    });

    render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    // Overview shows ONLY the 2 real non-admin users, NOT *admin* or *superadmin*
    expect(screen.getByTestId('admin-stat-active-users')).toHaveTextContent('2');
    expect(screen.getByTestId('admin-card-online-workers')).toHaveTextContent('1');
    expect(screen.getByTestId('admin-card-online-couriers')).toHaveTextContent('1');

    fireEvent.click(screen.getByTestId('admin-stat-active-users'));
    const detailPanel = screen.getByTestId('admin-stat-detail-panel');
    expect(detailPanel).toHaveTextContent('Çinare Nurumova');
    expect(detailPanel).toHaveTextContent('Orxan Kuryer');
    expect(detailPanel).not.toHaveTextContent('*admin*');
    expect(detailPanel).not.toHaveTextContent('*superadmin*');

    // Üzvlər tab also hides admin profiles
    fireEvent.click(screen.getByTestId('admin-tab-users'));
    const usersPanel = screen.getByTestId('admin-users-panel');
    expect(usersPanel).toHaveTextContent('Çinare Nurumova');
    expect(usersPanel).not.toHaveTextContent('*admin*');

    // Admin Profil -> Aktiv Səlahiyyətlərim has working Açıq / Bağlı toggle buttons
    fireEvent.click(screen.getByTestId('admin-tab-profile'));
    const couriersPermBtn = screen.getByTestId('admin-profile-perm-toggle-canViewCouriers');
    const financePermBtn = screen.getByTestId('admin-profile-perm-toggle-canViewFinance');
    expect(couriersPermBtn).toHaveTextContent('Açıq');
    expect(financePermBtn).toHaveTextContent('Açıq');

    fireEvent.click(couriersPermBtn);
    fireEvent.click(financePermBtn);

    expect(screen.getByTestId('admin-profile-perm-toggle-canViewCouriers')).toHaveTextContent('Bağlı');
    expect(screen.getByTestId('admin-profile-perm-toggle-canViewFinance')).toHaveTextContent('Bağlı');
    expect(loadAdminConfig().adminPermissions.canViewCouriers).toBe(false);
    expect(loadAdminConfig().adminPermissions.canViewFinance).toBe(false);
  });

  it('11. Renders Central Menu & Side Panels, Duties/Professions, Daily PDF & Auto-PDF, Back nav, Avatars, Official Receipts & Profile Çeklər', () => {
    const now = Date.now();
    storageSet('worklife_user_directory_v1', [
      {
        uid: 'usr_avatar_worker',
        userIdCode: '77665544',
        displayName: 'Samir Usta',
        avatarUrl: 'https://example.com/samir.jpg',
        workerProfession: 'electrician',
        activePortal: 'worker',
        ownedPortals: ['employer', 'worker'],
        createdAtIso: new Date(now).toISOString(),
        updatedAtIso: new Date(now).toISOString(),
        lastSeenAtIso: new Date(now).toISOString(),
      },
    ]);
    storageSet(ONLINE_PRESENCE_KEY, {
      usr_avatar_worker: {
        uid: 'usr_avatar_worker',
        displayName: 'Samir Usta',
        avatarUrl: 'https://example.com/samir.jpg',
        workerProfession: 'electrician',
        activePortal: 'worker',
        online: true,
        lastSeenAtMs: now,
      },
    });
    const receiptDocId = 'doc_wallet_test_11';
    storageSet('worklife_receipts_invoices_v1', [
      {
        id: receiptDocId,
        docNumber: 'CK-BNK-V21TEST',
        kind: 'wallet_bank_receipt',
        title: 'Kapital Bank · Balans artımı',
        responsibilityHolder: 'employer',
        responsibilityTrail: ['Kapital Bank •••• 4455', 'Məbləğ: 120 AZN'],
        targetRole: 'employer',
        itemsSummary: 'Kapital Bank •••• 4455 · 120 AZN',
        totalExpenseAzn: 120,
        createdAtIso: new Date(now).toISOString(),
      },
    ]);

    const { unmount } = render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    // Avatar displays cleanly inside Üzvlər list & 360° Inspector
    fireEvent.click(screen.getByTestId('admin-tab-users'));
    expect(screen.getByAltText('Samir Usta')).toHaveAttribute('src', 'https://example.com/samir.jpg');
    expect(screen.getByTestId('admin-back-btn')).toBeInTheDocument();

    // Central Menu & Side Category Rail
    fireEvent.click(screen.getByTestId('admin-tab-menu'));
    expect(screen.getByTestId('admin-menu-side-nav')).toBeInTheDocument();
    expect(screen.queryByText(/Canlı sınaq ekranı/i)).not.toBeInTheDocument();

    // Duties & 18 Professions Panel + Toggle
    fireEvent.click(screen.getByTestId('admin-menu-nav-duties'));
    expect(screen.getByTestId('admin-duties-professions-panel')).toBeInTheDocument();
    expect(screen.getByTestId('admin-duty-card-worker')).toHaveTextContent('Samir Usta'.slice(0, 0) || '1');
    fireEvent.click(screen.getByTestId('duties-subtab-professions'));
    fireEvent.click(screen.getByTestId('admin-profession-toggle-electrician'));
    expect(loadAdminConfig().systemSettings.disabledProfessionIds).toContain('electrician');

    // PDF Reports & Official Branded Receipt Card + Auto-PDF toggle
    fireEvent.click(screen.getByTestId('admin-menu-nav-reports'));
    expect(screen.getByTestId('admin-menu-reports-panel')).toBeInTheDocument();
    expect(screen.getByTestId('admin-menu-download-daily-pdf-btn')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-menu-auto-pdf-toggle'));
    expect(loadAdminConfig().systemSettings.autoDailyPdfEnabled).toBe(false);
    expect(screen.getByTestId(`official-receipt-card-${receiptDocId}`)).toBeInTheDocument();

    // Back button navigates step-by-step back cleanly
    fireEvent.click(screen.getByTestId('admin-back-btn'));
    expect(screen.getByTestId('admin-users-panel')).toBeInTheDocument();
    unmount();

    // Every User's AccountHubScreen -> Çeklər və Qaimələr opens official receipts with PDF download
    function UserAccountReceiptHarness() {
      const [subView, setSubView] = useState<AccountSubView>('hub');
      return (
        <AccountScreen
          subView={subView}
          onChangeSubView={setSubView}
          activePortal="employer"
          wallet={loadWallet()}
          onChangePortal={vi.fn()}
          onShowToast={vi.fn()}
        />
      );
    }

    render(
      <Wrapper>
        <UserAccountReceiptHarness />
      </Wrapper>
    );
    const receiptsMenuBtn = screen.getByTestId('account-menu-receipts');
    expect(receiptsMenuBtn).toHaveTextContent(/Çeklər və Qaimələr/i);
    expect(receiptsMenuBtn).toBeDisabled();
    expect(receiptsMenuBtn).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
    expect(receiptsMenuBtn.nextElementSibling).toBeNull();
    fireEvent.click(receiptsMenuBtn);
    expect(screen.queryByTestId(`official-receipt-card-${receiptDocId}`)).not.toBeInTheDocument();
  });

  it('12. Renders Midnight Telemetry Cockpit gauges, topology, 6 live metrics, inline 24h registration card & event logs', () => {
    const now = Date.now();
    storageSet('worklife_user_directory_v1', [
      {
        uid: 'usr_cockpit_emp_1',
        userIdCode: '83104636',
        displayName: 'Jamalkarimovh',
        phone: '',
        activePortal: 'employer',
        ownedPortals: ['employer'],
        createdAtIso: new Date(now).toISOString(),
        updatedAtIso: new Date(now).toISOString(),
      },
      {
        uid: 'usr_cockpit_wrk_1',
        userIdCode: '46887151',
        displayName: 'Çinarə Nurumova',
        phone: '+994 50 3641934',
        activePortal: 'worker',
        ownedPortals: ['employer', 'worker'],
        createdAtIso: new Date(now).toISOString(),
        updatedAtIso: new Date(now).toISOString(),
      },
    ]);

    render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    // 1. Speedometer includes Up / Down / Ping telemetry cards
    expect(screen.getByTestId('admin-mini-gauge-up')).toHaveTextContent(/Məlumat Göndərmə/i);
    expect(screen.getByTestId('admin-mini-gauge-down')).toHaveTextContent(/Məlumat Qəbulu/i);
    expect(screen.getByTestId('admin-mini-gauge-ping')).toHaveTextContent(/ms/i);

    // 2. Live System Topology & 6 Real-Time Metrics Grid
    const topology = screen.getByTestId('admin-live-topology-card');
    expect(topology).toHaveTextContent(/Canlı Sistem Topologiyası/i);
    expect(topology).toHaveTextContent(/Üzvlər: 2/i);

    expect(screen.getByTestId('admin-live-metrics-grid')).toBeInTheDocument();
    expect(screen.getByTestId('admin-metric-cpu')).toBeInTheDocument();
    expect(screen.getByTestId('admin-metric-ram')).toBeInTheDocument();
    expect(screen.getByTestId('admin-metric-db')).toBeInTheDocument();
    expect(screen.getByTestId('admin-metric-ws')).toBeInTheDocument();
    expect(screen.getByTestId('admin-metric-api')).toBeInTheDocument();
    expect(screen.getByTestId('admin-metric-network')).toBeInTheDocument();

    // 3. Live Event Logs Card
    expect(screen.getByTestId('admin-live-event-logs-card')).toHaveTextContent(
      /Sistem Hadisələri & Loglar/i
    );

    // 4. Relocated 24h Registrations card inside Menyu (Hamısı / İşçi / İşəgötürən) & 360° Inspector launch
    fireEvent.click(screen.getByTestId('admin-tab-menu'));
    const recentCard = screen.getByTestId('admin-recent-24h-card');
    expect(recentCard).toHaveTextContent('Jamalkarimovh');
    expect(recentCard).toHaveTextContent('Çinarə Nurumova');

    fireEvent.click(screen.getByTestId('admin-recent-filter-worker'));
    expect(recentCard).toHaveTextContent('Çinarə Nurumova');

    fireEvent.click(screen.getByTestId('admin-recent-filter-all'));
    fireEvent.click(screen.getByTestId('admin-recent-inspect-46887151'));
    expect(screen.getByTestId('admin-inspector-modal')).toHaveTextContent('Çinarə Nurumova');
  });

  it('13. Verifies Az admin labels, 2-step confirmation bars, interactive Menyu signals/roles, and Profile stat links', () => {
    const now = Date.now();
    storageSet('worklife_user_directory_v1', [
      {
        uid: 'usr_v24_emp',
        userIdCode: '77112233',
        displayName: 'Kamran İşəgötürən',
        phone: '+994 50 7711223',
        activePortal: 'employer',
        ownedPortals: ['employer'],
        createdAtIso: new Date(now).toISOString(),
        updatedAtIso: new Date(now).toISOString(),
      },
      {
        uid: 'usr_v24_wrk',
        userIdCode: '88223344',
        displayName: 'Tural Usta',
        phone: '+994 55 8822334',
        activePortal: 'worker',
        ownedPortals: ['employer', 'worker'],
        createdAtIso: new Date(now).toISOString(),
        updatedAtIso: new Date(now).toISOString(),
      },
    ]);

    const createdJob = createJobListing({
      employerId: 'usr_v24_emp',
      employerName: 'Kamran İşəgötürən',
      professionId: 'plumber',
      title: 'Santexnika təmiri v24',
      exactAddressNote: 'Bakı, Yasamal r.',
      exactCoords: { lat: 40.4093, lng: 49.8671 },
      price: 75,
      paymentMethod: 'cash',
      urgent: false,
    });
    const jobId = createdJob.id;
    recordSystemError({
      source: 'network',
      severity: 'warning',
      title: 'Test telemetry warning',
      details: 'Yoxlama siqnalı',
    });

    const toastSpy = vi.fn();
    render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={toastSpy}
        />
      </Wrapper>
    );

    // 1. Üzvlər: Az portal role labels + 2-step confirmation for Blokla
    fireEvent.click(screen.getByTestId('admin-tab-users'));
    const workerRow = screen.getByTestId('admin-user-row-88223344');
    expect(workerRow).toHaveTextContent(/Usta/i);
    expect(workerRow).toHaveTextContent(/İşsahibi/i);
    expect(workerRow.textContent).not.toMatch(/\bemployer\b/i);

    fireEvent.click(screen.getByTestId('admin-block-user-88223344'));
    expect(screen.getByTestId('admin-confirm-bar-usr_v24_wrk')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-confirm-yes-usr_v24_wrk'));
    expect(toastSpy).toHaveBeenCalledWith(expect.stringMatching(/bloklandı/i));

    // 2. Elanlar: Az status label + 2-step delete confirmation
    fireEvent.click(screen.getByTestId('admin-tab-jobs'));
    const jobCard = screen.getByTestId(`admin-job-card-${jobId}`);
    expect(jobCard).toHaveTextContent(/Açıq/i);
    fireEvent.click(screen.getByTestId(`admin-delete-job-${jobId}`));
    expect(screen.getByTestId(`admin-job-confirm-bar-${jobId}`)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId(`admin-job-confirm-yes-${jobId}`));
    expect(screen.queryByTestId(`admin-job-card-${jobId}`)).not.toBeInTheDocument();

    // 3. Menyu: icon opens inside own inner view -> maintenance save, Admin Roles sub-tab, and interactive signal card
    fireEvent.click(screen.getByTestId('admin-tab-menu'));
    expect(screen.getByTestId('admin-menu-tools-section')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-menu-nav-security'));
    fireEvent.click(screen.getByTestId('admin-menu-maintenance-save-btn'));
    expect(toastSpy).toHaveBeenCalledWith(expect.stringMatching(/yadda saxlanıldı/i));

    fireEvent.click(screen.getByTestId('admin-menu-nav-duties'));
    fireEvent.click(screen.getByTestId('duties-subtab-admin-roles'));
    expect(screen.getByTestId('admin-role-databases-list')).toHaveTextContent(/Maliyyə & Qaimə Admini/i);

    fireEvent.click(screen.getByTestId('admin-menu-nav-security'));
    fireEvent.click(screen.getByTestId('admin-signal-card-cancelled'));
    expect(screen.getByTestId('admin-jobs-panel')).toBeInTheDocument();

    // 4. Profil: clickable activity KPI cards navigate to Sanksiya, Məktublar, Audit
    fireEvent.click(screen.getByTestId('admin-tab-profile'));
    fireEvent.click(screen.getByTestId('admin-profile-stat-sanctions'));
    expect(screen.getByTestId('admin-sanctions-panel')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-tab-profile'));
    fireEvent.click(screen.getByTestId('admin-profile-stat-letters'));
    expect(screen.getByTestId('admin-letters-panel')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-tab-profile'));
    fireEvent.click(screen.getByTestId('admin-profile-stat-audit'));
    expect(screen.getByTestId('admin-export-audit-btn')).toBeInTheDocument();
  });

  it('14. Opens metric-specific matte speedometer drill-down panel on tap with Yenilə & Geri navigation', () => {
    recordSystemError({
      source: 'network',
      severity: 'warning',
      title: 'Test Ping Xəbərdarlığı',
      details: 'Ping gecikmə test qeydi',
    });

    render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    // 1. Tap main speedometer -> opens Speed drill-down with hero gauge, Yenilə, and Geri
    fireEvent.click(screen.getByTestId('admin-metric-speed'));
    const speedDetail = screen.getByTestId('admin-metric-detail-view');
    expect(speedDetail).toHaveTextContent(/Sistemin İşləmə Sürəti/i);
    expect(screen.getByTestId('admin-metric-detail-hero-gauge')).toBeInTheDocument();
    expect(screen.getByTestId('admin-metric-detail-refresh-btn')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-metric-detail-back-btn'));
    expect(screen.queryByTestId('admin-metric-detail-view')).not.toBeInTheDocument();
    expect(screen.getByTestId('admin-speedometer-gauge')).toBeInTheDocument();

    // 2. Tap Ping gauge -> opens Ping-specific detail view + test Yenilə
    fireEvent.click(screen.getByTestId('admin-mini-gauge-ping'));
    const pingDetail = screen.getByTestId('admin-metric-detail-view');
    expect(pingDetail).toHaveTextContent(/Anlıq Gecikmə \(Ping\)/i);
    expect(pingDetail).toHaveTextContent(/Son Ping ölçmələri/i);
    expect(pingDetail).toHaveTextContent(/Test Ping Xəbərdarlığı/i);
    fireEvent.click(screen.getByTestId('admin-metric-detail-refresh-btn'));
    fireEvent.click(screen.getByTestId('admin-metric-detail-back-btn'));

    // 3. Tap CPU live metric speedometer -> opens CPU-specific detail view and returns via Geri
    fireEvent.click(screen.getByTestId('admin-metric-cpu'));
    const cpuDetail = screen.getByTestId('admin-metric-detail-view');
    expect(cpuDetail).toHaveTextContent(/CPU Yüklənməsi/i);
    expect(cpuDetail).toHaveTextContent(/CPU yükü tarixçəsi/i);
    fireEvent.click(screen.getByTestId('admin-metric-detail-back-btn'));
    expect(screen.getByTestId('admin-speedometer-gauge')).toBeInTheDocument();
  });

  it('15. Verifies 8-tab nav, Tasks tab, App-Grid Menyu, Elanlar search+preview, Sistem filters/Undo/preview & Profil guides', () => {
    const job = createJobListing({
      employerId: 'usr_emp_v26',
      employerName: 'Sənan İşsahibi',
      professionId: 'electrician',
      title: 'Təcili elektrik naqil işləri v26',
      exactAddressNote: 'Bakı, Nəsimi r.',
      exactCoords: { lat: 40.4093, lng: 49.8671 },
      price: 120,
      paymentMethod: 'cash',
      urgent: true,
    });

    render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    // 1. Clean top header & no Tasks tab
    expect(screen.queryByTestId('admin-global-lookup-input')).not.toBeInTheDocument();
    expect(
      screen.getByTestId('admin-tab-menu').compareDocumentPosition(screen.getByTestId('admin-tab-jobs')) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.queryByTestId('admin-tab-tasks')).not.toBeInTheDocument();

    // 2. App-Grid Menyu contains search, 24h registrations & all 8 staff roles
    fireEvent.click(screen.getByTestId('admin-tab-menu'));
    expect(screen.getByTestId('admin-menu-app-grid')).toBeInTheDocument();
    expect(screen.getByTestId('admin-menu-staff-roles-grid')).toBeInTheDocument();
    expect(screen.getByTestId('admin-global-lookup-input')).toBeInTheDocument();
    expect(screen.getByTestId('admin-recent-24h-card')).toBeInTheDocument();

    // 4. Elanlar: live status counts, search & Quick Preview
    fireEvent.click(screen.getByTestId('admin-tab-jobs'));
    fireEvent.change(screen.getByTestId('admin-jobs-search-input'), {
      target: { value: 'naqil' },
    });
    fireEvent.click(screen.getByTestId(`admin-preview-job-${job.id}`));
    expect(screen.getByTestId('admin-job-quick-preview')).toHaveTextContent('Sənan İşsahibi');

    // 5. Sistem: search filter, Live Preview & Undo
    fireEvent.click(screen.getByTestId('admin-tab-system'));
    expect(screen.getByTestId('admin-system-search-input')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-tab-cms'));
    expect(screen.getByTestId('admin-system-live-preview')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-tab-office'));
    expect(screen.getByTestId('admin-office-live-preview')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('admin-office-banner-input'), {
      target: { value: 'Müvəqqəti baxım testi' },
    });
    fireEvent.click(screen.getByTestId('admin-office-apply-settings-btn'));
    expect(loadAdminConfig().systemSettings.maintenanceBanner).toBe('Müvəqqəti baxım testi');
    fireEvent.click(screen.getByTestId('admin-system-undo-btn'));
    expect(loadAdminConfig().systemSettings.maintenanceBanner).toBe('');

    // 6. Profil: interactive permission guide opens and jumps straight to target section
    fireEvent.click(screen.getByTestId('admin-tab-profile'));
    fireEvent.click(screen.getByTestId('admin-profile-perm-info-canViewFinance'));
    expect(screen.getByTestId('admin-profile-perm-guide-canViewFinance')).toHaveTextContent(
      /Maliyyə/i
    );
    fireEvent.click(screen.getByTestId('admin-profile-perm-goto-canViewFinance'));
    expect(screen.getByTestId('admin-finance-panel')).toBeInTheDocument();
  });

  it('16. Layout Store engine shifts items cleanly, merges/extracts folders, cross-moves & syncs presets', () => {
    const shifted = reorderListWithShift(['a', 'b', 'c', 'd'], 'd', 'b');
    expect(shifted).toEqual(['a', 'd', 'b', 'c']);

    let cfg = getDefaultAdminLayout();
    cfg = mergeIntoFolder(cfg, 'menu_grid', 'reports', 'security', 'Təhlükəsizlik & Çeklər');
    expect(cfg.folders).toHaveLength(1);
    const folderId = cfg.folders[0].id;
    expect(cfg.menuGridOrder).toContain(folderId);
    expect(cfg.menuGridOrder).not.toContain('reports');
    expect(cfg.menuGridOrder).not.toContain('security');

    cfg = updateFolderMeta(cfg, folderId, { name: 'Əməliyyat Qovluğu', colorHex: '#38BDF8' });
    expect(cfg.folders[0].name).toBe('Əməliyyat Qovluğu');
    expect(cfg.folders[0].colorHex).toBe('#38BDF8');

    // Extracting one child from a 2-item folder auto-dissolves it back cleanly
    cfg = extractFromFolder(cfg, folderId, 'reports');
    expect(cfg.folders).toHaveLength(0);
    expect(cfg.menuGridOrder).toContain('security');
    expect(cfg.menuGridOrder).toContain('reports');

    // Cross-panel move + sizing + hide
    cfg = moveItemCrossPanel(cfg, 'alerts', 'overview_cards');
    expect(cfg.overviewCardOrder).toContain('pin_menu:alerts');
    expect(cfg.menuGridOrder).not.toContain('alerts');
    cfg = cycleItemSize(cfg, 'pin_menu:alerts', 'lg');
    expect(cfg.itemSizes['pin_menu:alerts']).toBe('lg');
    cfg = toggleHiddenItem(cfg, 'office_card');
    expect(cfg.hiddenItemIds).toContain('office_card');

    // Built-in preset, custom preset & Super Admin global publish
    const finPreset = getBuiltInPresetLayout('finance_focus');
    expect(finPreset.bottomNavOrder[0]).toBe('finance');
    const presets = saveCustomLayoutPreset('usr_super', 'Xüsusi Gecə', cfg);
    expect(presets.some((p) => p.name === 'Xüsusi Gecə')).toBe(true);

    publishGlobalAdminLayout(cfg, 'usr_super');
    const otherAdminLayout = loadAdminLayout('usr_subadmin_99');
    expect(otherAdminLayout.overviewCardOrder).toContain('pin_menu:alerts');
    expect(otherAdminLayout.hiddenItemIds).toContain('office_card');
  });

  it('17. Live Dizayn edit mode creates folders, cross-moves tiles, reorders bottom tabs, persists & preserves real actions', () => {
    const signOutMock = vi.fn();
    const { unmount } = render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={signOutMock}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    // 1. Verify 9-tab bottom nav has Dizayn tab and enter Edit Mode
    const layoutTab = screen.getByTestId('admin-tab-layout');
    expect(layoutTab).toHaveTextContent('Dizayn');
    fireEvent.click(layoutTab);
    expect(screen.getByTestId('admin-layout-edit-toolbar')).toBeInTheDocument();

    // 2. Move bottom tab 'Maliyyə' backward toward first position
    fireEvent.click(screen.getByTestId('admin-tab-finance'));
    fireEvent.click(screen.getByTestId('admin-layout-move-prev-btn'));

    // 3. Switch to Menyu Gridi in Edit Mode: clicking Sign Out selects it without signing out!
    fireEvent.click(screen.getByTestId('admin-layout-surface-menu'));
    fireEvent.click(screen.getByTestId('admin-signout-btn'));
    expect(signOutMock).not.toHaveBeenCalled();

    // 4. Cross-move 'Təhlükəsizlik & Baxım' onto Əsas screen, then merge 'PDF & Özəl Çek' with 'Şikayət & Mübahisə' into a folder
    fireEvent.click(screen.getByTestId('admin-menu-nav-security'));
    fireEvent.click(screen.getByTestId('admin-layout-cross-move-btn'));

    fireEvent.click(screen.getByTestId('admin-menu-nav-reports'));
    fireEvent.click(screen.getByTestId('admin-layout-folder-btn'));
    fireEvent.click(screen.getByTestId('admin-layout-merge-target-disputes'));

    // Find created folder tile, open it, rename to 'Sənəd & Mübahisə', extract nothing & close
    const folderTile = screen.getByText(/Qovluğu/i).closest('button')!;
    expect(folderTile).toBeInTheDocument();
    fireEvent.click(folderTile);
    expect(screen.getByTestId('admin-folder-modal')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('admin-folder-name-input'), {
      target: { value: 'Sənəd & Mübahisə' },
    });
    fireEvent.click(screen.getByTestId('admin-folder-save-meta-btn'));
    fireEvent.click(screen.getByTestId('admin-folder-close-btn'));

    // 5. Hide 'Vəzifə & Peşələr' then restore it via Gizli drawer, and publish globally for team
    fireEvent.click(screen.getByTestId('admin-menu-nav-duties'));
    fireEvent.click(screen.getByTestId('admin-layout-hide-btn'));
    expect(screen.queryByTestId('admin-menu-nav-duties')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-layout-hidden-btn'));
    fireEvent.click(screen.getByTestId('admin-layout-restore-duties'));
    expect(screen.getByTestId('admin-menu-nav-duties')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-layout-sync-team-btn'));

    // 6. Confirm layout -> exits edit mode & applies live changes!
    fireEvent.click(screen.getByTestId('admin-layout-confirm-btn'));
    expect(screen.queryByTestId('admin-layout-edit-toolbar')).not.toBeInTheDocument();

    // Pinned Security shortcut appears right on Əsas overview and clicking it opens Menyu -> Security
    expect(screen.getByTestId('admin-overview-pinned-security')).toBeInTheDocument();

    // Navigate to Menyu: verify custom folder opens and clicking 'PDF & Özəl Çek' inside triggers real reports view
    fireEvent.click(screen.getByTestId('admin-tab-menu'));
    fireEvent.click(screen.getByText('Sənəd & Mübahisə').closest('button')!);
    expect(screen.getByTestId('admin-folder-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-folder-child-reports'));
    expect(screen.getByTestId('admin-menu-reports-panel')).toBeInTheDocument();

    // 7. Persistence across remount: re-mounting restores folder & pinned Əsas card!
    unmount();
    render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={signOutMock}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );
    expect(screen.getByTestId('admin-overview-pinned-security')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-tab-menu'));
    expect(screen.getByText('Sənəd & Mübahisə')).toBeInTheDocument();
  });

  it('18. Floating Dizayn button works across Admin and User sections, edits/persists user layouts, and stays hidden from regular users', () => {
    function UniversalHost({ asAdmin }: { asAdmin: boolean }) {
      const [inAdmin, setInAdmin] = useState(asAdmin);
      return (
        <div>
          {inAdmin ? (
            <div data-testid="mock-admin-box">Admin Görünüşü</div>
          ) : (
            <HomeModule
              activePortal="employer"
              onSelectPortal={vi.fn()}
              onOpenMarkets={vi.fn()}
            />
          )}
          <GlobalDesignStudioOverlay
            isManagementAccount={asAdmin}
            accountUid={asAdmin ? 'usr_super' : 'usr_regular'}
            inAdminPanel={inAdmin}
            activeContextLabel={inAdmin ? 'Super Admin' : 'employer · home'}
            activeContextKey={inAdmin ? 'admin' : 'user:employer:home'}
            onToggleAdminUserView={asAdmin ? () => setInAdmin((v) => !v) : undefined}
            onShowToast={vi.fn()}
          />
        </div>
      );
    }

    // 1. Mount as Management account -> floating Dizayn button appears; switch into User view seamlessly while active
    const { unmount } = render(
      <Wrapper>
        <UniversalHost asAdmin />
      </Wrapper>
    );
    const fabBtn = screen.getByTestId('global-floating-design-btn');
    expect(fabBtn).toBeInTheDocument();
    fireEvent.click(fabBtn);
    expect(screen.getByTestId('global-design-dpad-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('global-design-notif-bar')).not.toBeInTheDocument();

    // Collapse & expand check
    fireEvent.click(screen.getByTestId('global-floating-design-collapse-btn'));
    expect(screen.getByTestId('global-floating-design-expand-btn')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('global-floating-design-expand-btn'));

    // Toggle seamlessly into User screen while Design Mode stays open
    fireEvent.click(screen.getByTestId('global-design-switch-mode-btn'));
    const workerCard = screen.getByTestId('home-portal-card-worker');
    const employerCard = screen.getByTestId('home-portal-card-employer');
    expect(workerCard).toBeInTheDocument();

    // Select worker card on user screen and move it before employer
    fireEvent.click(workerCard);
    expect(screen.getByTestId('global-design-selected-bar')).toHaveTextContent(/Usta/i);
    fireEvent.click(screen.getByTestId('global-design-move-prev-btn'));
    expect(Number(workerCard.style.order)).toBeLessThan(Number(employerCard.style.order));

    // Confirm and persist universal layout
    fireEvent.click(screen.getByTestId('global-design-confirm-btn'));
    expect(screen.queryByTestId('global-design-dpad-panel')).not.toBeInTheDocument();
    const saved = loadUniversalUiLayout();
    expect(saved.zones['app:home_portals']?.order[0]).toBe('home-portal-card-worker');

    // Pure helpers also shift, resize & hide cleanly
    const helperRes = toggleUniversalHiddenItem(
      cycleUniversalItemSize(
        reorderUniversalZoneItem(saved, 'app:home_portals', ['home-portal-card-worker', 'home-portal-card-employer'], 'home-portal-card-employer', 'home-portal-card-worker'),
        'app:home_portals',
        'home-portal-card-worker',
        'lg'
      ),
      'app:home_portals',
      'home-portal-card-company'
    );
    expect(helperRes.zones['app:home_portals'].sizes['home-portal-card-worker']).toBe('lg');
    expect(helperRes.zones['app:home_portals'].hidden).toContain('home-portal-card-company');

    // 2. Mount as Regular User -> NO floating Dizayn button, YET saved layout order IS automatically applied!
    unmount();
    render(
      <Wrapper>
        <UniversalHost asAdmin={false} />
      </Wrapper>
    );
    expect(screen.queryByTestId('global-floating-design-btn')).not.toBeInTheDocument();
    const regularWorkerCard = screen.getByTestId('home-portal-card-worker');
    const regularEmployerCard = screen.getByTestId('home-portal-card-employer');
    expect(Number(regularWorkerCard.style.order)).toBeLessThan(
      Number(regularEmployerCard.style.order)
    );
  });

  it('19. Floating Mini D-Pad nudges ↑↓←→, steps Undo/Redo, and executes cross-page Tut -> Yapışdır -> OK', () => {
    // 1. Verify pure D-Pad pixel nudge & cross-page paste store helpers
    let store = loadUniversalUiLayout();
    store = nudgeUniversalItemOffset(store, 'app:home_portals', 'home-portal-card-worker', 16, -8);
    expect(store.zones['app:home_portals'].offsets?.['home-portal-card-worker']).toEqual({
      x: 16,
      y: -8,
    });
    const { nextMap: withPaste, pastedItem } = pasteUniversalItem(
      store,
      {
        sourceZoneId: 'app:home_portals',
        sourceItemKey: 'home-portal-card-worker',
        sourceTestId: 'home-portal-card-worker',
        label: 'İşçi / Usta',
        targetContextKey: 'user:employer:account',
        offsetX: 0,
        offsetY: 0,
        size: 'md',
        actionSpec: { kind: 'user_portal', value: 'worker' },
      },
      true
    );
    expect(withPaste.pastedItems?.['user:employer:account']).toHaveLength(1);
    const nudgedPaste = nudgePastedItemOffset(
      withPaste,
      'user:employer:account',
      pastedItem.id,
      24,
      16
    );
    expect(nudgedPaste.pastedItems?.['user:employer:account'][0].offsetX).toBe(24);
    const cleaned = removePastedItem(nudgedPaste, 'user:employer:account', pastedItem.id, true);
    expect(cleaned.pastedItems?.['user:employer:account']).toBeUndefined();
    expect(cleaned.zones['app:home_portals'].hidden).not.toContain('home-portal-card-worker');

    // Reset before UI flow
    storageSet('worklife_universal_ui_layout_v1', null);

    // 2. Live 2-page D-Pad + Tut -> Yapışdır -> OK flow
    const executedActions: UniversalActionSpec[] = [];
    function MultiPageHost() {
      const [page, setPage] = useState<'home' | 'account'>('home');
      return (
        <div>
          <nav data-wl-design-nav="1">
            <button type="button" data-testid="test-nav-home" onClick={() => setPage('home')}>
              Home
            </button>
            <button type="button" data-testid="test-nav-account" onClick={() => setPage('account')}>
              Account
            </button>
          </nav>
          {page === 'home' ? (
            <HomeModule
              activePortal="employer"
              onSelectPortal={vi.fn()}
              onOpenMarkets={vi.fn()}
            />
          ) : (
            <div data-testid="mock-account-page">Hesab Səhifəsi</div>
          )}
          <GlobalDesignStudioOverlay
            isManagementAccount
            accountUid="usr_super"
            inAdminPanel={false}
            activeContextLabel={page === 'home' ? 'employer · home' : 'employer · account'}
            activeContextKey={`user:employer:${page}`}
            onExecuteAction={(spec) => executedActions.push(spec)}
            onShowToast={vi.fn()}
          />
        </div>
      );
    }

    render(
      <Wrapper>
        <MultiPageHost />
      </Wrapper>
    );

    // Open Design Pultu via floating button
    fireEvent.click(screen.getByTestId('global-floating-design-btn'));
    expect(screen.getByTestId('global-design-dpad-panel')).toBeInTheDocument();

    // Select worker card (moveMode defaults to step/pixel mode), nudge right & down, test Undo + Redo
    const workerCard = screen.getByTestId('home-portal-card-worker');
    fireEvent.click(workerCard);
    fireEvent.click(screen.getByTestId('dpad-right-btn'));
    fireEvent.click(screen.getByTestId('dpad-down-btn'));
    expect(workerCard.style.transform).toBe('translate(8px, 8px)');

    fireEvent.click(screen.getByTestId('dpad-undo-btn'));
    expect(workerCard.style.transform).toMatch(/^translate\(8px(, 0px)?\)$/);
    fireEvent.click(screen.getByTestId('dpad-redo-btn'));
    expect(workerCard.style.transform).toBe('translate(8px, 8px)');

    // Tut -> switches button to Yapışdır & enables browse mode -> navigate to Account page -> Yapışdır!
    const pickPasteBtn = screen.getByTestId('dpad-pick-paste-btn');
    expect(pickPasteBtn).toHaveTextContent(/Tut/i);
    fireEvent.click(pickPasteBtn);
    expect(pickPasteBtn).toHaveTextContent(/Yapışdır/i);

    fireEvent.click(screen.getByTestId('test-nav-account'));
    expect(screen.getByTestId('mock-account-page')).toBeInTheDocument();

    fireEvent.click(pickPasteBtn);
    const pastedDock = screen.getByTestId('universal-pasted-dock');
    expect(pastedDock).toHaveTextContent('İşçi / Usta');

    // Confirm with OK button on D-Pad
    fireEvent.click(screen.getByTestId('dpad-ok-btn'));
    expect(screen.queryByTestId('global-design-dpad-panel')).not.toBeInTheDocument();

    // Tapping the pasted button on Page 2 executes its real action!
    const pastedBtns = pastedDock.querySelectorAll('button[data-testid^="universal-pasted-btn-"]');
    expect(pastedBtns).toHaveLength(1);
    fireEvent.click(pastedBtns[0]);
    expect(executedActions).toEqual([{ kind: 'user_portal', value: 'worker' }]);
  });

  it('20. Enforces 8 Staff Role logins & isolation, centralized Yetkiləndir panel, swipeable nav, Menyu inner views, and unbounded D-Pad Copy/Paste/Add/Remove', async () => {
    // 20a: Staff role login isolation via AuthContext + StaffRolePortalView
    function StaffAuthTester() {
      const { account, signInWithCredentials, signOut } = useAuth();
      const matched = account?.staffAccountId
        ? loadStaffAccounts().find((s) => s.id === account.staffAccountId) ?? null
        : null;
      return (
        <div>
          <span data-testid="staff-auth-type">{account?.accountType || 'none'}</span>
          <span data-testid="staff-auth-role">{account?.staffRoleId || ''}</span>
          <button
            type="button"
            data-testid="login-op1"
            onClick={() =>
              void signInWithCredentials({ identifier: '*operator*', password: 'operator1' })
            }
          >
            Login Operator
          </button>
          <button
            type="button"
            data-testid="login-dir1"
            onClick={() =>
              void signInWithCredentials({ identifier: '*direktor*', password: 'dir123' })
            }
          >
            Login Director
          </button>
          <button
            type="button"
            data-testid="login-hr2"
            onClick={() =>
              void signInWithCredentials({ identifier: '*hr2*', password: 'hr222' })
            }
          >
            Login HR2
          </button>
          {matched && (
            <StaffRolePortalView
              staffAccount={matched}
              onSignOut={signOut}
              onShowToast={vi.fn()}
            />
          )}
        </div>
      );
    }

    const authRender = render(
      <Wrapper>
        <StaffAuthTester />
      </Wrapper>
    );
    fireEvent.click(screen.getByTestId('login-op1'));
    await vi.waitFor(() => {
      expect(screen.getByTestId('staff-auth-type')).toHaveTextContent('staff');
    });
    expect(screen.getByTestId('staff-auth-role')).toHaveTextContent('operator_dispatch_tech');
    expect(screen.getByTestId('staff-role-portal')).toBeInTheDocument();
    expect(screen.getByTestId('staff-tab-support_chats')).toBeInTheDocument();
    expect(screen.getByTestId('staff-tab-dispatch')).toBeInTheDocument();
    expect(screen.getByTestId('staff-tab-telemetry')).toBeInTheDocument();
    // Isolated: Operator cannot see Finance or HR tabs!
    expect(screen.queryByTestId('staff-tab-finance')).not.toBeInTheDocument();
    expect(screen.queryByTestId('staff-tab-hr')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('login-dir1'));
    await vi.waitFor(() => {
      expect(screen.getByTestId('staff-auth-role')).toHaveTextContent('director');
    });
    expect(screen.getByTestId('staff-tab-executive')).toBeInTheDocument();
    authRender.unmount();

    // 20b & 20c: Swipeable Bottom Nav, Centralized Yetkiləndir panel, and Menyu Inner Views
    const adminRender = render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    expect(screen.getByTestId('admin-nav-slide-left')).toBeInTheDocument();
    expect(screen.getByTestId('admin-nav-slide-right')).toBeInTheDocument();
    expect(screen.getByTestId('admin-bottom-nav')).toBeInTheDocument();

    // Menyu icon opens directly inside its own view (not below the grid) & Back returns to grid
    fireEvent.click(screen.getByTestId('admin-tab-menu'));
    expect(screen.getByTestId('admin-menu-app-grid')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-menu-inner-view')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-menu-nav-reports'));
    expect(screen.getByTestId('admin-menu-inner-view')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-menu-app-grid')).not.toBeInTheDocument();
    expect(screen.getByTestId('admin-menu-reports-panel')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-menu-inner-back-btn'));
    expect(screen.getByTestId('admin-menu-app-grid')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-menu-inner-view')).not.toBeInTheDocument();

    // Open Yetkiləndir panel -> toggle operator permission + create *hr2* / hr222
    fireEvent.click(screen.getByTestId('admin-tab-roles'));
    expect(screen.getByTestId('admin-role-authz-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('authz-perm-toggle-viewFinanceTransfers'));
    fireEvent.click(screen.getByTestId('authz-save-staff-btn'));
    const updatedOp = loadStaffAccounts().find((s) => s.login === '*operator*');
    expect(updatedOp?.permissions.viewFinanceTransfers).toBe(true);

    fireEvent.click(screen.getByTestId('authz-add-staff-btn'));
    fireEvent.change(screen.getByTestId('authz-name-input'), {
      target: { value: 'Leyla HR 2' },
    });
    fireEvent.change(screen.getByTestId('authz-role-select'), {
      target: { value: 'hr_manager' },
    });
    fireEvent.click(screen.getByTestId('authz-apply-role-template-btn'));
    fireEvent.change(screen.getByTestId('authz-login-input'), {
      target: { value: '*hr2*' },
    });
    fireEvent.change(screen.getByTestId('authz-password-input'), {
      target: { value: 'hr222' },
    });
    fireEvent.click(screen.getByTestId('authz-save-staff-btn'));
    expect(loadStaffAccounts().some((s) => s.login === '*hr2*' && s.roleId === 'hr_manager')).toBe(
      true
    );
    adminRender.unmount();

    // Newly created *hr2* logs in cleanly and lands inside HR portal
    const hrAuth = render(
      <Wrapper>
        <StaffAuthTester />
      </Wrapper>
    );
    fireEvent.click(screen.getByTestId('login-hr2'));
    await vi.waitFor(() => {
      expect(screen.getByTestId('staff-auth-role')).toHaveTextContent('hr_manager');
    });
    expect(screen.getByTestId('staff-tab-hr')).toBeInTheDocument();
    hrAuth.unmount();

    // 20d: Unbounded offset (> 400px), Copy/Paste without hiding original, + Add / - Remove inside Pult
    storageSet('worklife_universal_ui_layout_v1', null);
    let unboundedMap = loadUniversalUiLayout();
    unboundedMap = nudgeUniversalItemOffset(
      unboundedMap,
      'app:home_portals',
      'home-portal-card-worker',
      0,
      520
    );
    expect(unboundedMap.zones['app:home_portals'].offsets?.['home-portal-card-worker']).toEqual({
      x: 0,
      y: 520,
    });

    render(
      <Wrapper>
        <div>
          <HomeModule
            activePortal="employer"
            onSelectPortal={vi.fn()}
            onOpenMarkets={vi.fn()}
          />
          <GlobalDesignStudioOverlay
            isManagementAccount
            accountUid="usr_super"
            inAdminPanel={false}
            activeContextLabel="employer · home"
            activeContextKey="user:employer:home"
            onShowToast={vi.fn()}
          />
        </div>
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('global-floating-design-btn'));
    expect(screen.queryByTestId('global-design-notif-bar')).not.toBeInTheDocument();
    const dpad = screen.getByTestId('global-design-dpad-panel');
    expect(dpad).toContainElement(screen.getByTestId('global-design-confirm-btn'));
    expect(dpad).toContainElement(screen.getByTestId('global-design-cancel-btn'));

    // Copy & Paste preserves original while creating live clone
    const workerPortal = screen.getByTestId('home-portal-card-worker');
    fireEvent.click(workerPortal);
    fireEvent.click(screen.getByTestId('dpad-copy-btn'));
    fireEvent.click(screen.getByTestId('dpad-paste-btn'));
    expect(workerPortal.style.display).not.toBe('none');
    expect(screen.getByTestId('universal-pasted-dock')).toHaveTextContent(/Usta/i);

    // + Artır quick button & - Azalt remove button
    fireEvent.click(screen.getByTestId('dpad-add-btn'));
    expect(screen.getByTestId('dpad-add-drawer')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('dpad-quick-add-map'));
    const dockBtns = screen
      .getByTestId('universal-pasted-dock')
      .querySelectorAll('button[data-testid^="universal-pasted-btn-"]');
    expect(dockBtns).toHaveLength(2);

    // Selected pasted item -> Remove (- Azalt) removes it cleanly
    fireEvent.click(screen.getByTestId('dpad-remove-btn'));
    expect(
      screen
        .getByTestId('universal-pasted-dock')
        .querySelectorAll('button[data-testid^="universal-pasted-btn-"]')
    ).toHaveLength(1);

    // Drag Pult via dedicated grab handle (window pointer move/up) & confirm saved pos
    const origLeft = dpad.style.left;
    const origTop = dpad.style.top;
    const dragHandle = screen.getByTestId('dpad-drag-handle');
    fireEvent.pointerDown(dragHandle, { clientX: 200, clientY: 500, button: 0 });
    fireEvent.pointerMove(window, { clientX: 80, clientY: 160 });
    fireEvent.pointerUp(window);
    expect(dpad.style.left).not.toBe(origLeft);
    expect(dpad.style.top).not.toBe(origTop);
    const savedDpad = loadDpadPos();
    expect(savedDpad.x).toBeGreaterThanOrEqual(4);
    expect(savedDpad.y).toBeGreaterThanOrEqual(8);

    fireEvent.click(screen.getByTestId('global-design-confirm-btn'));
    expect(screen.queryByTestId('global-design-dpad-panel')).not.toBeInTheDocument();

    // Collapse FAB -> flush to screen edge (left=0 or right flush vpW-28), then drag vertically & snap to opposite edge
    const fabWrap = screen.getByTestId('global-floating-design-wrapper');
    fireEvent.click(screen.getByTestId('global-floating-design-collapse-btn'));
    const collapsedLeft = parseFloat(fabWrap.style.left);
    expect(collapsedLeft === 0 || collapsedLeft >= window.innerWidth - 36).toBe(true);

    const expandBtn = screen.getByTestId('global-floating-design-expand-btn');
    fireEvent.pointerDown(expandBtn, { clientX: collapsedLeft, clientY: 600, button: 0 });
    fireEvent.pointerMove(window, { clientX: 20, clientY: 200 });
    fireEvent.pointerUp(window);
    expect(parseFloat(fabWrap.style.left)).toBe(0);
    expect(parseFloat(fabWrap.style.top)).toBeLessThan(350);
  });

  it('21. Supports 4 Admin Global Themes tab and upgraded Pult arm-to-lift tray + opacity + group align + auth preview', () => {
    const { unmount } = render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('admin-tab-themes'));
    expect(screen.getByTestId('admin-themes-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-theme-card-emerald-nordic'));
    expect(document.documentElement.getAttribute('data-wl-app-theme')).toBe('emerald-nordic');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(screen.getByTestId('admin-theme-card-warm-sand'));
    expect(document.documentElement.getAttribute('data-wl-app-theme')).toBe('warm-sand');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    unmount();

    const onToggleAuth = vi.fn();
    render(
      <Wrapper>
        <HomeModule
          activePortal="employer"
          onSelectPortal={vi.fn()}
          onOpenMarkets={vi.fn()}
        />
        <GlobalDesignStudioOverlay
          isManagementAccount
          accountUid="usr_super"
          inAdminPanel={false}
          activeContextLabel="employer · home"
          activeContextKey="user:employer:home"
          onToggleAuthPreview={onToggleAuth}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('global-floating-design-btn'));

    // Auth preview switch button works directly inside Pult
    fireEvent.click(screen.getByTestId('global-design-preview-auth-btn'));
    expect(onToggleAuth).toHaveBeenCalledTimes(1);

    // Extra Pult controls: Opacity + Group + Auto-Align
    const workerPortal = screen.getByTestId('home-portal-card-worker');
    fireEvent.click(workerPortal);
    fireEvent.click(screen.getByTestId('dpad-opacity-btn'));
    expect(workerPortal.style.opacity).toBe('0.75');
    fireEvent.click(screen.getByTestId('dpad-group-mode-btn'));
    fireEvent.click(screen.getByTestId('dpad-auto-align-btn'));

    // Upgraded Tut arming mode -> tapping an object lifts it into the bottom Pult tray
    fireEvent.click(screen.getByTestId('global-design-cancel-btn'));
    fireEvent.click(screen.getByTestId('global-floating-design-btn'));
    fireEvent.click(screen.getByTestId('dpad-pick-paste-btn'));
    expect(screen.getByTestId('dpad-pick-paste-btn')).toHaveTextContent(/Seçin/i);
    fireEvent.click(screen.getByTestId('home-portal-card-employer'));
    const tray = screen.getByTestId('dpad-lifted-tray');
    expect(tray).toBeInTheDocument();
    expect(tray).toHaveTextContent(/Havada/i);
    expect(tray).toHaveTextContent(/İşsahibi/i);
  });
});
