import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { AdminDashboardModal } from '../../modules/admin/AdminDashboardModal.tsx';
import { AccountScreen } from '../../modules/menu/AccountHubScreen.tsx';
import { PaymentsWalletModule } from '../../modules/payments/PaymentsWalletModule.tsx';
import { STAFF_ROLE_TEMPLATES, type StaffRoleId, loadWallet } from '../../services/worklifeStore.ts';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

describe('WorkLife v36 Upgrades Verification', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1. Locks payment methods & receipts, removes salary calculator, recent transactions, and demo money in PaymentsWalletModule', () => {
    render(
      <Wrapper>
        <PaymentsWalletModule
          wallet={{
            escrowLocked: 500,
            workerNetBalance: 900,
            marketPayable: 250,
            transactions: [
              {
                id: 'tx_demo_1',
                type: 'payout_release',
                title: 'Demo mədaxil',
                amount: 125,
                method: 'm10',
                createdAtIso: '2026-12-20T10:00:00.000Z',
              },
            ],
          }}
          userIdCode="11223344"
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    const payLocked = screen.getByTestId('wallet-payment-methods-locked');
    const receiptsLocked = screen.getByTestId('wallet-receipts-locked');
    expect(payLocked).toBeDisabled();
    expect(payLocked).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
    expect(receiptsLocked).toBeDisabled();
    expect(receiptsLocked).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
    expect(receiptsLocked.nextElementSibling).toBeNull();

    expect(screen.queryByText(/Maaş/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Gross/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Son əməliyyatlar/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/500 ₼/)).not.toBeInTheDocument();
    expect(screen.queryByText(/900 ₼/)).not.toBeInTheDocument();
    expect(screen.queryByText(/250 ₼/)).not.toBeInTheDocument();
    expect(screen.queryByText(/125 ₼/)).not.toBeInTheDocument();
  });

  it('2. Keeps Çeklər və Qaimələr deactivated at the very bottom of AccountHubScreen', () => {
    render(
      <Wrapper>
        <AccountScreen
          subView="hub"
          onChangeSubView={vi.fn()}
          activePortal="employer"
          wallet={loadWallet()}
          onChangePortal={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    const btn = screen.getByTestId('account-menu-receipts');
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
    expect(btn.nextElementSibling).toBeNull();
  });

  it('3. Removes Tasks tab from Admin & Super Admin panels and adds all 8 staff roles inside Menyu', () => {
    for (const accountType of ['admin', 'super_admin'] as const) {
      const { unmount } = render(
        <Wrapper>
          <AdminDashboardModal
            accountUid={`usr_${accountType}`}
            accountType={accountType}
            standalone
            onSwitchToUserView={vi.fn()}
            onSignOut={vi.fn()}
            onClose={vi.fn()}
            onShowToast={vi.fn()}
          />
        </Wrapper>
      );

      expect(screen.queryByTestId('admin-tab-tasks')).not.toBeInTheDocument();
      expect(screen.queryByTestId('admin-tasks-panel')).not.toBeInTheDocument();

      fireEvent.click(screen.getByTestId('admin-tab-menu'));
      expect(screen.getByTestId('admin-menu-app-grid')).toBeInTheDocument();
      expect(screen.getByTestId('admin-menu-staff-roles-grid')).toBeInTheDocument();

      for (const roleId of Object.keys(STAFF_ROLE_TEMPLATES) as StaffRoleId[]) {
        expect(screen.getByTestId(`admin-menu-role-tile-${roleId}`)).toBeInTheDocument();
      }
      unmount();
    }
  });

  it('4. Uses true warm daylight colors (not dark brown) for İlıq Gündüz (warm-sand) Admin panel CSS', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain(':root[data-wl-app-theme="warm-sand"] .wl-admin-cockpit');
    expect(css).toContain('background: #EFEAE0 !important;');
    expect(css).toContain('background: #F7F3EA !important;');
    expect(css).toContain('background: #FFFDF8 !important;');
    expect(css).not.toContain('background: #231E18 !important;');
    expect(css).not.toContain('background: #28221B !important;');
  });
});
