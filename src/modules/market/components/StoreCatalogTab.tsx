import { useMemo, useState } from 'react';
import { Clock, MapPin, Phone, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  MARKET_STORES,
  type CustomMarketProduct,
  type JobListing,
  type MarketStoreItem,
} from '../../../services/worklifeStore.ts';

interface StoreCatalogTabProps {
  isMarketOwner: boolean;
  managedStoreId: string;
  activeJob?: JobListing;
  customProducts: CustomMarketProduct[];
  onOrderProduct: (store: MarketStoreItem, name: string, price: number) => void;
  onDeleteCustomProduct: (productId: string) => void;
  onContactParty: (store: MarketStoreItem, party: 'worker' | 'employer') => void;
}

export function StoreCatalogTab({
  isMarketOwner,
  managedStoreId,
  activeJob,
  customProducts,
  onOrderProduct,
  onDeleteCustomProduct,
  onContactParty,
}: StoreCatalogTabProps) {
  const { locale, t } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const cleanQuery = searchQuery.trim().toLowerCase();

  const visibleStores = useMemo(() => {
    if (!cleanQuery) return MARKET_STORES;
    return MARKET_STORES.filter((store) => {
      const storeHit =
        store.name.toLowerCase().includes(cleanQuery) ||
        store.address.toLowerCase().includes(cleanQuery);
      const productHit = store.products.some(
        (p) =>
          p.nameAz.toLowerCase().includes(cleanQuery) ||
          p.nameEn.toLowerCase().includes(cleanQuery) ||
          p.nameRu.toLowerCase().includes(cleanQuery)
      );
      const customHit = customProducts.some(
        (cp) => cp.storeId === store.id && cp.nameAz.toLowerCase().includes(cleanQuery)
      );
      return storeHit || productHit || customHit;
    });
  }, [cleanQuery, customProducts]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Mağaza və ya material axtar..."
          className="w-full min-h-9 pl-8 pr-3 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
        />
      </div>

      {!activeJob && (
        <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-3 py-2 rounded-xl">
          Material sifarişi göndərmək üçün xəritədə açıq və ya aktiv bir iş elanı olmalıdır.
        </p>
      )}

      {visibleStores.map((store) => {
        const specialty =
          locale === 'ru'
            ? store.specialtyRu
            : locale === 'en'
              ? store.specialtyEn
              : store.specialtyAz;

        const extraProducts = customProducts.filter((cp) => cp.storeId === store.id);
        const isMyStore = isMarketOwner && store.id === managedStoreId;

        return (
          <div
            key={store.id}
            className={`p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border space-y-3 ${
              isMyStore
                ? 'border-amber-400 dark:border-amber-700'
                : 'border-slate-200/90 dark:border-slate-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {store.name}
                  </h2>
                  {isMyStore && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9.5px] font-bold">
                      Mənim Mağazam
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
            </div>

            <div className="space-y-1.5">
              {extraProducts.map((cp) => (
                <div
                  key={cp.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl bg-teal-50/60 dark:bg-teal-950/20 border border-teal-200/80 dark:border-teal-800"
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate block">
                      {cp.nameAz}
                    </span>
                    <span className="text-[10px] font-bold text-teal-700 dark:text-teal-300">
                      {t(`prof.${cp.category}`)} · Yeni məhsul
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOrderProduct(store, cp.nameAz, cp.price)}
                      className="min-h-8 px-2.5 rounded-lg bg-teal-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span>{cp.price} ₼</span>
                      <Plus className="w-3 h-3" />
                    </button>
                    {isMarketOwner && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomProduct(cp.id)}
                        aria-label="Məhsulu sil"
                        className="min-w-8 min-h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {store.products.map((prod) => {
                const pName =
                  locale === 'ru' ? prod.nameRu : locale === 'en' ? prod.nameEn : prod.nameAz;
                return (
                  <div
                    key={prod.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800"
                  >
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                      {pName}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOrderProduct(store, pName, prod.price)}
                      className="min-h-8 px-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <span>{prod.price} ₼</span>
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onContactParty(store, 'worker')}
                className="min-h-9 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Phone className="w-3 h-3" />
                <span className="truncate">{t('mkt.contactWorker')}</span>
              </button>
              <button
                type="button"
                onClick={() => onContactParty(store, 'employer')}
                className="min-h-9 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Phone className="w-3 h-3" />
                <span className="truncate">{t('mkt.contactEmployer')}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
