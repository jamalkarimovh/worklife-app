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
}

const PORTAL_BADGE_MAP: Record<PortalId, { az: string; tr: string; ru: string; en: string; cls: string }> = {
  employer: {
    az: 'İşsahibi',
    tr: 'İşveren',
    ru: 'Заказчик',
    en: 'Employer',
    cls: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
  },
  worker: {
    az: 'Usta',
    tr: 'Usta',
    ru: 'Мастер',
    en: 'Craftsman',
    cls: 'bg-[#0D9488]/25 text-teal-200 border-teal-400/40',
  },
  market: {
    az: 'Market',
    tr: 'Market',
    ru: 'Маркет',
    en: 'Market',
    cls: 'bg-[#D97706]/25 text-amber-200 border-amber-400/40',
  },
  delivery: {
    az: 'Kuryer',
    tr: 'Kurye',
    ru: 'Курьер',
    en: 'Courier',
    cls: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/30',
  },
  company: {
    az: 'Şirkət',
    tr: 'Şirket',
    ru: 'Компания',
    en: 'Company',
    cls: 'bg-slate-600/30 text-slate-300 border-slate-500/40',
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
        className={`relative w-full h-11 rounded-xl flex items-center gap-3 px-3 transition-colors cursor-pointer ${
          collapsed ? 'justify-center px-0' : ''
        } ${
          active
            ? 'bg-[#0D9488] text-white font-extrabold'
            : 'text-slate-300 hover:bg-white/10 hover:text-white font-semibold'
        }`}
      >
        <Icon className="w-[18px] h-[18px] shrink-0" />
        {!collapsed && <span className="text-xs truncate flex-1 text-left">{item.label}</span>}
        {item.badge !== undefined && item.badge > 0 && (
          <span
            className={`${
              collapsed ? 'absolute -top-1 -right-1' : ''
            } min-w-[19px] h-[19px] px-1 rounded-full text-[9.5px] font-extrabold inline-flex items-center justify-center ${
              active ? 'bg-white text-[#0B1F3A]' : 'bg-rose-600 text-white'
            }`}
          >
            {item.badge > 99 ? '99+' : item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside
      data-testid="desktop-sidebar"
      className={`shrink-0 h-full bg-[#0B1F3A] text-white border-r border-white/10 flex flex-col transition-[width] duration-150 select-none ${
        collapsed ? 'w-[76px]' : 'w-[248px]'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`h-16 px-4 border-b border-white/10 flex items-center gap-2.5 shrink-0 ${
          collapsed ? 'justify-center px-0' : ''
        }`}
      >
        <WorkLifeLogo69 className="w-8 h-8 shrink-0" />
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <span className="block font-display text-base font-extrabold tracking-tight text-white truncate">
              WorkLife
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 mt-0.5 rounded-full border text-[9.5px] font-extrabold ${portalMeta.cls}`}
            >
              {portalLabel}
            </span>
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Main navigation"
        className="flex-1 min-h-0 overflow-y-auto wl-desktop-scroll p-3 space-y-5"
      >
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {locale === 'en' ? 'Workspace' : locale === 'ru' ? 'Рабочая область' : locale === 'tr' ? 'Çalışma Alanı' : 'Əsas bölmələr'}
            </p>
          )}
          {visiblePrimary.map(renderItem)}
        </div>

        <div className="space-y-1 pt-3 border-t border-white/10">
          {!collapsed && (
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {locale === 'en' ? 'Communication' : locale === 'ru' ? 'Связь и профиль' : locale === 'tr' ? 'İletişim' : 'Əlaqə və hesab'}
            </p>
          )}
          {visibleSecondary.map(renderItem)}
        </div>

        {isManagementAccount && onOpenAdminPanel && (
          <div className="pt-3 border-t border-white/10">
            <button
              type="button"
              data-testid="desktop-nav-admin"
              onClick={onOpenAdminPanel}
              title="Admin / Super Admin"
              className={`w-full h-11 rounded-xl border border-[#F59E0B]/50 bg-[#D97706]/20 hover:bg-[#D97706]/30 text-amber-200 flex items-center gap-3 px-3 cursor-pointer transition-colors ${
                collapsed ? 'justify-center px-0' : ''
              }`}
            >
              <ShieldCheck className="w-[18px] h-[18px] shrink-0" />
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
      <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
        {!collapsed && (
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <p className="text-xs font-bold text-white truncate">{userDisplayName}</p>
            <p className="text-[10px] text-teal-300 font-semibold mt-0.5">
              ● {locale === 'en' ? 'Live Sync' : locale === 'ru' ? 'Онлайн синк' : locale === 'tr' ? 'Canlı Senkron' : 'Canlı sinxron'}
            </p>
          </div>
        )}

        <div className={`flex items-center gap-2 ${collapsed ? 'flex-col' : ''}`}>
          <button
            type="button"
            data-testid="desktop-sidebar-toggle"
            onClick={onToggleCollapse}
            title={collapsed ? 'Genişləndir' : 'Yığ'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="h-9 flex-1 w-full rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-slate-200 flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer transition-colors"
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
            className="h-9 w-9 shrink-0 rounded-xl bg-rose-500/15 hover:bg-rose-600 border border-rose-400/30 text-rose-200 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
