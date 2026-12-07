import { useEffect, useState } from 'react';
import { useI18n } from '../../core/locales/i18n.tsx';
import { WorkLifeLogo69 } from './WorkLifeLogo69.tsx';

interface SplashScreenProps {
  onComplete: () => void;
}

/**
 * 03. Midnight Cobalt 2-second splash screen with Logo #69 (Negativ Məkan WL)
 * and a stepped ("dayana-dayana") 2s progress bar before opening the app.
 */
export function SplashScreen({ onComplete }: SplashScreenProps) {
  const { t } = useI18n();
  const [logoVisible, setLogoVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timers: number[] = [];

    // Logo appears first, then stepped 2-second progress fill ("dayana-dayana")
    timers.push(window.setTimeout(() => setLogoVisible(true), 60));
    timers.push(window.setTimeout(() => setProgress(24), 320));
    timers.push(window.setTimeout(() => setProgress(54), 760));
    timers.push(window.setTimeout(() => setProgress(82), 1280));
    timers.push(window.setTimeout(() => setProgress(100), 1750));
    timers.push(window.setTimeout(() => onComplete(), 2000));

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [onComplete]);

  const subtitle = t('splash.subtitle');
  const loadingText = t('splash.loading');

  return (
    <div
      data-testid="worklife-splash-screen"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-between bg-[#0B1120] px-6 py-12 text-[#F8FAFC] select-none"
    >
      <div className="h-4" />

      <div
        className={`flex flex-col items-center gap-4 transition-all duration-300 ease-out ${
          logoVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-90 translate-y-2'
        }`}
      >
        {/* Logo #69 — Negativ Məkan WL (Midnight Cobalt variant) */}
        <WorkLifeLogo69
          dataTestId="splash-logo-69"
          className="h-24 w-24 drop-shadow-[0_14px_30px_rgba(56,189,248,0.22)]"
        />

        <div className="text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#F8FAFC]">Worklife</h1>
          <p className="mt-1 text-xs font-semibold tracking-wide text-[#94A3B8]">{subtitle}</p>
        </div>
      </div>

      {/* Stepped 2-second thin progress bar */}
      <div className="flex w-full max-w-[220px] flex-col items-center gap-2.5">
        <div
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1.5 w-full overflow-hidden rounded-full bg-white/15"
        >
          <div
            className="h-full rounded-full bg-[#38BDF8] transition-all duration-200 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex w-full items-center justify-between text-[11px] font-semibold text-[#94A3B8]">
          <span>{loadingText}</span>
          <span className="tabular-nums text-[#38BDF8]">{progress}%</span>
        </div>
      </div>
    </div>
  );
}
