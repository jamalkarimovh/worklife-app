import { BriefcaseBusiness, Building2, Check, Lock, Store, Truck, Wrench } from 'lucide-react';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { useAuth } from '../auth/AuthModule.tsx';
import { isDemoUserIdentifier } from '../auth/AuthContext.tsx';

interface HomeModuleProps {
  activePortal: PortalId;
  onSelectPortal: (portal: PortalId) => void;
  onOpenMarkets: () => void;
}

export function HomeModule({
  activePortal,
  onSelectPortal,
  onOpenMarkets,
}: HomeModuleProps) {
  const { t, locale } = useI18n();
  const { account, email } = useAuth();
  const isManagement =
    account?.accountType === 'admin' || account?.accountType === 'super_admin';
  const isDemoUser = isDemoUserIdentifier(email);
  const rawOwned = (account?.ownedPortals ?? [activePortal]) as PortalId[];
  const effectiveOwned: PortalId[] =
    !account || isManagement || isDemoUser
      ? ['employer', 'worker', 'market', 'delivery']
      : Array.from(new Set<PortalId>(['employer', ...rawOwned.filter((p) => p !== 'company')])).slice(0, 2);

  const comingSoonLabel =
    locale === 'en'
      ? 'Available in the future'
      : locale === 'ru'
        ? 'Будет доступно в будущем'
        : locale === 'tr'
          ? 'Gelecekte mümkün olacak'
          : 'Gələcəkdə mümkün olacaq';

  const roles: Array<{
    id: PortalId;
    title: string;
    desc: string;
    icon: typeof BriefcaseBusiness;
    tone: string;
  }> = [
    {
      id: 'employer',
      title: t('portal.employer.title'),
      desc: t('portal.employer.desc'),
      icon: BriefcaseBusiness,
      tone: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    },
    {
      id: 'worker',
      title: t('portal.worker.title'),
      desc: t('portal.worker.desc'),
      icon: Wrench,
      tone: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    },
    {
      id: 'market',
      title: t('portal.market.title'),
      desc: t('portal.market.desc'),
      icon: Store,
      tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    },
    {
      id: 'delivery',
      title: t('portal.delivery.title'),
      desc: t('portal.delivery.desc'),
      icon: Truck,
      tone: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    },
    {
      id: 'company',
      title: t('portal.company.title'),
      desc: t('portal.company.desc'),
      icon: Building2,
      tone: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    },
  ];

  return (
    <div className="p-4 lg:p-6 max-w-6xl mx-auto space-y-5">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-lg lg:text-2xl font-extrabold text-slate-900 dark:text-white">
            {t('portal.heading')}
          </h1>
        </div>
        <p className="text-xs lg:text-sm text-slate-600 dark:text-slate-400">
          {t('portal.subheading')}
        </p>
      </div>

      <div data-wl-zone="app:home_portals" className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:gap-4">
        {roles
          .filter((r) => r.id === 'company' || effectiveOwned.includes(r.id))
          .map((r) => {
            const Icon = r.icon;
            const isCompanyLocked = r.id === 'company';
            const selected = !isCompanyLocked && activePortal === r.id;
            const isOwned = !isCompanyLocked && effectiveOwned.includes(r.id);
            return (
              <button
                key={r.id}
                type="button"
                data-testid={`home-portal-card-${r.id}`}
                data-wl-item={`home-portal-card-${r.id}`}
                data-locked={isCompanyLocked ? 'true' : undefined}
                disabled={isCompanyLocked}
                aria-disabled={isCompanyLocked ? 'true' : undefined}
                onClick={() => {
                  if (isCompanyLocked) return;
                  onSelectPortal(r.id);
                  if (r.id === 'market') onOpenMarkets();
                }}
                className={`w-full text-left p-4 rounded-2xl border transition-all space-y-2 ${
                  isCompanyLocked
                    ? 'bg-slate-100/80 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 opacity-75 cursor-not-allowed'
                    : selected
                      ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-500 shadow-2xs cursor-pointer'
                      : 'bg-white dark:bg-[#1E293B] border-slate-200/90 dark:border-slate-800 hover:border-teal-400 cursor-pointer'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${r.tone}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {r.title}
                        </h2>
                        {isCompanyLocked ? (
                          <span
                            data-testid="home-company-coming-soon-badge"
                            className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 border border-amber-300/70 dark:border-amber-700/60 text-[9.5px] font-extrabold text-amber-800 dark:text-amber-200 inline-flex items-center gap-0.5"
                          >
                            <Lock className="w-2.5 h-2.5 shrink-0" />
                            <span>{comingSoonLabel}</span>
                          </span>
                        ) : !isOwned ? (
                          <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[9.5px] font-bold text-slate-600 dark:text-slate-300 inline-flex items-center gap-0.5">
                            <Lock className="w-2.5 h-2.5" />
                            <span>{t('portal.inactiveBadge')}</span>
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        {isCompanyLocked ? comingSoonLabel : r.desc}
                      </p>
                    </div>
                  </div>

                  {selected ? (
                    <span className="w-6 h-6 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  ) : isCompanyLocked ? (
                    <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
      </div>
    </div>
  );
}
