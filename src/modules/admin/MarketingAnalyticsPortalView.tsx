import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Download,
  FileJson,
  FileText,
  Gift,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Sparkles,
  Store,
  Target,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { AZERBAIJAN_REGIONS, type PortalId } from '../../core/countryConfig.ts';
import { triggerManualCloudRefresh } from '../../services/cloudSync.ts';
import {
  buildMarketingAnalyticsCsv,
  computeConversionFunnel,
  computeProfessionDemandRanking,
  computeRegionalDemandSupply,
  createMarketingCampaign,
  createMarketingGoal,
  createMarketPromotion,
  deleteMarketingGoal,
  incrementStaffHandledCount,
  loadAllMarketStores,
  loadJobs,
  loadMarketingCampaigns,
  loadMarketingGoals,
  loadMarketingPrefs,
  loadMarketOrders,
  loadMarketPromotions,
  MARKETING_CAMPAIGN_PRESETS,
  resetMarketingPrefs,
  saveMarketingPrefs,
  STAFF_PERMISSION_META,
  STAFF_ROLE_TEMPLATES,
  subscribeWorkLifeState,
  toggleMarketPromotion,
  updateMarketingGoalProgress,
  upsertStaffAccount,
  type MarketingPanelPrefs,
  type OperatorThemeId,
  type StaffMemberAccount,
} from '../../services/worklifeStore.ts';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { downloadDailyAdminReportPdf } from '../../shared/utils/pdfExport.ts';
import { loadOnlinePresenceMap, loadRegisteredUserDirectory } from '../auth/AuthContext.tsx';
import { AdminInfoHelpButton } from './AdminInfoHelpButton.tsx';
import { MARKETING_HELP_CATALOG, type MarketingHelpKey } from './marketingHelpCatalog.ts';
import { STAFF_PERMISSION_HELP_META } from './staffHelpCatalog.ts';
import { StaffPermissionIcon } from './StaffRoleIcons.tsx';

type MarketingNavId =
  | 'analytics'
  | 'regions'
  | 'campaigns'
  | 'promos'
  | 'goals'
  | 'future'
  | 'profile';

const MKT_THEMES: Array<{
  id: OperatorThemeId;
  name: string;
  desc: string;
  swatches: [string, string, string];
}> = [
  {
    id: 'deep-teal',
    name: 'Dərin Dəniz',
    desc: 'Klassik tünd göy & firuzəyi iş sahəsi',
    swatches: ['#0A131C', '#101E2B', '#14B8A6'],
  },
  {
    id: 'emerald-forest',
    name: 'Zümrüd Nordik',
    desc: 'Tünd şam yaşılı & iti 8px künclər',
    swatches: ['#06130F', '#0D221B', '#10B981'],
  },
  {
    id: 'royal-violet',
    name: 'Kral Obsidyan',
    desc: 'Mürəkkəb bənövşəyi & yumşaq künclər',
    swatches: ['#120E1D', '#1C162E', '#A855F7'],
  },
  {
    id: 'daylight-slate',
    name: 'İlıq Gündüz',
    desc: 'Aydın ofis işığı & yüksək oxunarlıq',
    swatches: ['#E9EFF6', '#FFFFFF', '#0D9488'],
  },
];

function MktHelp({
  k,
  className = 'top-0.5 left-1',
}: {
  k: MarketingHelpKey;
  className?: string;
}) {
  return (
    <AdminInfoHelpButton
      content={MARKETING_HELP_CATALOG[k]}
      testId={`mkt-help-${k}`}
      size="micro"
      tone="white"
      className={`absolute z-10 ${className}`}
    />
  );
}

