import { useEffect, useState } from 'react';
import { ClipboardList, Home, LayoutGrid, MapPin, UserRound } from 'lucide-react';
import { useI18n } from '../../core/locales/i18n.tsx';
import { subscribeUniversalLayout } from '../../modules/admin/universalLayoutStore.ts';
import { loadAdminConfig, subscribeWorkLifeState } from '../../services/worklifeStore.ts';

export type MainTab =
  | 'home'
  | 'map'
  | 'operations'
  | 'notifications'
  | 'messages'
  | 'menu'
  | 'profile';

interface BottomNavProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  menuBadgeCount?: number;
  operationsBadgeCount?: number;
}

export function BottomNav({
  activeTab,
  onSelectTab,
  menuBadgeCount = 0,
  operationsBadgeCount = 0,
}: BottomNavProps) {
  const { t } = useI18n();
  const [, setLayoutTick] = useState(0);

  useEffect(() => {
    const u1 = subscribeWorkLifeState(() => setLayoutTick((v) => v + 1));
    const u2 = subscribeUniversalLayout(() => setLayoutTick((v) => v + 1));
    return () => {
      u1();
      u2();
    };
  }, []);

  const baseItems: Array<{ id: MainTab; cfgKey: string; label: string; icon: typeof Home; badge?: number }> = [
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
    { id: 'profile', cfgKey: 'account', label: t('nav.account'), icon: UserRound },
  ];
  const { sectionOrder, hiddenSections } = loadAdminConfig();
  const normalizedOrder = sectionOrder.includes('operations')
    ? sectionOrder
    : (() => {
        const next = [...sectionOrder];
        const mapIdx = next.indexOf('map');
        next.splice(mapIdx >= 0 ? mapIdx + 1 : 1, 0, 'operations');
        return next;
      })();
  const visibleItems = baseItems.filter((it) => !hiddenSections.includes(it.cfgKey));
  const items = visibleItems.sort((a, b) => {
    const ia = normalizedOrder.indexOf(a.cfgKey);
    const ib = normalizedOrder.indexOf(b.cfgKey);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  return (
    <nav
      data-wl-zone="app:bottom_nav"
      aria-label="Main navigation"
      style={{ gridTemplateColumns: `repeat(${Math.max(1, items.length)}, minmax(0, 1fr))` }}
      className="sticky bottom-0 z-30 shrink-0 w-full min-h-[3.75rem] pb-[env(safe-area-inset-bottom)] bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 grid px-1"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            data-testid={`bottom-nav-${item.id}`}
            data-wl-item={`bottom-nav-${item.id}`}
            onClick={() => onSelectTab(item.id)}
            aria-current={active ? 'page' : undefined}
            className={`relative min-h-11 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 transition-colors cursor-pointer ${
              active
                ? 'text-teal-700 dark:text-teal-400 font-bold'
                : 'text-slate-500 dark:text-slate-400 font-medium hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-teal-600 dark:bg-teal-400"
              />
            )}
            <div className="relative">
              <Icon className="w-5 h-5" />
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  data-testid={
                    item.id === 'menu'
                      ? 'menu-active-jobs-badge'
                      : `nav-badge-${item.id}`
                  }
                  className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full text-[9px] font-extrabold inline-flex items-center justify-center bg-rose-600 text-white shadow-xs"
                >
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </div>
            <span className="text-[10.5px] leading-tight text-center truncate w-full px-0.5">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
