import { ArrowRight, Building2, Store, Wrench } from 'lucide-react';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import type {
  JobListing,
  MaterialOrder,
  ProfessionId,
} from '../../services/worklifeStore.ts';
import { CompanyB2BModule } from '../company/CompanyB2BModule.tsx';
import { MarketModule } from '../market/MarketModule.tsx';
import { ProfessionsModule } from '../professions/ProfessionsModule.tsx';

export type MenuSubView = 'hub' | 'markets' | 'professions' | 'company';

interface MenuScreenProps {
  subView: MenuSubView;
  onChangeSubView: (v: MenuSubView) => void;
  activePortal: PortalId;
  jobs: JobListing[];
  orders: MaterialOrder[];
  selectedProfession: ProfessionId | 'all';
  openCountsByProfession: Record<string, number>;
  onSelectProfession: (prof: ProfessionId | 'all') => void;
  onOrdersChanged: (next: MaterialOrder[]) => void;
  onProceedToMap: () => void;
  onShowToast: (msg: string) => void;
}

export function MenuScreen({
  subView,
  onChangeSubView,
  activePortal,
  jobs,
  orders,
  selectedProfession,
  openCountsByProfession,
  onSelectProfession,
  onOrdersChanged,
  onProceedToMap,
  onShowToast,
}: MenuScreenProps) {
  const { t } = useI18n();

  if (subView === 'markets') {
    return (
      <div className="space-y-1">
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={() => onChangeSubView('hub')}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
        </div>
        <MarketModule
          activePortal={activePortal}
          jobs={jobs}
          orders={orders}
          onOrdersChanged={onOrdersChanged}
          onProceedToMap={onProceedToMap}
          onShowToast={onShowToast}
        />
      </div>
    );
  }

  if (subView === 'professions') {
    return (
      <div className="space-y-1">
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={() => onChangeSubView('hub')}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
        </div>
        <ProfessionsModule
          selectedProfession={selectedProfession}
          openCountsByProfession={openCountsByProfession}
          onSelectProfession={onSelectProfession}
          onProceedToMap={onProceedToMap}
        />
      </div>
    );
  }

  if (subView === 'company') {
    return (
      <div className="space-y-1">
        <div className="px-4 pt-3">
          <button
            type="button"
            onClick={() => onChangeSubView('hub')}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
          >
            ← {t('nav.menu')}
          </button>
        </div>
        <CompanyB2BModule onShowToast={onShowToast} />
      </div>
    );
  }

  const cards: Array<{
    id: Exclude<MenuSubView, 'hub'>;
    title: string;
    desc: string;
    icon: typeof Store;
    tone: string;
    badge?: number;
  }> = [
    {
      id: 'markets',
      title: t('menu.marketsCard'),
      desc: t('menu.marketsCardDesc'),
      icon: Store,
      tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
      badge: orders.filter((o) => o.status === 'requested' || o.status === 'employer_approved')
        .length,
    },
    {
      id: 'professions',
      title: t('menu.professionsCard'),
      desc: t('menu.professionsCardDesc'),
      icon: Wrench,
      tone: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    },
    {
      id: 'company',
      title: t('menu.companyCard'),
      desc: t('menu.companyCardDesc'),
      icon: Building2,
      tone: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    },
  ];

  return (
    <div className="p-4 space-y-4">
      <div className="space-y-1">
        <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
          {t('menu.heading')}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">{t('menu.subheading')}</p>
      </div>

      <div className="space-y-2.5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onChangeSubView(c.id)}
              className="w-full text-left p-4 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200/90 dark:border-slate-800 hover:border-teal-400 transition-all flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${c.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {c.title}
                    </h2>
                    {c.badge !== undefined && c.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                        {c.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {c.desc}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
