import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { SplashScreen } from '../../components/ui/SplashScreen.tsx';

describe('SplashScreen (03. Midnight Cobalt + Logo #69)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('animates stepped progress ("dayana-dayana") over 2 seconds and calls onComplete', () => {
    const onComplete = vi.fn();
    render(
      <I18nProvider>
        <SplashScreen onComplete={onComplete} />
      </I18nProvider>
    );

    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(350);
    });
    expect(bar).toHaveAttribute('aria-valuenow', '24');

    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(bar).toHaveAttribute('aria-valuenow', '54');

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(bar).toHaveAttribute('aria-valuenow', '82');

    act(() => {
      vi.advanceTimersByTime(480);
    });
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
