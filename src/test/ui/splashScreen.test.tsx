import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { SplashScreen } from '../../components/ui/SplashScreen.tsx';

describe('SplashScreen (Portrait + Bottom Progress + 5s Duration)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders uploaded leader portrait, bottom progress bar, and completes after 5 seconds', () => {
    const onComplete = vi.fn();
    render(
      <I18nProvider>
        <SplashScreen onComplete={onComplete} />
      </I18nProvider>
    );

    expect(screen.getByTestId('splash-leader-image')).toBeInTheDocument();
    expect(screen.getByTestId('splash-bottom-progress')).toBeInTheDocument();

    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    expect(onComplete).not.toHaveBeenCalled();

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
  });
});
