import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AdminDashboardModal } from '../../modules/admin/AdminDashboardModal.tsx';
import { ORDERED_STAFF_PANEL_ITEMS } from '../../modules/admin/AdminOverviewLiveCommandDeck.tsx';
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

describe('Admin & SuperAdmin compact micro speedometers, live command deck, and 8 sidebar staff panels', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it.each(['admin', 'super_admin'] as const)(
    'renders micro speedometers, live command deck, and all 8 sidebar staff panels for %s',
    (role) => {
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

      // 1. All 6 AdminSpeedometerGauge + 6 AdminLiveMetricsGrid dials use micro mode
      const microGauges = container.querySelectorAll('[data-micro-gauge="true"]');
      expect(microGauges.length).toBeGreaterThanOrEqual(12);

      // 2. Live operational command deck fills the space below the speedometers with real job data
      const deck = screen.getByTestId('admin-overview-live-command-deck');
      expect(deck).toBeInTheDocument();
      expect(deck).toHaveTextContent('Bakı elektrik təmiri');
      expect(deck).toHaveTextContent('Vəzifə Panellərinə Sürətli Keçid');

      // 3. Left sidebar renders all 8 staff role panels
      const sidebarGroup = screen.getByTestId('admin-sidebar-group-staff-panels');
      expect(sidebarGroup).toBeInTheDocument();
      for (const sp of ORDERED_STAFF_PANEL_ITEMS) {
        expect(
          screen.getByTestId(`admin-sidebar-staff-panel-${sp.roleId}`)
        ).toBeInTheDocument();
      }

      // 4. Inline panel switch: Direktor Panel keeps Admin sidebar visible
      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-director'));
      expect(screen.getByTestId('admin-inline-staff-panel')).toBeInTheDocument();
      expect(screen.getByTestId('staff-role-portal')).toHaveAttribute(
        'data-staff-role',
        'director'
      );
      expect(screen.getByTestId('admin-sidebar-group-staff-panels')).toBeInTheDocument();

      // 5. Full-screen portal switch: Operator Panel opens in overlay with return button
      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-operator_dispatch_tech'));
      expect(screen.getByTestId('admin-staff-panel-overlay')).toBeInTheDocument();
      expect(screen.getByTestId('staff-role-portal')).toHaveAttribute(
        'data-staff-role',
        'operator_dispatch_tech'
      );
      fireEvent.click(screen.getByTestId('admin-staff-panel-back-btn'));
      expect(screen.queryByTestId('admin-staff-panel-overlay')).not.toBeInTheDocument();

      // 6. Full-screen portal switch: Marketinq Panel opens in overlay and returns cleanly
      fireEvent.click(screen.getByTestId('admin-sidebar-staff-panel-marketing_analytics'));
      expect(screen.getByTestId('admin-staff-panel-overlay')).toBeInTheDocument();
      expect(screen.getByTestId('staff-role-portal')).toHaveAttribute(
        'data-staff-role',
        'marketing_analytics'
      );
      fireEvent.click(screen.getByTestId('admin-staff-panel-back-btn'));
      expect(screen.queryByTestId('admin-staff-panel-overlay')).not.toBeInTheDocument();

      // 7. Clicking Əsas returns to the overview with compact speedometers
      fireEvent.click(screen.getByTestId('admin-tab-overview'));
      expect(screen.getByTestId('admin-speedometer-gauge')).toBeInTheDocument();
    }
  );
});
