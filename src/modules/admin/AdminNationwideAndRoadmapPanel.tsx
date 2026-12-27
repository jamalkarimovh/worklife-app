import {
  BrainCircuit,
  Building2,
  Globe2,
  Layers,
  Lock,
  MapPin,
  ServerCog,
  Store,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import { AZERBAIJAN_REGIONS } from '../../core/countryConfig.ts';
import type {
  CourierCallout,
  JobListing,
  MarketStoreItem,
} from '../../services/worklifeStore.ts';
import type { PublicUserDirectoryEntry } from '../auth/AuthContext.tsx';

const KARABAKH_RECOVERY_IDS = new Set([
  'shusha',
  'khankandi',
  'aghdam',
  'fuzuli',
  'zangilan',
  'lachin',
  'kalbajar',
]);

interface AdminNationwideAndRoadmapPanelProps {
  jobs: JobListing[];
  users: PublicUserDirectoryEntry[];
  marketStores: MarketStoreItem[];
  callouts: CourierCallout[];
}

export function AdminNationwideAndRoadmapPanel({
  jobs,
  users,
  marketStores,
  callouts,
}: AdminNationwideAndRoadmapPanelProps) {
  const karabakhCities = AZERBAIJAN_REGIONS.filter((r) => KARABAKH_RECOVERY_IDS.has(r.id));

  const employerCount = users.filter((u) => u.activePortal === 'employer').length;
  const workerCount = users.filter((u) => u.activePortal === 'worker').length;
  const marketUserCount = users.filter((u) => u.activePortal === 'market').length;
  const courierUserCount = users.filter((u) => u.activePortal === 'delivery').length;
  const maxPortalCount = Math.max(1, employerCount, workerCount, marketUserCount, courierUserCount);

  const portalBars = [
    {
      label: 'İşsahibi',
      count: employerCount,
      icon: Users,
      barClass: 'bg-sky-400',
      textClass: 'text-sky-300',
    },
    {
      label: 'Usta',
      count: workerCount,
      icon: Wrench,
      barClass: 'bg-teal-400',
      textClass: 'text-teal-300',
    },
    {
      label: 'Market',
      count: marketUserCount,
      icon: Store,
      barClass: 'bg-amber-400',
      textClass: 'text-amber-300',
    },
    {
      label: 'Kuryer',
      count: courierUserCount,
      icon: Truck,
      barClass: 'bg-emerald-400',
      textClass: 'text-emerald-300',
    },
  ];

  const roadmapItems = [
    {
      testId: 'admin-locked-ai-forecast',
      title: 'Süni İntellekt (AI) Tələb Proqnozlaşdırması',
      desc: 'Şəhər və peşə üzrə mövsümi iş tələbinin ML/AI proqnozu və resurs planlaması.',
      icon: BrainCircuit,
    },
    {
      testId: 'admin-locked-infra-pentest',
      title: 'Yerli Server, CDN, DB Klasteri, Ayrıca OSRM & Pentest',
      desc: 'Müstəqil Azərbaycan data-mərkəzi, PostgreSQL klasteri, ayrıca OSRM mühərriki və sızma testləri.',
      icon: ServerCog,
    },
    {
      testId: 'admin-locked-saas-whitelabel',
      title: 'SaaS / White-Label Regional İxrac (2028+)',
      desc: 'Türkiyə, Gürcüstan və Orta Asiya bazarları üçün çoxölkəli brend/lisenziya modeli.',
      icon: Globe2,
    },
    {
      testId: 'admin-locked-microservices',
      title: 'Mikro-Servis Klaster Arxitekturası',
      desc: 'Hazırda modul Express monolitidir; yüksək yük üçün müstəqil konteyner servislərinə keçid.',
      icon: Layers,
    },
  ];

  return (
    <div className="space-y-3 pt-1">
      {/* Active Nationwide 40-City Statistics */}
      <div
        data-testid="admin-nationwide-stats"
        className="p-3.5 rounded-2xl wl-cockpit-card border-teal-500/35 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-teal-400 shrink-0" />
            <div>
              <p className="text-xs font-black text-white uppercase tracking-wide">
                Ümummilli Statistika — {AZERBAIJAN_REGIONS.length} Şəhər və Rayon
              </p>
              <p className="text-[10.5px] text-slate-400">
                Bakı, Sumqayıt, Xırdalan, Naxçıvan MR, regionlar və Qarabağ / Şərqi Zəngəzur bərpa şəhərləri
              </p>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-extrabold">
            Canlı Baza
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="p-2.5 rounded-xl wl-cockpit-subcard">
            <p className="text-[10px] font-bold text-slate-400">Əhatə Olunan Şəhər</p>
            <p className="font-display text-lg font-extrabold text-teal-300">
              {AZERBAIJAN_REGIONS.length}
            </p>
          </div>
          <div className="p-2.5 rounded-xl wl-cockpit-subcard">
            <p className="text-[10px] font-bold text-slate-400">Aktiv Elanlar</p>
            <p className="font-display text-lg font-extrabold text-sky-300">{jobs.length}</p>
          </div>
          <div className="p-2.5 rounded-xl wl-cockpit-subcard">
            <p className="text-[10px] font-bold text-slate-400">Market Vitrinləri</p>
            <p className="font-display text-lg font-extrabold text-amber-300">
              {marketStores.length}
            </p>
          </div>
          <div className="p-2.5 rounded-xl wl-cockpit-subcard">
            <p className="text-[10px] font-bold text-slate-400">Kuryer Çağırışları</p>
            <p className="font-display text-lg font-extrabold text-emerald-300">
              {callouts.length}
            </p>
          </div>
        </div>

        {/* Portal distribution bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {portalBars.map((bar) => {
            const Icon = bar.icon;
            const widthPct = bar.count > 0 ? Math.max(8, Math.round((bar.count / maxPortalCount) * 100)) : 4;
            return (
              <div key={bar.label} className="p-2.5 rounded-xl wl-cockpit-subcard space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className={`inline-flex items-center gap-1.5 ${bar.textClass}`}>
                    <Icon className="w-3.5 h-3.5" />
                    <span>{bar.label}</span>
                  </span>
                  <span className="font-mono text-slate-200">{bar.count}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${bar.barClass}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* 7 Karabakh & East Zangazur recovery cities highlight */}
        <div className="p-2.5 rounded-xl bg-teal-950/35 border border-teal-500/30 space-y-1.5">
          <p className="text-[10.5px] font-extrabold text-teal-300 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            <span>
              Qarabağ və Şərqi Zəngəzur ({karabakhCities.length} bərpa şəhəri xəritədə aktivdir)
            </span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {karabakhCities.map((city) => (
              <span
                key={city.id}
                className="px-2 py-0.5 rounded-md bg-teal-500/15 border border-teal-400/30 text-[10px] font-bold text-teal-100"
              >
                {city.nameAz}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Locked Future Enterprise & Infrastructure Roadmap */}
      <div
        data-testid="admin-future-roadmap-locked"
        className="p-3.5 rounded-2xl wl-cockpit-card border-amber-500/35 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-black text-amber-300 uppercase tracking-wide flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Gələcək Mərhələ Modulları (Kilidli)</span>
          </p>
          <span className="text-[10px] font-bold text-amber-200/80">
            Gələcəkdə aktiv ediləcək
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {roadmapItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.testId}
                type="button"
                disabled
                aria-disabled="true"
                data-locked="true"
                data-testid={item.testId}
                className="p-3 rounded-xl wl-cockpit-subcard border border-amber-500/30 opacity-80 cursor-not-allowed flex items-start justify-between gap-2.5 text-left"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[11.5px] font-extrabold text-slate-100 leading-snug">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-slate-400 leading-snug">{item.desc}</p>
                    <span className="inline-flex items-center gap-1 pt-0.5 text-[9.5px] font-bold text-amber-300">
                      <Lock className="w-2.5 h-2.5 shrink-0" />
                      <span>Gələcəkdə aktiv ediləcək</span>
                    </span>
                  </div>
                </div>
                <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
