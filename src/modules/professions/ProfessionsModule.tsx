import { useState } from 'react';
import {
  ArrowRight,
  BriefcaseBusiness,
  Camera,
  Car,
  Cpu,
  Droplets,
  Flame,
  GraduationCap,
  Hammer,
  HardHat,
  Search,
  Shield,
  Sparkles,
  Trees,
  Truck,
  Utensils,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  AZ_PROFESSIONS_CATALOG,
  type ProfessionSectorId,
} from '../../core/azMarketCatalog.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import type { ProfessionId } from '../../services/worklifeStore.ts';

interface ProfessionsModuleProps {
  selectedProfession: ProfessionId | 'all';
  openCountsByProfession: Record<string, number>;
  onSelectProfession: (prof: ProfessionId | 'all') => void;
  onProceedToMap: () => void;
}

const PROFESSION_ICON_MAP: Record<ProfessionId, typeof Zap> = {
  electrician: Zap,
  plumber: Droplets,
  internet: Wifi,
  hvac: Flame,
  handyman: Hammer,
  cleaning: Sparkles,
  construction: HardHat,
  auto_service: Car,
  logistics_moving: Truck,
  it_digital: Cpu,
  accounting_legal: BriefcaseBusiness,
  appliance_repair: Wrench,
  security_cctv: Shield,
  horeca_catering: Utensils,
  education_tutor: GraduationCap,
  beauty_wellness: Sparkles,
  gardening_agro: Trees,
  event_media: Camera,
};

export const PROFESSIONS_LIST: Array<{
  id: ProfessionId;
  sector: ProfessionSectorId;
  titleKey: string;
  descKey: string;
  icon: typeof Zap;
  tone: string;
}> = AZ_PROFESSIONS_CATALOG.map((item) => ({
  id: item.id,
  sector: item.sector,
  titleKey: item.titleKey,
  descKey: item.descKey,
  icon: PROFESSION_ICON_MAP[item.id] ?? Wrench,
  tone: item.tone,
}));

export function ProfessionsModule({
  selectedProfession,
  openCountsByProfession,
  onSelectProfession,
  onProceedToMap,
}: ProfessionsModuleProps) {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState<ProfessionSectorId | 'all'>('all');

  const sectors: Array<{ id: ProfessionSectorId | 'all'; labelKey: string }> = [
    { id: 'all', labelKey: 'prof.sectorAll' },
    { id: 'home_tech', labelKey: 'prof.sectorHomeTech' },
    { id: 'construction_auto', labelKey: 'prof.sectorConstructionAuto' },
    { id: 'business_it', labelKey: 'prof.sectorBusinessIt' },
    { id: 'services_lifestyle', labelKey: 'prof.sectorServicesLifestyle' },
  ];

  const filteredList = PROFESSIONS_LIST.filter((item) => {
    if (sectorFilter !== 'all' && item.sector !== sectorFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      t(item.titleKey).toLowerCase().includes(q) ||
      t(item.descKey).toLowerCase().includes(q) ||
      item.id.includes(q)
    );
  });

  return (
    <div className="p-4 space-y-3">
      <div className="space-y-1">
        <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
          {t('prof.heading')} ({PROFESSIONS_LIST.length})
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {t('prof.subheading')}
        </p>
      </div>

      {/* Search & Sector Filters */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('common.search')}
            aria-label={t('common.search')}
            className="w-full min-h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {sectors.map((sec) => {
            const active = sectorFilter === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSectorFilter(sec.id)}
                className={`min-h-8 px-2.5 rounded-full text-[11px] font-bold whitespace-nowrap border cursor-pointer transition-colors ${
                  active
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                {t(sec.labelKey)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5">
        {filteredList.map((item) => {
          const Icon = item.icon;
          const isSelected = selectedProfession === item.id;
          const count = openCountsByProfession[item.id] ?? 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectProfession(item.id);
                onProceedToMap();
              }}
              className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                isSelected
                  ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-500'
                  : 'bg-white dark:bg-[#1E293B] border-slate-200/90 dark:border-slate-800 hover:border-teal-400'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${item.tone}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {t(item.titleKey)}
                    </span>
                    {count > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold">
                        {count}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {t(item.descKey)}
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
