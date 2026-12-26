import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { AuthScreen } from '../../modules/auth/AuthScreen.tsx';
import { AdminDashboardModal } from '../../modules/admin/AdminDashboardModal.tsx';
import { GlobalDesignStudioOverlay } from '../../modules/admin/GlobalDesignStudioOverlay.tsx';
import {
  UNIVERSAL_MANAGEMENT_GLOBAL_KEY,
  loadUniversalUiLayout,
} from '../../modules/admin/universalLayoutStore.ts';
import { TopBar } from '../../components/layout/TopBar.tsx';
import { SettingsScreen } from '../../modules/menu/account/SettingsScreen.tsx';
import { MessagesHubView } from '../../modules/messages/MessagesHubView.tsx';
import { HomeModule } from '../../modules/portals/HomeModule.tsx';
import {
  loadPersonalMessageThreadsForUser,
  sendPersonalDirectMessage,
} from '../../services/worklifeStore.ts';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

describe('WorkLife v34 Upgrades Verification', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1 & 2. Removes office card from Overview (moves to Sistem -> Ofis) and fills left sidebar cleanly', () => {
    render(
      <Wrapper>
        <AdminDashboardModal
          accountUid="usr_super"
          accountType="super_admin"
          standalone
          onSwitchToUserView={vi.fn()}
          onSignOut={vi.fn()}
          onClose={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    expect(screen.queryByTestId('admin-office-address-input')).not.toBeInTheDocument();

    const nav = screen.getByTestId('admin-bottom-nav');
    expect(nav.className).toContain('flex-col');
    expect(nav.className).toContain('justify-between');
    expect(screen.getByTestId('admin-sidebar-group-core').className).toContain('flex-col');

    fireEvent.click(screen.getByTestId('admin-tab-system'));
    fireEvent.click(screen.getByTestId('admin-tab-office'));
    expect(screen.getByTestId('admin-office-address-input')).toBeInTheDocument();
  });

  it('3. Floating Pult has both Təsdiqlə & Hər kəs üçün təsdiqlə and steps buttons/panels immediately', () => {
    const toastSpy = vi.fn();
    render(
      <Wrapper>
        <div data-testid="v34-pult-host" className="space-y-2 p-2">
          <div data-wl-zone="v34:test_zone" className="space-y-2">
            <button type="button" data-testid="v34-btn-a">
              Düymə A
            </button>
            <section data-testid="v34-panel-b" className="p-2 rounded-xl border">
              Pəncərə B
            </section>
          </div>
        </div>
        <GlobalDesignStudioOverlay
          isManagementAccount
          accountUid="usr_super"
          inAdminPanel
          activeContextLabel="Test"
          activeContextKey="test:v34"
          onShowToast={toastSpy}
        />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('global-floating-design-btn'));
    expect(screen.getByTestId('global-design-confirm-btn')).toBeInTheDocument();
    expect(screen.getByTestId('global-design-confirm-all-btn')).toBeInTheDocument();
    expect(screen.getByTestId('dpad-move-mode-btn')).toHaveTextContent('Piksel');

    const panelB = screen.getByTestId('v34-panel-b');
    fireEvent.click(panelB);
    fireEvent.click(screen.getByTestId('dpad-right-btn'));
    fireEvent.click(screen.getByTestId('dpad-down-btn'));
    expect(panelB.style.transform).toBe('translate(8px, 8px)');

    fireEvent.click(screen.getByTestId('global-design-confirm-all-btn'));
    expect(localStorage.getItem(UNIVERSAL_MANAGEMENT_GLOBAL_KEY)).not.toBeNull();
    expect(loadUniversalUiLayout('other_admin_uid').zones['v34:test_zone']?.offsets?.['v34-panel-b']).toEqual({
      x: 8,
      y: 8,
    });
  });

  it('4, 5 & 6. Locks Şirkətlər/Obyekt everywhere, removes VÖEN/FİN from registration, and renders Demo Login', () => {
    render(
      <Wrapper>
        <AuthScreen />
      </Wrapper>
    );

    expect(screen.getByTestId('auth-demo-login-btn')).toBeInTheDocument();
    expect(screen.getByTestId('auth-demo-login-btn')).toHaveTextContent(/Demo Giriş/i);

    fireEvent.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }));
    const companyCard = screen.getByTestId('register-category-company');
    expect(companyCard).toBeDisabled();
    expect(companyCard).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
    expect(screen.queryByTestId('company-voen')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/VÖEN/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/FİN/i)).not.toBeInTheDocument();

    render(
      <Wrapper>
        <HomeModule activePortal="employer" onSelectPortal={vi.fn()} onOpenMarkets={vi.fn()} />
      </Wrapper>
    );
    const homeCompany = screen.getByTestId('home-portal-card-company');
    expect(homeCompany).toBeDisabled();
    expect(homeCompany).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
  });

  it('7. Strictly isolates 2-party direct messages so 3rd users cannot view or post into them', () => {
    sendPersonalDirectMessage({
      threadId: 'dm_ab_private',
      senderUid: 'user_a',
      senderName: 'Aysel',
      peerIdIfNew: 'user_b',
      peerNameIfNew: 'Babək',
      text: 'Bu mesaj yalnız A və B üçündür',
    });

    // User C attempts to post into A-B thread -> ignored
    sendPersonalDirectMessage({
      threadId: 'dm_ab_private',
      senderUid: 'user_c',
      senderName: 'Cavid',
      text: 'İcazəsiz mesaj',
    });

    const forA = loadPersonalMessageThreadsForUser('user_a');
    const forB = loadPersonalMessageThreadsForUser('user_b');
    const forC = loadPersonalMessageThreadsForUser('user_c');

    expect(forA).toHaveLength(1);
    expect(forA[0].messages).toHaveLength(1);
    expect(forB).toHaveLength(1);
    expect(forC).toHaveLength(0);

    render(
      <Wrapper>
        <MessagesHubView
          activePortal="employer"
          userUid="user_c"
          userName="Cavid"
          jobs={[]}
          marketOrders={[]}
        />
      </Wrapper>
    );
    expect(screen.queryByText(/Bu mesaj yalnız A və B üçündür/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Babək')).not.toBeInTheDocument();
  });

  it('8. Re-enables Themes in SettingsScreen and TopBar for regular users', () => {
    render(
      <Wrapper>
        <TopBar pendingReservationsCount={0} onBack={vi.fn()} />
        <SettingsScreen onBack={vi.fn()} onShowToast={vi.fn()} />
      </Wrapper>
    );

    expect(screen.getByTestId('topbar-theme-btn')).toBeInTheDocument();
    const themeBtn = screen.getByTestId('settings-theme-btn');
    expect(themeBtn).toBeInTheDocument();
    fireEvent.click(themeBtn);
    expect(screen.getByTestId('settings-theme-gallery')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('theme-preset-warm-sand'));
    expect(document.documentElement.getAttribute('data-wl-app-theme')).toBe('warm-sand');
  });
});
