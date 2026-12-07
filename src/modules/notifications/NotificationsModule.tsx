import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  CheckCheck,
  RefreshCw,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { paginateList } from '../../core/storage.ts';
import {
  notifyStateChange,
  subscribeWorkLifeState,
  type CourierCallout,
  type JobListing,
  type MaterialOrder,
  type WalletState,
} from '../../services/worklifeStore.ts';
import { EmptyState } from '../../shared/components/EmptyState.tsx';
import { ModalSheet } from '../../shared/components/ModalSheet.tsx';
import { useAuth } from '../auth/AuthModule.tsx';
import {
  buildWorkLifeNotifications,
  type NotificationTarget,
  type WorkLifeNotification,
} from './notificationBuilder.ts';
import { loadReadNotificationIds, markNotificationsRead } from './notificationReadStore.ts';

export type { NotificationTarget, WorkLifeNotification } from './notificationBuilder.ts';
export { buildWorkLifeNotifications } from './notificationBuilder.ts';
export { loadReadNotificationIds, markNotificationsRead } from './notificationReadStore.ts';

interface NotificationsModuleProps {
  activePortal?: PortalId;
  jobs: JobListing[];
  marketOrders: MaterialOrder[];
  callouts: CourierCallout[];
  wallet: WalletState;
  onNavigateTarget: (target: NotificationTarget) => void;
  onReadChanged?: (ids: string[]) => void;
}

export function NotificationsModule({
  activePortal,
  jobs,
  marketOrders,
  callouts,
  wallet,
  onNavigateTarget,
  onReadChanged,
}: NotificationsModuleProps) {
  const { t } = useI18n();
  const { account } = useAuth();
  const accountUid = account?.uid;
  const effectivePortal = activePortal ?? (account?.activePortal as PortalId | undefined) ?? 'worker';

  const [readVersion, setReadVersion] = useState(0);
  const [selectedNotif, setSelectedNotif] = useState<WorkLifeNotification | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'unread'>('all');
  const [pageSize, setPageSize] = useState(20);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refreshTimerRef = useRef<number | null>(null);

  const readIds = useMemo(() => {
    void readVersion;
    return loadReadNotificationIds(accountUid);
  }, [accountUid, readVersion]);

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setReadVersion((v) => v + 1);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    };
  }, []);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    notifyStateChange();
    setReadVersion((v) => v + 1);
    if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = window.setTimeout(() => setIsRefreshing(false), 450);
  };

  const notifications = useMemo(
    () =>
      buildWorkLifeNotifications({
        jobs,
        marketOrders,
        callouts,
        wallet,
        activePortal: effectivePortal,
        userUid: accountUid,
      }),
    [jobs, marketOrders, callouts, wallet, effectivePortal, accountUid]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)).length,
    [notifications, readIds]
  );

  const filteredList = useMemo(
    () => (filterMode === 'unread' ? notifications.filter((n) => !readIds.includes(n.id)) : notifications),
    [filterMode, notifications, readIds]
  );

  const paged = useMemo(() => paginateList(filteredList, 1, pageSize), [filteredList, pageSize]);

  const handleOpenNotif = (item: WorkLifeNotification) => {
    const nextRead = markNotificationsRead([item.id], accountUid);
    setReadVersion((v) => v + 1);
    onReadChanged?.(nextRead);
    setSelectedNotif(item);
  };

  const handleMarkAllRead = () => {
    const nextRead = markNotificationsRead(
      notifications.map((n) => n.id),
      accountUid
    );
    setReadVersion((v) => v + 1);
    onReadChanged?.(nextRead);
  };

  const getCategoryMeta = (cat: WorkLifeNotification['category']) => {
    if (cat === 'market') {
      return {
        icon: Store,
        tone: 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      };
    }
    if (cat === 'courier') {
      return {
        icon: Truck,
        tone: 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300 border-sky-200 dark:border-sky-800',
      };
    }
    if (cat === 'wallet') {
      return {
        icon: Wallet,
        tone: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      };
    }
    return {
      icon: BriefcaseBusiness,
      tone: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    };
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 flex items-center justify-center shrink-0">
            <Bell className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white truncate">
              {t('notif.heading')}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {unreadCount > 0 ? `${unreadCount} ${t('notif.unreadLabel')}` : 'Hamısı oxunub'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="notifications-refresh-btn"
            onClick={handleManualRefresh}
            className="min-h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{t('notif.refresh')}</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="min-h-8 px-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>{t('notif.markAllRead')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5" role="tablist" aria-label={t('notif.heading')}>
        <button
          type="button"
          role="tab"
          aria-selected={filterMode === 'all'}
          onClick={() => setFilterMode('all')}
          className={`min-h-9 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
            filterMode === 'all'
              ? 'bg-teal-600 text-white border-teal-600'
              : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          }`}
        >
          {t('notif.filterAll')} ({notifications.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filterMode === 'unread'}
          onClick={() => setFilterMode('unread')}
          className={`min-h-9 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
            filterMode === 'unread'
              ? 'bg-teal-600 text-white border-teal-600'
              : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          }`}
        >
          {t('notif.filterUnread')} ({unreadCount})
        </button>
      </div>

      {paged.items.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-5 h-5" />}
          title={t('notif.emptyUnread')}
        />
      ) : (
        <div className="space-y-2">
          {paged.items.map((item) => {
            const meta = getCategoryMeta(item.category);
            const Icon = meta.icon;
            const isUnread = !readIds.includes(item.id);
            const timeLabel = new Date(item.timeIso).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpenNotif(item)}
                className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start gap-2.5 cursor-pointer ${
                  isUnread
                    ? 'bg-white dark:bg-[#1E293B] border-teal-300 dark:border-teal-700 shadow-2xs'
                    : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800 opacity-85 hover:opacity-100'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${meta.tone}`}>
                  <Icon className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                      {isUnread && <span className="w-2 h-2 rounded-full bg-teal-500" />}
                      <span className="text-[10px] text-slate-400 font-mono">{timeLabel}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                    {item.summary}
                  </p>
                </div>
              </button>
            );
          })}

          {paged.hasNext && (
            <button
              type="button"
              onClick={() => setPageSize((s) => s + 20)}
              className="w-full min-h-10 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Daha çox yüklə ({filteredList.length - paged.items.length})
            </button>
          )}
        </div>
      )}

      {selectedNotif && (
        <ModalSheet
          title={selectedNotif.title}
          closeLabel={t('common.close')}
          onClose={() => setSelectedNotif(null)}
        >
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                const target = selectedNotif.target;
                setSelectedNotif(null);
                onNavigateTarget(target);
              }}
              className="w-full text-left p-3 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-teal-50/60 dark:hover:bg-teal-950/30 border border-slate-200 dark:border-slate-800 hover:border-teal-400 space-y-2 transition-colors cursor-pointer"
            >
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {selectedNotif.summary}
              </p>
              <div className="space-y-1 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                {selectedNotif.details.map((line, i) => (
                  <p key={i} className="text-[11px] text-slate-600 dark:text-slate-400">
                    • {line}
                  </p>
                ))}
              </div>
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedNotif(null)}
                className="flex-1 min-h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                {t('common.close')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = selectedNotif.target;
                  setSelectedNotif(null);
                  onNavigateTarget(target);
                }}
                className="flex-1 min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>{selectedNotif.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </ModalSheet>
      )}
    </div>
  );
}
