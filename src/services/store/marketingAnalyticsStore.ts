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

export type MarketingPeriodId = 'all' | 'today' | '7d' | '30d';

export function isWithinMarketingPeriod(
  iso: string | undefined,
  period: MarketingPeriodId
): boolean {
  if (period === 'all') return true;
  if (!iso) return false;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return false;
  const now = new Date();
  if (period === 'today') {
    const d = new Date(ts);
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  }
  const days = period === '7d' ? 7 : 30;
  return now.getTime() - ts <= days * 24 * 60 * 60 * 1000;
}

export interface MarketingPanelPrefs {
  themeId: OperatorThemeId;
  defaultCity: string;
  autoSync: boolean;
  density: 'comfortable' | 'compact';
  campaignAlerts: boolean;
  weeklyReportReminder: boolean;
}

export const DEFAULT_MARKETING_PREFS: MarketingPanelPrefs = {
  themeId: 'deep-teal',
  defaultCity: 'Bakı',
  autoSync: true,
  density: 'comfortable',
  campaignAlerts: true,
  weeklyReportReminder: true,
};

const VALID_MKT_THEMES = new Set<OperatorThemeId>([
  'deep-teal',
  'emerald-forest',
  'royal-violet',
  'daylight-slate',
  'titanium-3d',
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
    density: raw.density === 'compact' ? 'compact' : 'comfortable',
    campaignAlerts: typeof raw.campaignAlerts === 'boolean' ? raw.campaignAlerts : true,
    weeklyReportReminder:
      typeof raw.weeklyReportReminder === 'boolean' ? raw.weeklyReportReminder : true,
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
    density:
      partial.density === 'compact' || partial.density === 'comfortable'
        ? partial.density
        : cur.density,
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
// 3. REAL-DATA ANALYTICS ENGINES (FUNNEL, 40 REGIONS, PROFESSIONS, CHURN, ROI, CSV)
// =========================================================================

const KARABAKH_REGION_IDS = new Set([
  'shusha',
  'khankandi',
  'aghdam',
  'fuzuli',
  'zangilan',
  'lachin',
  'kalbajar',
]);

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
  courierCount: number;
  marketCount: number;
  gapScore: number;
  isKarabakh: boolean;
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

    const courierCount = params.users.filter((u) => {
      const portals = u.ownedPortals ?? (u.activePortal ? [u.activePortal] : []);
      if (!portals.includes('delivery')) return false;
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
        : supplyWorkers > 0 || marketCount > 0 || courierCount > 0
          ? 'balanced'
          : 'growing';

    return {
      regionId: region.id,
      regionNameAz: region.nameAz,
      demandJobs,
      supplyWorkers,
      courierCount,
      marketCount,
      gapScore,
      isKarabakh: KARABAKH_REGION_IDS.has(region.id),
      status,
    };
  });
}

export interface ChurnDropoffSummary {
  openUnassignedJobs: number;
  cancelledJobs: number;
  rejectedOrders: number;
  totalEvents: number;
  dropoffRatePct: number;
}

export function computeChurnAndDropoffMetrics(params: {
  jobs: JobListing[];
  orders: MaterialOrder[];
}): ChurnDropoffSummary {
  const openUnassignedJobs = params.jobs.filter(
    (j) => j.status === 'open' && !j.selectedWorkerId
  ).length;
  const cancelledJobs = params.jobs.filter((j) => j.status === 'cancelled').length;
  const rejectedOrders = params.orders.filter((o) => o.status === 'rejected').length;
  const totalEvents = params.jobs.length + params.orders.length;
  const dropoffCount = cancelledJobs + rejectedOrders;
  const dropoffRatePct =
    totalEvents > 0 ? Math.min(100, Math.round((dropoffCount / totalEvents) * 100)) : 0;

  return {
    openUnassignedJobs,
    cancelledJobs,
    rejectedOrders,
    totalEvents,
    dropoffRatePct,
  };
}

export interface RatingFeedbackSummary {
  totalReviews: number;
  avgRating: number;
  fiveStarSharePct: number;
  suggestionsCount: number;
}

export function computeRatingAndFeedbackSummary(params: {
  reviews: Array<{ stars: number }>;
  suggestions: Array<{ id: string }>;
}): RatingFeedbackSummary {
  const totalReviews = params.reviews.length;
  const avgRating =
    totalReviews > 0
      ? Number(
          (params.reviews.reduce((sum, r) => sum + (Number(r.stars) || 0), 0) / totalReviews).toFixed(1)
        )
      : 0;
  const fiveStarCount = params.reviews.filter((r) => Number(r.stars) >= 5).length;
  const fiveStarSharePct =
    totalReviews > 0 ? Math.round((fiveStarCount / totalReviews) * 100) : 0;
  return {
    totalReviews,
    avgRating,
    fiveStarSharePct,
    suggestionsCount: params.suggestions.length,
  };
}

export interface StoreMarketingPerf {
  storeId: string;
  storeName: string;
  activePromos: number;
  totalPromos: number;
  totalOrders: number;
  deliveredOrders: number;
  rejectedOrders: number;
  completionPct: number;
}

export function computeStoreMarketingPerformance(params: {
  stores: MarketStoreItem[];
  promos: MarketPromotion[];
  orders: MaterialOrder[];
}): StoreMarketingPerf[] {
  return params.stores
    .map((store) => {
      const storePromos = params.promos.filter((p) => p.storeId === store.id);
      const storeOrders = params.orders.filter((o) => o.storeId === store.id);
      const deliveredOrders = storeOrders.filter((o) => o.status === 'delivered').length;
      const rejectedOrders = storeOrders.filter((o) => o.status === 'rejected').length;
      const completionPct =
        storeOrders.length > 0 ? Math.round((deliveredOrders / storeOrders.length) * 100) : 0;
      return {
        storeId: store.id,
        storeName: store.name,
        activePromos: storePromos.filter((p) => p.active).length,
        totalPromos: storePromos.length,
        totalOrders: storeOrders.length,
        deliveredOrders,
        rejectedOrders,
        completionPct,
      };
    })
    .sort(
      (a, b) =>
        b.activePromos - a.activePromos ||
        b.totalOrders - a.totalOrders ||
        a.storeName.localeCompare(b.storeName)
    );
}

export function computeLiveGoalCount(
  goal: MarketingGrowthGoal,
  params: {
    users: Array<{ uid: string; cityAddress?: string; activePortal?: string; ownedPortals?: string[] }>;
    stores: MarketStoreItem[];
  }
): number {
  const key = goal.regionNameAz.trim().toLowerCase();
  const region = AZERBAIJAN_REGIONS.find((r) => r.nameAz.toLowerCase() === key);
  if (goal.portal === 'market') {
    const storeCount = params.stores.filter((s) => {
      const addr = (s.address || '').toLowerCase();
      if (addr.includes(key)) return true;
      if (region) {
        return Math.hypot(s.coords.lat - region.coords.lat, s.coords.lng - region.coords.lng) < 0.25;
      }
      return false;
    }).length;
    return storeCount;
  }
  return params.users.filter((u) => {
    const portals = u.ownedPortals ?? (u.activePortal ? [u.activePortal] : []);
    if (!portals.includes(goal.portal)) return false;
    const city = (u.cityAddress || '').toLowerCase();
    return city.includes(key) || (region?.id === 'baku' && !city);
  }).length;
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
  periodLabel?: string;
  churn?: ChurnDropoffSummary;
  feedback?: RatingFeedbackSummary;
}): string {
  const lines = [
    ['Bölmə', 'Göstərici', 'Əlavə'].map(csvEsc).join(','),
    ...(params.periodLabel
      ? [['Seçilmiş Dövr', params.periodLabel, new Date().toISOString()].map(csvEsc).join(',')]
      : []),
    ['Ümumi İstifadəçilər', params.usersCount, new Date().toISOString()].map(csvEsc).join(','),
    ['Aktiv & Keçmiş Elanlar', params.jobs.length, `Tamamlanmış: ${params.jobs.filter((j) => j.status === 'completed').length}`].map(csvEsc).join(','),
    ['Material Sifarişləri', params.orders.length, `Çatdırılıb: ${params.orders.filter((o) => o.status === 'delivered').length}`].map(csvEsc).join(','),
    ['Tikinti Marketləri', params.stores.length, `Aktiv reklam: ${params.promos.filter((p) => p.active).length}`].map(csvEsc).join(','),
    ['Göndərilmiş Kampaniyalar', params.campaigns.length, ''].map(csvEsc).join(','),
    ...(params.churn
      ? [
          ['Ustasız Açıq Elanlar', params.churn.openUnassignedJobs, `Ləğv edilən elan: ${params.churn.cancelledJobs}`].map(csvEsc).join(','),
          ['İmtina Market Sifarişləri', params.churn.rejectedOrders, `İtki faizi: ${params.churn.dropoffRatePct}%`].map(csvEsc).join(','),
        ]
      : []),
    ...(params.feedback
      ? [
          ['Orta Müştəri Reytinqi', params.feedback.avgRating, `5★ payı: ${params.feedback.fiveStarSharePct}%, Rəy: ${params.feedback.totalReviews}`].map(csvEsc).join(','),
          ['İstifadəçi Təklifləri', params.feedback.suggestionsCount, ''].map(csvEsc).join(','),
        ]
      : []),
    ['', '', ''].map(csvEsc).join(','),
    ['Şəhər/Rayon', 'Tələb (Elan)', 'Təklif (Usta) / Kuryer / Market'].map(csvEsc).join(','),
    ...params.regionStats.map((r) =>
      [r.regionNameAz, r.demandJobs, `Usta: ${r.supplyWorkers}, Kuryer: ${r.courierCount ?? 0}, Market: ${r.marketCount}`].map(csvEsc).join(',')
    ),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}
