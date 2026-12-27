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
  loadExecutiveLetters,
  loadJobs,
  loadOperatorCalls,
  loadOperatorDailyTasks,
  loadOperatorEscalations,
  loadOperatorTemplates,
  loadOperatorTickets,
  loadStaffAccounts,
  loadSupportMessages,
  upsertStaffAccount,
} from '../../services/worklifeStore.ts';
import { loadOperatorPrefs } from '../../services/store/operatorDeskStore.ts';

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

describe('Dedicated 5-Zone Operator & Dispetçer Panel (*operator* / operator1)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('logs in with *operator* / operator1 and renders all 5 exact spatial zones with zero mini-map inside chat', async () => {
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

    // Zone 1: Left sidebar brand + 2 groups + pinned profile/signout
    expect(screen.getByText('WL')).toBeInTheDocument();
    expect(screen.getByText('WorkLife')).toBeInTheDocument();
    expect(screen.getByText('OPERATOR PANELİ')).toBeInTheDocument();
    expect(screen.getByTestId('operator-nav-panel')).toBeInTheDocument();
    expect(screen.getByTestId('staff-tab-support_chats')).toBeInTheDocument();
    expect(screen.getByTestId('operator-nav-sip_calls')).toBeInTheDocument();
    expect(screen.getByTestId('staff-tab-dispatch')).toBeInTheDocument();
    expect(screen.getByTestId('operator-nav-tickets')).toBeInTheDocument();
    expect(screen.getByTestId('operator-nav-worker_issues')).toBeInTheDocument();
    expect(screen.getByTestId('operator-nav-customer_queries')).toBeInTheDocument();
    expect(screen.getByTestId('operator-nav-receipt_issues')).toBeInTheDocument();
    expect(screen.getByTestId('operator-nav-disputed_orders')).toBeInTheDocument();
    expect(screen.getByTestId('operator-nav-live_map')).toBeInTheDocument();
    expect(screen.getByTestId('operator-nav-daily_tasks')).toBeInTheDocument();
    expect(screen.getByTestId('operator-nav-templates')).toBeInTheDocument();
    expect(screen.getByTestId('staff-tab-profile')).toBeInTheDocument();
    expect(screen.getByTestId('staff-portal-signout-btn')).toBeInTheDocument();

    // Strict RBAC isolation
    expect(screen.queryByTestId('staff-tab-finance')).not.toBeInTheDocument();
    expect(screen.queryByTestId('staff-tab-hr')).not.toBeInTheDocument();

    // Zone 2: Top Header Bar
    expect(screen.getByText('OPERATOR & DİSPETÇER PANELİ')).toBeInTheDocument();
    expect(screen.getByText('CANLI · ONLAYN')).toBeInTheDocument();
    expect(screen.getByTestId('operator-global-search')).toBeInTheDocument();
    expect(screen.getByTestId('staff-portal-refresh-btn')).toBeInTheDocument();
    expect(screen.getByTestId('operator-sip-status-pill')).toBeInTheDocument();

    // Zone 3: 4 KPI Cards
    expect(screen.getByTestId('operator-kpi-calls')).toBeInTheDocument();
    expect(screen.getByTestId('operator-kpi-tickets')).toBeInTheDocument();
    expect(screen.getByTestId('operator-kpi-orders')).toBeInTheDocument();
    expect(screen.getByTestId('operator-kpi-completed')).toBeInTheDocument();

    // Zone 4: Main Split with ZERO mini-map inside right chat pane
    expect(screen.getByTestId('staff-module-support_chats')).toBeInTheDocument();
    expect(screen.queryByTestId('operator-live-radar-map')).not.toBeInTheDocument();
    expect(screen.getByTestId('operator-chat-sip-call-btn')).toBeInTheDocument();
    expect(screen.getByTestId('operator-chat-dispatch-btn')).toBeInTheDocument();

    // Zone 5: Reorganized 3-Panel Management Hierarchy & Coordination Hub
    expect(screen.getByTestId('operator-quick-actions-dock')).toBeInTheDocument();
    expect(screen.getByText('İdarə Strukturu & Növbə Heyəti')).toBeInTheDocument();
    expect(screen.getByText('İdarə Heyətinə Eskalasiya')).toBeInTheDocument();
    expect(screen.getByText('Sürətli Dispetçer Əməliyyatları')).toBeInTheDocument();
    expect(screen.getByTestId('operator-escalate-shift-lead')).toBeInTheDocument();
    expect(screen.getByTestId('operator-escalate-coo')).toBeInTheDocument();
    expect(screen.getByTestId('staff-tab-telemetry')).toBeInTheDocument();
    expect(screen.getByTestId('operator-action-dispatch')).toBeInTheDocument();
    expect(screen.getByTestId('operator-action-assign-worker')).toBeInTheDocument();
    expect(screen.getByTestId('operator-action-check-receipt')).toBeInTheDocument();
    expect(screen.getByTestId('operator-action-urgent')).toBeInTheDocument();
    expect(screen.getByTestId('operator-action-dispatchers')).toBeInTheDocument();

    // Standalone borderless white ? help icons present across ALL 5 zones
    const shiftHelpBtn = screen.getByTestId('operator-help-btn_escalate_shift');
    expect(shiftHelpBtn.className).toContain('border-0');
    expect(shiftHelpBtn.className).toContain('bg-transparent');
    expect(screen.getByTestId('operator-help-nav_panel')).toBeInTheDocument();
    expect(screen.getByTestId('operator-help-kpi_calls')).toBeInTheDocument();
    expect(screen.getByTestId('operator-help-section_queue')).toBeInTheDocument();
    expect(screen.getByTestId('operator-help-btn_sip_call')).toBeInTheDocument();
    expect(screen.getByTestId('operator-help-section_coordination')).toBeInTheDocument();
    expect(screen.getByTestId('operator-help-btn_dispatch_order')).toBeInTheDocument();

    // Arrow scroll buttons removed in favor of automatic native edge scrollbars
    expect(screen.queryByTestId('operator-panel-scroll-up')).not.toBeInTheDocument();
    expect(screen.queryByTestId('operator-panel-scroll-down')).not.toBeInTheDocument();
    expect(screen.queryByTestId('operator-queue-scroll-up')).not.toBeInTheDocument();
    expect(screen.queryByTestId('operator-queue-scroll-down')).not.toBeInTheDocument();
    expect(screen.queryByTestId('operator-queue-scroll-left')).not.toBeInTheDocument();
    expect(screen.queryByTestId('operator-queue-scroll-right')).not.toBeInTheDocument();
    expect(screen.queryByTestId('operator-chat-scroll-up')).not.toBeInTheDocument();
    expect(screen.queryByTestId('operator-chat-scroll-down')).not.toBeInTheDocument();
    expect(screen.queryByTestId('operator-chat-scroll-left')).not.toBeInTheDocument();
    expect(screen.queryByTestId('operator-chat-scroll-right')).not.toBeInTheDocument();

    // Auto-scroll containers exist with overflow-auto wl-desktop-scroll
    expect(screen.getByTestId('operator-workspace-scroll-area').className).toContain(
      'wl-desktop-scroll'
    );
    expect(screen.getByTestId('operator-queue-scroll-area').className).toContain(
      'wl-desktop-scroll'
    );
    expect(screen.getByTestId('operator-chat-scroll-area').className).toContain(
      'wl-desktop-scroll'
    );

    // Clicking ? opens compact Azerbaijani info popup without triggering sibling escalation
    fireEvent.click(shiftHelpBtn);
    const helpModal = screen.getByTestId('operator-help-btn_escalate_shift-modal');
    expect(helpModal).toHaveTextContent(/Nə iş görür/i);
    expect(helpModal).toHaveTextContent(/İstifadə nümunəsi/i);
    expect(loadOperatorEscalations()).toHaveLength(0);
    fireEvent.click(screen.getByTestId('operator-help-btn_escalate_shift-close-btn'));
    expect(screen.queryByTestId('operator-help-btn_escalate_shift-modal')).not.toBeInTheDocument();
  });

  it('syncs live chat, SIP calls, escalations, daily tasks, templates, worker assignment, radar map & telemetry', () => {
    const onToast = vi.fn();
    const opAcct = loadStaffAccounts().find((s) => s.login === '*operator*')!;
    expect(opAcct).toBeTruthy();

    // Seed incoming live support message from a user
    appendSupportMessage('user', 'Salam, usta gecikir, kömək edin.');
    const customTicket = createOperatorTicket({
      requesterName: 'Elnur Quliyev',
      requesterRole: 'employer',
      subject: 'Təmir problemi (Usta gecikir)',
      category: 'repair',
      channel: 'chat',
      linkedOrderLabel: '#5021',
      contactPhone: '+994 XX XXX XX XX',
      urgent: true,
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
          phone: '+994 XX XXX XX XX',
          createdAtIso: '2026-12-01T00:00:00.000Z',
          updatedAtIso: '2026-12-01T00:00:00.000Z',
        },
      ])
    );

    render(<StaffRolePortalView staffAccount={opAcct} onShowToast={onToast} />);

    // 1. Live user message appears right away in queue subject & Active Chat window
    expect(screen.getAllByText('Salam, usta gecikir, kömək edin.').length).toBeGreaterThanOrEqual(
      1
    );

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
    expect(loadOperatorTickets().find((t) => t.id === customTicket.id)?.status).toBe('accepted');

    // 4. Start & End SIP Call on active ticket -> persists to call log + system note
    fireEvent.click(screen.getByTestId('operator-chat-sip-call-btn'));
    expect(loadOperatorCalls()).toHaveLength(1);
    expect(loadOperatorCalls()[0].status).toBe('active');
    fireEvent.click(screen.getByTestId('operator-chat-sip-call-btn'));
    expect(loadOperatorCalls()[0].status).toBe('ended');

    // 5. Escalate to Shift Lead & COO -> persists escalations + executive letters + ticket note
    fireEvent.click(screen.getByTestId('operator-escalate-shift-lead'));
    fireEvent.click(screen.getByTestId('operator-escalate-coo'));
    expect(loadOperatorEscalations()).toHaveLength(2);
    expect(loadExecutiveLetters().length).toBeGreaterThanOrEqual(2);

    // 6. Assign worker to open job from quick actions dock (and verify top-left ? inside modal!)
    fireEvent.click(screen.getByTestId('operator-action-assign-worker'));
    expect(screen.getByTestId('operator-modal-assign-worker')).toBeInTheDocument();
    expect(screen.getByTestId('operator-help-modal_assign_worker')).toBeInTheDocument();
    expect(screen.getByTestId('operator-help-btn_modal_assign_submit')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('operator-assign-submit-btn'));
    const updatedJob = loadJobs()[0];
    expect(updatedJob.status).toBe('assigned');
    expect(updatedJob.selectedWorkerId).toBe('wrk_1');

    // 7. Open Dispatchers modal
    fireEvent.click(screen.getByTestId('operator-action-dispatchers'));
    expect(screen.getByTestId('operator-modal-dispatchers')).toBeInTheDocument();
    expect(screen.getByText('Bütün Dispetçerlər & Operatorlar')).toBeInTheDocument();
    // Close dispatchers modal via Escape backdrop click or close button
    fireEvent.click(screen.getByTestId('operator-modal-dispatchers'));

    // 8. Daily Tasks CRUD (and verify top-left ? inside sub-module!)
    fireEvent.click(screen.getByTestId('operator-nav-daily_tasks'));
    expect(screen.getByTestId('operator-help-sub_daily_tasks')).toBeInTheDocument();
    expect(screen.getByTestId('operator-help-btn_task_add')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('operator-task-input'), {
      target: { value: 'Növbə sonu hesabatını yoxla' },
    });
    fireEvent.click(screen.getByTestId('operator-task-add-btn'));
    expect(loadOperatorDailyTasks()).toHaveLength(1);

    // 9. Quick-Reply Templates CRUD
    fireEvent.click(screen.getByTestId('operator-nav-templates'));
    fireEvent.change(screen.getByTestId('operator-template-title-input'), {
      target: { value: 'Gecikmə üzrxahlığı' },
    });
    fireEvent.change(screen.getByTestId('operator-template-body-input'), {
      target: { value: 'Gecikməyə görə üzr istəyirik, usta yoldadır.' },
    });
    fireEvent.click(screen.getByTestId('operator-template-add-btn'));
    expect(loadOperatorTemplates().some((t) => t.title === 'Gecikmə üzrxahlığı')).toBe(true);

    // 10. Open Live Map (Real interactive Leaflet map) via sidebar
    fireEvent.click(screen.getByTestId('operator-nav-live_map'));
    expect(screen.getByTestId('operator-live-radar-map')).toBeInTheDocument();
    expect(screen.getByTestId('operator-leaflet-canvas')).toBeInTheDocument();
    expect(screen.getByTestId('operator-map-filter-jobs')).toBeInTheDocument();
    expect(screen.getByTestId('operator-map-city-baku')).toBeInTheDocument();
    expect(screen.getByTestId('operator-map-zoom-in')).toBeInTheDocument();
    expect(screen.getByTestId('operator-map-style-toggle')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('operator-map-filter-jobs'));
    fireEvent.click(screen.getByTestId('operator-map-city-baku'));
    fireEvent.click(screen.getByTestId('operator-map-zoom-in'));
    fireEvent.click(screen.getByTestId('operator-map-style-toggle'));

    // 11. Open Ayarlar & Profil hub -> 4 themes, density, toggles, shift save & reset
    fireEvent.click(screen.getByTestId('staff-tab-profile'));
    expect(screen.getByTestId('staff-module-profile')).toBeInTheDocument();
    expect(screen.getByTestId('operator-theme-deep-teal')).toBeInTheDocument();
    expect(screen.getByTestId('operator-theme-emerald-forest')).toBeInTheDocument();
    expect(screen.getByTestId('operator-theme-royal-violet')).toBeInTheDocument();
    expect(screen.getByTestId('operator-theme-daylight-slate')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('operator-theme-daylight-slate'));
    expect(screen.getByTestId('staff-role-portal').getAttribute('data-op-theme')).toBe(
      'daylight-slate'
    );
    expect(loadOperatorPrefs().themeId).toBe('daylight-slate');

    fireEvent.click(screen.getByTestId('operator-theme-emerald-forest'));
    expect(screen.getByTestId('staff-role-portal').getAttribute('data-op-theme')).toBe(
      'emerald-forest'
    );
    expect(loadOperatorPrefs().themeId).toBe('emerald-forest');

    fireEvent.click(screen.getByTestId('operator-pref-toggle-sipAutoAnswer'));
    expect(loadOperatorPrefs().sipAutoAnswer).toBe(true);

    fireEvent.change(screen.getByTestId('operator-settings-shift-input'), {
      target: { value: '10:00 - 19:00' },
    });
    fireEvent.click(screen.getByTestId('operator-settings-save-shift-btn'));
    expect(
      loadStaffAccounts().find((s) => s.login === '*operator*')?.shiftLabel
    ).toBe('10:00 - 19:00');

    fireEvent.click(screen.getByTestId('operator-settings-reset-btn'));
    expect(loadOperatorPrefs().themeId).toBe('deep-teal');
    expect(loadOperatorPrefs().sipAutoAnswer).toBe(false);

    // 12. Return to panel & open Telemetry -> toggle maintenance mode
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
