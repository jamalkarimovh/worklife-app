import { useMemo, useRef, useState } from 'react';
import {
  Clock,
  Lock,
  MapPin,
  MessageSquare,
  Phone,
  RotateCcw,
  Search,
  Send,
  Star,
  User,
  X,
} from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { storageGet, storageSet } from '../../../core/storage.ts';
import {
  MARKET_STORES,
  loadPersonalMessageThreadsForUser,
  type CustomMarketProduct,
  type JobListing,
  type MarketStoreItem,
  type MaterialOrder,
} from '../../../services/worklifeStore.ts';
import { AvatarBadge } from '../../../shared/components/AvatarBadge.tsx';
import { useOptionalAuth } from '../../auth/AuthContext.tsx';

const DISMISSED_STORE_CARDS_KEY = 'worklife_dismissed_market_store_cards_v1';
const DISMISSED_STORE_CONTACTS_KEY = 'worklife_dismissed_market_contacts_v1';

interface StoreContactEntry {
  id: string;
  orderId?: string;
  personName: string;
  avatarUrl?: string;
  roleLabel: string;
  phone?: string;
  summary: string;
  messages: Array<{ id: string; senderLabel: string; text: string; time: string }>;
}

interface StoreCatalogTabProps {
  stores?: MarketStoreItem[];
  orders?: MaterialOrder[];
  isMarketOwner: boolean;
  managedStoreId: string;
  activeJob?: JobListing;
  customProducts: CustomMarketProduct[];
  onOrderProduct: (store: MarketStoreItem, name: string, price: number) => void;
  onEditCustomProduct?: (product: CustomMarketProduct) => void;
  onDeleteCustomProduct: (productId: string) => void;
  onDeleteCustomStore?: (storeId: string) => void;
  onContactParty: (store: MarketStoreItem, party: 'worker' | 'employer') => void;
  onSendOrderReply?: (orderId: string, text: string) => void;
}

function loadStringList(key: string): string[] {
  const raw = storageGet<unknown>(key, []);
  return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [];
}

