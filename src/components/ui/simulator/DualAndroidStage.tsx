import { useEffect, useState, type ReactNode } from 'react';
import { Capacitor } from '@capacitor/core';
import { Activity, RotateCcw, Smartphone } from 'lucide-react';
import { readAuditEvents } from '../../../core/auditLedger.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  loadJobs,
  resetDemoWorkspaceState,
  subscribeWorkLifeState,
} from '../../../services/worklifeStore.ts';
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
  const { t } = useI18n();
  const [winSize, setWinSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));
  const [focusedDevice, setFocusedDevice] = useState<number | null>(null);
  const [showFourDevices, setShowFourDevices] = useState(true);
  const [syncPulse, setSyncPulse] = useState(0);

  useEffect(() => {
    const onResize = () => setWinSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize, { passive: true });
    const unsub = subscribeWorkLifeState(() => setSyncPulse((n) => n + 1));
    return () => {
      window.removeEventListener('resize', onResize);
      unsub();
    };
  }, []);

  // Render full-screen single app on native Android/iOS (Capacitor or WorkLife Android WebView) OR narrow mobile viewports
  const isNativeAndroidWebView =
    typeof window !== 'undefined' &&
    (Boolean((window as unknown as { WorkLifeNativeBridge?: unknown }).WorkLifeNativeBridge) ||
      window.location?.hostname === 'worklife.local');

  if (Capacitor.isNativePlatform() || isNativeAndroidWebView || winSize.w < 560) {
    return (
      <div className="h-full max-h-full w-full max-w-full overflow-hidden flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120]">
        {nativeFallback}
      </div>
    );
  }

  void syncPulse;
  const liveJobs = loadJobs();
  const recentAudits = readAuditEvents().slice(0, 6);

  const activeExtraDevices = showFourDevices && thirdPhone && fourthPhone;
  const deviceCount = activeExtraDevices ? 4 : 2;
  const outerW = STANDARD_W + 48;
  const outerH = STANDARD_H + 64;
  const scaleH = (winSize.h - 86) / outerH;
  const reservedLeftW = activeExtraDevices ? 32 : winSize.w >= 1024 ? 305 : 24;
  const scaleW = (winSize.w - reservedLeftW - 60) / (outerW * deviceCount);
  const scale = Math.min(0.92, Math.max(0.28, Math.min(scaleH, scaleW)));
  const maxFocusedH = Math.max(320, winSize.h - 104);
  const focusedScale = Math.min(0.86, maxFocusedH / outerH, (winSize.w - reservedLeftW - 120) / outerW);
  const remainingW = Math.max(200, winSize.w - reservedLeftW - outerW * focusedScale - 90);
  const unfocusedScale =
    focusedDevice !== null
      ? Math.min(scale * 0.85, Math.max(0.2, remainingW / (outerW * Math.max(1, deviceCount - 1))))
      : scale;

  return (
    <div className="h-screen w-full bg-[#0B1120] text-slate-100 flex flex-col justify-between py-2.5 px-4 overflow-hidden">
      {/* Top Status Bar */}
      <div className="w-full flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-slate-900/95 border border-slate-800 text-[11px] truncate">
          <span className="font-display font-bold text-teal-400">
            {deviceCount === 2 ? t('stage.title2') : t('stage.title4')}
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-300">
            {t('stage.distanceLabel')} <strong className="font-mono text-white">5.0 km</strong>{' '}
            {t('stage.cityName')}
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-400 font-mono">390×820</span>
        </div>

        <div className="flex items-center gap-2">
          {thirdPhone && fourthPhone && (
            <button
              type="button"
              onClick={() => {
                setFocusedDevice(null);
                setShowFourDevices((v) => !v);
              }}
              className="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-teal-600 text-slate-200 hover:text-white text-[10.5px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Smartphone className="w-3 h-3" />
              <span>{showFourDevices ? t('stage.twoDevices') : t('stage.fourDevices')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              resetDemoWorkspaceState();
              window.location.reload();
            }}
            title={t('stage.resetTitle')}
            className="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t('stage.reset')}</span>
          </button>
        </div>
      </div>

      {/* Main Stage: Left Live Sync Monitor + Right Side-by-Side Phones */}
      <div className="flex-1 w-full flex items-center justify-between gap-4 overflow-hidden pt-1">
        {!activeExtraDevices && (
          <aside className="hidden lg:flex w-72 shrink-0 flex-col gap-2.5 self-center p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-extrabold text-teal-400 flex items-center gap-1.5">
                <Activity className="w-4 h-4" />
                <span>{t('stage.syncTitle')}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                {t('stage.syncBadge')}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">{t('stage.syncDesc')}</p>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <div className="p-2 rounded-xl bg-slate-800/80">
                <p className="text-slate-400 text-[10px]">{t('stage.activeJobs')}</p>
                <p className="font-mono font-extrabold text-white">
                  {liveJobs.filter((j) => j.status === 'open').length}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/80">
                <p className="text-slate-400 text-[10px]">{t('stage.doneJobs')}</p>
                <p className="font-mono font-extrabold text-teal-300">
                  {liveJobs.filter((j) => j.status === 'assigned' || j.status === 'completed').length}
                </p>
              </div>
            </div>
            <div className="space-y-1 pt-1 border-t border-slate-800">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {t('stage.recentEvents')}
              </p>
              {recentAudits.length === 0 ? (
                <p className="text-[10.5px] text-slate-500">{t('stage.emptyEvents')}</p>
              ) : (
                recentAudits.map((a) => (
                  <p key={a.id} className="text-[10px] font-mono text-slate-300 truncate">
                    • [{a.action}] {a.summary}
                  </p>
                ))
              )}
            </div>
          </aside>
        )}

        {/* Two Android Phones Side-by-Side on the Right */}
        <div
          className={`flex-1 h-full flex items-center gap-3 overflow-y-hidden ${
            activeExtraDevices ? 'justify-center overflow-x-auto' : 'justify-end overflow-x-hidden'
          }`}
        >
          <SingleAndroidDevice
            label={t('stage.device1')}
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
            label={t('stage.device2')}
            accentColor="teal"
            scale={focusedDevice === 2 ? focusedScale : unfocusedScale}
            width={STANDARD_W}
            height={STANDARD_H}
            isFocused={focusedDevice === 2}
            onSetFocused={(f) => setFocusedDevice(f ? 2 : null)}
          >
            {rightPhone}
          </SingleAndroidDevice>

          {activeExtraDevices && (
            <>
              <SingleAndroidDevice
                label={t('stage.device3')}
                accentColor="amber"
                scale={focusedDevice === 3 ? focusedScale : unfocusedScale}
                width={STANDARD_W}
                height={STANDARD_H}
                isFocused={focusedDevice === 3}
                onSetFocused={(f) => setFocusedDevice(f ? 3 : null)}
              >
                {thirdPhone}
              </SingleAndroidDevice>

              <SingleAndroidDevice
                label={t('stage.device4')}
                accentColor="sky"
                scale={focusedDevice === 4 ? focusedScale : unfocusedScale}
                width={STANDARD_W}
                height={STANDARD_H}
                isFocused={focusedDevice === 4}
                onSetFocused={(f) => setFocusedDevice(f ? 4 : null)}
              >
                {fourthPhone}
              </SingleAndroidDevice>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
