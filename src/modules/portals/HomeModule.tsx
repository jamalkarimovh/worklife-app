import { BriefcaseBusiness, Building2, Check, Crown, Lock, Store, Truck, Wrench } from 'lucide-react';
import { SUBSCRIPTION_TIERS, type PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { useAuth } from '../auth/AuthModule.tsx';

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
  const { t } = useI18n();
  const { account } = useAuth();
  const currentTier = account?.subscriptionTier ?? 'standart';
  const tierConfig = SUBSCRIPTION_TIERS[currentTier];
  const ownedPortals = (account?.ownedPortals ?? [activePortal]) as PortalId[];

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
    <div className="p-4 space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
            {t('portal.heading')}
          </h1>
          <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0">
            <Crown className="w-3 h-3" />
            <span>
              {tierConfig.title} · {ownedPortals.length}/{tierConfig.maxOwnedPortals}
            </span>
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {t('portal.subheading')}
        </p>
      </div>

      <div className="space-y-2.5">
        {roles.map((r) => {
          const Icon = r.icon;
          const isCompanyDeactivated = r.id === 'company';
          const selected = !isCompanyDeactivated && activePortal === r.id;
          const isOwned = !isCompanyDeactivated && ownedPortals.includes(r.id);
          return (
            <button
              key={r.id}
              type="button"
              disabled={isCompanyDeactivated}
              aria-disabled={isCompanyDeactivated}
              data-testid={`home-portal-card-${r.id}`}
              onClick={() => {
                if (isCompanyDeactivated) return;
                onSelectPortal(r.id);
                if (isOwned && r.id === 'market') onOpenMarkets();
              }}
              className={`w-full text-left p-4 rounded-2xl border transition-all space-y-2 ${
                isCompanyDeactivated
                  ? 'bg-slate-100/80 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 opacity-75 cursor-not-allowed'
                  : selected
                    ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-500 shadow-2xs cursor-pointer'
                    : isOwned
                      ? 'bg-white dark:bg-[#1E293B] border-slate-200/90 dark:border-slate-800 hover:border-teal-400 cursor-pointer'
                      : 'bg-slate-50/90 dark:bg-slate-900/60 border-slate-200/70 dark:border-slate-800 opacity-80 cursor-pointer'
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
                      {isCompanyDeactivated ? (
                        <span
                          data-testid="company-coming-soon-badge"
                          className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-[9.5px] font-extrabold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1"
                        >
                          <Lock className="w-2.5 h-2.5" />
                          <span>Gələcəkdə mümkün olacaq</span>
                        </span>
                      ) : (
                        !isOwned && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[9.5px] font-bold text-slate-600 dark:text-slate-300 inline-flex items-center gap-0.5">
                            <Lock className="w-2.5 h-2.5" />
                            <span>{t('portal.inactiveBadge')}</span>
                          </span>
                        )
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      {isCompanyDeactivated
                        ? 'Şirkət (B2B) və BigEye idarəetmə modulu növbəti mərhələdə aktivləşdiriləcək.'
                        : r.desc}
                    </p>
                  </div>
                </div>

                {selected ? (
                  <span className="w-6 h-6 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                ) : !isOwned || isCompanyDeactivated ? (
                  <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                    <Lock className="w-3 h-3" />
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
