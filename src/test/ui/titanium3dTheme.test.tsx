import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ADMIN_APP_THEMES, ThemeProvider } from '../../core/theme.tsx';
import { AdminThemesPanel } from '../../modules/admin/AdminThemesPanel.tsx';
import { MarketingAnalyticsPortalView } from '../../modules/admin/MarketingAnalyticsPortalView.tsx';
import { OperatorDispatchPortalView } from '../../modules/admin/OperatorDispatchPortalView.tsx';
import { SettingsScreen } from '../../modules/menu/account/SettingsScreen.tsx';
import {
  findStaffAccountByLogin,
  loadAdminConfig,
  loadMarketingPrefs,
  loadOperatorPrefs,
} from '../../services/worklifeStore.ts';

describe('Titan 3D Kristal (Premium) Full-System 3D Theme', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registers titanium-3d-pro as the 6th global Admin theme and applies 3D CSS variables across documentElement', () => {
    expect(ADMIN_APP_THEMES).toHaveLength(6);
    const theme3d = ADMIN_APP_THEMES.find((t) => t.id === 'titanium-3d-pro');
    expect(theme3d).toBeDefined();
    expect(theme3d?.is3d).toBe(true);
    expect(theme3d?.name).toContain('Titan 3D Kristal');

    const toast = vi.fn();
    render(
      <ThemeProvider>
        <AdminThemesPanel actorUid="usr_super" onShowToast={toast} />
      </ThemeProvider>
    );

    expect(screen.getByTestId('theme-3d-premium-badge')).toHaveTextContent('3D PREMİUM');
    const card3d = screen.getByTestId('admin-theme-card-titanium-3d-pro');
    fireEvent.click(card3d);

    expect(document.documentElement.getAttribute('data-wl-app-theme')).toBe('titanium-3d-pro');
    expect(document.documentElement.style.getPropertyValue('--wl-card-radius')).toBe('18px');
    expect(document.documentElement.style.getPropertyValue('--wl-app-border')).toBe('#38BDF8');
    expect(loadAdminConfig().activeAppTheme).toBe('titanium-3d-pro');
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('Titan 3D Kristal'));
  });

  it('displays localized Titan 3D Kristal (Premium) name in user SettingsScreen when active', () => {
    render(
      <I18nProvider>
        <ThemeProvider>
          <AdminThemesPanel actorUid="usr_super" onShowToast={vi.fn()} />
          <SettingsScreen onBack={vi.fn()} onShowToast={vi.fn()} />
        </ThemeProvider>
      </I18nProvider>
    );

    fireEvent.click(screen.getByTestId('admin-theme-card-titanium-3d-pro'));
    expect(screen.getAllByText(/Titan 3D Kristal/i).length).toBeGreaterThanOrEqual(2);
  });

  it('supports Titan 3D Kristal inside both Operator and Marketing panel theme switchers', () => {
    const opAcct = findStaffAccountByLogin('*operator*');
    const mktAcct = findStaffAccountByLogin('*marketinganalitika*');
    expect(opAcct).not.toBeNull();
    expect(mktAcct).not.toBeNull();
    if (!opAcct || !mktAcct) return;

    const { unmount } = render(
      <OperatorDispatchPortalView staffAccount={opAcct} onShowToast={vi.fn()} />
    );
    fireEvent.click(screen.getByText(/Ayarlar & Profil/i));
    const opBtn = screen.getByTestId('operator-theme-titanium-3d');
    fireEvent.click(opBtn);
    expect(loadOperatorPrefs().themeId).toBe('titanium-3d');
    unmount();

    render(<MarketingAnalyticsPortalView staffAccount={mktAcct} onShowToast={vi.fn()} />);
    fireEvent.click(screen.getByText(/Ayarlar & Profil/i));
    const mktBtn = screen.getByTestId('mkt-theme-titanium-3d');
    fireEvent.click(mktBtn);
    expect(loadMarketingPrefs().themeId).toBe('titanium-3d');
  });
});
