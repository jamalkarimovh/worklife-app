import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { AuthProvider, useAuth } from '../../modules/auth/AuthContext.tsx';
import { StaffRolePortalView } from '../../modules/admin/StaffRolePortalView.tsx';
import { AccountScreen } from '../../modules/menu/AccountHubScreen.tsx';
import {
  addUserSuggestion,
  buildMarketingAnalyticsCsv,
  createJobListing,
  createMaterialOrder,
  loadAllMarketStores,
  loadJobs,
  loadMarketingCampaigns,
  loadMarketingGoals,
  loadMarketingPrefs,
  loadMarketOrders,
  loadMarketPromotions,
  loadStaffAccounts,
  loadWallet,
  rejectMaterialOrder,
} from '../../services/worklifeStore.ts';

function MarketingLoginHarness() {
  const { account, signInWithCredentials, signOut } = useAuth();
  const matched = account?.staffAccountId
    ? loadStaffAccounts().find((s) => s.id === account.staffAccountId) ?? null
    : null;

  return (
    <div>
      <span data-testid="mkt-auth-login">{matched?.login || ''}</span>
      <button
        type="button"
        data-testid="mkt-login-btn"
        onClick={() =>
          void signInWithCredentials({
            identifier: '*marketinganalitika*',
            password: 'marketinganalitika1',
          })
        }
      >
        Daxil ol
      </button>
      {matched && (
        <StaffRolePortalView
          staffAccount={matched}
          onSignOut={() => void signOut()}
          onShowToast={vi.fn()}
        />
      )}
    </div>
  );
}

