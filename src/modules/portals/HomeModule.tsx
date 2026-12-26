import { BriefcaseBusiness, Building2, Check, Lock, Store, Truck, Wrench } from 'lucide-react';
import portalEmployerArt from '../../assets/desktop/portal-employer.jpg';
import portalWorkerArt from '../../assets/desktop/portal-worker.jpg';
import portalMarketArt from '../../assets/desktop/portal-market.jpg';
import portalDeliveryArt from '../../assets/desktop/portal-delivery.jpg';
import portalCompanyArt from '../../assets/desktop/portal-company.jpg';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { useAuth } from '../auth/AuthModule.tsx';
import { isDemoUserIdentifier } from '../auth/AuthContext.tsx';

interface HomeModuleProps {
  activePortal: PortalId;
  activeJobsCount?: number;
  onSelectPortal: (portal: PortalId) => void;
  onOpenMarkets: () => void;
}

export function HomeModule({
  activePortal,
  activeJobsCount = 0,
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

  const activeBadgeLabel =
    locale === 'en' ? 'Active' : locale === 'ru' ? 'Активен' : locale === 'tr' ? 'Aktif' : 'Aktiv';

  const breadcrumbHome =
    locale === 'en' ? 'Home' : locale === 'ru' ? 'Главная' : locale === 'tr' ? 'Ana sayfa' : 'Əsas səhifə';
  const breadcrumbSection =
    locale === 'en'
      ? 'Portal Selection'
      : locale === 'ru'
        ? 'Выбор раздела'
        : locale === 'tr'
          ? 'Bölüm seçimi'
          : 'Bölmə seçimi';

  const roles: Array<{
    id: PortalId;
    title: string;
    desc: string;
    icon: typeof BriefcaseBusiness;
    tone: string;
    tagCls: string;
    tags: string[];
  }> = [
    {
      id: 'employer',
      title: t('portal.employer.title'),
      desc: t('portal.employer.desc'),
      icon: BriefcaseBusiness,
      tone: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/35',
      tagCls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-200 dark:border-indigo-400/30',
      tags:
        locale === 'en'
          ? ['Post job', 'Find craftsman', `Active orders: ${activeJobsCount}`]
          : locale === 'ru'
            ? ['Разместить заказ', 'Поиск мастера', `Активные заказы: ${activeJobsCount}`]
            : locale === 'tr'
              ? ['İlan ver', 'Usta arama', `Aktif siparişler: ${activeJobsCount}`]
              : ['Elan yerləşdir', 'Usta axtarışı', `Aktiv sifarişlər: ${activeJobsCount}`],
    },
    {
      id: 'worker',
      title: t('portal.worker.title'),
      desc: t('portal.worker.desc'),
      icon: Wrench,
      tone: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/35',
      tagCls: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-200 dark:border-teal-400/30',
      tags:
        locale === 'en'
          ? ['Radius map', 'Job offers', 'Fast navigation']
          : locale === 'ru'
            ? ['Карта радиуса', 'Заявки на работу', 'Быстрая навигация']
            : locale === 'tr'
              ? ['Yarıçap haritası', 'İş teklifleri', 'Hızlı navigasyon']
              : ['Radius xəritəsi', 'İş təklifləri', 'Sürətli naviqasiya'],
    },
    {
      id: 'market',
      title: t('portal.market.title'),
      desc: t('portal.market.desc'),
      icon: Store,
      tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/35',
      tagCls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30',
      tags:
        locale === 'en'
          ? ['Material supply', 'Electric & Plumbing', 'B2B']
          : locale === 'ru'
            ? ['Поставка материалов', 'Электрика и сантехника', 'B2B']
            : locale === 'tr'
              ? ['Malzeme tedariği', 'Elektrik & Tesisat', 'B2B']
              : ['Material tədarükü', 'Elektrik & Santexnika', 'B2B'],
    },
    {
      id: 'delivery',
      title: t('portal.delivery.title'),
      desc: t('portal.delivery.desc'),
      icon: Truck,
      tone: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/35',
      tagCls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-400/30',
      tags:
        locale === 'en'
          ? ['Fast delivery', 'Route navigation', 'Courier service']
          : locale === 'ru'
            ? ['Быстрая доставка', 'Навигация маршрута', 'Курьерская служба']
            : locale === 'tr'
              ? ['Hızlı teslimat', 'Rota navigasyonu', 'Kurye hizmeti']
              : ['Sürətli çatdırılma', 'Marşrut naviqasiyası', 'Kuryer xidməti'],
    },
    {
      id: 'company',
      title: t('portal.company.title'),
      desc: t('portal.company.desc'),
      icon: Building2,
      tone: 'bg-slate-200/80 text-slate-600 border-slate-300 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700',
      tagCls: 'bg-amber-50 text-amber-800 border-amber-300/70 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/35',
      tags: [comingSoonLabel],
    },
  ];

  const PORTAL_ART_SRC: Record<PortalId, string> = {
    employer: portalEmployerArt,
    worker: portalWorkerArt,
    market: portalMarketArt,
    delivery: portalDeliveryArt,
    company: portalCompanyArt,
  };

  return (
    <div className="p-4 lg:px-6 lg:py-5 max-w-6xl mx-auto space-y-3.5 lg:space-y-4">
      <div className="space-y-1">
        <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
          <span>{breadcrumbHome}</span>
          <span className="text-slate-400 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200">{breadcrumbSection}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-lg lg:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t('portal.heading')}
          </h1>
        </div>
        <p className="text-xs lg:text-[13px] text-slate-600 dark:text-slate-400">
          {t('portal.subheading')}
        </p>
      </div>

      <div data-wl-zone="app:home_portals" className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:gap-3.5">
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
                className={`relative overflow-hidden w-full text-left p-4 rounded-2xl border transition-[border-color] ${
                  isCompanyLocked
                    ? 'bg-slate-100/80 dark:bg-[#101827] border-slate-200 dark:border-slate-800/90 opacity-90 cursor-not-allowed'
                    : selected
                      ? 'bg-teal-50/80 dark:bg-[#112533] dark:bg-gradient-to-br dark:from-[#12313A] dark:via-[#111D30] dark:to-[#101827] border-teal-500 dark:border-teal-400/80 wl-nav-active-ring cursor-pointer'
                      : 'bg-white dark:bg-[#111A2B] border-slate-200/90 dark:border-slate-800/90 hover:border-teal-500/50 dark:hover:border-teal-400/50 cursor-pointer'
                }`}
              >
                <div className="hidden md:block absolute right-0 top-0 bottom-0 w-[62%] z-0 pointer-events-none select-none overflow-hidden">
                  <img
                    src={PORTAL_ART_SRC[r.id]}
                    alt=""
                    aria-hidden="true"
                    className={`w-full h-full object-cover object-right ${
                      isCompanyLocked
                        ? 'opacity-15 dark:opacity-55'
                        : 'opacity-20 dark:opacity-80'
                    }`}
                  />
                  <div
                    className={`absolute inset-0 bg-gradient-to-r ${
                      isCompanyLocked
                        ? 'from-slate-100 via-slate-100/80 to-transparent dark:from-[#101827] dark:via-[#101827]/75 dark:to-transparent'
                        : selected
                          ? 'from-teal-50 via-teal-50/75 to-transparent dark:from-[#122D36] dark:via-[#111E2F]/75 dark:to-transparent'
                          : 'from-white via-white/80 to-transparent dark:from-[#111A2B] dark:via-[#111A2B]/75 dark:to-transparent'
                    }`}
                  />
                </div>

                <div className="relative z-10 flex flex-col justify-between gap-2.5 md:min-h-[104px]">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-3 min-w-0 max-w-[84%] md:max-w-[78%]">
                      <div className="relative shrink-0">
                        <div className={`w-10 h-10 md:w-11 md:h-11 rounded-xl border flex items-center justify-center ${r.tone}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        {isCompanyLocked && (
                          <span className="absolute -right-1 -bottom-1 w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center">
                            <Lock className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h2 className="font-display text-sm md:text-base font-extrabold text-slate-900 dark:text-white">
                            {r.title}
                          </h2>
                          {isCompanyLocked ? (
                            <span className="md:hidden px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 border border-amber-300/70 dark:border-amber-700/60 text-[9.5px] font-extrabold text-amber-800 dark:text-amber-200 inline-flex items-center gap-0.5">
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
                        <p className="text-[11px] md:text-xs text-slate-600 dark:text-slate-300/85 leading-relaxed">
                          {isCompanyLocked ? comingSoonLabel : r.desc}
                        </p>
                      </div>
                    </div>

                    {selected ? (
                      <span className="px-2.5 py-1 rounded-full bg-teal-600/15 dark:bg-teal-400/20 border border-teal-500/40 dark:border-teal-400/45 text-teal-800 dark:text-teal-200 text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0">
                        <span className="hidden md:inline">{activeBadgeLabel}</span>
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    ) : isCompanyLocked ? (
                      <span className="md:hidden w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                    ) : null}
                  </div>

                  <div className="hidden md:flex flex-wrap items-center gap-1.5 pt-1">
                    {r.tags.map((tag, idx) => (
                      <span
                        key={tag}
                        data-testid={isCompanyLocked && idx === 0 ? 'home-company-coming-soon-badge' : undefined}
                        className={`px-2.5 py-1 rounded-full border text-[10.5px] font-bold inline-flex items-center gap-1 ${r.tagCls}`}
                      >
                        {isCompanyLocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                        <span>{tag}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
      </div>
    </div>
  );
}
