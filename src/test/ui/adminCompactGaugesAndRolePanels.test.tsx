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

      // 3. Modern compact topology card
      const topo = screen.getByTestId('admin-live-topology-card');
      expect(topo).toHaveTextContent(/Canlı Sistem Topologiyası/i);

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

      // 6. Panel switching works smoothly
      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-director'));
      expect(screen.getByTestId('admin-inline-staff-panel')).toBeInTheDocument();
      expect(screen.getByTestId('staff-role-portal')).toHaveAttribute('data-staff-role', 'director');

      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-operator_dispatch_tech'));
      expect(screen.getByTestId('admin-staff-panel-overlay')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('admin-staff-panel-back-btn'));
      expect(screen.queryByTestId('admin-staff-panel-overlay')).not.toBeInTheDocument();
    }
  );
});