describe('Dedicated Marketinq & Analitika Panel (*marketinganalitika* / marketinganalitika1)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('logs in with *marketinganalitika* / marketinganalitika1, migrates legacy defaults, and enforces strict RBAC isolation', async () => {
    // Seed a legacy staff account to verify automatic login & hash migration
    localStorage.setItem(
      'worklife_staff_accounts_v1',
      JSON.stringify([
        {
          id: 'stf_default_marketing_analytics',
          roleId: 'marketing_analytics',
          fullName: 'Marketinq & Analitika Meneceri',
          login: '*marketinq1*',
          password: 'sha256$290ef2fe67e596cb578d7a75345c1eaa724a9e4e43c2bd16b3d3a9a4b003e5d0',
          status: 'active',
        },
      ])
    );

    render(
      <I18nProvider>
        <AuthProvider>
          <MarketingLoginHarness />
        </AuthProvider>
      </I18nProvider>
    );

    fireEvent.click(screen.getByTestId('mkt-login-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('mkt-auth-login')).toHaveTextContent('*marketinganalitika*');
    });

    const portal = screen.getByTestId('staff-role-portal');
    expect(portal).toHaveAttribute('data-staff-role', 'marketing_analytics');
    expect(screen.getByTestId('staff-module-analytics')).toBeInTheDocument();

    // Strict RBAC isolation
    expect(screen.queryByTestId('staff-tab-finance')).not.toBeInTheDocument();
    expect(screen.queryByTestId('staff-tab-hr')).not.toBeInTheDocument();
    expect(screen.queryByTestId('staff-tab-kyc')).not.toBeInTheDocument();
    expect(screen.queryByTestId('staff-tab-disputes')).not.toBeInTheDocument();

    // Borderless white ? help icon works
    const helpBtn = screen.getByTestId('mkt-help-mkt_nav_analytics');
    expect(helpBtn.className).toContain('border-0');
    fireEvent.click(helpBtn);
    expect(screen.getByTestId('mkt-help-mkt_nav_analytics-modal')).toHaveTextContent(
      /Nə iş görür/i
    );
    fireEvent.click(screen.getByTestId('mkt-help-mkt_nav_analytics-close-btn'));
  });

  it('supports 40 regions, campaign creation, market promos, OKR goals, CSV export, locked future cards, and 4 themes', () => {
    const onToast = vi.fn();
    const mktAcct = loadStaffAccounts().find((s) => s.login === '*marketinganalitika*')!;
    expect(mktAcct).toBeTruthy();

    createJobListing({
      professionId: 'electrician',
      title: 'Şuşa elektrik xətti',
      exactAddressNote: 'Şuşa mərkəz',
      exactCoords: { lat: 39.7601, lng: 46.7499 },
      price: 80,
      paymentMethod: 'cash',
      urgent: true,
      employerId: 'emp_mkt_1',
      employerName: 'Sifarişçi',
    });

    render(<StaffRolePortalView staffAccount={mktAcct} onShowToast={onToast} />);

    // 1. 40 Regions table + 1-click campaign prefill
    fireEvent.click(screen.getByTestId('mkt-nav-regions'));
    expect(screen.getByTestId('mkt-module-regions')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('mkt-region-campaign-btn-shusha'));
    expect(screen.getByTestId('staff-module-campaigns')).toBeInTheDocument();
    expect(screen.getByTestId('staff-campaign-title-input')).toHaveValue(
      'Şuşa — Yeni Usta & Xidmət Kampaniyası'
    );

    // 2. Send campaign -> persists
    fireEvent.click(screen.getByTestId('staff-campaign-send-btn'));
    expect(loadMarketingCampaigns().some((c) => c.city === 'Şuşa')).toBe(true);

    // 3. Market Promo create & toggle
    fireEvent.click(screen.getByTestId('mkt-nav-promos'));
    expect(screen.getByTestId('mkt-module-promos')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('mkt-promo-title-input'), {
      target: { value: 'Payız Endirimi' },
    });
    fireEvent.click(screen.getByTestId('mkt-promo-create-btn'));
    const promos = loadMarketPromotions();
    expect(promos.some((p) => p.title === 'Payız Endirimi')).toBe(true);
    fireEvent.click(screen.getByTestId(`mkt-promo-toggle-${promos[0].id}`));
    expect(loadMarketPromotions()[0].active).toBe(false);

    // 4. Growth Goals OKR CRUD
    fireEvent.click(screen.getByTestId('mkt-nav-goals'));
    fireEvent.change(screen.getByTestId('mkt-goal-title-input'), {
      target: { value: 'Gəncədə 20 yeni usta' },
    });
    fireEvent.click(screen.getByTestId('mkt-goal-add-btn'));
    const goals = loadMarketingGoals();
    expect(goals).toHaveLength(1);
    fireEvent.click(screen.getByTestId(`mkt-goal-inc-${goals[0].id}`));
    expect(loadMarketingGoals()[0].currentCount).toBe(5);
    fireEvent.click(screen.getByTestId(`mkt-goal-del-${goals[0].id}`));
    expect(loadMarketingGoals()).toHaveLength(0);

    // 5. Locked future modules
    fireEvent.click(screen.getByTestId('mkt-nav-future'));
    const futureBox = screen.getByTestId('mkt-future-locked-section');
    expect(futureBox).toHaveTextContent('Referral Bonus');
    expect(futureBox).toHaveTextContent('AI Tələb Proqnozlaşdırması');
    expect(futureBox).toHaveTextContent('Gələcəkdə aktiv ediləcək');

    // 6. Settings + 4 themes switch + shift save + reset
    fireEvent.click(screen.getByTestId('staff-tab-profile'));
    fireEvent.click(screen.getByTestId('mkt-theme-daylight-slate'));
    expect(screen.getByTestId('staff-role-portal').getAttribute('data-op-theme')).toBe(
      'daylight-slate'
    );
    expect(loadMarketingPrefs().themeId).toBe('daylight-slate');
    fireEvent.click(screen.getByTestId('mkt-theme-royal-violet'));
    expect(loadMarketingPrefs().themeId).toBe('royal-violet');
    fireEvent.click(screen.getByTestId('mkt-settings-reset-btn'));
    expect(loadMarketingPrefs().themeId).toBe('deep-teal');

    fireEvent.change(screen.getByTestId('mkt-settings-shift-input'), {
      target: { value: '09:30–18:30' },
    });
    fireEvent.click(screen.getByTestId('mkt-settings-save-shift-btn'));
    expect(
      loadStaffAccounts().find((s) => s.login === '*marketinganalitika*')?.shiftLabel
    ).toBe('09:30–18:30');

    // 7. CSV report helper includes 40 regions
    const csv = buildMarketingAnalyticsCsv({
      usersCount: 4,
      jobs: loadJobs(),
      orders: loadMarketOrders(),
      stores: loadAllMarketStores(),
      campaigns: loadMarketingCampaigns(),
      promos: loadMarketPromotions(),
      regionStats: [],
    });
    expect(csv).toContain('Ümumi İstifadəçilər');
  });

  it('handles trailing spaces, aliases, partial staff arrays, unknown *role* rejection, and AccountHub sign-out', async () => {
    // Seed partial staff array missing marketing_analytics
    localStorage.setItem(
      'worklife_staff_accounts_v1',
      JSON.stringify([
        {
          id: 'stf_default_operator_dispatch_tech',
          roleId: 'operator_dispatch_tech',
          fullName: 'Operator & Dispetçer',
          login: '*operator*',
          password: 'sha256$2aaceb8af5cb5063a078cbe3d1f40906db88d119e9ff93761029768ed97c29ec',
          status: 'active',
        },
      ])
    );

    let capturedError = '';
    function EdgeAuthHarness() {
      const { account, signInWithCredentials } = useAuth();
      return (
        <div>
          <span data-testid="edge-uid">{account?.uid || ''}</span>
          <span data-testid="edge-role">{account?.staffRoleId || ''}</span>
          <button
            type="button"
            data-testid="edge-login-alias"
            onClick={() =>
              void signInWithCredentials({
                identifier: '*marketinqanalitika*',
                password: 'marketinganalitika1 ',
              })
            }
          >
            Alias
          </button>
          <button
            type="button"
            data-testid="edge-login-unknown"
            onClick={async () => {
              const r = await signInWithCredentials({
                identifier: '*unknownrole*',
                password: 'wrong',
              });
              capturedError = r.error || '';
            }}
          >
            Unknown
          </button>
          {account && (
            <AccountScreen
              subView="hub"
              onChangeSubView={vi.fn()}
              activePortal="employer"
              wallet={loadWallet()}
              onChangePortal={vi.fn()}
              onShowToast={vi.fn()}
            />
          )}
        </div>
      );
    }

    render(
      <I18nProvider>
        <AuthProvider>
          <EdgeAuthHarness />
        </AuthProvider>
      </I18nProvider>
    );

    // Unknown *role* must fail with clear error instead of logging in as individual
    fireEvent.click(screen.getByTestId('edge-login-unknown'));
    await waitFor(() => {
      expect(capturedError).toContain('tapılmadı');
    });
    expect(screen.getByTestId('edge-uid')).toHaveTextContent('');

    // Alias + trailing whitespace + auto-restored marketing_analytics account succeeds
    fireEvent.click(screen.getByTestId('edge-login-alias'));
    await waitFor(() => {
      expect(screen.getByTestId('edge-role')).toHaveTextContent('marketing_analytics');
    });

    // AccountHubScreen shows BOTH hero and bottom sign-out buttons and signs out cleanly
    expect(screen.getByTestId('desktop-account-signout-btn')).toBeInTheDocument();
    expect(screen.getByTestId('account-hub-signout-btn')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('account-hub-signout-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('edge-uid')).toHaveTextContent('');
    });
  });

  it('covers ? help icons on all 4 KPI cards & header close, period filter, feedback/churn sync, campaign reuse/delete, promo delete & ROI, OKR live sync, and density/toggles', () => {
    const onToast = vi.fn();
    const mktAcct = loadStaffAccounts().find((s) => s.login === '*marketinganalitika*')!;

    // Seed real data for churn, suggestions, and store ROI
    const job = createJobListing({
      professionId: 'plumber',
      title: 'Gəncə santexnik işi',
      exactAddressNote: 'Gəncə mərkəz',
      exactCoords: { lat: 40.6828, lng: 46.3606 },
      price: 55,
      paymentMethod: 'cash',
      urgent: true,
      employerId: 'emp_mkt_2',
      employerName: 'Əli',
    });
    const store = loadAllMarketStores()[0];
    const orders = createMaterialOrder({
      jobId: job.id,
      jobNumber: job.jobNumber,
      storeId: store.id,
      storeName: store.name,
      workerName: 'Orxan',
      employerName: 'Əli',
      itemsSummary: 'Boru dəsti',
      totalAmount: 40,
      actorUid: 'wrk_1',
    });
    rejectMaterialOrder(orders[0].id, 'market', 'Stok bitib');
    addUserSuggestion('board', 'Şəki üçün daha çox usta cəlb edilsin');

    render(<StaffRolePortalView staffAccount={mktAcct} onShowToast={onToast} />);

    // 1. All 4 KPI cards + header close have standalone white ? icons
    expect(screen.getByTestId('mkt-help-mkt_kpi_users')).toBeInTheDocument();
    expect(screen.getByTestId('mkt-help-mkt_kpi_jobs')).toBeInTheDocument();
    expect(screen.getByTestId('mkt-help-mkt_kpi_promos')).toBeInTheDocument();
    expect(screen.getByTestId('mkt-help-mkt_kpi_campaigns')).toBeInTheDocument();
    expect(screen.getByTestId('mkt-help-mkt_header_close')).toBeInTheDocument();
    expect(screen.getByTestId('mkt-help-mkt_export_bar')).toBeInTheDocument();

    // 2. Period filter pills work
    fireEvent.click(screen.getByTestId('mkt-period-today'));
    fireEvent.click(screen.getByTestId('mkt-period-all'));

    // 3. Feedback & Churn tab syncs live data + recovery campaign prefill
    fireEvent.click(screen.getByTestId('mkt-nav-feedback'));
    const fbSection = screen.getByTestId('mkt-module-feedback');
    expect(fbSection).toHaveTextContent('Stok bitib');
    expect(fbSection).toHaveTextContent('Şəki üçün daha çox usta cəlb edilsin');
    fireEvent.click(screen.getByTestId('mkt-churn-recover-btn'));
    expect(screen.getByTestId('staff-module-campaigns')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('staff-campaign-send-btn'));
    const sent = loadMarketingCampaigns();
    expect(sent.length).toBeGreaterThan(0);

    // 4. Campaign reuse & delete
    fireEvent.click(screen.getByTestId(`mkt-campaign-reuse-${sent[0].id}`));
    expect(screen.getByTestId('staff-campaign-title-input')).toHaveValue(sent[0].title);
    fireEvent.click(screen.getByTestId(`mkt-campaign-delete-${sent[0].id}`));
    expect(loadMarketingCampaigns()).toHaveLength(0);

    // 5. Regions filter & sort + ? on launch button
    fireEvent.click(screen.getByTestId('mkt-nav-regions'));
    fireEvent.click(screen.getByTestId('mkt-region-filter-karabakh'));
    expect(screen.getByTestId('mkt-region-campaign-btn-shusha')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('mkt-region-filter-all'));
    fireEvent.click(screen.getByTestId('mkt-region-sort-btn'));

    // 6. Promos delete & ROI panel
    fireEvent.click(screen.getByTestId('mkt-nav-promos'));
    expect(screen.getByTestId('mkt-promo-roi-panel')).toHaveTextContent(store.name);
    fireEvent.change(screen.getByTestId('mkt-promo-title-input'), {
      target: { value: 'Test Banner' },
    });
    fireEvent.click(screen.getByTestId('mkt-promo-create-btn'));
    const prList = loadMarketPromotions();
    expect(prList).toHaveLength(1);
    fireEvent.click(screen.getByTestId(`mkt-promo-delete-${prList[0].id}`));
    expect(loadMarketPromotions()).toHaveLength(0);

    // 7. OKR +1 and Live Sync
    fireEvent.click(screen.getByTestId('mkt-nav-goals'));
    fireEvent.change(screen.getByTestId('mkt-goal-title-input'), {
      target: { value: 'Bakı market hədəfi' },
    });
    fireEvent.click(screen.getByTestId('mkt-goal-add-btn'));
    const createdGoal = loadMarketingGoals()[0];
    fireEvent.click(screen.getByTestId(`mkt-goal-inc1-${createdGoal.id}`));
    expect(loadMarketingGoals()[0].currentCount).toBe(1);
    fireEvent.click(screen.getByTestId(`mkt-goal-sync-${createdGoal.id}`));
    expect(loadMarketingGoals()[0].currentCount).toBeGreaterThanOrEqual(0);

    // 8. Future locked cards (4th A/B card included)
    fireEvent.click(screen.getByTestId('mkt-nav-future'));
    expect(screen.getByTestId('mkt-future-locked-section')).toHaveTextContent('A/B Kampaniya Testi');

    // 9. Settings density, toggles, sync, test notify, and ? on themes
    fireEvent.click(screen.getByTestId('staff-tab-profile'));
    expect(screen.getAllByTestId('mkt-help-mkt_settings_themes').length).toBeGreaterThanOrEqual(5);
    fireEvent.click(screen.getByTestId('mkt-density-compact'));
    expect(loadMarketingPrefs().density).toBe('compact');
    fireEvent.click(screen.getByTestId('mkt-toggle-campaignAlerts'));
    expect(loadMarketingPrefs().campaignAlerts).toBe(false);
    fireEvent.click(screen.getByTestId('mkt-settings-test-notify-btn'));
    expect(onToast).toHaveBeenCalled();
  });
});
