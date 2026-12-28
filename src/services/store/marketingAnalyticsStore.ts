import { AZ_PROFESSIONS_CATALOG, type ProfessionId } from '../../core/azMarketCatalog.ts';
import { AZERBAIJAN_REGIONS, type PortalId } from '../../core/countryConfig.ts';
import { recordAuditEvent, sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { notifyStateChange } from './eventBus.ts';
import type { OperatorThemeId } from './operatorDeskStore.ts';
import type { MarketingCampaignRecord } from './staffRolesStore.ts';
import type { JobListing, MarketPromotion, MarketStoreItem, MaterialOrder } from './types.ts';

export const MARKETING_GOALS_KEY = 'worklife_marketing_goals_v1';
export const MARKETING_PREFS_KEY = 'worklife_marketing_prefs_v1';

// =========================================================================
// 1. GROWTH GOALS / OKR TRACKER
// =========================================================================

export interface MarketingGrowthGoal {
  id: string;
  title: string;
  regionNameAz: string;
  portal: PortalId;
  targetCount: number;
  currentCount: number;
  status: 'active' | 'achieved';
  createdAtIso: string;
}

export function loadMarketingGoals(): MarketingGrowthGoal[] {
  const raw = storageGet<unknown>(MARKETING_GOALS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is MarketingGrowthGoal =>
    Boolean(
      item && typeof item === 'object' && typeof (item as MarketingGrowthGoal).id === 'string'
    )
  );
}

function saveMarketingGoals(goals: MarketingGrowthGoal[]): void {
  storageSet(MARKETING_GOALS_KEY, goals.slice(0, 60));
  notifyStateChange();
}

export function createMarketingGoal(params: {
  title: string;
  regionNameAz: string;
  portal: PortalId;
  targetCount: number;
  currentCount?: number;
  actorUid: string;
}): MarketingGrowthGoal | null {
  const cleanTitle = sanitizeText(params.title, 120);
  if (!cleanTitle) return null;
  const target = Math.max(1, Math.round(params.targetCount || 10));
  const current = Math.max(0, Math.round(params.currentCount || 0));
  const goal: MarketingGrowthGoal = {
    id: `mkg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    title: cleanTitle,
    regionNameAz: sanitizeText(params.regionNameAz, 60) || 'Bakı',
    portal: params.portal,
    targetCount: target,
    currentCount: current,
    status: current >= target ? 'achieved' : 'active',
    createdAtIso: new Date().toISOString(),
  };
  saveMarketingGoals([goal, ...loadMarketingGoals()]);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'ADMIN_ACTION',
    targetId: goal.id,
    summary: `Marketinq böyümə hədəfi yaradıldı: ${goal.title} (${goal.regionNameAz})`,
  });
  return goal;
}

export function updateMarketingGoalProgress(
  id: string,
  nextCount: number,
  actorUid: string
): MarketingGrowthGoal[] {
  const safeVal = Math.max(0, Math.round(nextCount));
  const next = loadMarketingGoals().map((g) =>
    g.id === id
      ? {
          ...g,
          currentCount: safeVal,
          status: safeVal >= g.targetCount ? ('achieved' as const) : ('active' as const),
        }
      : g
  );
  saveMarketingGoals(next);
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: id,
    summary: `Marketinq hədəfi irəliləyişi yeniləndi: ${safeVal}`,
  });
  return next;
}

export function deleteMarketingGoal(id: string, actorUid: string): MarketingGrowthGoal[] {
  const next = loadMarketingGoals().filter((g) => g.id !== id);
  saveMarketingGoals(next);
  recordAuditEvent({
    actorUid,
    action: 'ADMIN_ACTION',
    targetId: id,
    summary: `Marketinq hədəfi silindi (${id})`,
  });
  return next;
}

// =========================================================================
// 2. MARKETING PANEL PREFERENCES & 4 THEMES
// =========================================================================

export interface MarketingPanelPrefs {
  themeId: OperatorThemeId;
  defaultCity: string;
  autoSync: boolean;
}

export const DEFAULT_MARKETING_PREFS: MarketingPanelPrefs = {
  themeId: 'deep-teal',
  defaultCity: 'Bakı',
  autoSync: true,
};

const VALID_MKT_THEMES = new Set<OperatorThemeId>([
  'deep-teal',
  'emerald-forest',
  'royal-violet',
  'daylight-slate',
]);

export function loadMarketingPrefs(): MarketingPanelPrefs {
  const raw = storageGet<Partial<MarketingPanelPrefs> | null>(MARKETING_PREFS_KEY, null);
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_MARKETING_PREFS };
  return {
    themeId:
      raw.themeId && VALID_MKT_THEMES.has(raw.themeId)
        ? raw.themeId
        : DEFAULT_MARKETING_PREFS.themeId,
    defaultCity:
      typeof raw.defaultCity === 'string' && raw.defaultCity.trim()
        ? sanitizeText(raw.defaultCity, 60)
        : DEFAULT_MARKETING_PREFS.defaultCity,
    autoSync: typeof raw.autoSync === 'boolean' ? raw.autoSync : true,
  };
}

export function saveMarketingPrefs(partial: Partial<MarketingPanelPrefs>): MarketingPanelPrefs {
  const cur = loadMarketingPrefs();
  const next: MarketingPanelPrefs = {
    ...cur,
    ...partial,
    themeId:
      partial.themeId && VALID_MKT_THEMES.has(partial.themeId) ? partial.themeId : cur.themeId,
    defaultCity:
      typeof partial.defaultCity === 'string'
        ? sanitizeText(partial.defaultCity, 60) || cur.defaultCity
        : cur.defaultCity,
  };
  storageSet(MARKETING_PREFS_KEY, next);
  notifyStateChange();
  return next;
}

export function resetMarketingPrefs(): MarketingPanelPrefs {
  const next = { ...DEFAULT_MARKETING_PREFS };
  storageSet(MARKETING_PREFS_KEY, next);
  notifyStateChange();
  return next;
}

// =========================================================================
// 3. REAL-DATA ANALYTICS ENGINES (FUNNEL, 40 REGIONS, PROFESSIONS, CSV)
// =========================================================================

export interface FunnelStageMetric {
  id: string;
  label: string;
  count: number;
  percentOfTop: number;
  accentHex: string;
}

export function computeConversionFunnel(params: {
  users: Array<{ uid: string }>;
  jobs: JobListing[];
  orders: MaterialOrder[];
}): FunnelStageMetric[] {
  const usersCount = params.users.length;
  const createdCount = params.jobs.length + params.orders.length;
  const approvedCount =
    params.jobs.filter((j) => j.status === 'assigned' || j.status === 'completed').length +
    params.orders.filter((o) =>
      ['employer_approved', 'dispatched', 'courier_delivered', 'delivered'].includes(o.status)
    ).length;
  const completedCount =
    params.jobs.filter((j) => j.status === 'completed').length +
    params.orders.filter((o) => o.status === 'delivered').length;

  const base = Math.max(1, usersCount, createdCount);
  const pct = (n: number) => Math.min(100, Math.round((n / base) * 100));

  return [
    { id: 'users', label: 'Qeydiyyatlı İstifadəçilər', count: usersCount, percentOfTop: pct(usersCount), accentHex: '#14B8A6' },
    { id: 'created', label: 'Elan & Material Sifarişləri', count: createdCount, percentOfTop: pct(createdCount), accentHex: '#38BDF8' },
    { id: 'approved', label: 'Təsdiqlənmiş İcra / Çatdırılma', count: approvedCount, percentOfTop: pct(approvedCount), accentHex: '#F59E0B' },
    { id: 'completed', label: 'Tamamlanan Uğurlu Əməliyyat', count: completedCount, percentOfTop: pct(completedCount), accentHex: '#10B981' },
  ];
}

export interface RegionalBalanceMetric {
  regionId: string;
  regionNameAz: string;
  demandJobs: number;
  supplyWorkers: number;
  marketCount: number;
  gapScore: number;
  status: 'shortage' | 'balanced' | 'growing';
}

export function computeRegionalDemandSupply(params: {
  users: Array<{ uid: string; cityAddress?: string; activePortal?: string; ownedPortals?: string[] }>;
  jobs: JobListing[];
  stores: MarketStoreItem[];
}): RegionalBalanceMetric[] {
  return AZERBAIJAN_REGIONS.map((region) => {
    const key = region.nameAz.toLowerCase();
    const demandJobs = params.jobs.filter((j) => {
      const addr = (j.exactAddressNote || '').toLowerCase();
      if (addr.includes(key)) return true;
      const dist = Math.hypot(j.exactCoords.lat - region.coords.lat, j.exactCoords.lng - region.coords.lng);
      return dist < 0.25;
    }).length;

    const supplyWorkers = params.users.filter((u) => {
      const portals = u.ownedPortals ?? (u.activePortal ? [u.activePortal] : []);
      if (!portals.includes('worker')) return false;
      const city = (u.cityAddress || '').toLowerCase();
      return city.includes(key) || (region.id === 'baku' && !city);
    }).length;

    const marketCount = params.stores.filter((s) => {
      const addr = (s.address || '').toLowerCase();
      if (addr.includes(key)) return true;
      const dist = Math.hypot(s.coords.lat - region.coords.lat, s.coords.lng - region.coords.lng);
      return dist < 0.25;
    }).length;

    const gapScore = demandJobs - supplyWorkers;
    const status: RegionalBalanceMetric['status'] =
      demandJobs > supplyWorkers && demandJobs > 0
        ? 'shortage'
        : supplyWorkers > 0 || marketCount > 0
          ? 'balanced'
          : 'growing';

    return {
      regionId: region.id,
      regionNameAz: region.nameAz,
      demandJobs,
      supplyWorkers,
      marketCount,
      gapScore,
      status,
    };
  });
}

export interface ProfessionDemandMetric {
  id: string;
  labelAz: string;
  jobCount: number;
  urgentCount: number;
}

const PROF_LABEL_AZ: Record<ProfessionId, string> = {
  electrician: 'Elektrik',
  plumber: 'Santexnik',
  internet: 'İnternet & Şəbəkə',
  hvac: 'Kombi & Kondisioner',
  handyman: 'Təmir / Universal Usta',
  cleaning: 'Təmizlik Xidməti',
  construction: 'Tikinti & Briqada',
  auto_service: 'Avto Servis',
  logistics_moving: 'Yükdaşıma & Köç',
  it_digital: 'IT & Rəqəmsal',
  accounting_legal: 'Mühasibat & Hüquq',
  appliance_repair: 'Məişət Texnikası',
  security_cctv: 'Kamera & Təhlükəsizlik',
  horeca_catering: 'HoReCa & İaşə',
  education_tutor: 'Təhsil & Repetitor',
  beauty_wellness: 'Gözəllik & Sağlamlıq',
  gardening_agro: 'Bağçılıq & Aqro',
  event_media: 'Tədbir & Media',
};

export function computeProfessionDemandRanking(jobs: JobListing[]): ProfessionDemandMetric[] {
  return AZ_PROFESSIONS_CATALOG.map((prof) => {
    const matched = jobs.filter((j) => j.professionId === prof.id);
    return {
      id: prof.id,
      labelAz: PROF_LABEL_AZ[prof.id] ?? prof.id.replace(/_/g, ' '),
      jobCount: matched.length,
      urgentCount: matched.filter((j) => j.urgent).length,
    };
  }).sort((a, b) => b.jobCount - a.jobCount || b.urgentCount - a.urgentCount);
}

// =========================================================================
// 4. SEASONAL CAMPAIGN PRESETS
// =========================================================================

export interface MarketingCampaignPreset {
  id: string;
  title: string;
  targetRole: string;
  city: string;
  body: string;
}

export const MARKETING_CAMPAIGN_PRESETS: MarketingCampaignPreset[] = [
  {
    id: 'preset_ac_summer',
    title: 'Yay Kondisioner Təmizliyi Kampaniyası',
    targetRole: 'employer',
    city: 'Bakı',
    body: 'İsti havalar başlamamış kondisioner baxımı və təmiri üçün təsdiqli ustaları elə indi tapın.',
  },
  {
    id: 'preset_combi_autumn',
    title: 'Payız Kombi & İstilik Yoxlanışı',
    targetRole: 'worker',
    city: 'Bakı',
    body: 'Payız mövsümündə kombi və istilik sistemləri üzrə tələbat artır. Profilinizi və iş təcrübənizi yeniləyin.',
  },
  {
    id: 'preset_market_vitrin',
    title: 'Tikinti Market Vitrin Həftəsi',
    targetRole: 'market',
    city: 'Sumqayıt',
    body: 'Mövsümi materiallarınızı vitrin reklamı ilə önə çıxarın və yaxınlıqdakı ustalardan birbaşa sifariş qəbul edin.',
  },
  {
    id: 'preset_karabakh_growth',
    title: 'Qarabağ & Şərqi Zəngəzur Usta Çağırışı',
    targetRole: 'worker',
    city: 'Şuşa',
    body: 'Şuşa, Xankəndi, Ağdam, Füzuli, Zəngilan, Laçın və Kəlbəcərdə aktiv bərpa və təmir elanları sizi gözləyir.',
  },
];

function csvEsc(val: string | number): string {
  return `"${String(val ?? '').replace(/"/g, '""')}"`;
}

