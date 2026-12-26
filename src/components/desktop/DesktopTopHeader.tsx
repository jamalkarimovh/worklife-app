import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  RefreshCw,
  Search,
  Smartphone,
  Store,
  Sun,
  Truck,
  UserRound,
  Wrench,
} from 'lucide-react';
import {
  AZERBAIJAN_REGIONS,
  type Coordinates,
  type LanguageCode,
  type PortalId,
} from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { useTheme } from '../../core/theme.tsx';
import {
  loadRegisteredMarketStores,
  type JobListing,
} from '../../services/worklifeStore.ts';
import type { MainTab } from '../layout/BottomNav.tsx';
import { getDesktopInitials, isRealUploadedAvatar } from './desktopAvatar.ts';

interface DesktopTopHeaderProps {
  activePortal: PortalId;
  ownedPortals: PortalId[];
  onChangePortal: (portal: PortalId) => void;
  activeTab: MainTab;
  onNavigateTab: (tab: MainTab) => void;
  jobs: JobListing[];
  onFocusJobOnMap: (jobId: string) => void;
  onFocusCoordsOnMap?: (coords: Coordinates, zoom: number, label: string) => void;
  unreadNotificationsCount?: number;
  unreadChatCount?: number;
  pendingReservationsCount?: number;
  onRefresh?: () => void | Promise<void>;
  userDisplayName: string;
  userIdCode?: string;
  avatarUrl?: string;
  onOpenSimulator?: () => void;
  onSignOut: () => void;
}

const LANGS: LanguageCode[] = ['az', 'tr', 'ru', 'en'];

const PORTAL_ITEMS: Array<{
  id: PortalId;
  icon: typeof BriefcaseBusiness;
  labels: Record<LanguageCode, string>;
}> = [
  { id: 'employer', icon: BriefcaseBusiness, labels: { az: 'İşsahibi', tr: 'İşveren', ru: 'Заказчик', en: 'Employer' } },
  { id: 'worker', icon: Wrench, labels: { az: 'Usta', tr: 'Usta', ru: 'Мастер', en: 'Craftsman' } },
  { id: 'market', icon: Store, labels: { az: 'Market', tr: 'Market', ru: 'Маркет', en: 'Market' } },
  { id: 'delivery', icon: Truck, labels: { az: 'Kuryer', tr: 'Kurye', ru: 'Курьер', en: 'Courier' } },
  { id: 'company', icon: Building2, labels: { az: 'Şirkət', tr: 'Şirket', ru: 'Компания', en: 'Company' } },
];

