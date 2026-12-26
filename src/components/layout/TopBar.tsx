import { useState } from 'react';
import { ArrowLeft, Bell, MessageSquare, Moon, RefreshCw, Sun } from 'lucide-react';
import { useI18n } from '../../core/locales/i18n.tsx';
import { useTheme } from '../../core/theme.tsx';
import { WorkLifeLogo69 } from '../ui/WorkLifeLogo69.tsx';
import type { MainTab } from './BottomNav.tsx';

interface TopBarProps {
  pendingReservationsCount: number;
  unreadNotificationsCount?: number;
  unreadChatCount?: number;
  activeTab?: MainTab;
  onOpenNotifications?: () => void;
  onOpenChat?: () => void;
  onRefresh?: () => void | Promise<void>;
  onBack: () => void;
}

export function TopBar({
  pendingReservationsCount,
  unreadNotificationsCount = 0,
  unreadChatCount = 0,
  activeTab,
  onOpenNotifications,
  onOpenChat,
  onRefresh,
  onBack,
}: TopBarProps) {
  const { t, locale } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const [spinning, setSpinning] = useState(false);

  const refreshLabel =
    locale === 'en'
      ? 'Refresh'
      : locale === 'ru'
        ? 'Обновить'
        : locale === 'tr'
          ? 'Yenile'
          : 'Yenilə';

  const handleRefreshClick = async () => {
    if (!onRefresh) return;
    setSpinning(true);
    try {
      await onRefresh();
    } finally {
      window.setTimeout(() => setSpinning(false), 500);
    }
  };

  return (
    <header className="sticky top-0 z-30 shrink-0 w-full min-h-[3.25rem] pt-[env(safe-area-inset-top)] px-3 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('nav.back')}
          title={t('nav.back')}
          className="min-w-10 min-h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <WorkLifeLogo69 dataTestId="topbar-logo-69" className="w-7 h-7 shrink-0" />
          <span className="font-display font-extrabold text-base tracking-tight text-slate-900 dark:text-white truncate">
            {t('app.name')}
          </span>
          {pendingReservationsCount > 0 && (
            <span
              aria-label={`${pendingReservationsCount}`}
              className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold"
            >
              {pendingReservationsCount}
            </span>
          )}
        </div>
      </div>

      <div data-wl-zone="app:topbar_actions" className="flex items-center gap-1.5 shrink-0">
        {onRefresh && (
          <button
            type="button"
            data-testid="topbar-refresh-btn"
            data-wl-item="topbar-refresh-btn"
            onClick={() => void handleRefreshClick()}
            aria-label={refreshLabel}
            title={refreshLabel}
            className="min-w-10 min-h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${spinning ? 'animate-spin text-teal-600' : ''}`} />
          </button>
        )}

        {onOpenNotifications && (
          <button
            type="button"
            data-testid="topbar-notifications-btn"
            data-wl-item="topbar-notifications-btn"
            onClick={onOpenNotifications}
            aria-label={t('nav.notifications')}
            title={t('nav.notifications')}
            className={`relative min-w-10 min-h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              activeTab === 'notifications'
                ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-amber-600 dark:text-amber-300'
            }`}
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span
                data-testid="topbar-notifications-badge"
                className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-amber-500 text-slate-950 text-[9.5px] font-extrabold flex items-center justify-center"
              >
                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
              </span>
            )}
          </button>
        )}

        {onOpenChat && (
          <button
            type="button"
            data-testid="topbar-chat-btn"
            data-wl-item="topbar-chat-btn"
            onClick={onOpenChat}
            aria-label={t('chat.openBtn')}
            title={t('chat.openBtn')}
            className={`relative min-w-10 min-h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              activeTab === 'messages'
                ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-teal-600 dark:text-teal-300'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            {unreadChatCount > 0 && (
              <span
                data-testid="topbar-chat-badge"
                className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-extrabold flex items-center justify-center"
              >
                {unreadChatCount > 99 ? '99+' : unreadChatCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          data-testid="topbar-theme-btn"
          data-wl-item="topbar-theme-btn"
          onClick={toggleTheme}
          aria-label={t('acc.theme')}
          title={t('acc.theme')}
          className="min-w-10 min-h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