export function buildMarketingAnalyticsCsv(params: {
  usersCount: number;
  jobs: JobListing[];
  orders: MaterialOrder[];
  stores: MarketStoreItem[];
  campaigns: MarketingCampaignRecord[];
  promos: MarketPromotion[];
  regionStats: RegionalBalanceMetric[];
}): string {
  const lines = [
    ['Bölmə', 'Göstərici', 'Əlavə'].map(csvEsc).join(','),
    ['Ümumi İstifadəçilər', params.usersCount, new Date().toISOString()].map(csvEsc).join(','),
    ['Aktiv & Keçmiş Elanlar', params.jobs.length, `Tamamlanmış: ${params.jobs.filter((j) => j.status === 'completed').length}`].map(csvEsc).join(','),
    ['Material Sifarişləri', params.orders.length, `Çatdırılıb: ${params.orders.filter((o) => o.status === 'delivered').length}`].map(csvEsc).join(','),
    ['Tikinti Marketləri', params.stores.length, `Aktiv reklam: ${params.promos.filter((p) => p.active).length}`].map(csvEsc).join(','),
    ['Göndərilmiş Kampaniyalar', params.campaigns.length, ''].map(csvEsc).join(','),
    ['', '', ''].map(csvEsc).join(','),
    ['Şəhər/Rayon', 'Tələb (Elan)', 'Təklif (Usta) / Market'].map(csvEsc).join(','),
    ...params.regionStats.map((r) =>
      [r.regionNameAz, r.demandJobs, `Usta: ${r.supplyWorkers}, Market: ${r.marketCount}`].map(csvEsc).join(',')
    ),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}
