import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BriefcaseBusiness,
  Globe,
  Moon,
  Store,
  Sun,
  Truck,
  Wrench,
} from 'lucide-react';
import type { LanguageCode } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { useTheme } from '../../core/theme.tsx';
import { AuthScreen } from '../../modules/auth/AuthModule.tsx';
import { WorkLifeLogo69 } from '../ui/WorkLifeLogo69.tsx';
import type { ActivePortalId } from './WebLandingPage.tsx';

interface DesktopAuthWrapperProps {
  initialRegisterMode?: boolean;
  onBackToLanding: () => void;
  onDemoSignIn: (portal: ActivePortalId) => Promise<void> | void;
}

const LANG_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'az', label: 'Azərbaycan' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
];

export function DesktopAuthWrapper({
  initialRegisterMode = false,
  onBackToLanding,
  onDemoSignIn,
}: DesktopAuthWrapperProps) {
  const { locale, setLocale } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const [isRegisterView, setIsRegisterView] = useState(initialRegisterMode);
  const [prevInitialRegisterMode, setPrevInitialRegisterMode] = useState(initialRegisterMode);
  if (prevInitialRegisterMode !== initialRegisterMode) {
    setPrevInitialRegisterMode(initialRegisterMode);
    setIsRegisterView(initialRegisterMode);
  }
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!langOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [langOpen]);

  const backLabel =
    locale === 'en'
      ? 'Back to home'
      : locale === 'ru'
        ? 'На главную'
        : locale === 'tr'
          ? 'Ana sayfaya dön'
          : 'Ana səhifəyə qayıt';

  const platformSubtitle =
    locale === 'en'
      ? 'Desktop Web Platform'
      : locale === 'ru'
        ? 'Веб-платформа для ПК'
        : locale === 'tr'
          ? 'Masaüstü Web Platformu'
          : 'Kompüter Veb Platforması';

  return (
    <div
      data-testid="desktop-auth-wrapper"
      className="min-h-screen w-full flex flex-col relative overflow-x-hidden bg-[#F8FAFC] dark:bg-[#07111F] text-slate-900 dark:text-slate-100 wl-desktop-blueprint-bg"
    >
      {/* Subtle Animated Ambient Glows, Constellation Network & Baku Skyline Wireframe Backdrop */}
      <div
        aria-hidden="true"
        data-testid="desktop-auth-animated-backdrop"
        className="pointer-events-none select-none fixed inset-0 overflow-hidden"
      >
        {/* Drifting ambient aurora glow orbs */}
        <div
          className="absolute -left-24 top-16 w-[460px] h-[460px] rounded-full blur-[110px] wl-aurora-float"
          style={{
            background:
              'radial-gradient(circle, rgba(20,184,166,0.22) 0%, rgba(14,165,233,0.08) 50%, transparent 75%)',
          }}
        />
        <div
          className="absolute -right-24 bottom-10 w-[520px] h-[520px] rounded-full blur-[120px] wl-aurora-float-alt"
          style={{
            background:
              'radial-gradient(circle, rgba(56,189,248,0.2) 0%, rgba(13,148,136,0.12) 48%, transparent 75%)',
          }}
        />

        {/* Upper framing constellation arcs (kept clear of center card copy) */}
        <svg
          viewBox="0 0 1440 520"
          fill="none"
          preserveAspectRatio="xMidYMin slice"
          className="hidden md:block absolute inset-x-0 top-0 w-full h-[55vh] opacity-30 dark:opacity-55"
        >
          <defs>
            <linearGradient id="wlAuthArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0" />
              <stop offset="50%" stopColor="#2DD4BF" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g stroke="rgba(45,212,191,0.16)" strokeWidth="1">
            <path d="M20 140 Q180 40 340 165" />
            <path d="M1100 170 Q1260 45 1420 145" />
          </g>
          <g stroke="url(#wlAuthArcGrad)" strokeWidth="1.8" strokeLinecap="round">
            <path d="M20 140 Q180 40 340 165" className="wl-arc-flow-slow" />
            <path d="M1100 170 Q1260 45 1420 145" className="wl-arc-flow-delay" />
          </g>
          <circle cx="180" cy="95" r="2.8" fill="#2DD4BF" className="wl-node-beacon" />
          <circle cx="1260" cy="100" r="3" fill="#38BDF8" className="wl-node-beacon" style={{ animationDelay: '1.2s' }} />
        </svg>

        {/* Animated Baku Skyline Wireframe along bottom edge */}
        <div className="absolute inset-x-0 bottom-0 h-[42vh] max-h-[380px] opacity-[0.22] dark:opacity-[0.46]">
          <svg
            viewBox="0 0 1440 360"
            fill="none"
            preserveAspectRatio="xMidYMax slice"
            className="w-full h-full"
          >
            <defs>
              <linearGradient id="wlSkylineStroke" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#0D9488" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#0EA597" stopOpacity="0.7" />
              </linearGradient>
              <linearGradient id="wlSkylinePulse" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id="wlSkylineFill" x1="0" y1="0" x2="0" y2="360" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#0D9488" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#07111F" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Left: Baku TV Tower with pulsing beacon & radar ring */}
            <g stroke="url(#wlSkylineStroke)" strokeWidth="1.2">
              <path d="M98 310 L102 155 L106 310" />
              <line x1="102" y1="90" x2="102" y2="155" strokeWidth="1.4" />
              <ellipse cx="102" cy="175" rx="11" ry="18" fill="url(#wlSkylineFill)" />
              <ellipse cx="102" cy="175" rx="7" ry="12" />
            </g>
            <circle cx="102" cy="88" r="2.8" fill="#2DD4BF" className="wl-node-beacon" />
            <circle cx="102" cy="88" r="9" stroke="#2DD4BF" strokeWidth="1.2" opacity="0.6" className="wl-radar-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />

            {/* Left: Heydar Aliyev Center Sweeping Curve with traveling light stream */}
            <g stroke="url(#wlSkylineStroke)" strokeWidth="1.3">
              <path
                d="M0 320 C40 315, 78 242, 138 244 C185 246, 210 296, 286 300 C338 302, 368 278, 420 320"
                fill="url(#wlSkylineFill)"
              />
              <path d="M22 318 C66 300, 96 254, 146 256 C188 258, 222 302, 294 306" opacity="0.65" />
              <path d="M58 318 C92 292, 120 268, 160 272 C194 275, 228 310, 310 314" opacity="0.45" />
            </g>
            <path
              d="M0 320 C40 315, 78 242, 138 244 C185 246, 210 296, 286 300 C338 302, 368 278, 420 320"
              stroke="url(#wlSkylinePulse)"
              strokeWidth="2"
              strokeLinecap="round"
              className="wl-arc-flow-slow"
            />

            {/* Right: Flame Towers Silhouette with subtle breathing glow */}
            <ellipse cx="1220" cy="235" rx="115" ry="95" fill="rgba(20,184,166,0.12)" className="wl-node-beacon" style={{ animationDuration: '5s' }} />
            <g stroke="url(#wlSkylineStroke)" strokeWidth="1.4">
              {/* Tall center Flame Tower */}
              <path
                d="M1198 320 C1196 245, 1184 185, 1204 112 C1218 134, 1244 186, 1246 252 L1242 320"
                fill="url(#wlSkylineFill)"
              />
              <path d="M1204 128 C1218 168, 1228 228, 1226 318" opacity="0.55" />
              {/* Left Flame Tower */}
              <path
                d="M1132 320 C1126 252, 1122 204, 1152 152 C1170 184, 1186 236, 1184 320"
                fill="url(#wlSkylineFill)"
              />
              {/* Right Flame Tower */}
              <path
                d="M1260 320 C1256 260, 1266 206, 1298 158 C1314 192, 1318 252, 1312 320"
                fill="url(#wlSkylineFill)"
              />
              {/* Subtle city blocks */}
              <path d="M1070 320 V268 H1114 V320" opacity="0.55" />
              <path d="M1324 320 V256 H1364 V320" opacity="0.55" />
              <path d="M1374 320 V282 H1418 V320" opacity="0.45" />
            </g>
            <path
              d="M1198 320 C1196 245, 1184 185, 1204 112 C1218 134, 1244 186, 1246 252 L1242 320"
              stroke="url(#wlSkylinePulse)"
              strokeWidth="1.9"
              strokeLinecap="round"
              className="wl-arc-flow-delay"
            />

            {/* Calm Caspian horizon line with animated luminous stream */}
            <path d="M0 320 Q360 314 720 322 T1440 318" stroke="url(#wlSkylineStroke)" strokeWidth="1.2" opacity="0.8" />
            <path
              d="M0 320 Q360 314 720 322 T1440 318"
              stroke="url(#wlSkylinePulse)"
              strokeWidth="2"
              strokeLinecap="round"
              className="wl-arc-flow"
            />
            <path d="M0 338 Q420 332 820 340 T1440 335" stroke="url(#wlSkylineStroke)" strokeWidth="0.9" opacity="0.4" />
          </svg>
        </div>
      </div>

      {/* Minimal Executive Top Header */}
      <header className="relative z-20 w-full max-w-[1280px] mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4 shrink-0">
        <button
          type="button"
          onClick={onBackToLanding}
          className="flex items-center gap-3 cursor-pointer text-left group"
        >
          <WorkLifeLogo69 className="w-9 h-9 shrink-0" />
          <div className="leading-tight">
            <p className="font-display text-lg font-extrabold tracking-tight text-[#0B1F3A] dark:text-white group-hover:text-teal-600 dark:group-hover:text-[#2DD4BF] transition-colors">
              WorkLife
            </p>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0D9488] dark:text-[#2DD4BF]">
              {platformSubtitle}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="desktop-auth-back-landing"
            onClick={onBackToLanding}
            className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/90 dark:bg-[#101A2B]/90 hover:border-teal-500/70 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{backLabel}</span>
          </button>

          <div ref={langRef} className="relative">
            <button
              type="button"
              data-testid="desktop-auth-lang-btn"
              onClick={() => setLangOpen((v) => !v)}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/90 dark:bg-[#101A2B]/90 hover:border-teal-500/70 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span>{locale.toUpperCase()}</span>
            </button>

            {langOpen && (
              <div className="absolute right-0 mt-1.5 w-36 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101A2B] shadow-xl z-40 overflow-hidden">
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      setLocale(opt.code);
                      setLangOpen(false);
                    }}
                    className={`w-full px-3.5 py-2 text-left text-xs font-bold cursor-pointer transition-colors ${
                      locale === opt.code
                        ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-[#2DD4BF]'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            data-testid="desktop-auth-theme-btn"
            onClick={toggleTheme}
            aria-label="Tema"
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/90 dark:bg-[#101A2B]/90 hover:border-teal-500/70 text-slate-600 dark:text-amber-300 flex items-center justify-center cursor-pointer transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Full-Width Centered Auth Card (No Left Sidebar!) */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pt-0 pb-5">
        <div
          className={`wl-fade-in-up w-full transition-all duration-200 rounded-2xl border border-slate-200 dark:border-slate-700/75 bg-white/95 dark:bg-[#0F1929]/95 backdrop-blur-md shadow-2xl shadow-slate-900/10 dark:shadow-black/50 overflow-hidden ${
            isRegisterView ? 'max-w-[1000px]' : 'max-w-[500px]'
          }`}
        >
          <AuthScreen
            initialRegisterMode={initialRegisterMode}
            desktopWide
            onModeChange={setIsRegisterView}
          />
        </div>

        {/* Compact Quick Demo Row below card for effortless desktop evaluation */}
        {!isRegisterView && (
          <div className="mt-3.5 w-full max-w-[500px] space-y-1.5 wl-fade-in-up wl-delay-1">
            <p className="text-center text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              {locale === 'en'
                ? 'Quick Demo Access'
                : locale === 'ru'
                  ? 'Быстрый демо-вход'
                  : locale === 'tr'
                    ? 'Hızlı Demo Giriş'
                    : 'Sürətli Demo Giriş'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'employer', label: 'İşsahibi', icon: BriefcaseBusiness },
                  { id: 'worker', label: 'Usta', icon: Wrench },
                  { id: 'market', label: 'Market', icon: Store },
                  { id: 'delivery', label: 'Kuryer', icon: Truck },
                ] as const
              ).map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    data-testid={`desktop-auth-demo-${btn.id}`}
                    onClick={() => void onDemoSignIn(btn.id)}
                    className="h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#101A2B]/90 hover:border-teal-500/70 text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                    <span>{btn.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
