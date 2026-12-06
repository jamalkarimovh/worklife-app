import { Bell, Home, LayoutGrid, MapPin, UserRound } from 'lucide-react';
import { useI18n } from '../../core/locales/i18n.tsx';

export type MainTab = 'home' | 'map' | 'notifications' | 'menu' | 'profile';

interface BottomNavProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  menuBadgeCount?: number;
  notificationsBadgeCount?: number;
}

export function BottomNav({
  activeTab,
  onSelectTab,
  menuBadgeCount = 0,
  notificationsBadgeCount = 0,
}: BottomNavProps) {
  const { t } = useI18n();

  const items: Array<{ id: MainTab; label: string; icon: typeof Home; badge?: number }> = [
    { id: 'home', label: t('nav.home'), icon: Home },
    { id: 'map', label: t('nav.map'), icon: MapPin },
    {
      id: 'notifications',
      label: t('nav.notifications'),
      icon: Bell,
      badge: notificationsBadgeCount,
    },
    { id: 'menu', label: t('nav.menu'), icon: LayoutGrid, badge: menuBadgeCount },
    { id: 'profile', label: t('nav.account'), icon: UserRound },
  ];

  return (
    <nav
      aria-label="Main navigation"
      className="sticky bottom-0 z-30 shrink-0 w-full min-h-[3.75rem] pb-[env(safe-area-inset-bottom)] bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-5 px-0.5"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            aria-current={active ? 'page' : undefined}
            className={`relative min-h-11 flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 transition-colors cursor-pointer ${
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
              <Icon className="w-4.5 h-4.5" />
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-amber-500 text-slate-950 text-[9px] font-extrabold inline-flex items-center justify-center">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </div>
            <span className="text-[10px] leading-tight text-center truncate w-full px-0.5">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
