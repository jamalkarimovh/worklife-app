import {
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Store,
  Truck,
  Wrench,
} from 'lucide-react';
import { AuthScreen } from '../../modules/auth/AuthModule.tsx';
import { WorkLifeLogo69 } from '../ui/WorkLifeLogo69.tsx';
import type { ActivePortalId } from './WebLandingPage.tsx';

interface DesktopAuthWrapperProps {
  initialRegisterMode?: boolean;
  onBackToLanding: () => void;
  onDemoSignIn: (portal: ActivePortalId) => Promise<void> | void;
}

export function DesktopAuthWrapper({
  initialRegisterMode = false,
  onBackToLanding,
  onDemoSignIn,
}: DesktopAuthWrapperProps) {
  return (
    <div
      data-testid="desktop-auth-wrapper"
      className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(440px,520px)] bg-[#F8FAFC] dark:bg-[#09111E] wl-desktop-blueprint-bg"
    >
      {/* Left Brand & Trust Panel */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#0D1523] text-white p-10 border-r border-slate-800/80">
        <div className="space-y-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <WorkLifeLogo69 className="w-10 h-10" />
              <div>
                <p className="font-display text-xl font-extrabold leading-tight">WorkLife</p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0D9488]">
                  Kompüter Veb Platforması
                </p>
              </div>
            </div>

            <button
              type="button"
              data-testid="desktop-auth-back-landing"
              onClick={onBackToLanding}
              className="px-3.5 h-9 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Ana səhifəyə qayıt</span>
            </button>
          </div>

          <div className="space-y-4 max-w-lg pt-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0D9488]/20 border border-[#0D9488]/40 text-teal-200 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Real-Vaxt Sinxron · Android APK ↔ Desktop Web</span>
            </span>
            <h1 className="font-display text-3xl xl:text-4xl font-extrabold leading-tight">
              İşsahibi, Usta, Market və Kuryer üçün tək mərkəz
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Eyni hesabla həm telefon tətbiqindən, həm də geniş ekranlı kompüter interfeysindən istifadə edin.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 max-w-lg text-sm">
            {[
              { icon: MapPin, text: 'Azərbaycanın 40 şəhər və rayonunda canlı OSRM xəritə əhatəsi' },
              { icon: ShieldCheck, text: 'PIN və QR təhvil təhlükəsizliyi · +994 XX XXX XX XX maskası' },
              { icon: CheckCircle2, text: 'Qeydiyyatda VÖEN və FIN kod məcburi deyil' },
              { icon: CheckCircle2, text: 'Ödənişlər, qaimə/çeklər və Şirkətlər (B2B): gələcəkdə mümkün olacaq' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.text}
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-white/5 border border-white/10 text-slate-200 text-xs font-medium"
                >
                  <Icon className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 pt-6 border-t border-white/15">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Sürətli Demo Giriş
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { id: 'employer', label: 'İşsahibi Demo', icon: BriefcaseBusiness },
                { id: 'worker', label: 'Usta Demo', icon: Wrench },
                { id: 'market', label: 'Market Demo', icon: Store },
                { id: 'delivery', label: 'Kuryer Demo', icon: Truck },
              ] as const
            ).map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.id}
                  type="button"
                  data-testid={`desktop-auth-demo-${btn.id}`}
                  onClick={() => void onDemoSignIn(btn.id)}
                  className="h-10 px-3 rounded-xl bg-white/10 hover:bg-[#0D9488] border border-white/15 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400">
            Rəsmi dəstək: <span className="font-mono text-slate-200">worklife.information@gmail.com</span>
          </p>
        </div>
      </aside>

      {/* Right Auth Form Panel */}
      <div className="flex flex-col min-h-screen overflow-y-auto wl-desktop-scroll">
        <div className="lg:hidden px-4 pt-4">
          <button
            type="button"
            onClick={onBackToLanding}
            className="px-3 h-9 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1F3A] text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ana səhifə</span>
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center p-4 lg:p-8">
          <div className="w-full max-w-[440px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2B] overflow-hidden">
            <AuthScreen initialRegisterMode={initialRegisterMode} />
          </div>
        </div>
      </div>
    </div>
  );
}
