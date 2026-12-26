import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App.tsx';
import { AZERBAIJAN_REGIONS } from '../../core/countryConfig.ts';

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
});
