import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Store, Truck } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  estimateRoadDistanceKm,
  fetchRoadRoute,
  type RoadRouteResult,
} from '../../../services/mobilityService.ts';
import {
  MARKET_STORES,
  loadAllMarketStores,
  loadCustomMarketProducts,
  type JobListing,
  type MaterialDeliveryMethod,
} from '../../../services/worklifeStore.ts';

interface WorkerMaterialOrderPickerProps {
  job: JobListing;
  defaultOpen?: boolean;
  onRequestOpenInMenu?: (job: JobListing) => void;
  onSendMaterialOrder: (
    job: JobListing,
    storeId: string,
    storeName: string,
    itemsSummary: string,
    totalAmount: number,
    deliveryMethod: MaterialDeliveryMethod,
    paymentMethod: 'wallet' | 'm10' | 'gpay' | 'card' | 'cash'
  ) => void;
}

export function WorkerMaterialOrderPicker({
  job,
  defaultOpen = false,
  onRequestOpenInMenu,
  onSendMaterialOrder,
}: WorkerMaterialOrderPickerProps) {
  const { locale, t } = useI18n();
  const [showPicker, setShowPicker] = useState(defaultOpen);

  const [roadRoutesByStore, setRoadRoutesByStore] = useState<Record<string, RoadRouteResult>>({});

  const storesInRadius = useMemo(() => {
    const allSorted = loadAllMarketStores()
      .map((s) => ({
        store: s,
        distKm:
          roadRoutesByStore[s.id]?.distanceKm ??
          estimateRoadDistanceKm(job.exactCoords, s.coords, 'driving'),
      }))
      .sort((a, b) => a.distKm - b.distKm);
    const nearby = allSorted.filter((x) => x.distKm <= 16);
    return nearby.length > 0 ? nearby : allSorted;
  }, [job.exactCoords, roadRoutesByStore]);

  const exactLat = job.exactCoords.lat;
  const exactLng = job.exactCoords.lng;

  useEffect(() => {
    const allStores = loadAllMarketStores();
    if (allStores.length === 0) return;
    const controller = new AbortController();
    allStores.forEach((s) => {
      void fetchRoadRoute(
        { lat: exactLat, lng: exactLng },
        s.coords,
        controller.signal,
        'driving'
      ).then((route) => {
        if (!controller.signal.aborted) {
          setRoadRoutesByStore((prev) =>
            prev[s.id] === route ? prev : { ...prev, [s.id]: route }
          );
        }
      });
    });
    return () => controller.abort();
  }, [exactLat, exactLng]);

  const [selectedStoreId, setSelectedStoreId] = useState<string>(() => {
    const match = storesInRadius.find((x) =>
      x.store.products.some((p) => p.category === job.professionId)
    );
    return match?.store.id ?? storesInRadius[0]?.store.id ?? MARKET_STORES[0].id;
  });

  const [pickedItems, setPickedItems] = useState<Record<string, number>>({});
  const [customMaterialNote, setCustomMaterialNote] = useState('');
  const [customBudget, setCustomBudget] = useState('25');
  const [deliveryMethod, setDeliveryMethod] = useState<MaterialDeliveryMethod>('delivery');
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'm10' | 'gpay' | 'card' | 'cash'>(
    'wallet'
  );

  if (job.showMarketsToWorker === false) {
    return (
      <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
        İşsahibi bu sifariş üçün yaxınlıqdakı marketləri gizlədib.
      </div>
    );
  }

  const chosenStore =
    storesInRadius.find((x) => x.store.id === selectedStoreId)?.store ??
    storesInRadius[0]?.store ??
    MARKET_STORES[0];

  const customForStore = loadCustomMarketProducts().filter((cp) => cp.storeId === chosenStore.id);

  const allCatalogItems = [
    ...customForStore.map((cp) => ({
      id: cp.id,
      name: cp.nameAz,
      price: cp.price,
    })),
    ...chosenStore.products.map((p) => ({
      id: p.id,
      name: locale === 'ru' ? p.nameRu : locale === 'en' ? p.nameEn : p.nameAz,
      price: p.price,
    })),
  ];

  const pickedList = allCatalogItems.filter((p) => (pickedItems[p.id] ?? 0) > 0);
  const pickedTotal = pickedList.reduce((acc, p) => acc + p.price * (pickedItems[p.id] ?? 0), 0);

  const summaryParts = pickedList.map((p) => `${p.name} x${pickedItems[p.id]}`);
  if (customMaterialNote.trim()) summaryParts.push(customMaterialNote.trim());
  const finalSummary = summaryParts.join(', ');
  const finalAmount =
    pickedTotal > 0 ? pickedTotal : Math.max(1, Math.round(Number(customBudget) || 25));

  return (
    <div className="space-y-2">
      <button
        type="button"
        data-testid="worker-open-material-menu-btn"
        onClick={() => {
          if (onRequestOpenInMenu) {
            onRequestOpenInMenu(job);
            return;
          }
          setShowPicker((v) => !v);
        }}
        className="w-full min-h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Store className="w-4 h-4" />
        <span>
          {showPicker
            ? 'Market menyusunu bağla'
            : `${t('map.sendMaterialList')} (${storesInRadius.length} market)`}
        </span>
      </button>

      {showPicker && (
        <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 space-y-2.5">
          <div className="space-y-1">
            <p className="text-[11px] font-extrabold text-amber-900 dark:text-amber-200">
              1. İş ünvanına yaxın marketi seçin ({storesInRadius.length} mağaza ≤ 12 km):
            </p>
            <div className="space-y-1">
              {storesInRadius.map(({ store, distKm }) => {
                const active = chosenStore.id === store.id;
                return (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => {
                      setSelectedStoreId(store.id);
                      setPickedItems({});
                    }}
                    className={`w-full text-left p-2 rounded-lg border text-[11px] flex items-center justify-between gap-2 cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-500 font-extrabold'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 font-semibold'
                    }`}
                  >
                    <span className="truncate">{store.name}</span>
                    <span className="font-mono text-[10px] shrink-0">
                      {distKm} km · {store.deliveryMinutes} {t('map.etaMin')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              2. Məhsulları seçin və ya siyahını yazın:
            </p>
            <div className="space-y-1">
              {allCatalogItems.map((prod) => {
                const count = pickedItems[prod.id] ?? 0;
                return (
                  <div
                    key={prod.id}
                    className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px]"
                  >
                    <span className="truncate text-slate-800 dark:text-slate-200 flex-1">
                      {prod.name}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {count > 0 && (
                        <button
                          type="button"
                          aria-label={`${prod.name} azalt`}
                          onClick={() =>
                            setPickedItems((prev) => ({
                              ...prev,
                              [prod.id]: Math.max(0, (prev[prod.id] ?? 0) - 1),
                            }))
                          }
                          className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                      )}
                      {count > 0 && (
                        <span className="font-mono font-extrabold text-teal-600 dark:text-teal-400 px-1">
                          x{count}
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label={`${prod.name} əlavə et`}
                        onClick={() =>
                          setPickedItems((prev) => ({
                            ...prev,
                            [prod.id]: (prev[prod.id] ?? 0) + 1,
                          }))
                        }
                        className="min-h-7 px-2 rounded bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 font-bold inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{prod.price} ₼</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <textarea
              rows={2}
              maxLength={220}
              value={customMaterialNote}
              onChange={(e) => setCustomMaterialNote(e.target.value)}
              placeholder="Əlavə lazım olan materiallar (məs: 2 ədəd 16A avtomat, izolyasiya lenti...)"
              className="w-full p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
            />
            {pickedTotal === 0 && (
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-600 dark:text-slate-400">
                  Təxmini büdcə (₼):
                </span>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={customBudget}
                  onChange={(e) => setCustomBudget(e.target.value)}
                  className="w-20 min-h-8 px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-center outline-none"
                />
              </div>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              3. Təhvil üsulunu seçin (məcburidir):
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setDeliveryMethod('pickup')}
                className={`min-h-9 rounded-lg text-[11px] font-extrabold border flex items-center justify-center gap-1 cursor-pointer ${
                  deliveryMethod === 'pickup'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                <span>Özüm götürəcəm</span>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMethod('delivery')}
                className={`min-h-9 rounded-lg text-[11px] font-extrabold border flex items-center justify-center gap-1 cursor-pointer ${
                  deliveryMethod === 'delivery'
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Çatdırılma gərəklidir</span>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              4. Ödəniş üsulunu seçin:
            </p>
            <div className="grid grid-cols-3 gap-1" data-testid="worker-material-payment-methods">
              {[
                { id: 'wallet' as const, label: 'Balans' },
                { id: 'm10' as const, label: 'm10' },
                { id: 'gpay' as const, label: 'Google Pay' },
                { id: 'card' as const, label: 'Kart' },
                { id: 'cash' as const, label: 'Nağd' },
              ].map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id)}
                  className={`min-h-8 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                    paymentMethod === pm.id
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={!finalSummary}
            onClick={() => {
              if (!finalSummary) return;
              onSendMaterialOrder(
                job,
                chosenStore.id,
                chosenStore.name,
                finalSummary,
                finalAmount,
                deliveryMethod,
                paymentMethod
              );
              setPickedItems({});
              setCustomMaterialNote('');
              setShowPicker(false);
            }}
            className="w-full min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
          >
            Sifarişi Təsdiqlə və Marketə Göndər ({finalAmount} ₼)
          </button>
        </div>
      )}
    </div>
  );
}
