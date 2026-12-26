import { Clock, MapPin, Megaphone, Package, PhoneCall, Plus, Store, Truck } from 'lucide-react';
import { MARKET_STORES, type MarketStoreItem } from '../../../services/worklifeStore.ts';

interface MarketOwnerHeroProps {
  store: MarketStoreItem;
  allStores?: MarketStoreItem[];
  managedStoreId: string;
  onSelectStoreId: (id: string) => void;
  marketName?: string;
  marketAddress?: string;
  marketHours?: string;
  contactPhone: string;
  whatsappPhone?: string;
  activePromosCount: number;
  pendingOrdersCount: number;
  activeCouriersCount: number;
  totalRevenue: number;
  marketTierTitle: string;
  todayMarketAccepted: number;
  dailyOrderLimit: number | null;
  marketLimitReached: boolean;
  courierTrackingCount: number;
  onTogglePromoForm: () => void;
  onToggleProductForm: () => void;
  onToggleStoreForm?: () => void;
  onOpenTrackingModal: () => void;
  onOpenPromosModal?: () => void;
  onOpenPendingWorkers?: () => void;
  onOpenActiveCouriersModal?: () => void;
  onOpenRevenueModal?: () => void;
  onProceedToMap?: () => void;
}

export function MarketOwnerHero({
  store,
  allStores = MARKET_STORES,
  managedStoreId,
  onSelectStoreId,
  marketName,
  marketAddress,
  marketHours,
  contactPhone,
  whatsappPhone,
  activePromosCount,
  pendingOrdersCount,
  activeCouriersCount,
  totalRevenue,
  marketTierTitle,
  todayMarketAccepted,
  dailyOrderLimit,
  marketLimitReached,
  courierTrackingCount,
  onTogglePromoForm,
  onToggleProductForm,
  onToggleStoreForm,
  onOpenTrackingModal,
  onOpenPromosModal,
  onOpenPendingWorkers,
  onOpenActiveCouriersModal,
  onOpenRevenueModal,
  onProceedToMap,
}: MarketOwnerHeroProps) {
  const displayTitle =
    managedStoreId === 'all' && marketName ? marketName : store.name;
  const displayAddress =
    managedStoreId === 'all' && marketAddress ? marketAddress : store.address;

  return (
    <div className="space-y-3">
      <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500 via-amber-500 to-orange-500 dark:from-amber-600 dark:via-amber-600 dark:to-orange-700 text-slate-950 dark:text-white shadow-md space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <span className="px-2 py-0.5 rounded-full bg-slate-950/15 dark:bg-black/30 text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
              <Store className="w-3 h-3" />
              <span>Market Sahibi Paneli</span>
            </span>
            <h1 className="font-display text-base font-extrabold leading-tight truncate">
              {displayTitle}
            </h1>
            <p className="text-[11px] font-semibold opacity-90 flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{displayAddress}</span>
            </p>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] font-bold opacity-90 pt-0.5">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {marketHours || '08:30 – 21:00'}
              </span>
              <span className="inline-flex items-center gap-1">
                <PhoneCall className="w-3 h-3" />
                {contactPhone}
              </span>
              {whatsappPhone && <span>WA: {whatsappPhone}</span>}
            </div>
          </div>

          {onProceedToMap && (
            <button
              type="button"
              onClick={onProceedToMap}
              className="min-h-8 px-2.5 rounded-xl bg-slate-950 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <MapPin className="w-3 h-3 text-amber-400" />
              <span>Xəritə</span>
            </button>
          )}
        </div>

        {/* Branch Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => onSelectStoreId('all')}
            className={`min-h-7 px-2.5 rounded-lg text-[10.5px] font-bold shrink-0 cursor-pointer transition-colors ${
              managedStoreId === 'all'
                ? 'bg-slate-950 text-white'
                : 'bg-white/40 dark:bg-black/25 text-slate-900 dark:text-white hover:bg-white/60'
            }`}
          >
            Bütün filiallar
          </button>
          {allStores.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onSelectStoreId(st.id)}
              className={`min-h-7 px-2.5 rounded-lg text-[10.5px] font-bold shrink-0 cursor-pointer transition-colors ${
                managedStoreId === st.id
                  ? 'bg-slate-950 text-white'
                  : 'bg-white/40 dark:bg-black/25 text-slate-900 dark:text-white hover:bg-white/60'
              }`}
            >
              {st.name.split(' ')[0]} #{idx + 1}
            </button>
          ))}
          {onToggleStoreForm && (
            <button
              type="button"
              data-testid="toggle-create-store-btn"
              onClick={onToggleStoreForm}
              className="min-h-7 px-2.5 rounded-lg bg-slate-950/85 text-amber-300 text-[10.5px] font-extrabold shrink-0 inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Yeni Mağaza</span>
            </button>
          )}
        </div>

        {/* Responsive 2x2 / 4-col Interactive KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          <button
            type="button"
            data-testid="market-hero-promos-btn"
            onClick={onOpenPromosModal}
            className="p-2 rounded-xl bg-white/60 hover:bg-white/80 dark:bg-black/30 dark:hover:bg-black/45 border border-slate-950/15 dark:border-white/20 backdrop-blur-xs text-center transition-colors cursor-pointer"
          >
            <p className="font-mono text-sm font-extrabold">{activePromosCount}</p>
            <p className="text-[9.5px] font-extrabold opacity-95 underline decoration-dotted underline-offset-2">
              Reklam
            </p>
          </button>
          <button
            type="button"
            data-testid="market-hero-pending-btn"
            onClick={onOpenPendingWorkers}
            className="p-2 rounded-xl bg-white/60 hover:bg-white/80 dark:bg-black/30 dark:hover:bg-black/45 border border-slate-950/15 dark:border-white/20 backdrop-blur-xs text-center transition-colors cursor-pointer"
          >
            <p className="font-mono text-sm font-extrabold">{pendingOrdersCount}</p>
            <p className="text-[9.5px] font-extrabold opacity-95 underline decoration-dotted underline-offset-2">
              Gözləyən
            </p>
          </button>
          <button
            type="button"
            data-testid="market-hero-couriers-btn"
            onClick={onOpenActiveCouriersModal}
            className="p-2 rounded-xl bg-white/60 hover:bg-white/80 dark:bg-black/30 dark:hover:bg-black/45 border border-slate-950/15 dark:border-white/20 backdrop-blur-xs text-center transition-colors cursor-pointer"
          >
            <p className="font-mono text-sm font-extrabold">{activeCouriersCount}</p>
            <p className="text-[9.5px] font-extrabold opacity-95 underline decoration-dotted underline-offset-2">
              Yoldakı Kuryer
            </p>
          </button>
          <button
            type="button"
            data-testid="market-hero-revenue-btn"
            onClick={onOpenRevenueModal}
            className="p-2 rounded-xl bg-white/60 hover:bg-white/80 dark:bg-black/30 dark:hover:bg-black/45 border border-slate-950/15 dark:border-white/20 backdrop-blur-xs text-center transition-colors cursor-pointer"
          >
            <p className="font-mono text-sm font-extrabold">{totalRevenue} ₼</p>
            <p className="text-[9.5px] font-extrabold opacity-95 underline decoration-dotted underline-offset-2">
              Təsdiqli Dövriyyə
            </p>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            onClick={onTogglePromoForm}
            className="min-h-9 rounded-xl bg-slate-950 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Megaphone className="w-3.5 h-3.5 text-amber-400" />
            <span>Reklam Yarat</span>
          </button>
          <button
            type="button"
            onClick={onToggleProductForm}
            className="min-h-9 rounded-xl bg-white text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-teal-600" />
            <span>Məhsul Əlavə Et</span>
          </button>
        </div>

        {courierTrackingCount > 0 && (
          <button
            type="button"
            onClick={onOpenTrackingModal}
            className="w-full min-h-10 rounded-xl bg-yellow-300 hover:bg-yellow-200 border border-yellow-500 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <Truck className="w-4 h-4 text-amber-800 animate-pulse" />
            <span>Kuryer yoldadır ({courierTrackingCount}) — İzlə</span>
          </button>
        )}
      </div>

      {/* Daily Limit Banner */}
      <div
        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
          marketLimitReached
            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800'
            : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
        }`}
      >
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-amber-600" />
            <span>
              {marketTierTitle} · Günlük Satış/Sifariş Limiti:{' '}
              {dailyOrderLimit === null
                ? 'Limitsiz'
                : `${todayMarketAccepted} / ${dailyOrderLimit}`}
            </span>
          </p>
          {marketLimitReached && (
            <p className="text-[10px] font-semibold text-rose-700 dark:text-rose-300">
              Günlük limit doldu. Daha çox sifariş qəbulu üçün Profil → Market PRO/ULTRA seçin.
            </p>
          )}
        </div>
        <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-700 font-mono text-[10px] font-extrabold text-amber-800 dark:text-amber-300 shrink-0">
          {dailyOrderLimit === null ? '∞' : `${todayMarketAccepted}/${dailyOrderLimit}`}
        </span>
      </div>
    </div>
  );
}
