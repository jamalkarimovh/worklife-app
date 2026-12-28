import { useMemo, useState } from 'react';
import {
  BrainCircuit,
  Building2,
  Eye,
  Globe2,
  Layers,
  Lock,
  MapPin,
  Search,
  ServerCog,
  Store,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import { AZERBAIJAN_REGIONS } from '../../core/countryConfig.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { AdminCornerHelp } from './adminCornerHelp.tsx';
import type {
  CompanyEntityRecord,
  CourierCallout,
  JobListing,
  MarketStoreItem,
  MaterialOrder,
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

type RegionStatusKey = 'employer' | 'worker' | 'market' | 'delivery' | 'company';
type DrillStatusFilter = 'all' | RegionStatusKey;
type RegionListFilter = 'all' | 'populated' | 'karabakh';

interface RegionMemberRecord {
  id: string;
  status: RegionStatusKey;
  name: string;
  idCode?: string;
  phone?: string;
  address?: string;
  online?: boolean;
  user?: PublicUserDirectoryEntry;
  market?: MarketStoreItem;
  company?: CompanyEntityRecord;
}

const STATUS_META: Array<{
  key: RegionStatusKey;
  label: string;
  pillClass: string;
  badgeClass: string;
  icon: typeof Users;
}> = [
  {
    key: 'employer',
    label: 'İşsahibi',
    pillClass: 'bg-sky-500/15 border-sky-400/40 text-sky-300 hover:bg-sky-500/25',
    badgeClass: 'bg-sky-950/70 text-sky-300',
    icon: Users,
  },
  {
    key: 'worker',
    label: 'Usta',
    pillClass: 'bg-teal-500/15 border-teal-400/40 text-teal-300 hover:bg-teal-500/25',
    badgeClass: 'bg-teal-950/70 text-teal-300',
    icon: Wrench,
  },
  {
    key: 'market',
    label: 'Market',
    pillClass: 'bg-amber-500/15 border-amber-400/40 text-amber-300 hover:bg-amber-500/25',
    badgeClass: 'bg-amber-950/70 text-amber-300',
    icon: Store,
  },
  {
    key: 'delivery',
    label: 'Kuryer',
    pillClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25',
    badgeClass: 'bg-emerald-950/70 text-emerald-300',
    icon: Truck,
  },
  {
    key: 'company',
    label: 'Şirkət',
    pillClass: 'bg-purple-500/15 border-purple-400/40 text-purple-300 hover:bg-purple-500/25',
    badgeClass: 'bg-purple-950/70 text-purple-300',
    icon: Building2,
  },
];

function matchesRegionText(
  text: string | undefined,
  regionId: string,
  regionNameAz: string
): boolean {
  const clean = (text || '').trim().toLowerCase();
  if (!clean) return regionId === 'baku';
  const baseName = regionNameAz.split('(')[0].trim().toLowerCase();
  return clean.includes(regionNameAz.toLowerCase()) || (baseName.length >= 3 && clean.includes(baseName));
}

function matchesRegionCoords(
  coords: { lat: number; lng: number } | undefined,
  regionCoords: { lat: number; lng: number }
): boolean {
  if (!coords) return false;
  return Math.hypot(coords.lat - regionCoords.lat, coords.lng - regionCoords.lng) < 0.25;
}

interface AdminNationwideAndRoadmapPanelProps {
  jobs: JobListing[];
  users: PublicUserDirectoryEntry[];
  marketStores: MarketStoreItem[];
  callouts: CourierCallout[];
  companies?: CompanyEntityRecord[];
  orders?: MaterialOrder[];
  onlineUidSet?: Set<string>;
  onInspectUser?: (user: PublicUserDirectoryEntry) => void;
  onInspectMarket?: (store: MarketStoreItem) => void;
  onInspectCompany?: (entity: CompanyEntityRecord) => void;
}

export function AdminNationwideAndRoadmapPanel({
  jobs,
  users,
  marketStores,
  callouts,
  companies = [],
  orders = [],
  onlineUidSet,
  onInspectUser,
  onInspectMarket,
  onInspectCompany,
}: AdminNationwideAndRoadmapPanelProps) {
  const [regionQuery, setRegionQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<RegionListFilter>('all');
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [drillStatus, setDrillStatus] = useState<DrillStatusFilter>('all');

  const karabakhCities = AZERBAIJAN_REGIONS.filter((r) => KARABAKH_RECOVERY_IDS.has(r.id));

  const employerCount = users.filter((u) =>
    (u.ownedPortals ?? [u.activePortal]).includes('employer')
  ).length;
  const workerCount = users.filter((u) =>
    (u.ownedPortals ?? [u.activePortal]).includes('worker')
  ).length;
  const marketUserCount = users.filter((u) =>
    (u.ownedPortals ?? [u.activePortal]).includes('market')
  ).length;
  const courierUserCount = users.filter((u) =>
    (u.ownedPortals ?? [u.activePortal]).includes('delivery')
  ).length;
  const maxPortalCount = Math.max(1, employerCount, workerCount, marketUserCount, courierUserCount);

  const portalBars = [
    { label: 'İşsahibi', count: employerCount, icon: Users, barClass: 'bg-sky-400', textClass: 'text-sky-300' },
    { label: 'Usta', count: workerCount, icon: Wrench, barClass: 'bg-teal-400', textClass: 'text-teal-300' },
    { label: 'Market', count: marketUserCount, icon: Store, barClass: 'bg-amber-400', textClass: 'text-amber-300' },
    { label: 'Kuryer', count: courierUserCount, icon: Truck, barClass: 'bg-emerald-400', textClass: 'text-emerald-300' },
  ];

  // Build synchronized 40-region index with 5 status buckets & direct entity references
  const regionDirectory = useMemo(() => {
    return AZERBAIJAN_REGIONS.map((region) => {
      const members: RegionMemberRecord[] = [];
      const counts: Record<RegionStatusKey, number> = {
        employer: 0,
        worker: 0,
        market: 0,
        delivery: 0,
        company: 0,
      };
      const seenMarketOwners = new Set<string>();

      for (const u of users) {
        const userCityMatch = matchesRegionText(
          u.cityAddress || u.marketAddress,
          region.id,
          region.nameAz
        );
        if (!userCityMatch) continue;
        const portals = u.ownedPortals ?? [u.activePortal];
        const online = onlineUidSet ? onlineUidSet.has(u.uid) : false;

        if (portals.includes('employer')) {
          counts.employer += 1;
          members.push({
            id: `u-emp-${u.uid}`,
            status: 'employer',
            name: u.displayName,
            idCode: u.userIdCode,
            phone: u.phone,
            address: u.cityAddress || region.nameAz,
            online,
            user: u,
          });
        }
        if (portals.includes('worker')) {
          counts.worker += 1;
          members.push({
            id: `u-wrk-${u.uid}`,
            status: 'worker',
            name: u.displayName,
            idCode: u.userIdCode,
            phone: u.phone,
            address: u.cityAddress || region.nameAz,
            online,
            user: u,
          });
        }
        if (portals.includes('market')) {
          counts.market += 1;
          seenMarketOwners.add(u.uid);
          members.push({
            id: `u-mkt-${u.uid}`,
            status: 'market',
            name: u.marketName || u.displayName,
            idCode: u.userIdCode,
            phone: u.phone,
            address: u.marketAddress || u.cityAddress || region.nameAz,
            online,
            user: u,
          });
        }
        if (portals.includes('delivery')) {
          counts.delivery += 1;
          members.push({
            id: `u-del-${u.uid}`,
            status: 'delivery',
            name: u.displayName,
            idCode: u.userIdCode,
            phone: u.phone,
            address: u.cityAddress || region.nameAz,
            online,
            user: u,
          });
        }
        if (u.accountType === 'company') {
          counts.company += 1;
          members.push({
            id: `u-cmp-${u.uid}`,
            status: 'company',
            name: u.displayName,
            idCode: u.userIdCode,
            phone: u.phone,
            address: u.cityAddress || region.nameAz,
            online,
            user: u,
          });
        }
      }

      for (const s of marketStores) {
        if (s.ownerUid && seenMarketOwners.has(s.ownerUid)) continue;
        const hit =
          matchesRegionText(s.address, region.id, region.nameAz) ||
          matchesRegionCoords(s.coords, region.coords);
        if (!hit) continue;
        counts.market += 1;
        members.push({
          id: `mkt-${s.id}`,
          status: 'market',
          name: s.name,
          idCode: s.maskedProxy,
          phone: s.phone,
          address: s.address || region.nameAz,
          market: s,
        });
      }

      for (const c of companies) {
        const hit = matchesRegionText(c.address, region.id, region.nameAz);
        if (!hit) continue;
        counts.company += 1;
        members.push({
          id: `cmp-${c.id}`,
          status: 'company',
          name: c.name,
          idCode: c.voen || c.id.slice(0, 8).toUpperCase(),
          phone: c.phone,
          address: c.address || region.nameAz,
          company: c,
        });
      }

      const cityJobsCount = jobs.filter(
        (j) =>
          matchesRegionText(j.exactAddressNote, region.id, region.nameAz) ||
          matchesRegionCoords(j.exactCoords, region.coords)
      ).length;

      const totalEntities =
        counts.employer + counts.worker + counts.market + counts.delivery + counts.company;

      return {
        region,
        isKarabakh: KARABAKH_RECOVERY_IDS.has(region.id),
        counts,
        totalEntities,
        cityJobsCount,
        members,
      };
    });
  }, [users, marketStores, companies, jobs, onlineUidSet]);

  const q = regionQuery.trim().toLowerCase();
  const filteredRegions = regionDirectory.filter((item) => {
    if (q && !item.region.nameAz.toLowerCase().includes(q)) return false;
    if (regionFilter === 'populated') return item.totalEntities > 0 || item.cityJobsCount > 0;
    if (regionFilter === 'karabakh') return item.isKarabakh;
    return true;
  });

  const selectedRegionEntry = selectedRegionId
    ? regionDirectory.find((r) => r.region.id === selectedRegionId) ?? null
    : null;
  const drilledMembers = selectedRegionEntry
    ? selectedRegionEntry.members.filter((m) =>
        drillStatus === 'all' ? true : m.status === drillStatus
      )
    : [];

  const handleOpenCityDrill = (regionId: string, initialStatus: DrillStatusFilter = 'all') => {
    setSelectedRegionId(regionId);
    setDrillStatus(initialStatus);
  };

  const handleInspectRecord = (rec: RegionMemberRecord) => {
    if (rec.user && onInspectUser) {
      onInspectUser(rec.user);
      return;
    }
    if (rec.market && onInspectMarket) {
      onInspectMarket(rec.market);
      return;
    }
    if (rec.company && onInspectCompany) {
      onInspectCompany(rec.company);
    }
  };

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
      {/* Active Nationwide 40-City Statistics & Branched 5-Status Directory */}
      <div
        data-testid="admin-nationwide-stats"
        className="relative p-3.5 pl-5 rounded-2xl wl-cockpit-card border-teal-500/35 space-y-3"
      >
        <AdminCornerHelp k="nationwide_40_section" className="top-1.5 left-1.5" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-teal-400 shrink-0" />
            <div>
              <p className="text-xs font-black text-white uppercase tracking-wide">
                Ümummilli Statistika — {AZERBAIJAN_REGIONS.length} Şəhər və Rayon
              </p>
              <p className="text-[10.5px] text-slate-400">
                Hər rayon üzrə 5 statusun canlı sayı və birbaşa 360° istifadəçi məlumatlarına çıxış
              </p>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-extrabold">
            Canlı Baza · {orders.length} sifariş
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
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {portalBars.map((bar) => {
            const Icon = bar.icon;
            const widthPct =
              bar.count > 0 ? Math.max(8, Math.round((bar.count / maxPortalCount) * 100)) : 4;
            return (
              <div key={bar.label} className="p-2 rounded-xl wl-cockpit-subcard space-y-1">
                <div className="flex items-center justify-between text-[10.5px] font-bold">
                  <span className={`inline-flex items-center gap-1 ${bar.textClass}`}>
                    <Icon className="w-3 h-3" />
                    <span>{bar.label}</span>
                  </span>
                  <span className="font-mono text-slate-200">{bar.count}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className={`h-full rounded-full ${bar.barClass}`} style={{ width: `${widthPct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Branched 40-Region 5-Status Live Directory */}
        <div data-testid="admin-40-regions-directory" className="space-y-2.5 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <AdminCornerHelp k="region_search" className="top-1 left-1" />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid="admin-region-search-input"
                value={regionQuery}
                onChange={(e) => setRegionQuery(e.target.value)}
                placeholder="Şəhər və ya rayon axtar..."
                className="w-full h-8 pl-10 pr-3 rounded-lg bg-[#0B1324] border border-[#293A57] focus:border-teal-400 text-[11px] text-white placeholder:text-slate-500 outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `Hamısı (${AZERBAIJAN_REGIONS.length})` },
                  {
                    id: 'populated',
                    label: `Qeydiyyatlı (${regionDirectory.filter((r) => r.totalEntities > 0 || r.cityJobsCount > 0).length})`,
                  },
                  { id: 'karabakh', label: `Qarabağ (${karabakhCities.length})` },
                ] as Array<{ id: RegionListFilter; label: string }>
              ).map((f) => (
                <div key={f.id} className="relative">
                  <AdminCornerHelp k="region_filter" className="top-0.5 left-0.5" />
                  <button
                    type="button"
                    data-testid={`admin-region-filter-${f.id}`}
                    onClick={() => setRegionFilter(f.id)}
                    className={`!min-w-0 h-7 pl-4 pr-2.5 rounded-lg border text-[10px] font-bold cursor-pointer ${
                      regionFilter === f.id
                        ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                        : 'bg-[#0B1324] border-[#293A57] text-slate-300 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* LEVEL 2: Branched City Drill-Down Panel (Users / Markets / Companies -> 360° Inspector) */}
          {selectedRegionEntry && (
            <div
              data-testid="admin-region-drilldown"
              className="rounded-xl bg-[#0B1424] border-2 border-teal-400/70 p-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                <div className="min-w-0">
                  <p className="text-xs font-black text-teal-300 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{selectedRegionEntry.region.nameAz} — Şaxəli Qeydiyyat Siyahısı</span>
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Ümumi qeyd: {selectedRegionEntry.totalEntities} · Aktiv elan: {selectedRegionEntry.cityJobsCount}
                  </p>
                </div>
                <SectionCloseButton
                  testId="admin-region-drilldown-close-btn"
                  variant="dark"
                  label="Rayon detalını bağla"
                  onClick={() => setSelectedRegionId(null)}
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  data-testid="admin-drill-status-all"
                  onClick={() => setDrillStatus('all')}
                  className={`!min-w-0 h-7 px-2.5 rounded-lg border text-[10px] font-bold cursor-pointer ${
                    drillStatus === 'all'
                      ? 'bg-white/15 border-white/50 text-white'
                      : 'bg-[#101C31] border-slate-700 text-slate-300'
                  }`}
                >
                  Hamısı ({selectedRegionEntry.totalEntities})
                </button>
                {STATUS_META.map((st) => {
                  const Icon = st.icon;
                  const count = selectedRegionEntry.counts[st.key];
                  return (
                    <button
                      key={st.key}
                      type="button"
                      data-testid={`admin-drill-status-${st.key}`}
                      onClick={() => setDrillStatus(st.key)}
                      className={`!min-w-0 h-7 px-2.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                        drillStatus === st.key
                          ? st.pillClass + ' ring-1 ring-white/40'
                          : 'bg-[#101C31] border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{st.label}: {count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5 max-h-[240px] overflow-auto wl-desktop-scroll">
                {drilledMembers.length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-2">
                    Bu rayonda seçilmiş status üzrə hələ qeydiyyat yoxdur.
                  </p>
                ) : (
                  drilledMembers.map((m) => {
                    const stMeta = STATUS_META.find((s) => s.key === m.status)!;
                    const canInspect = Boolean(
                      (m.user && onInspectUser) ||
                        (m.market && onInspectMarket) ||
                        (m.company && onInspectCompany)
                    );
                    return (
                      <div
                        key={m.id}
                        className="p-2 rounded-xl bg-[#101C31] border border-slate-700/70 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-black ${stMeta.badgeClass}`}>
                              {stMeta.label}
                            </span>
                            <span className="font-bold text-white truncate">{m.name}</span>
                            {m.idCode && (
                              <span className="font-mono text-[9.5px] text-slate-400">{m.idCode}</span>
                            )}
                            {m.user && (
                              <span
                                className={`text-[9px] font-bold ${
                                  m.online ? 'text-emerald-300' : 'text-slate-500'
                                }`}
                              >
                                {m.online ? '● Onlayn' : 'Oflayn'}
                              </span>
                            )}
                          </div>
                          <p className="text-[9.5px] text-slate-400 truncate">
                            {m.phone || 'Telefon yoxdur'} · {m.address}
                          </p>
                        </div>
                        {canInspect && (
                          <button
                            type="button"
                            data-testid={`admin-region-inspect-${m.id}`}
                            onClick={() => handleInspectRecord(m)}
                            className="!min-w-0 h-7 px-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[9.5px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            360° Məlumat
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* 40-City Scrollable Grid with 5 Clickable Status Badges Each */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 max-h-[340px] overflow-auto wl-desktop-scroll pr-1">
            {filteredRegions.map((item) => {
              const isSelected = selectedRegionId === item.region.id;
              return (
                <div
                  key={item.region.id}
                  data-testid={`admin-region-card-${item.region.id}`}
                  className={`rounded-xl border p-2.5 space-y-1.5 transition-colors ${
                    isSelected
                      ? 'bg-[#13253D] border-teal-400'
                      : 'bg-[#0E1729] border-[#22344F] hover:border-teal-500/60'
                  }`}
                >
                  <button
                    type="button"
                    data-testid={`admin-region-open-${item.region.id}`}
                    onClick={() => handleOpenCityDrill(item.region.id, 'all')}
                    className="!min-w-0 w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="text-[11.5px] font-extrabold text-white truncate flex items-center gap-1.5">
                      <span>{item.region.nameAz}</span>
                      {item.isKarabakh && (
                        <span className="px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-200 text-[8px] font-black">
                          Qarabağ
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-[10px] font-black text-teal-300 shrink-0">
                      Cəmi: {item.totalEntities}
                    </span>
                  </button>

                  <div className="flex flex-wrap gap-1">
                    {STATUS_META.map((st) => {
                      const cnt = item.counts[st.key];
                      return (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => handleOpenCityDrill(item.region.id, st.key)}
                          className={`!min-w-0 px-1.5 py-0.5 rounded border text-[8.8px] font-bold cursor-pointer transition-opacity ${
                            cnt > 0
                              ? st.pillClass
                              : 'bg-slate-900/60 border-slate-800 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {st.label}: {cnt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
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