function formatHeaderClockAz(d: Date): string {
  const months = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'İyn', 'İyl', 'Avq', 'Sen', 'Okt', 'Noy', 'Dek'];
  return `${d.getDate()} ${months[d.getMonth()] ?? 'Dek'} ${d.getFullYear()}, ${String(
    d.getHours()
  ).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => /[\p{L}\p{N}]/u.test(p));
  if (parts.length === 0) return 'MA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

interface MarketingAnalyticsPortalViewProps {
  staffAccount: StaffMemberAccount;
  isPreviewMode?: boolean;
  onExitPreview?: () => void;
  onClose?: () => void;
  onSignOut?: () => void;
  onShowToast: (msg: string) => void;
}

export function MarketingAnalyticsPortalView({
  staffAccount,
  isPreviewMode = false,
  onExitPreview,
  onClose,
  onSignOut,
  onShowToast,
}: MarketingAnalyticsPortalViewProps) {
  const [activeNav, setActiveNav] = useState<MarketingNavId>('analytics');
  const [refreshTick, setRefreshTick] = useState(0);
  const [globalSearch, setGlobalSearch] = useState('');
  const [clockLabel, setClockLabel] = useState(() => formatHeaderClockAz(new Date()));
  const [prefs, setPrefs] = useState<MarketingPanelPrefs>(() => loadMarketingPrefs());
  const [shiftDraft, setShiftDraft] = useState(
    () => staffAccount.shiftLabel || STAFF_ROLE_TEMPLATES[staffAccount.roleId].defaultShift || '10:00–19:00'
  );

  // Campaign form state
  const [campTitle, setCampTitle] = useState('');
  const [campBody, setCampBody] = useState('');
  const [campRole, setCampRole] = useState('all');
  const [campCity, setCampCity] = useState(prefs.defaultCity || 'Bakı');

  // Market promo creation state
  const [promoStoreId, setPromoStoreId] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoBadge, setPromoBadge] = useState('Kampaniya');
  const [promoDesc, setPromoDesc] = useState('');

  // Growth goal form state
  const [goalTitle, setGoalTitle] = useState('');
  const [goalRegion, setGoalRegion] = useState('Bakı');
  const [goalPortal, setGoalPortal] = useState<PortalId>('worker');
  const [goalTarget, setGoalTarget] = useState('25');

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const bump = () => setRefreshTick((v) => v + 1);

  const updatePrefs = (partial: Partial<MarketingPanelPrefs>, toastMsg?: string) => {
    const saved = saveMarketingPrefs(partial);
    setPrefs(saved);
    if (toastMsg) onShowToast(toastMsg);
  };

  useEffect(() => {
    return subscribeWorkLifeState(() => setRefreshTick((v) => v + 1));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setClockLabel(formatHeaderClockAz(new Date())), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const map: Record<string, MarketingNavId> = {
          '1': 'analytics',
          '2': 'regions',
          '3': 'campaigns',
          '4': 'promos',
          '5': 'goals',
        };
        if (map[e.key]) {
          e.preventDefault();
          setActiveNav(map[e.key]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  void refreshTick;

  const actorUid = `staff_${staffAccount.id}`;
  const perms = staffAccount.permissions;
  const shiftLabel =
    staffAccount.shiftLabel || STAFF_ROLE_TEMPLATES[staffAccount.roleId].defaultShift || '10:00–19:00';

  const users = loadRegisteredUserDirectory();
  const presenceMap = loadOnlinePresenceMap();
  const onlineCount = users.filter((u) => presenceMap[u.uid]?.online).length;
  const jobs = loadJobs();
  const orders = loadMarketOrders();
  const stores = loadAllMarketStores();
  const promos = loadMarketPromotions();
  const campaigns = loadMarketingCampaigns();
  const goals = loadMarketingGoals();

  const funnel = computeConversionFunnel({ users, jobs, orders });
  const regionStats = computeRegionalDemandSupply({ users, jobs, stores });
  const profStats = computeProfessionDemandRanking(jobs);
  const topProfMax = Math.max(1, ...profStats.map((p) => p.jobCount));
  const shortageRegionsCount = regionStats.filter((r) => r.status === 'shortage').length;
  const activePromosCount = promos.filter((p) => p.active).length;

  const portalDist: Array<{ id: PortalId; label: string; count: number; color: string }> = [
    {
      id: 'employer',
      label: 'İşsahibi',
      count: users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('employer')).length,
      color: '#38BDF8',
    },
    {
      id: 'worker',
      label: 'Usta',
      count: users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('worker')).length,
      color: '#14B8A6',
    },
    {
      id: 'market',
      label: 'Market',
      count: users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('market')).length,
      color: '#F59E0B',
    },
    {
      id: 'delivery',
      label: 'Kuryer',
      count: users.filter((u) => (u.ownedPortals ?? [u.activePortal]).includes('delivery')).length,
      color: '#EC4899',
    },
  ];
  const portalMax = Math.max(1, ...portalDist.map((p) => p.count));

  const q = globalSearch.trim().toLowerCase();
  const filteredRegions = regionStats.filter((r) =>
    q ? r.regionNameAz.toLowerCase().includes(q) || r.status.includes(q) : true
  );
  const filteredCampaigns = campaigns.filter((c) =>
    q
      ? c.title.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.body.toLowerCase().includes(q)
      : true
  );

  const countEnabledPerms = STAFF_PERMISSION_META.filter((p) => perms[p.key]).length;

  const handleClosePortal = () => {
    if (activeNav !== 'analytics') {
      setActiveNav('analytics');
      return;
    }
    if (isPreviewMode && onExitPreview) {
      onExitPreview();
      return;
    }
    if (onClose) {
      onClose();
      return;
    }
    if (onSignOut) onSignOut();
  };

  const handleRefresh = () => {
    bump();
    void triggerManualCloudRefresh();
    onShowToast('Marketinq & Analitika göstəriciləri sinxronlaşdırıldı');
  };

  const handleExportCsv = () => {
    const csv = buildMarketingAnalyticsCsv({
      usersCount: users.length,
      jobs,
      orders,
      stores,
      campaigns,
      promos,
      regionStats,
    });
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `worklife-marketing-analitika-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Safe in jsdom
    }
    onShowToast('Marketinq CSV hesabatı yükləndi');
  };

  const handleExportJson = () => {
    try {
      const payload = {
        generatedAtIso: new Date().toISOString(),
        usersCount: users.length,
        onlineCount,
        jobsCount: jobs.length,
        ordersCount: orders.length,
        storesCount: stores.length,
        activePromosCount,
        campaignsCount: campaigns.length,
        funnel,
        regionStats,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `worklife-marketing-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Safe in jsdom
    }
    onShowToast('Marketinq JSON hesabatı yükləndi');
  };

  const handleExportPdf = () => {
    try {
      downloadDailyAdminReportPdf({
        dateLabel: new Date().toISOString().slice(0, 10),
        generatedBy: staffAccount.fullName,
        totalUsers: users.length,
        onlineUsers: onlineCount,
        employersCount: portalDist.find((p) => p.id === 'employer')?.count ?? 0,
        workersCount: portalDist.find((p) => p.id === 'worker')?.count ?? 0,
        onlineWorkersCount: users.filter(
          (u) => (u.ownedPortals ?? [u.activePortal]).includes('worker') && presenceMap[u.uid]?.online
        ).length,
        couriersCount: portalDist.find((p) => p.id === 'delivery')?.count ?? 0,
        onlineCouriersCount: users.filter(
          (u) => (u.ownedPortals ?? [u.activePortal]).includes('delivery') && presenceMap[u.uid]?.online
        ).length,
        openJobsCount: jobs.filter((j) => j.status === 'open').length,
        assignedJobsCount: jobs.filter((j) => j.status === 'assigned').length,
        completedJobsCount: jobs.filter((j) => j.status === 'completed').length,
        ordersCount: orders.length,
        receiptsCount: campaigns.length,
        missingReceiptsCount: 0,
        walletTurnoverAzn: 0,
        activeSanctionsCount: 0,
        systemErrorsCount: 0,
        auditsCount: 0,
      });
    } catch {
      // Safe in jsdom
    }
    onShowToast('PDF analitik hesabat hazırlandı');
  };

  const handleSendCampaign = () => {
    if (!campTitle.trim() || !campBody.trim()) {
      onShowToast('Kampaniya başlığı və bildiriş mətnini daxil edin');
      return;
    }
    createMarketingCampaign({
      title: campTitle.trim(),
      body: campBody.trim(),
      targetRole: campRole,
      city: campCity,
      actorUid,
    });
    incrementStaffHandledCount(staffAccount.id);
    setCampTitle('');
    setCampBody('');
    bump();
    onShowToast(`Kampaniya yayınlandı (${campCity})`);
  };

  const handleCreatePromo = () => {
    const store = stores.find((s) => s.id === promoStoreId) ?? stores[0];
    if (!store || !promoTitle.trim()) {
      onShowToast('Market və reklam başlığını daxil edin');
      return;
    }
    createMarketPromotion({
      storeId: store.id,
      storeName: store.name,
      title: promoTitle.trim(),
      badgeText: promoBadge.trim() || 'Kampaniya',
      description: promoDesc.trim() || 'WorkLife tərəfdaş market kampaniyası',
      coords: store.coords,
      address: store.address || 'Bakı, Azərbaycan',
    });
    incrementStaffHandledCount(staffAccount.id);
    setPromoTitle('');
    setPromoDesc('');
    bump();
    onShowToast(`Market reklamı əlavə edildi: ${store.name}`);
  };

  const handleCreateGoal = () => {
    const created = createMarketingGoal({
      title: goalTitle,
      regionNameAz: goalRegion,
      portal: goalPortal,
      targetCount: Number(goalTarget) || 25,
      actorUid,
    });
    if (!created) {
      onShowToast('Hədəf başlığını daxil edin');
      return;
    }
    setGoalTitle('');
    bump();
    onShowToast(`Böyümə hədəfi yaradıldı: ${created.title}`);
  };

  const navItems: Array<{
    id: MarketingNavId;
    label: string;
    icon: typeof BarChart3;
    testId: string;
    helpKey: MarketingHelpKey;
    badge?: number;
  }> = [
    {
      id: 'analytics',
      label: 'Analitika İcmalı',
      icon: BarChart3,
      testId: 'staff-tab-analytics',
      helpKey: 'mkt_nav_analytics',
    },
    {
      id: 'regions',
      label: '40 Şəhər & Tələb–Təklif',
      icon: MapPin,
      testId: 'mkt-nav-regions',
      helpKey: 'mkt_nav_regions',
      badge: shortageRegionsCount || 40,
    },
    {
      id: 'campaigns',
      label: 'Kampaniyalar & Bildiriş',
      icon: Megaphone,
      testId: 'staff-tab-campaigns',
      helpKey: 'mkt_nav_campaigns',
      badge: campaigns.length || undefined,
    },
    {
      id: 'promos',
      label: 'Market Reklam & Vitrin',
      icon: Store,
      testId: 'mkt-nav-promos',
      helpKey: 'mkt_nav_promos',
      badge: activePromosCount || undefined,
    },
    {
      id: 'goals',
      label: 'Böyümə Hədəfləri (OKR)',
      icon: Target,
      testId: 'mkt-nav-goals',
      helpKey: 'mkt_nav_goals',
      badge: goals.filter((g) => g.status === 'active').length || undefined,
    },
    {
      id: 'future',
      label: 'Gələcək Modullar',
      icon: Lock,
      testId: 'mkt-nav-future',
      helpKey: 'mkt_nav_future',
    },
  ];

  return (
    <div
      data-testid="staff-role-portal"
      data-staff-role={staffAccount.roleId}
      data-op-theme={prefs.themeId}
      className="wl-operator-panel fixed inset-0 z-40 flex flex-col md:flex-row bg-[#0A131C] text-slate-100 overflow-hidden select-none"
    >
      {/* ZONE 1: LEFT SIDEBAR */}
      <aside
        data-testid="staff-portal-tabs"
        className="w-full md:w-[235px] lg:w-[250px] shrink-0 bg-[#08111A] border-b md:border-b-0 md:border-r border-[#172C3D] flex flex-col"
      >
        <div className="h-[58px] px-3.5 border-b border-[#162939] flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#EC4899] to-[#D946EF] text-white font-black text-sm flex items-center justify-center shrink-0">
            WL
          </div>
          <div className="min-w-0 leading-tight">
            <p className="text-[14px] font-extrabold text-white tracking-tight truncate">
              WorkLife
            </p>
            <p className="text-[9px] font-extrabold tracking-[0.12em] text-[#F472B6] uppercase truncate">
              MARKETİNQ &amp; ANALİTİKA
            </p>
          </div>
        </div>

        {/* Profile Card */}
        <div className="hidden md:block px-2.5 pt-2.5 shrink-0">
          <div className="relative rounded-xl bg-[#101E2B] border border-[#1B3548] p-2.5 pl-4 flex items-center gap-2.5">
            <MktHelp k="mkt_sidebar_profile" className="top-1 left-1" />
            <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-[#164E63] to-[#BE185D] border border-[#EC4899]/60 text-white text-xs font-black flex items-center justify-center shrink-0">
              {formatInitials(staffAccount.fullName)}
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#10B981] border-2 border-[#101E2B]" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-[11.5px] font-extrabold text-white truncate">
                {staffAccount.fullName}
              </p>
              <p className="text-[9.5px] text-slate-400 font-mono truncate">
                ({staffAccount.login})
              </p>
              <span className="inline-block px-1.5 py-0.5 rounded bg-[#0A141F] border border-[#1E3A4E] text-[8.5px] font-semibold text-slate-300">
                Növbə: {shiftLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex md:flex-col overflow-x-auto md:overflow-y-auto wl-desktop-scroll px-2.5 py-2 gap-1.5 flex-1 min-w-0">
          <p className="hidden md:block px-2 pt-1 text-[9px] font-extrabold tracking-[0.12em] text-slate-500 uppercase">
            BÖYÜMƏ &amp; ANALİTİKA
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <div key={item.id} className="relative shrink-0">
                <button
                  type="button"
                  data-testid={item.testId}
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full !min-w-0 h-8 md:h-[32px] pl-4 pr-2 rounded-lg flex items-center justify-between gap-1.5 text-left transition-all cursor-pointer border whitespace-nowrap ${
                    isActive
                      ? 'border-[#14B8A6] bg-[#0E2B33] text-[#2DD4BF]'
                      : 'border-transparent hover:bg-[#101E2B] text-slate-300 hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[10.5px] font-semibold truncate">{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && (
                    <span className="px-1.5 rounded-full bg-[#152838] text-slate-300 text-[9px] font-bold tabular-nums shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
                <MktHelp k={item.helpKey} className="top-0.5 left-1" />
              </div>
            );
          })}
        </div>

        {/* Pinned Settings + Sign Out */}
        <div className="hidden md:flex flex-col gap-1 p-2.5 border-t border-[#162939] shrink-0">
          <div className="relative">
            <button
              type="button"
              data-testid="staff-tab-profile"
              onClick={() => setActiveNav('profile')}
              className={`w-full !min-w-0 h-8 pl-4 pr-2 rounded-lg flex items-center gap-2 border cursor-pointer ${
                activeNav === 'profile'
                  ? 'border-[#14B8A6] bg-[#0E2B33] text-[#2DD4BF]'
                  : 'border-transparent hover:bg-[#101E2B] text-slate-300'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="text-[11px] font-semibold">Ayarlar &amp; Profil</span>
            </button>
            <MktHelp k="mkt_nav_profile" className="top-0.5 left-1" />
          </div>
          {onSignOut && (
            <div className="relative">
              <button
                type="button"
                data-testid="staff-portal-signout-btn"
                onClick={onSignOut}
                className="w-full !min-w-0 h-8 pl-4 pr-2 rounded-lg flex items-center gap-2 hover:bg-[#2A1519] text-slate-300 hover:text-rose-300 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="text-[11px] font-semibold">Çıxış</span>
              </button>
              <MktHelp k="mkt_nav_signout" className="top-0.5 left-1" />
            </div>
          )}
        </div>
      </aside>

      {/* RIGHT WORKSPACE */}
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        {/* TOP HEADER */}
        <header className="min-h-[58px] px-4 py-2 bg-[#0B1622] border-b border-[#172C3D] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="min-w-0">
            <p className="text-[9px] text-slate-400">
              Baş səhifə / İdarə Heyəti / Marketinq &amp; Analitika
            </p>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-black tracking-wide text-white uppercase truncate">
                MARKETİNQ &amp; ANALİTİKA PANELİ
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-[#0B2E26] border border-[#10B981]/60 text-[#34D399] text-[8.5px] font-extrabold uppercase">
                CANLI · REAL BAZA
              </span>
            </div>
          </div>

          <div className="relative flex-1 min-w-[180px] max-w-[320px]">
            <MktHelp k="mkt_header_search" className="top-0.5 left-1.5" />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              data-testid="mkt-global-search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Rayon, kampaniya, reklam axtar... (Ctrl+K)"
              className="w-full h-8 pl-9 pr-3 rounded-full bg-[#08121B] border border-[#1E3A4E] focus:border-[#14B8A6] text-[11px] text-slate-100 placeholder:text-slate-500 outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="hidden xl:block text-right leading-tight pr-1">
              <p className="text-[10.5px] font-bold text-slate-200 tabular-nums">{clockLabel}</p>
              <p className="text-[9px] text-slate-400">Növbə: {shiftLabel}</p>
            </div>

            <div className="relative">
              <button
                type="button"
                data-testid="mkt-refresh-btn"
                onClick={handleRefresh}
                className="!min-w-0 h-8 pl-4 pr-2.5 rounded-lg bg-[#101E2B] hover:bg-[#172C3D] border border-[#1E3A4E] text-slate-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Yenilə
              </button>
              <MktHelp k="mkt_header_refresh" className="top-0.5 left-1" />
            </div>

            <SectionCloseButton
              testId="staff-portal-close-x-btn"
              variant="dark"
              label="Bağla"
              onClick={handleClosePortal}
            />
          </div>
        </header>

        {/* SCROLLABLE BODY */}
        <div
          data-testid="mkt-workspace-scroll-area"
          className="flex-1 min-h-0 overflow-auto wl-desktop-scroll p-3.5 space-y-3 pb-8"
        >
          {/* VIEW 1: ANALYTICS OVERVIEW */}
          {activeNav === 'analytics' && (
            <div data-testid="staff-module-analytics" className="space-y-3">
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-3.5 pl-5">
                  <MktHelp k="mkt_kpi_users" className="top-1 left-1" />
                  <p className="text-[10.5px] font-bold text-slate-400">Qeydiyyatlı İstifadəçilər</p>
                  <p className="text-2xl font-black text-[#2DD4BF] mt-1 tabular-nums">{users.length}</p>
                  <p className="text-[10px] text-slate-400">Onlayn indi: {onlineCount}</p>
                </div>

                <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-3.5 pl-5">
                  <MktHelp k="mkt_kpi_jobs" className="top-1 left-1" />
                  <p className="text-[10.5px] font-bold text-slate-400">Elan &amp; Material Zənciri</p>
                  <p className="text-2xl font-black text-[#38BDF8] mt-1 tabular-nums">
                    {jobs.length + orders.length}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Elan: {jobs.length} · Market sifarişi: {orders.length}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveNav('promos')}
                  className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] hover:border-[#14B8A6] p-3.5 pl-5 text-left cursor-pointer"
                >
                  <p className="text-[10.5px] font-bold text-slate-400">Aktiv Market Reklamları</p>
                  <p className="text-2xl font-black text-[#F59E0B] mt-1 tabular-nums">
                    {activePromosCount}
                  </p>
                  <p className="text-[10px] text-slate-400">Cəmi market: {stores.length}</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveNav('campaigns')}
                  className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] hover:border-[#14B8A6] p-3.5 pl-5 text-left cursor-pointer"
                >
                  <p className="text-[10.5px] font-bold text-slate-400">Göndərilən Kampaniyalar</p>
                  <p className="text-2xl font-black text-[#10B981] mt-1 tabular-nums">
                    {campaigns.length}
                  </p>
                  <p className="text-[10px] text-slate-400">Hədəf: 40 şəhər/rayon</p>
                </button>
              </div>

              {/* Export Bar */}
              <div className="rounded-xl bg-[#0D1A26] border border-[#1B3548] p-2.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-slate-200 inline-flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#14B8A6]" />
                  İnvestor &amp; Rəhbərlik Hesabat İxracı (Canlı Məlumat)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <div className="relative">
                    <button
                      type="button"
                      data-testid="mkt-export-pdf-btn"
                      onClick={handleExportPdf}
                      className="!min-w-0 h-8 pl-4 pr-3 rounded-lg bg-[#0E2B33] border border-[#14B8A6] text-[#2DD4BF] text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" /> PDF Hesabat
                    </button>
                    <MktHelp k="mkt_export_pdf" />
                  </div>
                  <div className="relative">
                    <button
                      type="button"
                      data-testid="mkt-export-csv-btn"
                      onClick={handleExportCsv}
                      className="!min-w-0 h-8 pl-4 pr-3 rounded-lg bg-[#10B981] text-slate-950 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> CSV (Excel)
                    </button>
                    <MktHelp k="mkt_export_csv" />
                  </div>
                  <div className="relative">
                    <button
                      type="button"
                      data-testid="mkt-export-json-btn"
                      onClick={handleExportJson}
                      className="!min-w-0 h-8 pl-4 pr-3 rounded-lg bg-[#152838] border border-[#1E3A4E] text-slate-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FileJson className="w-3.5 h-3.5" /> JSON
                    </button>
                    <MktHelp k="mkt_export_json" />
                  </div>
                </div>
              </div>

              {/* Funnel + 4-Portal Distribution */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-2.5">
                  <MktHelp k="mkt_funnel" className="top-1.5 left-1.5" />
                  <h2 className="text-xs font-extrabold text-white">Konversiya Qıfı (Funnel)</h2>
                  <div className="space-y-2.5">
                    {funnel.map((st) => (
                      <div key={st.id} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-200">{st.label}</span>
                          <span className="font-black text-white tabular-nums">
                            {st.count} ({st.percentOfTop}%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#08121B] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.max(st.count > 0 ? 6 : 0, st.percentOfTop)}%`,
                              backgroundColor: st.accentHex,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-2.5">
                  <MktHelp k="mkt_portals" className="top-1.5 left-1.5" />
                  <h2 className="text-xs font-extrabold text-white inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#14B8A6]" /> 4 Portal Paylanması
                  </h2>
                  <div className="space-y-2.5">
                    {portalDist.map((p) => (
                      <div key={p.id} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-200">{p.label}</span>
                          <span className="font-black text-white tabular-nums">{p.count}</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#08121B] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.max(p.count > 0 ? 8 : 0, Math.round((p.count / portalMax) * 100))}%`,
                              backgroundColor: p.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Professions Ranking */}
              <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-2.5">
                <MktHelp k="mkt_professions" className="top-1.5 left-1.5" />
                <h2 className="text-xs font-extrabold text-white">Peşələr Üzrə Tələbat Sıralaması</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {profStats.slice(0, 9).map((pf) => (
                    <div
                      key={pf.id}
                      className="p-2.5 rounded-xl bg-[#0D1A26] border border-[#1B3548] space-y-1"
                    >
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="font-bold text-white truncate">{pf.labelAz}</span>
                        <span className="font-black text-[#2DD4BF] tabular-nums">{pf.jobCount}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#08121B] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#14B8A6]"
                          style={{
                            width: `${Math.max(pf.jobCount > 0 ? 10 : 0, Math.round((pf.jobCount / topProfMax) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: 40 REGIONS DEMAND-SUPPLY */}
          {activeNav === 'regions' && (
            <section
              data-testid="mkt-module-regions"
              className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-3"
            >
              <MktHelp k="mkt_regions_table" className="top-1.5 left-1.5" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    40 Şəhər &amp; Rayon — Tələb / Təklif Balansı
                  </h2>
                  <p className="text-[10.5px] text-slate-400">
                    Bakı, regionlar, Naxçıvan MR və Qarabağ/Şərqi Zəngəzur bərpa şəhərləri
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#2A200E] border border-[#F59E0B]/60 text-[#FCD34D] text-[10px] font-bold">
                  Usta çatışmazlığı olan rayon: {shortageRegionsCount}
                </span>
              </div>
              <div className="overflow-auto wl-desktop-scroll max-h-[540px] rounded-xl border border-[#1B3548]">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-[#0D1A26] text-slate-400 sticky top-0">
                    <tr>
                      <th className="p-2.5">Şəhər / Rayon</th>
                      <th className="p-2.5">Tələb (Elan)</th>
                      <th className="p-2.5">Təklif (Usta)</th>
                      <th className="p-2.5">Market</th>
                      <th className="p-2.5">Status</th>
                      <th className="p-2.5 text-right">Əməliyyat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#172C3D]">
                    {filteredRegions.map((r) => (
                      <tr key={r.regionId} className="hover:bg-[#0D1A26]">
                        <td className="p-2.5 font-bold text-white">{r.regionNameAz}</td>
                        <td className="p-2.5 tabular-nums text-[#38BDF8] font-bold">{r.demandJobs}</td>
                        <td className="p-2.5 tabular-nums text-[#2DD4BF] font-bold">{r.supplyWorkers}</td>
                        <td className="p-2.5 tabular-nums text-[#F59E0B] font-bold">{r.marketCount}</td>
                        <td className="p-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                              r.status === 'shortage'
                                ? 'bg-[#2A1519] text-[#FCA5A5]'
                                : r.status === 'balanced'
                                  ? 'bg-[#0B2E26] text-[#34D399]'
                                  : 'bg-[#152838] text-slate-300'
                            }`}
                          >
                            {r.status === 'shortage'
                              ? 'Usta çatışmır'
                              : r.status === 'balanced'
                                ? 'Balanslı'
                                : 'Böyümə zonası'}
                          </span>
                        </td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            data-testid={`mkt-region-campaign-btn-${r.regionId}`}
                            onClick={() => {
                              setCampCity(r.regionNameAz);
                              setCampTitle(`${r.regionNameAz} — Yeni Usta & Xidmət Kampaniyası`);
                              setCampBody(
                                `${r.regionNameAz} ərazisində xidmət və sifariş imkanları aktivdir. İndi qoşulun.`
                              );
                              setActiveNav('campaigns');
                            }}
                            className="!min-w-0 h-7 px-2.5 rounded-lg bg-[#0E2B33] border border-[#14B8A6] text-[#2DD4BF] text-[9.5px] font-bold cursor-pointer"
                          >
                            Kampaniya Yarat
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW 3: CAMPAIGNS & PRESETS */}
          {activeNav === 'campaigns' && (
            <section
              data-testid="staff-module-campaigns"
              className="grid grid-cols-1 xl:grid-cols-2 gap-3"
            >
              <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-2.5">
                <MktHelp k="mkt_campaign_send" className="top-1.5 left-1.5" />
                <h2 className="text-sm font-extrabold text-white">Yeni Hədəfli Kampaniya</h2>

                {/* 4 Seasonal Presets */}
                <div className="relative pt-1">
                  <p className="text-[9.5px] font-bold text-slate-400 mb-1">Mövsümi hazır şablonlar:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {MARKETING_CAMPAIGN_PRESETS.map((pr) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => {
                          setCampTitle(pr.title);
                          setCampBody(pr.body);
                          setCampRole(pr.targetRole);
                          setCampCity(pr.city);
                        }}
                        className="!min-w-0 h-6 px-2 rounded-md bg-[#0E2B33] border border-[#14B8A6]/50 text-[#5EEAD4] text-[9.5px] font-semibold cursor-pointer"
                      >
                        {pr.city}: {pr.title.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  data-testid="staff-campaign-title-input"
                  value={campTitle}
                  onChange={(e) => setCampTitle(e.target.value)}
                  placeholder="Kampaniya başlığı..."
                  className="w-full h-9 px-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={campRole}
                    onChange={(e) => setCampRole(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                  >
                    <option value="all">Bütün istifadəçilər</option>
                    <option value="employer">İşsahibi</option>
                    <option value="worker">Usta</option>
                    <option value="market">Market</option>
                    <option value="delivery">Kuryer</option>
                  </select>
                  <select
                    value={campCity}
                    onChange={(e) => setCampCity(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                  >
                    {AZERBAIJAN_REGIONS.map((r) => (
                      <option key={r.id} value={r.nameAz}>
                        {r.nameAz}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  value={campBody}
                  onChange={(e) => setCampBody(e.target.value)}
                  rows={4}
                  placeholder="Bildiriş mətni..."
                  className="w-full p-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white resize-none"
                />
                <button
                  type="button"
                  data-testid="staff-campaign-send-btn"
                  onClick={handleSendCampaign}
                  className="!min-w-0 h-9 px-4 rounded-lg bg-[#10B981] hover:bg-[#059669] text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Kampaniyanı Yayınla
                </button>
              </div>

              <div className="rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 space-y-2.5">
                <h2 className="text-sm font-extrabold text-white">
                  Göndərilmiş Kampaniyalar ({filteredCampaigns.length})
                </h2>
                <div className="space-y-2 max-h-[380px] overflow-auto wl-desktop-scroll">
                  {filteredCampaigns.length === 0 ? (
                    <p className="text-xs text-slate-400">Hələ kampaniya yayınlanmayıb.</p>
                  ) : (
                    filteredCampaigns.map((c) => (
                      <div
                        key={c.id}
                        className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-white truncate">{c.title}</p>
                          <span className="px-2 py-0.5 rounded-full bg-[#0E2B33] text-[#2DD4BF] text-[9px] font-bold shrink-0">
                            {c.city}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300">{c.body}</p>
                        <p className="text-[9.5px] text-slate-500">
                          Hədəf: {c.targetRole} · {c.createdAtIso.slice(0, 10)}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          )}

          {/* VIEW 4: MARKET PROMOS & VITRIN */}
          {activeNav === 'promos' && (
            <section
              data-testid="mkt-module-promos"
              className="grid grid-cols-1 xl:grid-cols-2 gap-3"
            >
              <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-2.5">
                <MktHelp k="mkt_promo_create" className="top-1.5 left-1.5" />
                <h2 className="text-sm font-extrabold text-white">Yeni Market Vitrin Reklamı</h2>
                <select
                  value={promoStoreId || stores[0]?.id || ''}
                  onChange={(e) => setPromoStoreId(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    data-testid="mkt-promo-title-input"
                    value={promoTitle}
                    onChange={(e) => setPromoTitle(e.target.value)}
                    placeholder="Reklam başlığı..."
                    className="h-9 px-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                  />
                  <input
                    value={promoBadge}
                    onChange={(e) => setPromoBadge(e.target.value)}
                    placeholder="Nişan (məs. Endirim)"
                    className="h-9 px-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                  />
                </div>
                <textarea
                  value={promoDesc}
                  onChange={(e) => setPromoDesc(e.target.value)}
                  rows={3}
                  placeholder="Reklam təsviri..."
                  className="w-full p-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white resize-none"
                />
                <button
                  type="button"
                  data-testid="mkt-promo-create-btn"
                  onClick={handleCreatePromo}
                  className="!min-w-0 h-9 px-4 rounded-lg bg-[#F59E0B] text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Vitrinə Əlavə Et
                </button>
              </div>

              <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-2.5">
                <MktHelp k="mkt_promo_toggle" className="top-1.5 left-1.5" />
                <h2 className="text-sm font-extrabold text-white">
                  Canlı Market Reklamları ({promos.length})
                </h2>
                <div className="space-y-2 max-h-[380px] overflow-auto wl-desktop-scroll">
                  {promos.length === 0 ? (
                    <p className="text-xs text-slate-400">Hələ reklam banneri əlavə olunmayıb.</p>
                  ) : (
                    promos.map((pr) => (
                      <div
                        key={pr.id}
                        className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {pr.title} · <span className="text-[#F59E0B]">{pr.badgeText}</span>
                          </p>
                          <p className="text-[10.5px] text-slate-400 truncate">
                            {pr.storeName} · {pr.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid={`mkt-promo-toggle-${pr.id}`}
                          onClick={() => {
                            toggleMarketPromotion(pr.id);
                            bump();
                            onShowToast(pr.active ? 'Reklam fasiləyə qoyuldu' : 'Reklam aktivləşdirildi');
                          }}
                          className={`!min-w-0 h-7 px-2.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                            pr.active
                              ? 'bg-[#0B2E26] border-[#10B981] text-[#34D399]'
                              : 'bg-[#2A200E] border-[#F59E0B] text-[#FCD34D]'
                          }`}
                        >
                          {pr.active ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          {pr.active ? 'Aktiv' : 'Fasilə'}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          )}

          {/* VIEW 5: GROWTH GOALS (OKR) */}
          {activeNav === 'goals' && (
            <section
              data-testid="mkt-module-goals"
              className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-3"
            >
              <MktHelp k="mkt_goal_add" className="top-1.5 left-1.5" />
              <h2 className="text-sm font-extrabold text-white">Böyümə Hədəfləri (OKR)</h2>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                <input
                  data-testid="mkt-goal-title-input"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="Məs. Gəncədə 30 yeni usta"
                  className="md:col-span-2 h-9 px-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                />
                <select
                  value={goalRegion}
                  onChange={(e) => setGoalRegion(e.target.value)}
                  className="h-9 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                >
                  {AZERBAIJAN_REGIONS.map((r) => (
                    <option key={r.id} value={r.nameAz}>
                      {r.nameAz}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1.5">
                  <select
                    value={goalPortal}
                    onChange={(e) => setGoalPortal(e.target.value as PortalId)}
                    className="flex-1 h-9 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                  >
                    <option value="worker">Usta</option>
                    <option value="employer">İşsahibi</option>
                    <option value="market">Market</option>
                    <option value="delivery">Kuryer</option>
                  </select>
                  <input
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    className="w-16 h-9 px-2 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                  />
                </div>
                <button
                  type="button"
                  data-testid="mkt-goal-add-btn"
                  onClick={handleCreateGoal}
                  className="!min-w-0 h-9 px-3 rounded-lg bg-[#10B981] text-slate-950 text-xs font-black cursor-pointer"
                >
                  Hədəf Əlavə Et
                </button>
              </div>

              <div className="space-y-2 max-h-[420px] overflow-auto wl-desktop-scroll">
                {goals.length === 0 ? (
                  <p className="text-xs text-slate-400">Hələ böyümə hədəfi əlavə edilməyib.</p>
                ) : (
                  goals.map((g) => {
                    const pct = Math.min(100, Math.round((g.currentCount / Math.max(1, g.targetCount)) * 100));
                    return (
                      <div
                        key={g.id}
                        className="p-3 rounded-xl bg-[#0D1A26] border border-[#1B3548] space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-white">{g.title}</p>
                            <p className="text-[10px] text-slate-400">
                              {g.regionNameAz} · {g.portal} · {g.currentCount}/{g.targetCount} ({pct}%)
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              data-testid={`mkt-goal-inc-${g.id}`}
                              onClick={() => {
                                updateMarketingGoalProgress(g.id, g.currentCount + 5, actorUid);
                                bump();
                              }}
                              className="!min-w-0 h-7 px-2.5 rounded-lg bg-[#0E2B33] border border-[#14B8A6] text-[#2DD4BF] text-[10px] font-bold cursor-pointer"
                            >
                              +5 İrəliləyiş
                            </button>
                            <button
                              type="button"
                              data-testid={`mkt-goal-del-${g.id}`}
                              onClick={() => {
                                deleteMarketingGoal(g.id, actorUid);
                                bump();
                              }}
                              aria-label="Hədəfi sil"
                              className="!min-w-0 w-7 h-7 rounded-lg bg-[#2A1519] text-[#FCA5A5] inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#08121B] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${g.status === 'achieved' ? 'bg-[#10B981]' : 'bg-[#14B8A6]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* VIEW 6: FUTURE LOCKED MODULES */}
          {activeNav === 'future' && (
            <section
              data-testid="mkt-future-locked-section"
              className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-3"
            >
              <MktHelp k="mkt_future_locked" className="top-1.5 left-1.5" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#F59E0B]" /> Gələcək Mərhələ Modulları (Pilot sonrası)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[#2A200E] border border-[#F59E0B]/60 text-[#FCD34D] text-[10px] font-black">
                  Gələcəkdə aktiv ediləcək
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    icon: Gift,
                    title: '“Dostunu dəvət et” Referral Bonus',
                    desc: 'Usta və işsahibi dəvət linkləri, bonus balansı və kampaniya dönüşüm izləməsi.',
                    color: '#10B981',
                  },
                  {
                    icon: Sparkles,
                    title: 'AI Tələb Proqnozlaşdırması',
                    desc: '40 şəhər/rayonda mövsümi usta və material tələbatını süni intellektlə öncədən proqnozlaşdırma.',
                    color: '#A855F7',
                  },
                  {
                    icon: Wallet,
                    title: 'Market Abunəlik & Reklam Büdcəsi',
                    desc: 'AniPay / m10 inteqrasiyası ilə ödənişli vitrin reklam paketləri və klik/sifariş ROI hesabatı.',
                    color: '#F59E0B',
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.title}
                      className="p-4 rounded-xl bg-[#0D1A26] border border-dashed border-[#1E3A4E] space-y-2 opacity-90"
                    >
                      <Icon className="w-5 h-5" style={{ color: card.color }} />
                      <p className="text-xs font-extrabold text-white">{card.title}</p>
                      <p className="text-[11px] text-slate-400">{card.desc}</p>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#152838] text-[#FCD34D] text-[9.5px] font-black">
                        <Lock className="w-3 h-3" /> Gələcəkdə aktiv ediləcək
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* VIEW 7: SETTINGS, 4 THEMES & 20 RBAC PERMISSIONS */}
          {activeNav === 'profile' && (
            <section
              data-testid="staff-module-profile"
              className="space-y-3"
            >
              <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-3">
                <MktHelp k="mkt_settings_themes" className="top-1.5 left-1.5" />
                <h2 className="text-sm font-extrabold text-white">
                  Görünüş &amp; 4 Fərqli Dizayn Teması
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                  {MKT_THEMES.map((t) => {
                    const active = prefs.themeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        data-testid={`mkt-theme-${t.id}`}
                        onClick={() => updatePrefs({ themeId: t.id }, `Tema dəyişdirildi: ${t.name}`)}
                        className={`!min-w-0 p-3 rounded-xl border text-left space-y-1.5 cursor-pointer ${
                          active
                            ? 'bg-[#0E2B33] border-[#14B8A6]'
                            : 'bg-[#0D1A26] border-[#1B3548] hover:border-[#2DD4BF]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            {t.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="w-4 h-4 rounded border border-white/20"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          {active && (
                            <span className="px-1.5 py-0.5 rounded bg-[#10B981] text-slate-950 text-[8.5px] font-black">
                              Aktiv
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-extrabold text-white">{t.name}</p>
                        <p className="text-[10px] text-slate-400">{t.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-2.5">
                  <MktHelp k="mkt_settings_shift" className="top-1.5 left-1.5" />
                  <h3 className="text-xs font-extrabold text-white">Profil &amp; Növbə Tənzimləmələri</h3>
                  <div className="text-[11px] text-slate-300 space-y-1">
                    <p>
                      Ad: <strong className="text-white">{staffAccount.fullName}</strong> · Login:{' '}
                      <span className="font-mono text-[#2DD4BF]">{staffAccount.login}</span>
                    </p>
                  </div>
                  <input
                    data-testid="mkt-settings-shift-input"
                    value={shiftDraft}
                    onChange={(e) => setShiftDraft(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#08121B] border border-[#1E3A4E] text-xs text-white"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-testid="mkt-settings-save-shift-btn"
                      onClick={() => {
                        upsertStaffAccount(
                          { ...staffAccount, password: '', shiftLabel: shiftDraft },
                          actorUid
                        );
                        bump();
                        onShowToast('Növbə saatı yadda saxlanıldı');
                      }}
                      className="!min-w-0 h-8 px-3 rounded-lg bg-[#10B981] text-slate-950 text-[11px] font-black cursor-pointer"
                    >
                      Yadda Saxla
                    </button>
                    <button
                      type="button"
                      data-testid="mkt-settings-reset-btn"
                      onClick={() => {
                        setPrefs(resetMarketingPrefs());
                        onShowToast('Ayarlar sıfırlandı');
                      }}
                      className="!min-w-0 h-8 px-3 rounded-lg bg-[#2A200E] border border-[#F59E0B] text-[#FCD34D] text-[11px] font-bold cursor-pointer"
                    >
                      Ayarları Sıfırla
                    </button>
                  </div>
                </div>

                <div className="relative rounded-2xl bg-[#101E2B] border border-[#1B3548] p-4 pl-5 space-y-2.5">
                  <MktHelp k="mkt_settings_permissions" className="top-1.5 left-1.5" />
                  <h3 className="text-xs font-extrabold text-white">
                    Vəzifə Səlahiyyətlərim ({countEnabledPerms}/20)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[240px] overflow-auto wl-desktop-scroll">
                    {STAFF_PERMISSION_META.map((p) => {
                      const on = Boolean(staffAccount.permissions[p.key]);
                      return (
                        <div
                          key={p.key}
                          className={`relative p-2 rounded-lg border text-[10px] flex items-center justify-between gap-2 ${
                            on
                              ? 'bg-[#0B2E26] border-[#10B981]/60 text-[#34D399]'
                              : 'bg-[#08121B] border-[#1E3A4E] text-slate-400'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 min-w-0">
                            <StaffPermissionIcon permKey={p.key} className="w-3 h-3 shrink-0" />
                            <span className="truncate">{p.label}</span>
                          </span>
                          <AdminInfoHelpButton
                            content={STAFF_PERMISSION_HELP_META[p.key]}
                            size="micro"
                            tone="white"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
