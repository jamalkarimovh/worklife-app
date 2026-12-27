import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { AuthProvider, useAuth } from '../../modules/auth/AuthContext.tsx';
import { StaffRolePortalView } from '../../modules/admin/StaffRolePortalView.tsx';
import {
  appendSupportMessage,
  createJobListing,
  createOperatorTicket,
  loadAdminConfig,
  loadJobs,
  loadOperatorTickets,
  loadStaffAccounts,
  loadSupportMessages,
  upsertStaffAccount,
} from '../../services/worklifeStore.ts';

function OperatorLoginHarness() {
  const { account, signInWithCredentials, signOut } = useAuth();
  const matched = account?.staffAccountId
    ? loadStaffAccounts().find((s) => s.id === account.staffAccountId) ?? null
    : null;

  return (
    <div>
      <span data-testid="op-auth-login">{matched?.login || ''}</span>
      <button
        type="button"
        data-testid="op-login-btn"
        onClick={() =>
          void signInWithCredentials({ identifier: '*operator*', password: 'operator1' })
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

describe('Dedicated Operator & Dispetçer Panel (*operator* / operator1)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('logs in with *operator* / operator1 and renders bespoke Operator & Dispetçer dashboard', async () => {
    render(
      <I18nProvider>
        <AuthProvider>
          <OperatorLoginHarness />
        </AuthProvider>
      </I18nProvider>
    );

    fireEvent.click(screen.getByTestId('op-login-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('op-auth-login')).toHaveTextContent('*operator*');
    });

    expect(screen.getByText('OPERATOR & DİSPETÇER PANELİ')).toBeInTheDocument();
    expect(screen.getByText('CANLI · ONLAYN')).toBeInTheDocument();
    expect(screen.getByTestId('operator-nav-panel')).toBeInTheDocument();
    expect(screen.getByTestId('operator-kpi-users')).toBeInTheDocument();
    expect(screen.getByTestId('operator-kpi-tickets')).toBeInTheDocument();
    expect(screen.getByTestId('operator-kpi-orders')).toBeInTheDocument();
    expect(screen.getByTestId('operator-kpi-completed')).toBeInTheDocument();
    expect(screen.getByTestId('operator-quick-actions-dock')).toBeInTheDocument();
    expect(screen.getByTestId('operator-action-dispatch')).toBeInTheDocument();
    expect(screen.getByTestId('operator-action-assign-worker')).toBeInTheDocument();
    expect(screen.getByTestId('staff-tab-telemetry')).toBeInTheDocument();
    expect(screen.getByTestId('operator-action-history')).toBeInTheDocument();
    expect(screen.getByTestId('operator-action-dispatchers')).toBeInTheDocument();
    expect(screen.getByTestId('operator-action-urgent')).toBeInTheDocument();
    expect(screen.getByTestId('operator-action-workers-map')).toBeInTheDocument();
  });

  it('syncs live support messages two-way, accepts tickets, assigns workers, and toggles maintenance', () => {
    const onToast = vi.fn();
    const opAcct = loadStaffAccounts().find((s) => s.login === '*operator*')!;
    expect(opAcct).toBeTruthy();

    // Seed incoming live support message from a user
    appendSupportMessage('user', 'Salam, usta gecikir, kömək edin.');
    const customTicket = createOperatorTicket({
      requesterName: 'Elnur Quliyev',
      requesterRole: 'employer',
      subject: 'Təmir problemi',
      category: 'repair',
      actorUid: 'test_seed',
    })!;

    // Seed an open job and a registered worker
    createJobListing({
      professionId: 'plumber',
      title: 'Təcili kran təmiri',
      exactAddressNote: 'Nərimanov rayonu',
      exactCoords: { lat: 40.4093, lng: 49.8671 },
      price: 50,
      paymentMethod: 'cash',
      urgent: true,
      employerId: 'emp_1',
      employerName: 'Elnur Quliyev',
    });

    localStorage.setItem(
      'worklife_user_directory_v1',
      JSON.stringify([
        {
          uid: 'wrk_1',
          userIdCode: '22334455',
          displayName: 'Təcrübəli Usta',
          activePortal: 'worker',
          ownedPortals: ['worker'],
          phone: '+994 50 111 22 33',
          createdAtIso: '2026-12-01T00:00:00.000Z',
          updatedAtIso: '2026-12-01T00:00:00.000Z',
        },
      ])
    );

    render(<StaffRolePortalView staffAccount={opAcct} onShowToast={onToast} />);

    // 1. Live user message appears right away in Active Chat window
    expect(screen.getByText('Salam, usta gecikir, kömək edin.')).toBeInTheDocument();

    // 2. Reply on live thread syncs back to supportStore (SupportScreen)
    fireEvent.change(screen.getByTestId('staff-support-reply-input'), {
      target: { value: 'Dərhal yoxlayırıq, zəhmət olmasa gözləyin.' },
    });
    fireEvent.click(screen.getByTestId('staff-support-reply-btn'));
    expect(
      loadSupportMessages().some((m) =>
        m.text.includes('Dərhal yoxlayırıq, zəhmət olmasa gözləyin.')
      )
    ).toBe(true);

    // 3. Accept custom ticket
    fireEvent.click(screen.getByTestId(`operator-ticket-accept-btn-${customTicket.id}`));
    expect(
      loadOperatorTickets().find((t) => t.id === customTicket.id)?.status
    ).toBe('accepted');

    // 4. Assign worker to open job from quick actions dock
    fireEvent.click(screen.getByTestId('operator-action-assign-worker'));
    expect(screen.getByTestId('operator-modal-assign-worker')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('operator-assign-submit-btn'));
    const updatedJob = loadJobs()[0];
    expect(updatedJob.status).toBe('assigned');
    expect(updatedJob.selectedWorkerId).toBe('wrk_1');

    // 5. Open Dispatchers modal
    fireEvent.click(screen.getByTestId('operator-action-dispatchers'));
    expect(screen.getByTestId('operator-modal-dispatchers')).toBeInTheDocument();
    expect(screen.getByText('Bütün Dispetçerlər & Operatorlar')).toBeInTheDocument();

    // 6. Open Workers Map Radar
    fireEvent.click(screen.getByTestId('operator-action-workers-map'));
    expect(screen.getByTestId('operator-live-radar-map')).toBeInTheDocument();

    // 7. Return to panel & open Telemetry -> toggle maintenance mode
    fireEvent.click(screen.getByTestId('operator-nav-panel'));
    fireEvent.click(screen.getByTestId('staff-tab-telemetry'));
    expect(screen.getByTestId('staff-module-telemetry')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('staff-maint-toggle-btn'));
    expect(loadAdminConfig().systemSettings.maintenanceBanner.trim().length).toBeGreaterThan(0);

    // Ensure updating staff account does not break anything
    const res = upsertStaffAccount(
      { ...opAcct, password: '', shiftLabel: '10:00–19:00' },
      'usr_super'
    );
    expect(res.ok).toBe(true);
  });
});
