import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AdminDashboardModal } from '../../modules/admin/AdminDashboardModal.tsx';
import { ORDERED_STAFF_PANEL_ITEMS } from '../../modules/admin/AdminOverviewLiveCommandDeck.tsx';
import {
  ADMIN_GAUGE_MODES_KEY,
  loadGaugeDisplayModes,
} from '../../modules/admin/MatteSpeedometerPrimitives.tsx';
import { createJobListing } from '../../services/worklifeStore.ts';

function renderAdmin(accountType: 'admin' | 'super_admin') {
  return render(
    <ThemeProvider>
      <I18nProvider>
        <AdminDashboardModal
          accountUid={accountType === 'super_admin' ? 'usr_super' : 'usr_admin'}
          accountType={accountType}
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('Admin & SuperAdmin gauges (dial/scale/volume), modern topology, sequential sidebar, and 40-region 5-status drill-down', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it.each(['admin', 'super_admin'] as const)(
    'supports 3 gauge modes, sequential sidebar staff panels, and 40-region 5-status drill-down for %s',
    (role) => {
      localStorage.setItem(
        'worklife_user_directory_v1',
        JSON.stringify([
          {
            uid: 'u_baku_worker_1',
            userIdCode: 'WL-7771',
            displayName: 'Kamran Usta',
            email: 'kamran@example.com',
            phone: '+994501112233',
            activePortal: 'worker',
            ownedPortals: ['employer', 'worker'],
            accountType: 'individual',
            cityAddress: 'Bakı',
            createdAtIso: new Date().toISOString(),
            updatedAtIso: new Date().toISOString(),
          },
        ])
      );

      localStorage.setItem(
        'worklife_system_errors_v1',
        JSON.stringify([
          {
            id: 'ERR-TEST-9001',
            source: 'Sync Gateway',
            title: 'Test Sinxronizasiya Xətası',
            details: 'Nümunə qaimə sinxron xətası',
            severity: 'critical',
            resolved: false,
            createdAtIso: new Date().toISOString(),
          },
        ])
      );

      createJobListing({
        professionId: 'electrician',
        title: 'Bakı elektrik təmiri',
        exactAddressNote: 'Nərimanov r.',
        exactCoords: { lat: 40.4093, lng: 49.8671 },
        price: 75,
        paymentMethod: 'cash',
        urgent: true,
        employerId: 'emp_test_1',
        employerName: 'Rauf',
      });

      const { container } = renderAdmin(role);

      // 1. All 12 gauges render inside card-width wrappers with 3 mode-switcher buttons each
      expect(container.querySelectorAll('[data-micro-gauge="true"]').length).toBeGreaterThanOrEqual(12);
      fireEvent.click(screen.getByTestId('gauge-mode-speed-scale'));
      expect(screen.getByTestId('admin-metric-speed').querySelector('[data-gauge-visual="scale"]')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('gauge-mode-cpu-volume'));
      expect(screen.getByTestId('admin-metric-cpu').querySelector('[data-gauge-visual="volume"]')).toBeInTheDocument();
      expect(loadGaugeDisplayModes().speed).toBe('scale');
      expect(loadGaugeDisplayModes().cpu).toBe('volume');
      expect(localStorage.getItem(ADMIN_GAUGE_MODES_KEY)).toContain('scale');

      // 2. Live command deck renders real jobs (without redundant duplicate staff panel strip)
      const deck = screen.getByTestId('admin-overview-live-command-deck');
      expect(deck).toBeInTheDocument();
      expect(deck).toHaveTextContent('Bakı elektrik təmiri');

      // 3. Modern blueprint topology card positioned directly below live_metrics and above command deck
      const liveMetrics = screen.getByTestId('admin-live-metrics-grid');
      const topo = screen.getByTestId('admin-live-topology-card');
      expect(topo).toHaveTextContent(/Canlı Sistem Topologiyası/i);
      expect(topo).toHaveTextContent('Gateway');
      expect(topo).toHaveTextContent('Xəta / 5xx Dərəcəsi');
      expect(topo).toHaveTextContent('Uptime & Yük');
      expect(topo).toHaveTextContent('1 onlayn');
      expect(topo).toHaveTextContent('Çıxış yoxdur');
      expect(screen.getByTestId('admin-topology-refresh-btn')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('admin-topology-refresh-btn'));
      expect(liveMetrics.compareDocumentPosition(topo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(topo.compareDocumentPosition(deck) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      // 3a. Clicking topology nodes & error card opens universal diagnostics modal with 3 sections
      fireEvent.click(screen.getByTestId('topo-node-apple'));
      const appleDiag = screen.getByTestId('admin-error-diagnostics-modal');
      expect(appleDiag).toHaveTextContent('1. Xəta / Vəziyyət Nədir?');
      expect(appleDiag).toHaveTextContent('2. Yaranma Səbəbi');
      expect(appleDiag).toHaveTextContent('3. Aradan Qaldırmaq Üçün Addımlar');
      expect(appleDiag).toHaveTextContent(/çıxışımız yoxdur/i);
      fireEvent.click(screen.getByTestId('error-diagnostics-close-btn'));
      expect(screen.queryByTestId('admin-error-diagnostics-modal')).not.toBeInTheDocument();

      fireEvent.click(screen.getByTestId('admin-topology-error-card'));
      const errDiagModal = screen.getByTestId('admin-error-diagnostics-modal');
      expect(errDiagModal).toHaveTextContent('Xəta / 5xx Dərəcəsi');
      expect(screen.getByTestId('error-diag-items-list')).toHaveTextContent('ERR-TEST-9001');
      // "Auditdə Tap →" jumps straight into Audit Journal with code pre-filled
      fireEvent.click(screen.getByTestId('error-diag-find-audit-ERR-TEST-9001'));
      expect(screen.getByTestId('admin-audit-search-input')).toHaveValue('ERR-TEST-9001');

      // Return to Overview, test connected device IP + "Xəritədə yerini göstər" -> Map tab
      fireEvent.click(screen.getByTestId('admin-tab-overview'));
      expect(screen.getByTestId('admin-tab-map')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('topo-node-pc_web'));
      const devList = screen.getByTestId('error-diag-devices-list');
      expect(devList).toHaveTextContent(/IP:/i);
      const mapJumpBtn = devList.querySelector<HTMLButtonElement>('[data-testid^="diag-device-map-btn-"]');
      expect(mapJumpBtn).not.toBeNull();
      fireEvent.click(mapJumpBtn!);
      expect(screen.getByTestId('admin-live-map-section')).toBeInTheDocument();
      expect(screen.getByTestId('admin-map-focused-device')).toHaveTextContent(/IP:/i);

      // Return to Overview and test "Avtomatik Düzəlt" resolves all errors (including broken audit chain) to 0
      localStorage.setItem(
        'worklife_audit_ledger_v3',
        JSON.stringify([
          {
            id: 'aud-tampered-1',
            sequence: 1,
            prevHash: 'BAD_PREV_HASH',
            entryHash: 'BAD_ENTRY_HASH',
            timestampIso: new Date().toISOString(),
            actorUid: 'usr_test',
            action: 'ADMIN_ACTION',
            targetId: 'TAMPER_TEST',
            summary: 'Broken audit chain entry',
            severity: 'warning',
            source: 'worklife',
          },
        ])
      );
      fireEvent.click(screen.getByTestId('admin-tab-overview'));
      fireEvent.click(screen.getByTestId('admin-topology-error-card'));
      fireEvent.click(screen.getByTestId('error-diag-autofix-btn'));
      expect(screen.getByTestId('admin-stat-system-errors')).toHaveTextContent('0');

      // Test new Emerald & Gold luxury theme in Themes panel
      fireEvent.click(screen.getByTestId('admin-tab-themes'));
      const goldThemeCard = screen.getByTestId('admin-theme-card-emerald-gold-ivory');
      expect(goldThemeCard).toBeInTheDocument();
      fireEvent.click(goldThemeCard);
      expect(document.documentElement.getAttribute('data-wl-app-theme')).toBe('emerald-gold-ivory');

      // Test Inter-Role Messaging, Document & Task Handoff Hub (Admin -> Finance -> Forward)
      fireEvent.click(screen.getByTestId('admin-tab-exchange'));
      expect(screen.getByTestId('staff-exchange-hub')).toBeInTheDocument();
      fireEvent.change(screen.getByTestId('staff-exchange-to-role'), { target: { value: 'finance_accounting' } });
      fireEvent.change(screen.getByTestId('staff-exchange-subject'), { target: { value: 'Qaimə təsdiq sorğusu' } });
      fireEvent.change(screen.getByTestId('staff-exchange-body'), { target: { value: 'Zəhmət olmasa təsdiq edib Direktora yönləndirin.' } });
      fireEvent.click(screen.getByTestId('staff-exchange-submit-btn'));
      expect(screen.getByTestId('staff-exchange-list')).toHaveTextContent('Qaimə təsdiq sorğusu');
      fireEvent.click(screen.getByTestId('admin-tab-overview'));

      // 3b. Non-obstructive white ? icons on sidebar tabs, role panels, individual gauges, and overview sections
      expect(screen.getByTestId('admin-help-tab_overview')).toBeInTheDocument();
      expect(screen.getByTestId('admin-help-panel_director')).toBeInTheDocument();
      expect(screen.getByTestId('admin-help-topology_section')).toBeInTheDocument();
      expect(screen.getByTestId('admin-help-gauge_speed')).toBeInTheDocument();
      expect(screen.getByTestId('admin-help-gauge_cpu')).toBeInTheDocument();
      expect(screen.getByTestId('admin-help-stat_system_errors')).toBeInTheDocument();
      expect(screen.getByTestId('admin-help-deck_employer')).toBeInTheDocument();
      expect(screen.getByTestId('admin-help-topo_kpi_errors')).toBeInTheDocument();
      expect(screen.getByTestId('admin-help-region_search')).toBeInTheDocument();

      // 4. Left sidebar renders staff panels sequentially BEFORE Sistem group
      const staffGroup = screen.getByTestId('admin-sidebar-group-staff-panels');
      const systemGroup = screen.getByTestId('admin-sidebar-group-system');
      expect(
        staffGroup.compareDocumentPosition(systemGroup) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      for (const sp of ORDERED_STAFF_PANEL_ITEMS) {
        expect(screen.getByTestId(`admin-sidebar-staff-panel-${sp.roleId}`)).toBeInTheDocument();
      }

      // 5. 40-region 5-status directory + Level 2 drill-down + 360° Inspector
      const regionsDir = screen.getByTestId('admin-40-regions-directory');
      expect(regionsDir).toBeInTheDocument();
      expect(screen.getByTestId('admin-region-card-baku')).toHaveTextContent('Bakı');
      expect(screen.getByTestId('admin-region-card-shusha')).toHaveTextContent('Şuşa');

      fireEvent.change(screen.getByTestId('admin-region-search-input'), {
        target: { value: 'Bakı' },
      });
      fireEvent.click(screen.getByTestId('admin-region-open-baku'));
      const drill = screen.getByTestId('admin-region-drilldown');
      expect(drill).toHaveTextContent('Kamran Usta');
      fireEvent.click(screen.getByTestId('admin-drill-status-worker'));
      expect(drill).toHaveTextContent('Kamran Usta');
      fireEvent.click(screen.getByTestId('admin-region-inspect-u-wrk-u_baku_worker_1'));
      expect(screen.getByTestId('admin-inspector-modal')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('admin-inspector-close-btn'));

      // 6. All 8 role panels + researched Pro Helpers work smoothly
      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-director'));
      expect(screen.getByTestId('pro-helper-director')).toHaveTextContent(/Match Rate/i);

      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-finance_accounting'));
      expect(screen.getByTestId('pro-helper-finance')).toHaveTextContent(/2026 AR Vergi/i);
      expect(screen.getByTestId('finance-anomaly-list')).toBeInTheDocument();
      fireEvent.change(screen.getByTestId('finance-voen-input'), { target: { value: '1400123452' } });
      expect(screen.getByTestId('pro-helper-finance')).toHaveTextContent('Fərdi sahibkar');

      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-partner_kyc'));
      expect(screen.getByTestId('pro-helper-kyc')).toHaveTextContent(/Risk Təsnifatı/i);
      expect(screen.getByTestId('kyc-market-performance-list')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-moderation_safety'));
      expect(screen.getByTestId('pro-helper-moderation')).toHaveTextContent(/Trust Score/i);

      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-dispute_legal'));
      expect(screen.getByTestId('pro-helper-disputes')).toHaveTextContent(/Sübut Paketi/i);
      expect(screen.getByTestId('dispute-risk-queue')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-hr_manager'));
      expect(screen.getByTestId('pro-helper-hr')).toHaveTextContent(/Növbə Planlaması/i);
      expect(screen.getByTestId('hr-reminder-send-btn')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('hr-reminder-send-btn'));

      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-operator_dispatch_tech'));
      expect(screen.getByTestId('admin-staff-panel-overlay')).toBeInTheDocument();
      expect(screen.getByTestId('admin-help-back_to_admin')).toBeInTheDocument();
      expect(screen.getByTestId('operator-sla-badge')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('admin-staff-panel-back-btn'));
      expect(screen.queryByTestId('admin-staff-panel-overlay')).not.toBeInTheDocument();
    }
  );
});
