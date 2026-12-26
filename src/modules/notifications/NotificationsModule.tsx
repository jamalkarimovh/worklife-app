import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellRing,
  BriefcaseBusiness,
  CheckCheck,
  CheckCircle2,
  MapPin,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  Star,
  Store,
  Trash2,
  Truck,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { Wallet } from 'lucide-react';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { paginateList } from '../../core/storage.ts';
import {
  MARKET_STORES,
  addPersonalCourier,
  advanceMaterialOrderStatus,
  cancelCourierCallout,
  createCourierCallout,
  dispatchMaterialOrderToCourier,
  loadAllMarketStores,
  loadPersonalCouriers,
  notifyStateChange,
  rejectMaterialOrder,
  subscribeWorkLifeState,
  type CourierCallout,
  type JobListing,
  type MaterialOrder,
  type WalletState,
} from '../../services/worklifeStore.ts';
import {
  COURIER_VEHICLE_OPTIONS,
  CourierVehicleBadge,
  CourierVehicleIcon,
  type CourierVehicleType,
} from '../../shared/components/CourierVehicleIcon.tsx';
import { buildSafeTelHref } from '../../shared/utils/contactLinks.ts';
import { EmptyState } from '../../shared/components/EmptyState.tsx';
import { ModalSheet } from '../../shared/components/ModalSheet.tsx';
import { useAuth } from '../auth/AuthModule.tsx';
import {
  buildWorkLifeNotifications,
  type NotificationTarget,
  type WorkLifeNotification,
} from './notificationBuilder.ts';
import {
  dismissNotificationIds,
  loadDismissedNotificationIds,
  loadReadNotificationIds,
  markNotificationsRead,
} from './notificationReadStore.ts';

export type { NotificationTarget, WorkLifeNotification } from './notificationBuilder.ts';
export { buildWorkLifeNotifications } from './notificationBuilder.ts';
export {
  clearDismissedNotificationIds,
  dismissNotificationIds,
  loadDismissedNotificationIds,
  loadReadNotificationIds,
  markNotificationsRead,
} from './notificationReadStore.ts';

interface NotificationsModuleProps {
  activePortal?: PortalId;
  jobs: JobListing[];
  marketOrders: MaterialOrder[];
  callouts: CourierCallout[];
  wallet: WalletState;
  onNavigateTarget: (target: NotificationTarget) => void;
  onReadChanged?: (ids: string[]) => void;
  onMarketOrdersChanged?: (next: MaterialOrder[]) => void;
  onCalloutsChanged?: (next: CourierCallout[]) => void;
  accountMarketName?: string;
  accountMarketAddress?: string;
  contactPhone?: string;
  onShowToast?: (msg: string) => void;
}

