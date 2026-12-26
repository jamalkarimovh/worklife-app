import { createRef, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthContext.tsx';
import { StandardAuthForm } from '../../modules/auth/components/StandardAuthForm.tsx';
import { SplashScreen } from '../../components/ui/SplashScreen.tsx';
import { MapCanvas } from '../../modules/map/components/MapCanvas.tsx';
import { AccountScreen } from '../../modules/menu/AccountHubScreen.tsx';
import { loadWallet } from '../../services/worklifeStore.ts';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

describe('WorkLife v35 Upgrades Verification', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('1. Removes Waze/Google Maps external link buttons and places Google/Waze pill at very top', () => {
    function MapHarness() {
      const [mode, setMode] = useState<'google' | 'waze'>('google');
      const mapElRef = createRef<HTMLDivElement>();
      return (
        <MapCanvas
          mapElRef={mapElRef}
          theme="dark"
          mapViewMode={mode}
          onChangeMapViewMode={setMode}
          pickingBoltLocation={false}
          onZoomIn={vi.fn()}
          onZoomOut={vi.fn()}
          onRecenter={vi.fn()}
        />
      );
    }

    render(
      <Wrapper>
        <MapHarness />
      </Wrapper>
    );

    expect(screen.queryByTestId('map-open-waze-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('map-open-gmaps-btn')).not.toBeInTheDocument();
    const switcher = screen.getByTestId('map-engine-switcher');
    expect(switcher.className).toContain('top-2.5');
    expect(switcher.className).toContain('right-2.5');

    fireEvent.click(screen.getByTestId('map-view-waze-btn'));
    expect(screen.getByTestId('map-canvas-container')).toHaveAttribute('data-map-view-mode', 'waze');
  });

  it('2. Locks Çeklər və Qaimələr at the very bottom of AccountHub with Gələcəkdə mümkün olacaq', () => {
    const onChangeSubView = vi.fn();
    render(
      <Wrapper>
        <AccountScreen
          subView="hub"
          onChangeSubView={onChangeSubView}
          activePortal="employer"
          wallet={loadWallet()}
          onChangePortal={vi.fn()}
          onShowToast={vi.fn()}
        />
      </Wrapper>
    );

    const receiptsBtn = screen.getByTestId('account-menu-receipts');
    expect(receiptsBtn).toBeDisabled();
    expect(receiptsBtn).toHaveAttribute('data-locked', 'true');
    expect(screen.getByTestId('account-receipts-coming-soon')).toHaveTextContent(
      /Gələcəkdə mümkün olacaq/i
    );
    expect(receiptsBtn.nextElementSibling).toBeNull();

    fireEvent.click(receiptsBtn);
    expect(onChangeSubView).not.toHaveBeenCalled();
  });

  it('3. Shows İş təcrübəsi field during registration for Usta & Kuryer and submits value', async () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });
    render(
      <Wrapper>
        <StandardAuthForm
          isRegisterMode
          phonePrefix="+994"
          acceptedRules
          acceptedSecurity
          onChangeRules={vi.fn()}
          onChangeSecurity={vi.fn()}
          onToggleMode={vi.fn()}
          onSubmit={onSubmit}
        />
      </Wrapper>
    );

    expect(screen.queryByTestId('register-work-experience-section')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('second-role-worker'));
    expect(screen.getByTestId('register-work-experience-section')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('second-role-delivery'));
    expect(screen.getByTestId('register-work-experience-section')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('register-work-experience-input'), {
      target: { value: '6 il' },
    });
    fireEvent.change(screen.getByLabelText('Ad'), { target: { value: 'Murad' } });
    fireEvent.change(screen.getByLabelText('Soyad'), { target: { value: 'Quliyev' } });
    fireEvent.change(screen.getByLabelText('Mobil nömrə'), { target: { value: '5556677' } });
    fireEvent.change(screen.getByLabelText(/Elektron poçt/i), {
      target: { value: 'murad.exp@worklife.az' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Min\. 8 simvol/i), { target: { value: 'Pass1234!' } });

    fireEvent.submit(screen.getByTestId('register-redesigned-form'));

    await vi.waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          workerExperienceYears: '6 il',
          portal: 'delivery',
        })
      );
    });
  });

  it('4. Renders uploaded portrait image on SplashScreen with bottom progress and 5s duration', () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    try {
      render(
        <Wrapper>
          <SplashScreen onComplete={onComplete} />
        </Wrapper>
      );

      expect(screen.getByTestId('splash-leader-image')).toBeInTheDocument();
      expect(screen.getByTestId('splash-bottom-progress').className).toContain('mt-auto');

      act(() => {
        vi.advanceTimersByTime(4900);
      });
      expect(onComplete).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(onComplete).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
