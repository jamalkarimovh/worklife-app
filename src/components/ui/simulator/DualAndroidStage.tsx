import { useEffect, useState, type ReactNode } from 'react';
import { Capacitor } from '@capacitor/core';
import { RotateCcw } from 'lucide-react';
import { resetDemoWorkspaceState } from '../../../services/worklifeStore.ts';
import { SingleAndroidDevice } from './SingleAndroidDevice.tsx';

interface DualAndroidStageProps {
  leftPhone: ReactNode;
  rightPhone: ReactNode;
  thirdPhone?: ReactNode;
  fourthPhone?: ReactNode;
  nativeFallback: ReactNode;
}

const STANDARD_W = 390;
const STANDARD_H = 820;

export function DualAndroidStage({
  leftPhone,
  rightPhone,
  thirdPhone,
  fourthPhone,
  nativeFallback,
}: DualAndroidStageProps) {
  const [winSize, setWinSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));
  const [focusedDevice, setFocusedDevice] = useState<number | null>(null);

  useEffect(() => {
    const onResize = () => setWinSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Render full-screen single app on native Android/iOS Capacitor OR narrow mobile web viewports
  if (Capacitor.isNativePlatform() || winSize.w < 900) {
    return (
      <div className="min-h-[100dvh] w-full max-w-full overflow-x-hidden flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120]">
        {nativeFallback}
      </div>
    );
  }

  const deviceCount = fourthPhone ? 4 : thirdPhone ? 3 : 2;
  const outerW = STANDARD_W + 18;
  const outerH = STANDARD_H + 60;
  const scaleH = (winSize.h - 82) / outerH;
  const scaleW =
    (winSize.w - (deviceCount === 4 ? 220 : deviceCount === 3 ? 180 : 140)) /
    (outerW * deviceCount);
  const scale = Math.min(0.96, Math.max(0.26, Math.min(scaleH, scaleW)));
  const needsHorizontalScroll = outerW * scale * deviceCount + 180 > winSize.w;
  const maxFocusedH = Math.max(320, winSize.h - 102);
  const focusedScale = Math.min(0.84, maxFocusedH / outerH, (winSize.w - 220) / outerW);
  const remainingW = Math.max(200, winSize.w - outerW * focusedScale - 210);
  const unfocusedScale =
    focusedDevice !== null
      ? Math.min(scale * 0.82, Math.max(0.16, remainingW / (outerW * Math.max(1, deviceCount - 1))))
      : scale;

  return (
    <div className="h-screen w-full bg-[#0B1120] text-slate-100 flex flex-col items-center justify-between py-2 px-2 overflow-hidden">
      <div className="flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-slate-900/95 border border-slate-800 text-[11px] max-w-full truncate">
        <span className="font-display font-bold text-teal-400">
          {fourthPhone
            ? 'WorkLife 4-Device Test'
            : thirdPhone
              ? 'WorkLife 3-Device Test'
              : 'WorkLife Dual Test'}
        </span>
        <span className="text-slate-500">•</span>
        <span className="text-slate-300">
          Məsafə: <strong className="font-mono text-white">5.0 km</strong> (Bakı)
        </span>
        <span className="text-slate-500">•</span>
        <span className="text-slate-400 font-mono">390×820</span>
        <button
          type="button"
          onClick={() => {
            resetDemoWorkspaceState();
            window.location.reload();
          }}
          title="Demo məlumatlarını sıfırla"
          className="ml-1 px-2 py-0.5 rounded-full bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-2.5 h-2.5" />
          <span>Sıfırla</span>
        </button>
      </div>

      <div
        className={`flex-1 w-full flex items-center gap-2.5 overflow-y-hidden ${
          needsHorizontalScroll ? 'justify-start overflow-x-auto px-2' : 'justify-center overflow-x-hidden'
        }`}
      >
        <SingleAndroidDevice
          label="Cihaz 1 · WorkLife (Nərimanov)"
          accentColor="indigo"
          scale={focusedDevice === 1 ? focusedScale : unfocusedScale}
          width={STANDARD_W}
          height={STANDARD_H}
          isFocused={focusedDevice === 1}
          onSetFocused={(f) => setFocusedDevice(f ? 1 : null)}
        >
          {leftPhone}
        </SingleAndroidDevice>

        <SingleAndroidDevice
          label="Cihaz 2 · WorkLife (Yasamal · 5 km)"
          accentColor="teal"
          scale={focusedDevice === 2 ? focusedScale : unfocusedScale}
          width={STANDARD_W}
          height={STANDARD_H}
          isFocused={focusedDevice === 2}
          onSetFocused={(f) => setFocusedDevice(f ? 2 : null)}
        >
          {rightPhone}
        </SingleAndroidDevice>

        {thirdPhone && (
          <SingleAndroidDevice
            label="Cihaz 3 · WorkLife (Xətai · 4 km)"
            accentColor="amber"
            scale={focusedDevice === 3 ? focusedScale : unfocusedScale}
            width={STANDARD_W}
            height={STANDARD_H}
            isFocused={focusedDevice === 3}
            onSetFocused={(f) => setFocusedDevice(f ? 3 : null)}
          >
            {thirdPhone}
          </SingleAndroidDevice>
        )}

        {fourthPhone && (
          <SingleAndroidDevice
            label="Cihaz 4 · WorkLife (28 May)"
            accentColor="sky"
            scale={focusedDevice === 4 ? focusedScale : unfocusedScale}
            width={STANDARD_W}
            height={STANDARD_H}
            isFocused={focusedDevice === 4}
            onSetFocused={(f) => setFocusedDevice(f ? 4 : null)}
          >
            {fourthPhone}
          </SingleAndroidDevice>
        )}
      </div>
    </div>
  );
}
