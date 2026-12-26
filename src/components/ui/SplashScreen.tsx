import { useEffect, useState } from 'react';
import splashLeaderImg from '../../assets/splash-leader.jpg';
import { useI18n } from '../../core/locales/i18n.tsx';
import { WorkLifeLogo69 } from './WorkLifeLogo69.tsx';

interface SplashScreenProps {
  onComplete: () => void;
}

/**
 * 5-second WorkLife Splash Screen featuring the uploaded portrait image
 * and a stepped progress bar anchored at the very bottom of the screen.
 */
export function SplashScreen({ onComplete }: SplashScreenProps) {
  const { t } = useI18n();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timers: number[] = [];

    timers.push(window.setTimeout(() => setProgress(20), 900));
    timers.push(window.setTimeout(() => setProgress(45), 1900));
    timers.push(window.setTimeout(() => setProgress(70), 3000));
    timers.push(window.setTimeout(() => setProgress(90), 4000));
    timers.push(window.setTimeout(() => setProgress(100), 4750));
    timers.push(window.setTimeout(() => onComplete(), 5000));

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [onComplete]);

  const loadingText = t('splash.loading');

  return (
    <div
      data-testid="worklife-splash-screen"
      className="fixed inset-0 z-[9999] flex flex-col justify-between overflow-hidden bg-[#08172B] text-[#F8FAFC] select-none"
    >
      <img
        data-testid="splash-leader-image"
        src={splashLeaderImg}
        alt="Heydər Əliyev — Ümummilli Lider"
        className="absolute inset-0 h-full w-full object-contain object-center pointer-events-none"
      />

      {/* Subtle top-left brand emblem so portrait & quote stay completely unobstructed */}
      <div className="relative z-10 flex items-center gap-2 px-3 pt-[calc(env(safe-area-inset-top)+10px)]">
        <WorkLifeLogo69
          dataTestId="splash-logo-69"
          className="h-8 w-8 rounded-lg drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
        />
      </div>

      {/* Stepped 5-second loading percentage bar anchored at the very bottom */}
      <div
        data-testid="splash-bottom-progress"
        className="relative z-10 mt-auto w-full bg-gradient-to-t from-[#050E1C]/95 via-[#050E1C]/65 to-transparent px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+14px)]"
      >
        <div className="mx-auto flex w-full max-w-[320px] flex-col items-center gap-2">
          <div
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-full overflow-hidden rounded-full bg-white/20"
          >
            <div
              className="h-full rounded-full bg-[#38BDF8] transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex w-full items-center justify-between text-[11px] font-bold text-[#E2E8F0]">
            <span>{loadingText}</span>
            <span className="tabular-nums text-[#38BDF8]">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