export function NotificationsModule({
  activePortal,
  jobs,
  marketOrders,
  callouts,
  wallet,
  onNavigateTarget,
  onReadChanged,
  onMarketOrdersChanged,
  onCalloutsChanged,
  accountMarketName,
  accountMarketAddress,
  contactPhone,
  onShowToast,
}: NotificationsModuleProps) {
  const { t, locale } = useI18n();
  const { account } = useAuth();
  const accountUid = account?.uid;
  const effectivePortal = activePortal ?? (account?.activePortal as PortalId | undefined) ?? 'worker';

  const [readVersion, setReadVersion] = useState(0);
  const [selectedNotif, setSelectedNotif] = useState<WorkLifeNotification | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'unread'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | WorkLifeNotification['category']>('all');
  const [pageSize, setPageSize] = useState(20);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [orderVehicleTypes, setOrderVehicleTypes] = useState<Record<string, CourierVehicleType>>(
    {}
  );
  const [personalCouriers, setPersonalCouriers] = useState(() =>
    loadPersonalCouriers(accountUid ?? 'demo_market_01')
  );
  const [swipeState, setSwipeState] = useState<{ id: string; offsetX: number } | null>(null);
  const swipeGestureRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    lockedAxis: 'none' | 'x' | 'y';
    currentX: number;
  } | null>(null);
  const refreshTimerRef = useRef<number | null>(null);

  const readIds = useMemo(() => {
    void readVersion;
    return loadReadNotificationIds(accountUid);
  }, [accountUid, readVersion]);

  const dismissedIds = useMemo(() => {
    void readVersion;
    return loadDismissedNotificationIds(accountUid);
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
      }).filter((n) => !dismissedIds.includes(n.id)),
    [jobs, marketOrders, callouts, wallet, effectivePortal, accountUid, dismissedIds]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)).length,
    [notifications, readIds]
  );

  const filteredList = useMemo(() => {
    const byRead =
      filterMode === 'unread' ? notifications.filter((n) => !readIds.includes(n.id)) : notifications;
    return categoryFilter === 'all' ? byRead : byRead.filter((n) => n.category === categoryFilter);
  }, [filterMode, categoryFilter, notifications, readIds]);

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

  const handleDismissNotif = (id: string) => {
    dismissNotificationIds([id], accountUid);
    const nextRead = markNotificationsRead([id], accountUid);
    setReadVersion((v) => v + 1);
    onReadChanged?.(nextRead);
    if (selectedNotif?.id === id) setSelectedNotif(null);
  };

  const handleAcceptMarketContact = (item: WorkLifeNotification) => {
    if (!item.marketAcceptOrderId) return;
    const next = advanceMaterialOrderStatus(
      item.marketAcceptOrderId,
      'employer_approved',
      'market',
      'Market əlaqəni qəbul etdi! Lazım olan malları yazın.'
    );
    onMarketOrdersChanged?.(next);
    const nextRead = markNotificationsRead([item.id], accountUid);
    setReadVersion((v) => v + 1);
    onReadChanged?.(nextRead);
    if (selectedNotif?.id === item.id) setSelectedNotif(null);
    onShowToast?.(`${item.marketAcceptWorkerName || 'Usta'} ilə əlaqə qəbul edildi!`);
  };

  const handleRejectMarketContact = (item: WorkLifeNotification) => {
    if (!item.marketAcceptOrderId) return;
    const next = rejectMaterialOrder(
      item.marketAcceptOrderId,
      'market',
      'Market əlaqədən imtina etdi.'
    );
    onMarketOrdersChanged?.(next);
    const nextRead = markNotificationsRead([item.id], accountUid);
    setReadVersion((v) => v + 1);
    onReadChanged?.(nextRead);
    if (selectedNotif?.id === item.id) setSelectedNotif(null);
    onShowToast?.('Əlaqə sorğusu rədd edildi');
  };

  const isSavedPersonal = (call: CourierCallout) =>
    personalCouriers.some(
      (pc) =>
        (pc.courierName || '').trim().toLowerCase() === (call.courierName || '').trim().toLowerCase() &&
        (pc.courierPlate || '').trim().toUpperCase() === (call.courierPlate || '').trim().toUpperCase()
    );

  const handleCallCourierForOrder = (ord: MaterialOrder) => {
    const allStores = loadAllMarketStores();
    const store = allStores.find((s) => s.id === ord.storeId) ?? allStores[0] ?? MARKET_STORES[0];
    const vehicleType = orderVehicleTypes[ord.id] ?? ord.vehicleType ?? 'sedan';
    const next = createCourierCallout({
      storeId: store.id,
      storeName: accountMarketName || ord.storeName || store.name,
      storeAddress: accountMarketAddress || store.address,
      storeCoords: store.coords,
      storePhone: contactPhone,
      vehicleType,
      linkedOrderId: ord.id,
      linkedJobNumber: ord.jobNumber,
      linkedWorkerName: ord.workerName,
      deliveryAddress: ord.jobAddress,
      deliveryCoords: ord.jobCoords,
    });
    onCalloutsChanged?.(next);
    onShowToast?.(`#${ord.jobNumber} (${ord.workerName}) üçün kuryer çağırışı göndərildi!`);
  };

  const handleCancelOrderCallout = (calloutId: string) => {
    const next = cancelCourierCallout(calloutId);
    onCalloutsChanged?.(next);
    onShowToast?.('Kuryer çağırışı ləğv edildi');
  };

  const handleDispatchOrderToCallout = (ord: MaterialOrder, call: CourierCallout) => {
    const res = dispatchMaterialOrderToCourier(
      ord.id,
      call.courierName,
      call.courierQrCode,
      call.vehicleType
    );
    if (res.ok) {
      onMarketOrdersChanged?.(res.orders);
      onShowToast?.(`#${ord.jobNumber} malı ${call.courierName} kuryerinə təhvil verildi!`);
    } else {
      onShowToast?.(res.error || 'Təhvil zamanı xəta baş verdi');
    }
  };

  const handleSavePersonalFromNotif = (call: CourierCallout) => {
    const next = addPersonalCourier({
      ownerUid: accountUid ?? 'demo_market_01',
      courierName: call.courierName,
      courierPhone: call.courierPhone,
      courierPlate: call.courierPlate,
      courierVehicleBrand: call.courierVehicleBrand,
      courierAvatarUrl: call.courierAvatarUrl,
      courierRating: call.courierRating,
      courierQrCode: call.courierQrCode,
    });
    setPersonalCouriers(next);
    onShowToast?.(t('mkt.personalCourierAddedToast'));
  };

  const handleClearAll = () => {
    const allIds = notifications.map((n) => n.id);
    if (allIds.length === 0) return;
    dismissNotificationIds(allIds, accountUid);
    const nextRead = markNotificationsRead(allIds, accountUid);
    setReadVersion((v) => v + 1);
    onReadChanged?.(nextRead);
    setSelectedNotif(null);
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
    <div className="p-4 lg:p-7 xl:p-8 lg:max-w-6xl lg:mx-auto space-y-3 lg:space-y-4">
      <div className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <span>{locale === 'en' ? 'Home' : locale === 'ru' ? 'Главная' : locale === 'tr' ? 'Ana sayfa' : 'Əsas səhifə'}</span>
        <span className="text-slate-400 dark:text-slate-600">/</span>
        <span className="text-slate-700 dark:text-slate-200">{t('nav.notifications')}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-400/35 flex items-center justify-center shrink-0">
            <Bell className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white truncate">
              {t('notif.heading')}
            </h1>
            <p
              data-testid="notifications-system-only-badge"
              className="text-[11px] text-slate-500 dark:text-slate-400"
            >
              Sistem bildirişləri · {unreadCount > 0 ? `${unreadCount} ${t('notif.unreadLabel')}` : 'Hamısı oxunub'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          <button
            type="button"
            data-testid="notifications-refresh-btn"
            onClick={handleManualRefresh}
            className="min-h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{t('notif.refresh')}</span>
          </button>

          <button
            type="button"
            data-testid="notifications-clear-all-btn"
            onClick={handleClearAll}
            disabled={notifications.length === 0}
            title="Hamısını təmizlə"
            aria-label="Hamısını təmizlə"
            className={`min-h-8 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors ${
              notifications.length === 0
                ? 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/70 cursor-pointer'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hamısını təmizlə</span>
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

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {(
          [
            { id: 'all', label: 'Hamısı' },
            { id: 'job', label: 'İşlər' },
            { id: 'market', label: 'Market' },
            { id: 'courier', label: 'Kuryer' },
            { id: 'wallet', label: 'Ödəniş' },
          ] as const
        ).map((cat) => (
          <button
            key={cat.id}
            type="button"
            data-testid={`notif-cat-${cat.id}`}
            onClick={() => setCategoryFilter(cat.id)}
            className={`shrink-0 min-h-8 px-2.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
              categoryFilter === cat.id
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {cat.label}
          </button>
        ))}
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

            const offsetX = swipeState?.id === item.id ? swipeState.offsetX : 0;
            const swipeProgress = Math.min(1, Math.abs(offsetX) / 90);

            const beginSwipe = (clientX: number, clientY: number) => {
              swipeGestureRef.current = {
                id: item.id,
                startX: clientX,
                startY: clientY,
                lockedAxis: 'none',
                currentX: 0,
              };
            };

            const moveSwipe = (clientX: number, clientY: number) => {
              const g = swipeGestureRef.current;
              if (!g || g.id !== item.id) return;
              const dx = clientX - g.startX;
              const dy = clientY - g.startY;
              if (g.lockedAxis === 'none') {
                if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
                g.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
              }
              if (g.lockedAxis !== 'x') return;
              g.currentX = dx;
              setSwipeState({ id: item.id, offsetX: dx });
            };

            const endSwipe = () => {
              const g = swipeGestureRef.current;
              swipeGestureRef.current = null;
              if (!g || g.id !== item.id) {
                setSwipeState(null);
                return;
              }
              if (g.lockedAxis === 'x' && Math.abs(g.currentX) >= 70) {
                setSwipeState(null);
                handleDismissNotif(item.id);
              } else {
                setSwipeState(null);
              }
            };

            return (
              <div
                key={item.id}
                className="relative rounded-2xl overflow-hidden"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-rose-500/90 text-white flex items-center justify-between px-4 text-xs font-extrabold pointer-events-none"
                  style={{ opacity: swipeProgress }}
                >
                  <span className="inline-flex items-center gap-1">
                    <X className="w-4 h-4" />
                    <span>Sil</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span>Sil</span>
                    <X className="w-4 h-4" />
                  </span>
                </div>

                <div
                  data-testid={`notif-card-${item.id}`}
                  onTouchStart={(e) => {
                    const touch = e.touches[0];
                    if (touch) beginSwipe(touch.clientX, touch.clientY);
                  }}
                  onTouchMove={(e) => {
                    const touch = e.touches[0];
                    if (touch) moveSwipe(touch.clientX, touch.clientY);
                  }}
                  onTouchEnd={endSwipe}
                  onTouchCancel={() => {
                    swipeGestureRef.current = null;
                    setSwipeState(null);
                  }}
                  onPointerDown={(e) => {
                    if (e.pointerType === 'mouse' && e.button !== 0) return;
                    if (e.pointerType !== 'touch') beginSwipe(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (e.pointerType !== 'touch') moveSwipe(e.clientX, e.clientY);
                  }}
                  onPointerUp={(e) => {
                    if (e.pointerType !== 'touch') endSwipe();
                  }}
                  onPointerCancel={() => {
                    swipeGestureRef.current = null;
                    setSwipeState(null);
                  }}
                  style={{
                    transform: offsetX !== 0 ? `translateX(${offsetX}px)` : undefined,
                    opacity: offsetX !== 0 ? Math.max(0.35, 1 - swipeProgress * 0.6) : undefined,
                    touchAction: 'pan-y',
                  }}
                  className={`relative w-full p-3 rounded-2xl border transition-all space-y-2 ${
                    isUnread
                      ? 'bg-white dark:bg-[#1E293B] border-teal-300 dark:border-teal-700 shadow-2xs'
                      : 'bg-slate-50/95 dark:bg-slate-900/95 border-slate-200/80 dark:border-slate-800 opacity-90 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenNotif(item)}
                      className="flex-1 min-w-0 text-left flex items-start gap-2.5 cursor-pointer"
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

                    <button
                      type="button"
                      data-testid={`notif-dismiss-btn-${item.id}`}
                      aria-label="Bildirişi sil"
                      title="Sil"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDismissNotif(item.id);
                      }}
                      className="w-8 h-8 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-500 dark:text-slate-300 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {item.marketChatOrderId && (
                    <button
                      type="button"
                      data-testid={`notif-open-market-chat-btn-${item.marketChatOrderId}`}
                      onClick={() => {
                        markNotificationsRead([item.id], accountUid);
                        setReadVersion((v) => v + 1);
                        onNavigateTarget({ tab: 'market_chat', orderId: item.marketChatOrderId! });
                      }}
                      className="w-full min-h-9 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Marketlə chat</span>
                    </button>
                  )}

                  {item.marketAcceptOrderId && (
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        data-testid={`notif-accept-contact-btn-${item.marketAcceptOrderId}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAcceptMarketContact(item);
                        }}
                        className="flex-1 min-h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Əlaqəni qəbul et</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`notif-reject-contact-btn-${item.marketAcceptOrderId}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRejectMarketContact(item);
                        }}
                        className="min-h-9 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 hover:bg-rose-100 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>İmtina et</span>
                      </button>
                    </div>
                  )}

                  {effectivePortal === 'market' && item.marketOrderId && (() => {
                    const ord = marketOrders.find((o) => o.id === item.marketOrderId);
                    if (!ord) return null;
                    const linkedCallout = callouts.find((c) => c.linkedOrderId === ord.id);
                    const pickedVehicle = orderVehicleTypes[ord.id] ?? ord.vehicleType ?? 'sedan';
                    const callTel = linkedCallout ? buildSafeTelHref(linkedCallout.courierPhone) : '';
                    const alreadySaved = linkedCallout ? isSavedPersonal(linkedCallout) : false;

                    return (
                      <div
                        data-testid={`notif-order-courier-controls-${ord.id}`}
                        onClick={(e) => e.stopPropagation()}
                        onPointerDown={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-sky-200 dark:border-sky-800/80 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10.5px]">
                          <span className="font-extrabold text-slate-900 dark:text-white truncate">
                            Sifariş #{ord.jobNumber} · {ord.workerName}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-200 text-[9.5px] font-extrabold shrink-0">
                            {ord.deliveryMethod === 'pickup' ? 'Özüm götürəcəm' : 'Kuryerlə göndər'}
                          </span>
                        </div>

                        {ord.jobAddress && (
                          <p className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                            <span className="truncate">{ord.jobAddress}</span>
                          </p>
                        )}

                        {!linkedCallout && ord.status === 'employer_approved' && (
                          <div className="space-y-1.5">
                            <div
                              data-testid={`notif-vehicle-picker-${ord.id}`}
                              className="grid grid-cols-5 gap-1"
                            >
                              {COURIER_VEHICLE_OPTIONS.map((opt) => {
                                const isSel = pickedVehicle === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    data-testid={`notif-vehicle-${ord.id}-${opt.id}`}
                                    aria-pressed={isSel}
                                    onClick={() =>
                                      setOrderVehicleTypes((prev) => ({
                                        ...prev,
                                        [ord.id]: opt.id,
                                      }))
                                    }
                                    className={`min-h-11 px-1 py-1 rounded-lg border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                                      isSel
                                        ? 'bg-sky-600 text-white border-sky-600'
                                        : 'bg-white dark:bg-[#1E293B] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                    }`}
                                  >
                                    <CourierVehicleIcon type={opt.id} className="w-4 h-4 shrink-0" />
                                    <span className="text-[8.5px] font-extrabold leading-none truncate max-w-full">
                                      {opt.labels[locale] ?? opt.labels.az}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                data-testid={`notif-call-courier-btn-${ord.id}`}
                                onClick={() => handleCallCourierForOrder(ord)}
                                className="flex-1 min-h-9 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <BellRing className="w-3.5 h-3.5 shrink-0" />
                                <span>Kuryer çağır</span>
                              </button>
                              {ord.deliveryMethod === 'pickup' && (
                                <button
                                  type="button"
                                  data-testid={`notif-pickup-ready-btn-${ord.id}`}
                                  onClick={() => {
                                    const next = advanceMaterialOrderStatus(
                                      ord.id,
                                      'dispatched',
                                      'market',
                                      'Material hazırdır. Usta özü götürəcək.'
                                    );
                                    onMarketOrdersChanged?.(next);
                                    onShowToast?.('Ustaya bildiriş göndərildi');
                                  }}
                                  className="min-h-9 px-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>Hazırdır</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {linkedCallout && (
                          <div className="p-2 rounded-lg bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-1.5">
                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                              <span
                                data-testid={`notif-callout-status-${ord.id}`}
                                className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                                  linkedCallout.status === 'arrived'
                                    ? 'wl-arrived-blink'
                                    : linkedCallout.status === 'en_route'
                                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : linkedCallout.status === 'accepted_viewing'
                                        ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                }`}
                              >
                                {linkedCallout.status === 'arrived'
                                  ? 'Çatdı'
                                  : linkedCallout.status === 'en_route'
                                    ? 'Yoldadır'
                                    : linkedCallout.status === 'accepted_viewing'
                                      ? 'Qəbul edildi'
                                      : 'Kuryer gözlənilir...'}
                              </span>
                              <CourierVehicleBadge
                                type={linkedCallout.vehicleType}
                                locale={locale}
                                compact
                              />
                            </div>

                            {linkedCallout.status !== 'calling' && (
                              <p className="text-[10.5px] font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1 flex-wrap">
                                <span>{linkedCallout.courierName}</span>
                                <span className="text-amber-600 inline-flex items-center gap-0.5">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                  {(linkedCallout.courierRating ?? 4.9).toFixed(1)}
                                </span>
                                {linkedCallout.courierPlate && (
                                  <span className="text-slate-500">({linkedCallout.courierPlate})</span>
                                )}
                              </p>
                            )}

                            <div className="flex items-center gap-1.5 flex-wrap">
                              {ord.status === 'employer_approved' &&
                                linkedCallout.status === 'arrived' && (
                                  <button
                                    type="button"
                                    data-testid={`notif-dispatch-courier-btn-${ord.id}`}
                                    onClick={() => handleDispatchOrderToCallout(ord, linkedCallout)}
                                    className="flex-1 min-h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>Kuryerə təhvil ver</span>
                                  </button>
                                )}

                              {ord.status === 'employer_approved' && (
                                <button
                                  type="button"
                                  data-testid={`notif-cancel-courier-btn-${ord.id}`}
                                  onClick={() => handleCancelOrderCallout(linkedCallout.id)}
                                  className="min-h-8 px-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <XCircle className="w-3 h-3 shrink-0" />
                                  <span>Dayandır</span>
                                </button>
                              )}

                              {callTel && linkedCallout.status !== 'calling' && (
                                <a
                                  href={callTel}
                                  data-testid={`notif-call-courier-phone-${ord.id}`}
                                  className="min-h-8 px-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10.5px] font-extrabold inline-flex items-center gap-1"
                                >
                                  <PhoneCall className="w-3 h-3 shrink-0" />
                                  <span>Zəng et</span>
                                </a>
                              )}

                              {(ord.status === 'dispatched' ||
                                linkedCallout.status === 'en_route') && (
                                <button
                                  type="button"
                                  data-testid={`notif-track-courier-btn-${ord.id}`}
                                  onClick={() =>
                                    onNavigateTarget({ tab: 'menu', subView: 'courier_tracking' })
                                  }
                                  className="min-h-8 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Truck className="w-3 h-3 shrink-0" />
                                  <span>Canlı izlə</span>
                                </button>
                              )}

                              {linkedCallout.status !== 'calling' && (
                                <button
                                  type="button"
                                  data-testid={`notif-add-personal-courier-btn-${ord.id}`}
                                  disabled={alreadySaved}
                                  onClick={() => handleSavePersonalFromNotif(linkedCallout)}
                                  className={`min-h-8 px-2 rounded-lg border text-[10px] font-extrabold inline-flex items-center gap-1 ${
                                    alreadySaved
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 text-emerald-700 dark:text-emerald-300 cursor-default'
                                      : 'bg-white dark:bg-slate-900 border-sky-300 text-sky-800 dark:text-sky-200 cursor-pointer'
                                  }`}
                                >
                                  <UserPlus className="w-3 h-3 shrink-0" />
                                  <span>{alreadySaved ? 'Saxlanılıb' : 'Şəxsi kuryer'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        <button
                          type="button"
                          data-testid={`notif-order-worker-chat-btn-${ord.id}`}
                          onClick={() => {
                            markNotificationsRead([item.id], accountUid);
                            setReadVersion((v) => v + 1);
                            onNavigateTarget({ tab: 'market_chat', orderId: ord.id });
                          }}
                          className="w-full min-h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                          <span>Usta ilə chat</span>
                        </button>
                      </div>
                    );
                  })()}
                </div>
              </div>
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
              {selectedNotif.marketAcceptOrderId ? (
                <button
                  type="button"
                  data-testid={`notif-modal-accept-contact-btn-${selectedNotif.marketAcceptOrderId}`}
                  onClick={() => handleAcceptMarketContact(selectedNotif)}
                  className="flex-1 min-h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Əlaqəni qəbul et</span>
                </button>
              ) : (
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
              )}
            </div>
          </div>
        </ModalSheet>
      )}
    </div>
  );
}