export function StoreCatalogTab({
  stores = MARKET_STORES,
  orders = [],
  isMarketOwner,
  managedStoreId,
  activeJob: _activeJob,
  customProducts: _customProducts,
  onOrderProduct: _onOrderProduct,
  onEditCustomProduct: _onEditCustomProduct,
  onDeleteCustomProduct: _onDeleteCustomProduct,
  onDeleteCustomStore: _onDeleteCustomStore,
  onContactParty,
  onSendOrderReply,
}: StoreCatalogTabProps) {
  void _activeJob;
  void _customProducts;
  void _onOrderProduct;
  void _onEditCustomProduct;
  void _onDeleteCustomProduct;
  void _onDeleteCustomStore;

  const { locale, t } = useI18n();

  const [dismissedStoreIds, setDismissedStoreIds] = useState<string[]>(() =>
    loadStringList(DISMISSED_STORE_CARDS_KEY)
  );
  const [dismissedContactIds, setDismissedContactIds] = useState<string[]>(() =>
    loadStringList(DISMISSED_STORE_CONTACTS_KEY)
  );
  const [expandedContactId, setExpandedContactId] = useState<string | null>(null);
  const [replyDraftByOrder, setReplyDraftByOrder] = useState<Record<string, string>>({});
  const [swipeState, setSwipeState] = useState<{ key: string; offsetX: number } | null>(null);
  const swipeGestureRef = useRef<{
    key: string;
    startX: number;
    startY: number;
    lockedAxis: 'none' | 'x' | 'y';
    currentX: number;
  } | null>(null);

  const auth = useOptionalAuth();
  const currentUid = auth?.account?.uid ?? '';
  const ordersRevision = orders.length;
  const personalThreads = useMemo(
    () => (currentUid && ordersRevision >= 0 ? loadPersonalMessageThreadsForUser(currentUid) : []),
    [currentUid, ordersRevision]
  );

  const dismissStoreCard = (storeId: string) => {
    setDismissedStoreIds((prev) => {
      if (prev.includes(storeId)) return prev;
      const next = [...prev, storeId];
      storageSet(DISMISSED_STORE_CARDS_KEY, next);
      return next;
    });
  };

  const restoreDismissedStores = () => {
    setDismissedStoreIds([]);
    storageSet(DISMISSED_STORE_CARDS_KEY, []);
  };

  const dismissContactEntry = (entryId: string) => {
    setDismissedContactIds((prev) => {
      if (prev.includes(entryId)) return prev;
      const next = [...prev, entryId];
      storageSet(DISMISSED_STORE_CONTACTS_KEY, next);
      return next;
    });
    if (expandedContactId === entryId) {
      setExpandedContactId(null);
    }
  };

  const visibleStores = useMemo(
    () => stores.filter((st) => !dismissedStoreIds.includes(st.id)),
    [stores, dismissedStoreIds]
  );

  const getStoreContacts = (store: MarketStoreItem): StoreContactEntry[] => {
    const entries: StoreContactEntry[] = [];

    for (const ord of orders) {
      if (ord.storeId !== store.id) continue;
      const entryId = `order_${ord.id}`;
      if (dismissedContactIds.includes(entryId)) continue;
      const msgs = (ord.messages ?? []).map((m, idx) => ({
        id: `${ord.id}_m_${idx}`,
        senderLabel:
          m.sender === 'worker'
            ? ord.workerName || 'Usta'
            : m.sender === 'employer'
              ? ord.employerName || 'İşsahibi'
              : m.sender === 'delivery'
                ? ord.courierName || 'Kuryer'
                : store.name,
        text: m.text,
        time: m.time || '',
      }));
      entries.push({
        id: entryId,
        orderId: ord.id,
        personName: ord.workerName || 'Usta',
        avatarUrl: ord.workerAvatarUrl,
        roleLabel: ord.workerProfession
          ? `${t(`prof.${ord.workerProfession}`)} · #${ord.jobNumber}`
          : `Usta · #${ord.jobNumber}`,
        phone: ord.workerPhone,
        summary: ord.itemsSummary || 'Marketlə əlaqə',
        messages: msgs,
      });
    }

    for (const dm of personalThreads) {
      const matchesStore =
        dm.id.includes(store.id) ||
        dm.peerId.includes(store.id) ||
        dm.peerName.toLowerCase().includes(store.name.toLowerCase());
      if (!matchesStore) continue;
      const entryId = `dm_${dm.id}`;
      if (dismissedContactIds.includes(entryId)) continue;
      entries.push({
        id: entryId,
        personName: dm.peerName,
        roleLabel: dm.peerRoleLabel || 'Şəxsi əlaqə',
        summary: dm.messages[dm.messages.length - 1]?.text || 'Birbaşa mesaj',
        messages: dm.messages.map((m) => ({
          id: m.id,
          senderLabel: m.senderName,
          text: m.text,
          time: m.time || '',
        })),
      });
    }

    return entries;
  };

  const makeSwipeRightHandlers = (key: string, threshold: number, onDismiss: () => void) => ({
    onTouchStart: (e: React.TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      swipeGestureRef.current = {
        key,
        startX: touch.clientX,
        startY: touch.clientY,
        lockedAxis: 'none',
        currentX: 0,
      };
    },
    onTouchMove: (e: React.TouchEvent) => {
      const touch = e.touches[0];
      const g = swipeGestureRef.current;
      if (!touch || !g || g.key !== key) return;
      const dx = touch.clientX - g.startX;
      const dy = touch.clientY - g.startY;
      if (g.lockedAxis === 'none') {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        g.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      }
      if (g.lockedAxis !== 'x') return;
      if (dx > 0) {
        g.currentX = dx;
        setSwipeState({ key, offsetX: dx });
      }
    },
    onTouchEnd: () => {
      const g = swipeGestureRef.current;
      swipeGestureRef.current = null;
      if (g && g.key === key && g.lockedAxis === 'x' && g.currentX >= threshold) {
        setSwipeState(null);
        onDismiss();
      } else {
        setSwipeState(null);
      }
    },
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      swipeGestureRef.current = {
        key,
        startX: e.clientX,
        startY: e.clientY,
        lockedAxis: 'none',
        currentX: 0,
      };
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const g = swipeGestureRef.current;
      if (!g || g.key !== key) return;
      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      if (g.lockedAxis === 'none') {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        g.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      }
      if (g.lockedAxis !== 'x') return;
      if (dx > 0) {
        g.currentX = dx;
        setSwipeState({ key, offsetX: dx });
      }
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const g = swipeGestureRef.current;
      swipeGestureRef.current = null;
      if (g && g.key === key && g.lockedAxis === 'x' && g.currentX >= threshold) {
        setSwipeState(null);
        onDismiss();
      } else {
        setSwipeState(null);
      }
    },
  });

  return (
    <div className="space-y-3">
      {/* Deactivated Search Bar with "Gələcəkdə aktiv ediləcək" notice */}
      <div
        data-testid="market-search-disabled-wrapper"
        className="p-2.5 rounded-2xl bg-slate-100/90 dark:bg-slate-900/80 border border-dashed border-slate-300 dark:border-slate-700 space-y-1.5 opacity-85"
      >
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            disabled
            readOnly
            value=""
            data-testid="market-search-disabled-input"
            aria-label="Mağaza və ya material axtar (Gələcəkdə aktiv ediləcək)"
            placeholder="Mağaza və ya material axtar..."
            className="w-full min-h-9 pl-8 pr-9 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-400 cursor-not-allowed outline-none"
          />
          <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
        <p
          data-testid="market-search-coming-soon"
          className="text-[10.5px] font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1 px-1"
        >
          <Lock className="w-3 h-3 shrink-0" />
          <span>Gələcəkdə aktiv ediləcək</span>
        </p>
      </div>

      {dismissedStoreIds.length > 0 && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px]">
          <span className="text-slate-500 dark:text-slate-400">
            {dismissedStoreIds.length} mağaza gizlədildi
          </span>
          <button
            type="button"
            data-testid="restore-dismissed-stores-btn"
            onClick={restoreDismissedStores}
            className="font-bold text-teal-600 dark:text-teal-400 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Hamısını göstər</span>
          </button>
        </div>
      )}

      {visibleStores.map((store) => {
        const specialty =
          locale === 'ru'
            ? store.specialtyRu
            : locale === 'en'
              ? store.specialtyEn
              : store.specialtyAz;

        const isMyStore = isMarketOwner && store.id === managedStoreId;
        const contacts = getStoreContacts(store);
        const cardSwipeKey = `store_${store.id}`;
        const cardOffsetX = swipeState?.key === cardSwipeKey ? swipeState.offsetX : 0;
        const storeSwipeHandlers = makeSwipeRightHandlers(cardSwipeKey, 85, () =>
          dismissStoreCard(store.id)
        );

        return (
          <div key={store.id} className="relative rounded-2xl overflow-hidden">
            {cardOffsetX > 0 && (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-rose-500/90 text-white flex items-center pl-4 text-xs font-extrabold pointer-events-none"
                style={{ opacity: Math.min(1, cardOffsetX / 90) }}
              >
                <span className="inline-flex items-center gap-1">
                  <X className="w-4 h-4" />
                  <span>Sil</span>
                </span>
              </div>
            )}

            <div
              data-testid={`store-card-${store.id}`}
              {...storeSwipeHandlers}
              style={{
                transform: cardOffsetX > 0 ? `translateX(${cardOffsetX}px)` : undefined,
                opacity: cardOffsetX > 0 ? Math.max(0.4, 1 - cardOffsetX / 180) : undefined,
                touchAction: 'pan-y',
              }}
              className={`relative p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border space-y-3 transition-transform ${
                isMyStore
                  ? 'border-amber-400 dark:border-amber-700'
                  : 'border-slate-200/90 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {store.name}
                    </h2>
                    {isMyStore && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9.5px] font-bold">
                        Mənim Mağazam
                      </span>
                    )}
                    {store.isCustom && (
                      <span className="px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 text-[9.5px] font-bold">
                        Yeni Filial
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{specialty}</p>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {store.rating}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {store.deliveryMinutes} {t('map.etaMin')}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3" />
                      {store.address}
                    </span>
                  </div>
                </div>

                {/* Small top-right X button to dismiss store card */}
                <button
                  type="button"
                  data-testid={`store-card-dismiss-btn-${store.id}`}
                  aria-label={`${store.name} kartını bağla`}
                  title="Bağla / Sil"
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissStoreCard(store.id);
                  }}
                  className="w-7 h-7 min-w-7 min-h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* People / Workers who contacted this Market + their messages on tap */}
              <div
                data-testid={`store-contacts-section-${store.id}`}
                className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800"
              >
                <p className="text-[10.5px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <User className="w-3 h-3 text-teal-600" />
                  <span>Marketlə əlaqəyə girən şəxslər ({contacts.length})</span>
                </p>

                {contacts.length === 0 ? (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 px-2 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/60">
                    Bu mağaza ilə hələ əlaqəyə girən şəxs yoxdur.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {contacts.map((entry) => {
                      const isExpanded = expandedContactId === entry.id;
                      const entrySwipeKey = `contact_${entry.id}`;
                      const entryOffsetX = swipeState?.key === entrySwipeKey ? swipeState.offsetX : 0;
                      const contactSwipeHandlers = makeSwipeRightHandlers(entrySwipeKey, 65, () =>
                        dismissContactEntry(entry.id)
                      );

                      return (
                        <div key={entry.id} className="relative rounded-xl overflow-hidden">
                          {entryOffsetX > 0 && (
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-rose-500/90 text-white flex items-center pl-3 text-[11px] font-extrabold pointer-events-none"
                              style={{ opacity: Math.min(1, entryOffsetX / 75) }}
                            >
                              <X className="w-3.5 h-3.5 mr-1" />
                              <span>Sil</span>
                            </div>
                          )}

                          <div
                            data-testid={`store-contact-card-${entry.id}`}
                            {...contactSwipeHandlers}
                            onTouchStart={(e) => {
                              e.stopPropagation();
                              contactSwipeHandlers.onTouchStart(e);
                            }}
                            onTouchMove={(e) => {
                              e.stopPropagation();
                              contactSwipeHandlers.onTouchMove(e);
                            }}
                            onTouchEnd={(e) => {
                              e.stopPropagation();
                              contactSwipeHandlers.onTouchEnd();
                            }}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              contactSwipeHandlers.onPointerDown(e);
                            }}
                            onPointerMove={(e) => {
                              e.stopPropagation();
                              contactSwipeHandlers.onPointerMove(e);
                            }}
                            onPointerUp={(e) => {
                              e.stopPropagation();
                              contactSwipeHandlers.onPointerUp(e);
                            }}
                            style={{
                              transform: entryOffsetX > 0 ? `translateX(${entryOffsetX}px)` : undefined,
                              opacity: entryOffsetX > 0 ? Math.max(0.4, 1 - entryOffsetX / 150) : undefined,
                              touchAction: 'pan-y',
                            }}
                            className="relative p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2"
                          >
                            <div className="flex items-start gap-2">
                              <button
                                type="button"
                                data-testid={`store-contact-open-${entry.id}`}
                                onClick={() =>
                                  setExpandedContactId((prev) => (prev === entry.id ? null : entry.id))
                                }
                                className="flex-1 min-w-0 text-left flex items-start gap-2 cursor-pointer"
                              >
                                <AvatarBadge
                                  name={entry.personName}
                                  avatarUrl={entry.avatarUrl}
                                  sizeClassName="w-8 h-8 rounded-full shrink-0"
                                />
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                      {entry.personName}
                                    </p>
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-teal-600 dark:text-teal-400 shrink-0">
                                      <MessageSquare className="w-3 h-3" />
                                      {entry.messages.length}
                                    </span>
                                  </div>
                                  <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                                    {entry.roleLabel}
                                    {entry.phone ? ` · ${entry.phone}` : ''}
                                  </p>
                                  <p className="text-[11px] text-slate-700 dark:text-slate-300 truncate">
                                    {entry.summary}
                                  </p>
                                </div>
                              </button>

                              <button
                                type="button"
                                data-testid={`store-contact-dismiss-btn-${entry.id}`}
                                aria-label="Əlaqə məlumatını sil"
                                title="Sil"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  dismissContactEntry(entry.id);
                                }}
                                className="w-6 h-6 min-w-6 min-h-6 rounded-md bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>

                            {isExpanded && (
                              <div
                                data-testid={`store-contact-messages-${entry.id}`}
                                className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5"
                              >
                                <p className="text-[10px] font-extrabold uppercase text-teal-700 dark:text-teal-300">
                                  Ustanın marketə yazdığı mesajlar
                                </p>
                                {entry.messages.length === 0 ? (
                                  <p className="text-[11px] text-slate-500 italic">
                                    Hələ yazılı mesaj yoxdur — sifariş məzmunu: {entry.summary}
                                  </p>
                                ) : (
                                  <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
                                    {entry.messages.map((msg) => (
                                      <div
                                        key={msg.id}
                                        className="p-2 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 text-[11px]"
                                      >
                                        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                                          <span className="font-bold text-slate-700 dark:text-slate-200">
                                            {msg.senderLabel}
                                          </span>
                                          <span className="font-mono">{msg.time}</span>
                                        </div>
                                        <p className="text-slate-700 dark:text-slate-200 mt-0.5 break-words">
                                          {msg.text}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {entry.orderId && onSendOrderReply && (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      const text = (replyDraftByOrder[entry.orderId!] || '').trim();
                                      if (!text) return;
                                      onSendOrderReply(entry.orderId!, text);
                                      setReplyDraftByOrder((prev) => ({
                                        ...prev,
                                        [entry.orderId!]: '',
                                      }));
                                    }}
                                    className="flex items-center gap-1.5 pt-1"
                                  >
                                    <input
                                      type="text"
                                      value={replyDraftByOrder[entry.orderId] || ''}
                                      onChange={(e) =>
                                        setReplyDraftByOrder((prev) => ({
                                          ...prev,
                                          [entry.orderId!]: e.target.value,
                                        }))
                                      }
                                      placeholder="Cavab yaz..."
                                      className="flex-1 min-h-8 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white outline-none focus:border-teal-500"
                                    />
                                    <button
                                      type="submit"
                                      aria-label="Cavab göndər"
                                      className="min-h-8 px-2.5 rounded-lg bg-teal-600 text-white text-[11px] font-bold inline-flex items-center justify-center cursor-pointer"
                                    >
                                      <Send className="w-3.5 h-3.5" />
                                    </button>
                                  </form>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  data-testid={`contact-worker-btn-${store.id}`}
                  onClick={() => onContactParty(store, 'worker')}
                  className="min-h-9 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Phone className="w-3 h-3" />
                  <span className="truncate">{t('mkt.contactWorker')}</span>
                </button>
                <button
                  type="button"
                  data-testid={`contact-employer-btn-${store.id}`}
                  onClick={() => onContactParty(store, 'employer')}
                  className="min-h-9 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Phone className="w-3 h-3" />
                  <span className="truncate">{t('mkt.contactEmployer')}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
