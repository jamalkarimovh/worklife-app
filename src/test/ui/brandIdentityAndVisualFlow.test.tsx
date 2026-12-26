import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TopBar } from '../../components/layout/TopBar.tsx';
import { SplashScreen } from '../../components/ui/SplashScreen.tsx';
import { WorkLifeLogo69 } from '../../components/ui/WorkLifeLogo69.tsx';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { AuthScreen } from '../../modules/auth/AuthScreen.tsx';
import {
  BAKU_MAP_PALETTE,
  OBSIDIAN_GOLD_PRO_PALETTE,
} from '../../modules/map/bakuFallbackTileLayer.ts';
import { createEtaChipIcon } from '../../modules/map/mapIcons.ts';

describe('Brand Identity: Logo #69, Midnight Cobalt 2s Splash #03, and Map #4 Obsidian Gold Pro', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders 2-second Midnight Cobalt Splash #03 with Logo #69 and stepped progress bar (0 -> 24 -> 54 -> 82 -> 100%) before opening AuthScreen', () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();

    const { rerender } = render(
      <ThemeProvider>
        <I18nProvider>
          <SplashScreen onComplete={onComplete} />
        </I18nProvider>
      </ThemeProvider>
    );

    const splash = screen.getByTestId('worklife-splash-screen');
    expect(splash.className).toContain('bg-[#08172B]');
    expect(screen.getByTestId('splash-leader-image')).toBeInTheDocument();
    expect(screen.getByTestId('splash-logo-69')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '0');

    act(() => {
      vi.advanceTimersByTime(950);
    });
    expect(bar).toHaveAttribute('aria-valuenow', '20');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(bar).toHaveAttribute('aria-valuenow', '45');

    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(bar).toHaveAttribute('aria-valuenow', '70');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(bar).toHaveAttribute('aria-valuenow', '90');

    act(() => {
      vi.advanceTimersByTime(750);
    });
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);

    // Transition to AuthScreen shows Logo #69 in header
    rerender(
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider>
            <AuthScreen />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    );
    expect(screen.getByTestId('auth-logo-69')).toBeInTheDocument();
  });

  it('renders Logo #69 monogram strokes and TopBar brand logo cleanly', () => {
    render(
      <ThemeProvider>
        <I18nProvider>
          <WorkLifeLogo69 dataTestId="standalone-logo-69" />
          <TopBar pendingReservationsCount={1} onBack={vi.fn()} onOpenChat={vi.fn()} />
        </I18nProvider>
      </ThemeProvider>
    );

    const logo = screen.getByTestId('standalone-logo-69');
    expect(logo.querySelector('rect')?.getAttribute('fill')).toBe('#1E293B');
    const paths = logo.querySelectorAll('path');
    expect(paths[0]?.getAttribute('stroke')).toBe('#38BDF8');
    expect(paths[1]?.getAttribute('stroke')).toBe('#FFFFFF');
    expect(screen.getByTestId('topbar-logo-69')).toBeInTheDocument();
  });

  it('enforces Map #4 Obsidian Gold Pro palette tokens and ETA pill styling', () => {
    expect(OBSIDIAN_GOLD_PRO_PALETTE).toEqual({
      land: '#111113',
      waterAndBlocks: '#1C1C20',
      roadFill: '#2D2D33',
      roadCasing: '#3A3A42',
      accent: '#F59E0B',
      routeGlow: 'rgba(245, 158, 11, 0.32)',
      labelText: '#A1A1AA',
      cardBg: '#18181B',
      cardBorder: '#27272A',
    });
    expect(BAKU_MAP_PALETTE.light).toEqual(OBSIDIAN_GOLD_PRO_PALETTE);
    expect(BAKU_MAP_PALETTE.dark).toEqual(OBSIDIAN_GOLD_PRO_PALETTE);

    const icon = createEtaChipIcon('1.4 km • 6 dəq', 'amber');
    expect(icon.options.html).toContain('#18181B');
    expect(icon.options.html).toContain('#27272A');
    expect(icon.options.html).toContain('#F59E0B');
    expect(icon.options.html).toContain('1.4 km • 6 dəq');
  });
});
