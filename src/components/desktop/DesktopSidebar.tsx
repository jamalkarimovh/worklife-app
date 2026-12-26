import { useEffect, useState } from 'react';
import {
  Bell,
  ClipboardList,
  Home,
  LayoutGrid,
  LogOut,
  MapPin,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { subscribeUniversalLayout } from '../../modules/admin/universalLayoutStore.ts';
import { loadAdminConfig, subscribeWorkLifeState } from '../../services/worklifeStore.ts';
import type { MainTab } from '../layout/BottomNav.tsx';
import { WorkLifeLogo69 } from '../ui/WorkLifeLogo69.tsx';
import { getDesktopInitials, isRealUploadedAvatar } from './desktopAvatar.ts';

interface DesktopSidebarProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  activePortal: PortalId;
  collapsed: boolean;
  onToggleCollapse: () => void;
  menuBadgeCount?: number;
  operationsBadgeCount?: number;
  unreadNotificationsCount?: number;
  unreadChatCount?: number;
  isManagementAccount: boolean;
  onOpenAdminPanel?: () => void;
  onSignOut: () => void;
  userDisplayName: string;
  userIdCode?: string;
  avatarUrl?: string;
}

const PORTAL_BADGE_MAP: Record<PortalId, { az: string; tr: string; ru: string; en: string; cls: string }> = {
  employer: {
    az: 'İşsahibi',
    tr: 'İşveren',
    ru: 'Заказчик',
    en: 'Employer',
    cls: 'bg-teal-500/15 text-teal-700 border-teal-500/35 dark:bg-teal-500/20 dark:text-teal-200 dark:border-teal-400/40',
  },
  worker: {
    az: 'Usta',
    tr: 'Usta',
    ru: 'Мастер',
    en: 'Craftsman',
    cls: 'bg-[#0D9488]/15 text-teal-700 border-teal-500/35 dark:bg-[#0D9488]/25 dark:text-teal-200 dark:border-teal-400/40',
  },
  market: {
    az: 'Market',
    tr: 'Market',
    ru: 'Маркет',
    en: 'Market',
    cls: 'bg-[#D97706]/15 text-amber-700 border-amber-500/35 dark:bg-[#D97706]/25 dark:text-amber-200 dark:border-amber-400/40',
  },
  delivery: {
    az: 'Kuryer',
    tr: 'Kurye',
    ru: 'Курьер',
    en: 'Courier',
    cls: 'bg-sky-500/15 text-sky-700 border-sky-500/35 dark:bg-cyan-500/20 dark:text-cyan-200 dark:border-cyan-400/30',
  },
  company: {
    az: 'Şirkət',
    tr: 'Şirket',
    ru: 'Компания',
    en: 'Company',
    cls: 'bg-slate-200/80 text-slate-600 border-slate-300 dark:bg-slate-600/30 dark:text-slate-300 dark:border-slate-500/40',
  },
};