export function DesktopTopHeader({
  activePortal,
  ownedPortals,
  onChangePortal,
  activeTab,
  onNavigateTab,
  jobs,
  onFocusJobOnMap,
  onFocusCoordsOnMap,
  unreadNotificationsCount = 0,
  unreadChatCount = 0,
  pendingReservationsCount = 0,
  onRefresh,
  userDisplayName,
  userIdCode,
  avatarUrl,
  onOpenSimulator,
  onSignOut,
}: DesktopTopHeaderProps) {
  const { t, locale, setLocale } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);

  const searchRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const portalRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (ev: MouseEvent) => {
      const target = ev.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (portalRef.current && !portalRef.current.contains(target)) setPortalOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    type SearchHit =
      | { kind: 'job'; id: string; label: string; sub: string }
      | { kind: 'market'; id: string; label: string; sub: string; coords: Coordinates; zoom: number }
      | { kind: 'region'; id: string; label: string; sub: string; coords: Coordinates; zoom: number }
      | { kind: 'nav'; id: MainTab; label: string; sub: string };

    const jobHits: SearchHit[] = jobs
      .filter(
        (j) =>
          j.title.toLowerCase().includes(q) ||
          String(j.jobNumber).includes(q) ||
          j.exactAddressNote.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((j) => ({
        kind: 'job',
        id: j.id,
        label: `#${j.jobNumber} · ${j.title}`,
        sub: j.exactAddressNote,
      }));

    const marketHits: SearchHit[] = loadRegisteredMarketStores()
      .filter(
        (st) =>
          st.name.toLowerCase().includes(q) ||
          st.address.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((st) => ({
        kind: 'market',
        id: st.id,
        label: st.name,
        sub: st.address,
        coords: st.coords,
        zoom: 15,
      }));

    const regionHits: SearchHit[] = AZERBAIJAN_REGIONS.filter(
      (reg) =>
        reg.nameAz.toLowerCase().includes(q) ||
        reg.nameEn.toLowerCase().includes(q) ||
        reg.nameRu.toLowerCase().includes(q) ||
        reg.nameTr.toLowerCase().includes(q)
    )
      .slice(0, 4)
      .map((reg) => ({
        kind: 'region',
        id: reg.id,
        label:
          locale === 'en'
            ? reg.nameEn
            : locale === 'ru'
              ? reg.nameRu
              : locale === 'tr'
                ? reg.nameTr
                : reg.nameAz,
        sub:
          locale === 'en'
            ? 'Azerbaijan · City / District'
            : locale === 'ru'
              ? 'Азербайджан · Город / Район'
              : 'Azərbaycan · Şəhər / Rayon',
        coords: reg.coords,
        zoom: 12,
      }));

    const navHits: SearchHit[] = (
      [
        { id: 'home', label: t('nav.home') },
        { id: 'map', label: t('nav.map') },
        { id: 'operations', label: t('nav.operations') },
        { id: 'menu', label: t('nav.menu') },
        { id: 'notifications', label: t('nav.notifications') },
        { id: 'messages', label: t('chat.openBtn') },
        { id: 'profile', label: t('nav.account') },
      ] as Array<{ id: MainTab; label: string }>
    )
      .filter((n) => n.label.toLowerCase().includes(q))
      .slice(0, 3)
      .map((n) => ({
        kind: 'nav',
        id: n.id,
        label: n.label,
        sub: locale === 'en' ? 'Section' : locale === 'ru' ? 'Раздел' : 'Bölmə',
      }));
    return [...jobHits, ...marketHits, ...regionHits, ...navHits].slice(0, 10);
  }, [jobs, locale, searchQuery, t]);

  const activePortalMeta = PORTAL_ITEMS.find((p) => p.id === activePortal) ?? PORTAL_ITEMS[0];
  const ActivePortalIcon = activePortalMeta.icon;
  const comingSoonText =
    locale === 'en'
      ? 'Available in the future'
      : locale === 'ru'
        ? 'Будет доступно в будущем'
        : locale === 'tr'
          ? 'Gelecekte mümkün olacak'
          : 'Gələcəkdə mümkün olacaq';

  const handleRefresh = async () => {
    if (!onRefresh) return;
    setSpinning(true);
    try {
      await onRefresh();
    } finally {
      window.setTimeout(() => setSpinning(false), 500);
    }
  };

  return (
    <header
      data-testid="desktop-top-header"
      className="h-14 sticky top-0 z-30 shrink-0 w-full px-4 bg-white/95 dark:bg-[#0D1523]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-3"
    >
      {/* Left: Global Search */}
      <div ref={searchRef} className="relative flex-1 max-w-md min-w-[180px]">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={searchInputRef}
          type="search"
          data-testid="desktop-global-search"
          value={searchQuery}
          onFocus={() => setSearchOpen(true)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setSearchOpen(true);
          }}
          placeholder={
            locale === 'en'
              ? 'Search job #, address or section...'
              : locale === 'ru'
                ? 'Поиск заказа №, адреса или раздела...'
                : locale === 'tr'
                  ? 'İlan #, adres veya bölüm ara...'
                  : 'Elan #, ünvan və ya bölmə axtarın...'
          }
          className="w-full h-9 pl-9 pr-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131D2E] text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-teal-500/70"
        />
        <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0D1523] text-[10px] font-mono text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
          ⌘K
        </span>

        {searchOpen && searchQuery.trim().length > 0 && (
          <div
            data-testid="desktop-global-search-results"
            className="absolute left-0 right-0 top-11 z-50 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2B] p-1.5 space-y-1 max-h-80 overflow-y-auto"
          >
            {searchResults.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
                {locale === 'en' ? 'No results found' : 'Nəticə tapılmadı'}
              </p>
            ) : (
              searchResults.map((res) => (
                <button
                  key={`${res.kind}-${res.id}`}
                  type="button"
                  data-testid={`desktop-search-hit-${res.kind}-${res.id}`}
                  onClick={() => {
                    if (res.kind === 'job') {
                      onFocusJobOnMap(res.id);
                    } else if (res.kind === 'region' || res.kind === 'market') {
                      if (onFocusCoordsOnMap) {
                        onFocusCoordsOnMap(res.coords, res.zoom, res.label);
                      } else {
                        onNavigateTab('map');
                      }
                    } else {
                      onNavigateTab(res.id);
                    }
                    setSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {res.label}
                  </p>
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                    {res.sub}
                  </p>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Right: Portal Switcher + Lang + Actions + Profile */}
      <div className="flex items-center gap-2 shrink-0">
        {pendingReservationsCount > 0 && activePortal === 'employer' && (
          <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10.5px] font-extrabold">
            {pendingReservationsCount}
          </span>
        )}

        {/* Portal Switcher */}
        <div ref={portalRef} className="relative">
          <button
            type="button"
            data-testid="desktop-portal-switcher"
            onClick={() => setPortalOpen((v) => !v)}
            className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131D2E] hover:border-teal-500/60 text-xs font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <ActivePortalIcon className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="hidden md:inline">
              {activePortalMeta.labels[locale] ?? activePortalMeta.labels.az}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {portalOpen && (
            <div
              data-testid="desktop-portal-switcher-menu"
              className="absolute right-0 top-11 z-50 w-72 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2B] p-1.5 space-y-1"
            >
              {PORTAL_ITEMS.map((item) => {
                const Icon = item.icon;
                const isCompany = item.id === 'company';
                const isOwned = !isCompany && ownedPortals.includes(item.id);
                const isCurrent = item.id === activePortal;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`desktop-portal-option-${item.id}`}
                    disabled={isCompany || !isOwned}
                    onClick={() => {
                      if (isCompany || !isOwned) return;
                      onChangePortal(item.id);
                      setPortalOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs font-bold transition-colors ${
                      isCompany || !isOwned
                        ? 'opacity-60 cursor-not-allowed text-slate-500 dark:text-slate-400'
                        : isCurrent
                          ? 'bg-[#0D9488] text-white cursor-pointer'
                          : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0 shrink-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="whitespace-nowrap">{item.labels[locale] ?? item.labels.az}</span>
                    </span>
                    {isCompany ? (
                      <span className="text-[9.5px] inline-flex items-center gap-1 text-amber-600 dark:text-amber-300 shrink-0 whitespace-nowrap">
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>{comingSoonText}</span>
                      </span>
                    ) : !isOwned ? (
                      <Lock className="w-3 h-3 shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Language Switcher */}
        <div
          data-testid="desktop-lang-switcher"
          className="hidden xl:inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131D2E] p-0.5"
        >
          {LANGS.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLocale(code)}
              className={`!min-w-0 !min-h-8 px-2 rounded-lg text-[10.5px] font-extrabold uppercase cursor-pointer transition-colors ${
                locale === code
                  ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-[#09111E]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
              }`}
            >
              {code}
            </button>
          ))}
        </div>

        {onRefresh && (
          <button
            type="button"
            data-testid="topbar-refresh-btn"
            onClick={() => void handleRefresh()}
            aria-label="Yenilə"
            title="Yenilə"
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131D2E] hover:border-teal-500/50 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${spinning ? 'animate-spin text-teal-500' : ''}`} />
          </button>
        )}

        <button
          type="button"
          data-testid="topbar-notifications-btn"
          onClick={() => onNavigateTab('notifications')}
          aria-label={t('nav.notifications')}
          title={t('nav.notifications')}
          className={`relative w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
            activeTab === 'notifications'
              ? 'border-teal-500/70 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131D2E] hover:border-teal-500/50 text-slate-700 dark:text-slate-200'
          }`}
        >
          <Bell className="w-4 h-4" />
          {unreadNotificationsCount > 0 && (
            <span
              data-testid="topbar-notifications-badge"
              className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D97706] text-white text-[9.5px] font-extrabold flex items-center justify-center"
            >
              {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          data-testid="topbar-chat-btn"
          onClick={() => onNavigateTab('messages')}
          aria-label={t('chat.openBtn')}
          title={t('chat.openBtn')}
          className={`relative w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
            activeTab === 'messages'
              ? 'border-teal-500/70 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131D2E] hover:border-teal-500/50 text-slate-700 dark:text-slate-200'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          {unreadChatCount > 0 && (
            <span
              data-testid="topbar-chat-badge"
              className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-extrabold flex items-center justify-center"
            >
              {unreadChatCount > 99 ? '99+' : unreadChatCount}
            </span>
          )}
        </button>

        <button
          type="button"
          data-testid="topbar-theme-btn"
          onClick={toggleTheme}
          aria-label={t('acc.theme')}
          title={t('acc.theme')}
          className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131D2E] hover:border-teal-500/50 text-slate-600 dark:text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Profile Capsule */}
        <div ref={profileRef} className="relative pl-1">
          <button
            type="button"
            data-testid="desktop-profile-btn"
            onClick={() => setProfileOpen((v) => !v)}
            className="h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131D2E] hover:border-teal-500/50 flex items-center gap-2 cursor-pointer transition-colors"
          >
            {isRealUploadedAvatar(avatarUrl) ? (
              <img
                src={avatarUrl}
                alt={userDisplayName}
                className="w-6.5 h-6.5 rounded-full object-cover border border-slate-300 dark:border-slate-700"
              />
            ) : (
              <span className="w-6.5 h-6.5 rounded-full bg-slate-200 dark:bg-[#1E2A3D] border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-[10.5px] font-extrabold flex items-center justify-center shrink-0">
                {getDesktopInitials(userDisplayName)}
              </span>
            )}
            <div className="hidden lg:block text-left leading-tight max-w-[140px]">
              <p className="text-[11.5px] font-extrabold text-slate-900 dark:text-white truncate">
                {userDisplayName}
              </p>
              {userIdCode && (
                <p className="text-[9.5px] font-mono text-slate-500 dark:text-slate-400">
                  ID: {userIdCode}
                </p>
              )}
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-11 z-50 w-56 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2B] p-1.5 space-y-1">
              <button
                type="button"
                onClick={() => {
                  onNavigateTab('profile');
                  setProfileOpen(false);
                }}
                className="w-full px-3 py-2 rounded-xl flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <UserRound className="w-4 h-4 text-[#0D9488]" />
                <span>{t('nav.account')}</span>
              </button>

              {onOpenSimulator && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenSimulator();
                    setProfileOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-[#D97706]" />
                  <span>4-Cihaz Simulyatoru</span>
                </button>
              )}

              <div className="border-t border-slate-200 dark:border-white/10 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onSignOut();
                  }}
                  className="w-full px-3 py-2 rounded-xl flex items-center gap-2 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{locale === 'en' ? 'Sign out' : locale === 'ru' ? 'Выйти' : locale === 'tr' ? 'Çıkış' : 'Çıxış'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
