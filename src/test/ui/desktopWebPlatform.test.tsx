import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App.tsx';
import { AZERBAIJAN_REGIONS } from '../../core/countryConfig.ts';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AdminDashboardModal } from '../../modules/admin/AdminDashboardModal.tsx';
import { AdminSpeedometerGauge } from '../../modules/admin/AdminSpeedometerGauge.tsx';
import { OpenJobCard } from '../../modules/employer/components/OpenJobCard.tsx';
import type { JobListing } from '../../services/worklifeStore.ts';

describe('WorkLife Desktop Web Platform', () => {
  const originalWidth = window.innerWidth;

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    delete (window as unknown as { WorkLifeNativeBridge?: Record<string, unknown> })
      .WorkLifeNativeBridge;
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: originalWidth,
    });
    delete (window as unknown as { WorkLifeNativeBridge?: Record<string, unknown> })
      .WorkLifeNativeBridge;
  });

  it('renders public WebLandingPage immediately on desktop without blocking SplashScreen', () => {
    render(<App />);

    expect(screen.getByTestId('web-landing-page')).toBeInTheDocument();
    expect(screen.queryByTestId('worklife-splash-screen')).not.toBeInTheDocument();
  });

  it('shows 4 active portals, locked company portal, 40 regions, APK section, and official email with no demo monetary amounts', () => {
    render(<App />);

    expect(screen.getByTestId('landing-portal-employer')).toBeInTheDocument();
    expect(screen.getByTestId('landing-portal-worker')).toBeInTheDocument();
    expect(screen.getByTestId('landing-portal-market')).toBeInTheDocument();
    expect(screen.getByTestId('landing-portal-delivery')).toBeInTheDocument();

    const companyCard = screen.getByTestId('landing-portal-company');
    expect(companyCard).toHaveAttribute('aria-disabled', 'true');
    expect(companyCard).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);

    expect(AZERBAIJAN_REGIONS).toHaveLength(40);
    const regionsGrid = screen.getByTestId('landing-regions-grid');
    expect(regionsGrid.children).toHaveLength(40);

    expect(screen.getByTestId('landing-apk-section')).toBeInTheDocument();
    const emailLink = screen.getByTestId('landing-contact-email');
    expect(emailLink).toHaveAttribute('href', 'mailto:worklife.information@gmail.com');
    expect(emailLink).toHaveTextContent('worklife.information@gmail.com');

    // No demo wallet/balance monetary figures
    const pageText = screen.getByTestId('web-landing-page').textContent || '';
    expect(pageText).not.toMatch(/\d+\s*(AZN|₼)/i);
  });

  it('switches from Landing Page to DesktopAuthWrapper and back', () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('landing-login-btn'));
    expect(screen.getByTestId('desktop-auth-wrapper')).toBeInTheDocument();
    expect(screen.getByTestId('auth-screen-root')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('desktop-auth-back-landing'));
    expect(screen.getByTestId('web-landing-page')).toBeInTheDocument();
  });

  it('launches Desktop Sidebar, TopHeader, and Split-View map after Demo Sign-In with locked company portal', async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('landing-demo-market'));

    await waitFor(() => {
      expect(screen.getByTestId('desktop-sidebar')).toBeInTheDocument();
      expect(screen.getByTestId('desktop-top-header')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByTestId('desktop-map-split-view')).toBeInTheDocument();
    });

    // BottomNav must NOT render on desktop web
    expect(screen.queryByTestId('bottom-nav-home')).not.toBeInTheDocument();

    // Language switch inside DesktopTopHeader works
    const langSwitcher = screen.getByTestId('desktop-lang-switcher');
    fireEvent.click(within(langSwitcher).getByRole('button', { name: 'en' }));
    await waitFor(() => {
      expect(screen.getByTestId('desktop-nav-home')).toHaveTextContent(/Home/i);
    });
    fireEvent.click(within(langSwitcher).getByRole('button', { name: 'az' }));

    // Portal switcher keeps Company locked
    fireEvent.click(screen.getByTestId('desktop-portal-switcher'));
    const companyOption = screen.getByTestId('desktop-portal-option-company');
    expect(companyOption).toBeDisabled();
    expect(companyOption).toHaveTextContent(/Gələcəkdə mümkün olacaq/i);
  });

  it('preserves mobile AuthScreen layout at 390px with native bridge', () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 390,
    });
    (window as unknown as { WorkLifeNativeBridge?: Record<string, unknown> }).WorkLifeNativeBridge =
      {};

    render(<App />);

    expect(screen.queryByTestId('web-landing-page')).not.toBeInTheDocument();
    expect(screen.queryByTestId('desktop-sidebar')).not.toBeInTheDocument();
    expect(screen.getByTestId('auth-screen-root')).toBeInTheDocument();
  });

  it('renders wide semicircle speedometers only on desktop web and keeps mobile APK unchanged', () => {
    const { container, unmount } = render(
      <AdminSpeedometerGauge
        score={8.6}
        activeUsersCount={4}
        newUsers24hCount={2}
        systemErrorsCount={0}
        missingReceiptsCount={0}
        latencyMs={42}
      />
    );
    expect(container.querySelectorAll('svg[data-wide-semicircle="true"]').length).toBeGreaterThanOrEqual(6);
    unmount();

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 390,
    });
    (window as unknown as { WorkLifeNativeBridge?: Record<string, unknown> }).WorkLifeNativeBridge =
      {};
    const mobileRender = render(
      <AdminSpeedometerGauge
        score={8.6}
        activeUsersCount={4}
        newUsers24hCount={2}
        systemErrorsCount={0}
        missingReceiptsCount={0}
        latencyMs={42}
      />
    );
    expect(mobileRender.container.querySelectorAll('svg[data-wide-semicircle="true"]')).toHaveLength(0);
  });

  it('expands and collapses Admin left sidebar noticeably on desktop (110px <-> 290px) while keeping mobile classes', () => {
    render(
      <ThemeProvider>
        <I18nProvider>
          <AdminDashboardModal
            accountUid="usr_superadmin_test"
            accountType="super_admin"
            standalone
            onSwitchToUserView={vi.fn()}
            onSignOut={vi.fn()}
            onClose={vi.fn()}
            onShowToast={vi.fn()}
          />
        </I18nProvider>
      </ThemeProvider>
    );

    const sidebar = screen.getByTestId('admin-left-sidebar');
    expect(sidebar.className).toContain('w-[70px]');
    expect(sidebar.className).toContain('lg:w-[110px]');

    fireEvent.click(screen.getByTestId('admin-sidebar-toggle'));
    expect(sidebar.className).toContain('w-[144px]');
    expect(sidebar.className).toContain('lg:w-[290px]');
  });

  it('focuses map when clicking OpenJobCard body while keeping inner buttons isolated', () => {
    const onFocusOnMap = vi.fn();
    const onEditJob = vi.fn();
    const onRequestCancel = vi.fn();
    const sampleJob: JobListing = {
      id: 'job_focus_test',
      jobNumber: 707,
      professionId: 'electrician',
      title: 'Elektrik lövhəsi yoxlanışı',
      exactAddressNote: 'Nərimanov r., Təbriz küç. 40',
      exactCoords: { lat: 40.4093, lng: 49.8671 },
      approxCoords: { lat: 40.409, lng: 49.867 },
      price: 55,
      currencySymbol: '₼',
      paymentMethod: 'cash',
      urgent: false,
      status: 'open',
      employerId: 'emp_test',
      employerName: 'Test İşsahibi',
      employerMaskedProxy: 'WL-EMP-0707',
      selectedWorkerId: null,
      createdAtIso: new Date().toISOString(),
      reservations: [],
      handoverPin: '1234',
    };

    const { container } = render(
      <I18nProvider>
        <OpenJobCard
          job={sampleJob}
          isConfirmingCancel={false}
          isFocusedOnMap
          onFocusOnMap={onFocusOnMap}
          onEditJob={onEditJob}
          onRequestCancel={onRequestCancel}
          onConfirmCancel={vi.fn()}
          onAbortCancel={vi.fn()}
        />
      </I18nProvider>
    );

    const card = container.firstElementChild as HTMLElement;
    expect(card).toHaveAttribute('data-focused-on-map', 'true');
    expect(card.className).toContain('border-teal-500');

    fireEvent.click(screen.getByText('Elektrik lövhəsi yoxlanışı'));
    expect(onFocusOnMap).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('edit-job-btn-job_focus_test'));
    expect(onEditJob).toHaveBeenCalledTimes(1);
    expect(onFocusOnMap).toHaveBeenCalledTimes(1);
  });

  it('shows map-free Operations view on desktop Əməliyyatlar tab and keeps Split-View on Xəritə tab', async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('landing-demo-employer'));

    await waitFor(() => {
      expect(screen.getByTestId('desktop-sidebar')).toBeInTheDocument();
      expect(screen.getByTestId('desktop-map-split-view')).toBeInTheDocument();
    });

    // Switch to Operations tab -> must be map-free AND display synced operations widgets!
    fireEvent.click(screen.getByTestId('desktop-nav-operations'));
    await waitFor(() => {
      expect(screen.getByTestId('desktop-operations-standalone')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('desktop-map-split-view')).not.toBeInTheDocument();
    expect(screen.getByTestId('operations-open-map-btn')).toBeInTheDocument();
    expect(screen.getByTestId('employer-professions-coming-soon')).toBeInTheDocument();
    expect(screen.getByTestId('employer-desktop-map-modes-card')).toBeInTheDocument();
    expect(screen.getByTestId('employer-desktop-live-activity-card')).toBeInTheDocument();

    // Toggle map mode in map-free Operations -> must persist when returning to Split-View!
    fireEvent.click(screen.getByTestId('desktop-map-mode-orders'));
    expect(screen.getByTestId('desktop-map-mode-orders')).toHaveAttribute('aria-pressed', 'true');

    // Jump back to map -> Split-View returns with synced mode and live map search
    fireEvent.click(screen.getByTestId('operations-open-map-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('desktop-map-split-view')).toBeInTheDocument();
    });
    expect(screen.getByTestId('desktop-map-mode-orders')).toHaveAttribute('aria-pressed', 'true');

    const mapSearchInput = screen.getByTestId('map-floating-search-input');
    fireEvent.focus(mapSearchInput);
    fireEvent.change(mapSearchInput, { target: { value: 'Gəncə' } });
    await waitFor(() => {
      expect(screen.getByTestId('map-floating-search-results')).toBeInTheDocument();
      expect(screen.getByTestId('map-search-hit-region-ganja')).toBeInTheDocument();
    });
  });

  it('keeps sidebar collapse icon (not phone) and renders locked Paket and Receipts in Account Hub', async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('landing-demo-employer'));
    await waitFor(() => {
      expect(screen.getByTestId('desktop-sidebar-toggle')).toBeInTheDocument();
    });

    const toggleBtn = screen.getByTestId('desktop-sidebar-toggle');
    expect(toggleBtn.querySelector('.lucide-phone')).toBeNull();
    expect(toggleBtn.querySelector('.lucide-panel-left-close')).not.toBeNull();

    // Collapse toggles width cleanly and swaps to PanelLeftOpen
    const sidebar = screen.getByTestId('desktop-sidebar');
    expect(sidebar.className).toContain('w-[252px]');
    fireEvent.click(toggleBtn);
    expect(sidebar.className).toContain('w-[72px]');
    expect(toggleBtn.querySelector('.lucide-panel-left-open')).not.toBeNull();

    // Account Hub shows locked Paket (Future) and locked Receipts, and Düzəliş et opens edit mode directly
    fireEvent.click(screen.getByTestId('desktop-nav-profile'));
    await waitFor(() => {
      expect(screen.getByTestId('desktop-account-hero-card')).toBeInTheDocument();
    });
    expect(screen.getByTestId('desktop-account-package-locked')).toHaveTextContent(/Future/i);
    expect(screen.getByTestId('account-menu-receipts')).toBeDisabled();

    fireEvent.click(screen.getByTestId('desktop-account-edit-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('profile-info-card')).toBeInTheDocument();
      expect(screen.getByTestId('personal-details-save-btn')).toBeInTheDocument();
    });
  });
});
