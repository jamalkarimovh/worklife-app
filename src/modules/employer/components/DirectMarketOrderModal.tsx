import { useMemo, useState } from 'react';
import { Store } from 'lucide-react';
import type { Coordinates } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  MARKET_STORES,
  createMaterialOrder,
  loadCustomMarketProducts,
  type MaterialDeliveryMethod,
  type ProfessionId,
} from '../../../services/worklifeStore.ts';
import { ModalSheet } from '../../../shared/components/ModalSheet.tsx';
import { useAuth } from '../../auth/AuthModule.tsx';

interface DirectMarketOrderModalProps {
  category: ProfessionId;
  currentCoords?: Coordinates;
  onSubmitted: (summary: string, storeName: string) => void;
  onClose: () => void;
}

export function DirectMarketOrderModal({
  category,
  currentCoords = { lat: 40.4093, lng: 49.8671 },
  onSubmitted,
  onClose,
}: DirectMarketOrderModalProps) {
  const { locale, t } = useI18n();
  const { account, contactPhone } = useAuth();
  const [deliveryMethod, setDeliveryMethod] = useState<MaterialDeliveryMethod>('delivery');
  const [address, setAddress] = useState('Bakı, Nərimanov r.');
  const [customNote, setCustomNote] = useState('');
  const [customBudget, setCustomBudget] = useState('15');

  const { targetStore, items } = useMemo(() => {
    const customProducts = loadCustomMarketProducts();
    const matchedStore =
      MARKET_STORES.find(
        (s) =>
          s.products.some((p) => p.category === category) ||
          customProducts.some((cp) => cp.storeId === s.id && cp.category === category)
      ) ?? MARKET_STORES[0];

    const builtIn = matchedStore.products
      .filter((p) => p.category === category || matchedStore.products.length > 0)
      .map((p) => ({
        id: p.id,
        name: locale === 'ru' ? p.nameRu : locale === 'en' ? p.nameEn : p.nameAz,
        price: p.price,
      }));
    const custom = customProducts
      .filter((cp) => cp.storeId === matchedStore.id)
      .map((cp) => ({
        id: cp.id,
        name: cp.nameAz,
        price: cp.price,
      }));
    return { targetStore: matchedStore, items: [...custom, ...builtIn] };
  }, [category, locale]);

  const submitDirectOrder = (itemSummary: string, price: number) => {
    const now = new globalThis.Date().getTime();
    const directJobNum = 200 + (now % 700);
    createMaterialOrder({
      jobId: `direct_${now}`,
      jobNumber: directJobNum,
      storeId: targetStore.id,
      storeName: targetStore.name,
      workerName: `${account?.displayName || 'İşsahibi'} (Birbaşa)`,
      workerPhone: contactPhone,
      workerProfession: category,
      employerName: account?.displayName || 'İşsahibi',
      jobAddress: deliveryMethod === 'delivery' ? address.trim() || 'Bakı' : undefined,
      jobCoords: deliveryMethod === 'delivery' ? currentCoords : undefined,
      itemsSummary: itemSummary,
      totalAmount: Math.max(1, Math.round(price)),
      deliveryMethod,
      paymentMethod: 'cash',
      workerConfirmed: true,
      actorUid: account?.uid ?? 'employer_direct',
    });
    onSubmitted(itemSummary, targetStore.name);
  };

  return (
    <ModalSheet
      title={`${t(`prof.${category}`)} · ${targetStore.name}`}
      icon={<Store className="w-4 h-4 text-amber-600" />}
      headerClassName="bg-amber-50/70 dark:bg-amber-950/30"
      panelClassName="border-amber-300 dark:border-amber-700"
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setDeliveryMethod('pickup')}
            className={`min-h-9 rounded-xl text-[11px] font-extrabold border cursor-pointer ${
              deliveryMethod === 'pickup'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            Özüm götürəcəm
          </button>
          <button
            type="button"
            onClick={() => setDeliveryMethod('delivery')}
            className={`min-h-9 rounded-xl text-[11px] font-extrabold border cursor-pointer ${
              deliveryMethod === 'delivery'
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            Çatdırılma
          </button>
        </div>

        {deliveryMethod === 'delivery' && (
          <input
            type="text"
            maxLength={140}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Çatdırılma ünvanınız"
            className="w-full min-h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none"
          />
        )}

        <div className="space-y-1.5">
          {items.map((prod) => (
            <div
              key={prod.id}
              className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
            >
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                {prod.name}
              </span>
              <button
                type="button"
                onClick={() => submitDirectOrder(prod.name, prod.price)}
                className="min-h-8 px-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
              >
                Sifariş et ({prod.price} ₼)
              </button>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Siyahıdan kənar xüsusi material sifarişi:
          </p>
          <div className="flex gap-1.5">
            <input
              type="text"
              maxLength={160}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Lazım olan malı yazın..."
              className="flex-1 min-h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none"
            />
            <input
              type="number"
              min={1}
              max={5000}
              aria-label="Təxmini məbləğ"
              value={customBudget}
              onChange={(e) => setCustomBudget(e.target.value)}
              className="w-16 min-h-9 px-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white text-center outline-none"
            />
            <button
              type="button"
              disabled={!customNote.trim()}
              onClick={() => {
                if (!customNote.trim()) return;
                submitDirectOrder(customNote.trim(), Number(customBudget) || 15);
              }}
              className="min-h-9 px-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold disabled:opacity-40 cursor-pointer"
            >
              Göndər
            </button>
          </div>
        </div>
      </div>
    </ModalSheet>
  );
}
