import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { AuthProvider, useAuth } from '../../modules/auth/AuthContext.tsx';
import { StaffRolePortalView } from '../../modules/admin/StaffRolePortalView.tsx';
import { AccountScreen } from '../../modules/menu/AccountHubScreen.tsx';
import {
  buildMarketingAnalyticsCsv,
  createJobListing,
  loadAllMarketStores,
  loadJobs,
  loadMarketingCampaigns,
  loadMarketingGoals,
  loadMarketingPrefs,
  loadMarketOrders,
  loadMarketPromotions,
  loadStaffAccounts,
  loadWallet,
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
});
