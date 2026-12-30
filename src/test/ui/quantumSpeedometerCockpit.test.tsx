import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AdminDashboardModal } from '../../modules/admin/AdminDashboardModal.tsx';
import {
  loadQuantumOverviewTheme,
  QUANTUM_OVERVIEW_THEME_KEY,
} from '../../modules/admin/QuantumSpeedometerPrimitives.tsx';

function renderAdminOverview() {
  const onShowToast = vi.fn();
  const view = render(
    <ThemeProvider>
      <I18nProvider>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={onShowToast}
        />
      </I18nProvider>
    </ThemeProvider>
  );
  return { ...view, onShowToast };
}

describe('Quantum 3D Holo-Cockpit Overview Speedometer Masterpiece Theme', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('places a compact Quantum 3D toggle button in the Overview top panel and activates/deactivates all 12 futuristic gauges cleanly', () => {
    const { container, onShowToast } = renderAdminOverview();

    const toggleBtn = screen.getByTestId('admin-quantum-cockpit-toggle-btn');
    expect(toggleBtn).toBeInTheDocument();
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('admin-speedometer-gauge')).toHaveAttribute(
      'data-quantum-active',
      'false'
    );
    expect(screen.getByTestId('admin-live-metrics-grid')).toHaveAttribute(
      'data-quantum-active',
      'false'
    );
    expect(container.querySelectorAll('[data-quantum-gauge="dial"]')).toHaveLength(0);

    // Activate Quantum 3D Holo-Cockpit
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
    expect(loadQuantumOverviewTheme()).toBe(true);
    expect(window.localStorage.getItem(QUANTUM_OVERVIEW_THEME_KEY)).toBe('1');
    expect(screen.getByTestId('admin-overview-root')).toHaveAttribute(
      'data-quantum-overview',
      'true'
    );
    expect(screen.getByTestId('admin-speedometer-gauge')).toHaveAttribute(
      'data-quantum-active',
      'true'
    );
    expect(screen.getByTestId('admin-live-metrics-grid')).toHaveAttribute(
      'data-quantum-active',
      'true'
    );
    expect(screen.getByTestId('quantum-cockpit-live-tag')).toHaveTextContent('QUANTUM 3D');
    // On Desktop Web PC, all 12 gauges render full wide-semicircle 3D Quantum dials
    expect(container.querySelectorAll('[data-quantum-gauge="dial"]').length).toBeGreaterThanOrEqual(
      12
    );
    expect(
      container.querySelectorAll('svg[data-wide-semicircle="true"][data-quantum-gauge="dial"]')
        .length
    ).toBeGreaterThanOrEqual(12);
    expect(onShowToast).toHaveBeenCalledWith(expect.stringContaining('Quantum 3D'));

    // Supports Quantum scale & volume modes seamlessly
    fireEvent.click(screen.getByTestId('gauge-mode-speed-scale'));
    expect(
      screen.getByTestId('admin-metric-speed').querySelector('[data-quantum-gauge="scale"]')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('gauge-mode-cpu-volume'));
    expect(
      screen.getByTestId('admin-metric-cpu').querySelector('[data-quantum-gauge="volume"]')
    ).toBeInTheDocument();

    // Hide toggle button when navigating away from Overview, restore on return
    fireEvent.click(screen.getByTestId('admin-tab-users'));
    expect(screen.queryByTestId('admin-quantum-cockpit-toggle-btn')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-tab-overview'));
    expect(screen.getByTestId('admin-quantum-cockpit-toggle-btn')).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    // Deactivate back to classic matte gauges
    fireEvent.click(screen.getByTestId('admin-quantum-cockpit-toggle-btn'));
    expect(screen.getByTestId('admin-quantum-cockpit-toggle-btn')).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(loadQuantumOverviewTheme()).toBe(false);
    expect(container.querySelectorAll('[data-quantum-gauge]')).toHaveLength(0);
  });
});