export function DesktopSidebar({
  activeTab,
  onSelectTab,
  activePortal,
  collapsed,
  onToggleCollapse,
  menuBadgeCount = 0,
  operationsBadgeCount = 0,
  unreadNotificationsCount = 0,
  unreadChatCount = 0,
  isManagementAccount,
  onOpenAdminPanel,
  onSignOut,
  userDisplayName,
  userIdCode,
  avatarUrl,
}: DesktopSidebarProps) {
  const { t, locale } = useI18n();
  const [, setTick] = useState(0);

  useEffect(() => {
    const u1 = subscribeWorkLifeState(() => setTick((v) => v + 1));
    const u2 = subscribeUniversalLayout(() => setTick((v) => v + 1));
    return () => {
      u1();
      u2();
    };
  }, []);

  const primaryItems: Array<{
    id: MainTab;
    cfgKey?: string;
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { id: 'home', cfgKey: 'home', label: t('nav.home'), icon: Home },
    { id: 'map', cfgKey: 'map', label: t('nav.map'), icon: MapPin },
    {
      id: 'operations',
      cfgKey: 'operations',
      label: t('nav.operations'),
      icon: ClipboardList,
      badge: operationsBadgeCount,
    },
    { id: 'menu', cfgKey: 'menu', label: t('nav.menu'), icon: LayoutGrid, badge: menuBadgeCount },
  ];

  const secondaryItems: Array<{
    id: MainTab;
    cfgKey?: string;
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    {
      id: 'notifications',
      label: t('nav.notifications'),
      icon: Bell,
      badge: unreadNotificationsCount,
    },
    {
      id: 'messages',
      label: t('chat.openBtn'),
      icon: MessageSquare,
      badge: unreadChatCount,
    },
    { id: 'profile', cfgKey: 'account', label: t('nav.account'), icon: UserRound },
  ];

  const { sectionOrder, hiddenSections } = loadAdminConfig();
  const visiblePrimary = primaryItems
    .filter((it) => !it.cfgKey || !hiddenSections.includes(it.cfgKey))
    .sort((a, b) => {
      const ia = a.cfgKey ? sectionOrder.indexOf(a.cfgKey) : 99;
      const ib = b.cfgKey ? sectionOrder.indexOf(b.cfgKey) : 99;
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  const visibleSecondary = secondaryItems.filter(
    (it) => !it.cfgKey || !hiddenSections.includes(it.cfgKey)
  );

  const portalMeta = PORTAL_BADGE_MAP[activePortal] ?? PORTAL_BADGE_MAP.employer;
  const portalLabel = portalMeta[locale] ?? portalMeta.az;

  const renderItem = (item: {
    id: MainTab;
    label: string;
    icon: typeof Home;
    badge?: number;
  }) => {
    const Icon = item.icon;
    const active = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        data-testid={`desktop-nav-${item.id}`}
        onClick={() => onSelectTab(item.id)}
        aria-current={active ? 'page' : undefined}
        title={item.label}
        className={`relative w-full h-9 rounded-xl flex items-center gap-2.5 px-3 transition-colors duration-100 cursor-pointer border ${
          collapsed ? 'justify-center px-0' : ''
        } ${
          active
            ? 'border-teal-500/70 dark:border-teal-400/70 bg-teal-50 dark:bg-[#102A34] text-teal-800 dark:text-white font-extrabold wl-nav-active-ring'
            : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white font-semibold'
        }`}
      >
        <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-teal-600 dark:text-teal-400' : ''}`} />
        {!collapsed && <span className="text-[13px] truncate flex-1 text-left">{item.label}</span>}
        {item.badge !== undefined && item.badge > 0 && (
          <span
            className={`${
              collapsed ? 'absolute -top-1 -right-1' : ''
            } min-w-[19px] h-[19px] px-1 rounded-full text-[9.5px] font-extrabold inline-flex items-center justify-center ${
              active
                ? 'bg-teal-600 text-white dark:bg-teal-400 dark:text-[#09111E]'
                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-300/70 dark:border-slate-700'
            }`}
          >
            {item.badge > 99 ? '99+' : item.badge}
          </span>
        )}
      </button>
    );
  };

  const initials = getDesktopInitials(userDisplayName);
  const hasRealAvatar = isRealUploadedAvatar(avatarUrl);

  return (
    <aside
      data-testid="desktop-sidebar"
      className={`shrink-0 h-full bg-white dark:bg-[#0D1523] text-slate-900 dark:text-white border-r border-slate-200 dark:border-slate-800/80 flex flex-col transition-[width] duration-200 select-none ${
        collapsed ? 'w-[72px]' : 'w-[252px]'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`h-14 px-3.5 border-b border-slate-200/80 dark:border-slate-800/70 flex items-center gap-2.5 shrink-0 ${
          collapsed ? 'justify-center px-0' : ''
        }`}
      >
        <WorkLifeLogo69 className="w-8 h-8 shrink-0" />
        {!collapsed && (
          <div className="min-w-0 flex-1 leading-tight">
            <span className="block font-display text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              WorkLife
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 mt-0.5 rounded-full border text-[9px] font-extrabold ${portalMeta.cls}`}
            >
              {portalLabel}
            </span>
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Main navigation"
        className="flex-1 min-h-0 overflow-y-auto wl-desktop-scroll p-2.5 space-y-3"
      >
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-0.5 text-[9.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {locale === 'en' ? 'Workspace' : locale === 'ru' ? 'Рабочая область' : locale === 'tr' ? 'Çalışma Alanı' : 'Əsas bölmələr'}
            </p>
          )}
          {visiblePrimary.map(renderItem)}
        </div>

        <div className="space-y-1 pt-2.5 border-t border-slate-200/80 dark:border-slate-800/70">
          {!collapsed && (
            <p className="px-3 pb-0.5 text-[9.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {locale === 'en' ? 'Communication' : locale === 'ru' ? 'Связь и профиль' : locale === 'tr' ? 'İletişim' : 'Əlaqə və hesab'}
            </p>
          )}
          {visibleSecondary.map(renderItem)}
        </div>

        {isManagementAccount && onOpenAdminPanel && (
          <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800/70">
            <button
              type="button"
              data-testid="desktop-nav-admin"
              onClick={onOpenAdminPanel}
              title="Admin / Super Admin"
              className={`w-full h-9 rounded-xl border border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-200 flex items-center gap-2.5 px-3 cursor-pointer transition-colors ${
                collapsed ? 'justify-center px-0' : ''
              }`}
            >
              <ShieldCheck className="w-[17px] h-[17px] shrink-0" />
              {!collapsed && (
                <span className="text-xs font-extrabold truncate flex-1 text-left">
                  Admin Panel
                </span>
              )}
            </button>
          </div>
        )}
      </nav>

      {/* Bottom Controls */}
      <div className="p-2.5 border-t border-slate-200/80 dark:border-slate-800/70 space-y-2 shrink-0">
        {!collapsed && (
          <div className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#111B2B] border border-slate-200 dark:border-slate-800/90 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                {userDisplayName}
              </p>
              {userIdCode && (
                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
                  ID: {userIdCode}
                </p>
              )}
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="truncate">
                  {locale === 'en' ? 'Live Sync' : locale === 'ru' ? 'Онлайн синк' : locale === 'tr' ? 'Canlı Senkron' : 'Canlı sinxron'}
                </span>
              </p>
            </div>
            {hasRealAvatar ? (
              <img
                src={avatarUrl}
                alt={userDisplayName}
                className="w-8 h-8 rounded-full object-cover border border-slate-300 dark:border-slate-700 shrink-0"
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-slate-200 dark:bg-[#1E2A3D] border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                {initials}
              </span>
            )}
          </div>
        )}

        <div className={`flex items-center gap-2 ${collapsed ? 'flex-col' : ''}`}>
          <button
            type="button"
            data-testid="desktop-sidebar-toggle"
            onClick={onToggleCollapse}
            title={collapsed ? 'Genişləndir' : 'Yığ'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="h-8 flex-1 w-full rounded-xl bg-slate-100 dark:bg-[#111B2B] hover:bg-slate-200 dark:hover:bg-[#172438] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4" />
                <span>{locale === 'en' ? 'Collapse' : locale === 'ru' ? 'Свернуть' : locale === 'tr' ? 'Daralt' : 'Yığ'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="desktop-sidebar-signout"
            onClick={onSignOut}
            title={locale === 'en' ? 'Sign out' : locale === 'ru' ? 'Выйти' : locale === 'tr' ? 'Çıkış' : 'Çıxış'}
            aria-label="Sign out"
            className="h-8 w-8 shrink-0 rounded-xl bg-slate-100 dark:bg-[#111B2B] hover:bg-rose-600 border border-slate-200 dark:border-slate-800 hover:border-rose-500 text-slate-600 dark:text-slate-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
