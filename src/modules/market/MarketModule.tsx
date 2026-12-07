import { useState } from 'react';
import { QrScannerModal } from '../../components/ui/QrTools.tsx';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import {
  addCustomMarketProduct,
  advanceMaterialOrderStatus,
  cancelCourierCallout,
  createCourierCallout,
  createMarketPromotion,
  createMaterialOrder,
  deleteCustomMarketProduct,
  deleteMarketPromotion,
  dispatchMaterialOrderToCourier,
  rejectMaterialOrder,
  sendMaterialOrderMessage,
  toggleMarketPromotion,
  type JobListing,
  type MarketStoreItem,
  type MaterialOrder,
} from '../../services/worklifeStore.ts';
import { CourierFleetTab } from './components/CourierFleetTab.tsx';
import { CourierTrackingModal } from './components/CourierTrackingModal.tsx';
import { MarketOwnerHero } from './components/MarketOwnerHero.tsx';
import { MaterialOrdersTab } from './components/MaterialOrdersTab.tsx';
import { ProductCreatorForm } from './components/ProductCreatorForm.tsx';
import { PromoCreatorForm } from './components/PromoCreatorForm.tsx';
import { PromotionsStrip } from './components/PromotionsStrip.tsx';
import { StoreCatalogTab } from './components/StoreCatalogTab.tsx';
import { useMarketStoreState } from './hooks/useMarketStoreState.ts';

interface MarketModuleProps {
  activePortal: PortalId;
  jobs: JobListing[];
  orders: MaterialOrder[];
  onOrdersChanged: (next: MaterialOrder[]) => void;
  onProceedToMap?: () => void;
  onShowToast: (msg: string) => void;
}

export function MarketModule({
  activePortal,
  jobs,
  orders,
  onOrdersChanged,
  onProceedToMap,
  onShowToast,
}: MarketModuleProps) {
  const { t } = useI18n();
  const {
    account,
    contactPhone,
    whatsappPhone,
    isMarketOwner,
    marketTierConfig,
    managedStoreId,
    setManagedStoreId,
    managedStore,
    promos,
    setPromos,
    activePromos,
    customProducts,
    setCustomProducts,
    scopedCallouts,
    standbyCourier,
    scopedOrders,
    requestedOrders,
    pendingOrdersCount,
    courierTrackingOrders,
    totalRevenue,
    todayMarketAccepted,
    marketLimitReached,
    setCallouts,
  } = useMarketStoreState(activePortal, orders);

  const [ownerTab, setOwnerTab] = useState<'orders' | 'couriers' | 'catalog'>('orders');
  const [showPromoForm, setShowPromoForm] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [showCourierTrackingModal, setShowCourierTrackingModal] = useState(false);
  const [qrScanTarget, setQrScanTarget] = useState<{
    order: MaterialOrder;
    courierName: string;
  } | null>(null);

  const activeJob = jobs.find((j) => j.status === 'assigned') ?? jobs[0];

  const handleDispatchCourier = (orderId: string, courierName: string, qrCode?: string) => {
    if (marketLimitReached) {
      onShowToast('Günlük market sifariş limitinə çatdınız. Paketi yüksəldin.');
      return;
    }
    const res = dispatchMaterialOrderToCourier(orderId, courierName, qrCode);
    if (!res.ok) {
      onShowToast(res.error || 'Kuryer göndərilərkən xəta baş verdi');
      return;
    }
    onOrdersChanged(res.orders);
    onShowToast(`${courierName} təyin edildi və yola salındı!`);
  };

  const handleOrderProduct = (store: MarketStoreItem, name: string, price: number) => {
    if (!activeJob) {
      onShowToast('Sifariş üçün əvvəlcə xəritədə iş elanı yaradın və ya seçin.');
      return;
    }
    const approvedWorker = activeJob.reservations.find((r) => r.status === 'approved');
    const updated = createMaterialOrder({
      jobId: activeJob.id,
      jobNumber: activeJob.jobNumber,
      storeId: store.id,
      storeName: store.name,
      workerName: approvedWorker?.workerName ?? 'Seçilmiş Usta',
      workerPhone: approvedWorker?.contactPhone,
      workerProfession: activeJob.professionId,
      employerName: activeJob.employerName,
      jobAddress: activeJob.exactAddressNote,
      jobCoords: activeJob.exactCoords,
      itemsSummary: name,
      totalAmount: price,
      actorUid: account?.uid ?? 'market_catalog',
    });
    onOrdersChanged(updated);
    onShowToast(`${name} sifariş siyahısına əlavə edildi`);
  };

  const dispatchableOrders = scopedOrders.filter(
    (o) =>
      o.deliveryMethod !== 'pickup' &&
      (o.status === 'requested' || o.status === 'employer_approved')
  );

  return (
    <div className="p-4 space-y-4">
      {isMarketOwner ? (
        <MarketOwnerHero
          store={managedStore}
          managedStoreId={managedStoreId}
          onSelectStoreId={setManagedStoreId}
          marketName={account?.marketName}
          marketAddress={account?.marketAddress}
          marketHours={account?.marketHours}
          contactPhone={contactPhone}
          whatsappPhone={whatsappPhone}
          activePromosCount={activePromos.length}
          pendingOrdersCount={pendingOrdersCount}
          activeCouriersCount={courierTrackingOrders.length}
          totalRevenue={totalRevenue}
          marketTierTitle={marketTierConfig.title}
          todayMarketAccepted={todayMarketAccepted}
          dailyOrderLimit={marketTierConfig.dailyOrderLimit}
          marketLimitReached={marketLimitReached}
          courierTrackingCount={courierTrackingOrders.length}
          onTogglePromoForm={() => {
            setShowPromoForm((v) => !v);
            setShowProductForm(false);
          }}
          onToggleProductForm={() => {
            setShowProductForm((v) => !v);
            setShowPromoForm(false);
          }}
          onOpenTrackingModal={() => setShowCourierTrackingModal(true)}
          onProceedToMap={onProceedToMap}
        />
      ) : (
        <div className="space-y-1">
          <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
            {t('mkt.heading')}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">{t('mkt.subheading')}</p>
        </div>
      )}

      {isMarketOwner && showPromoForm && (
        <PromoCreatorForm
          storeName={managedStore.name}
          onCreate={({ title, badgeText, description }) => {
            const next = createMarketPromotion({
              storeId: managedStore.id,
              storeName: managedStore.name,
              title,
              badgeText,
              description:
                description || `${managedStore.address} · Ustalar üçün sürətli çatdırılma`,
              coords: managedStore.coords,
              address: managedStore.address,
            });
            setPromos(next);
            setShowPromoForm(false);
            onShowToast('Reklam elanı canlı xəritəyə və vitrinə çıxarıldı!');
          }}
          onCancel={() => setShowPromoForm(false)}
        />
      )}

      {isMarketOwner && showProductForm && (
        <ProductCreatorForm
          storeName={managedStore.name}
          onCreate={({ nameAz, price, category }) => {
            const next = addCustomMarketProduct({
              storeId: managedStore.id,
              nameAz,
              price,
              category,
            });
            setCustomProducts(next);
            setShowProductForm(false);
            onShowToast(`${nameAz} mağaza vitrininə əlavə edildi!`);
          }}
          onCancel={() => setShowProductForm(false)}
        />
      )}

      <PromotionsStrip
        promos={promos}
        isMarketOwner={isMarketOwner}
        onTogglePromo={(id) => setPromos(toggleMarketPromotion(id))}
        onDeletePromo={(id) => {
          setPromos(deleteMarketPromotion(id));
          onShowToast('Reklam silindi');
        }}
      />

      {isMarketOwner && (
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          role="tablist"
          aria-label="Market tabs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={ownerTab === 'orders'}
            onClick={() => setOwnerTab('orders')}
            className={`min-h-8 px-1 rounded-lg text-[10.5px] font-bold truncate cursor-pointer ${
              ownerTab === 'orders'
                ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Sifarişlər ({scopedOrders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={ownerTab === 'couriers'}
            onClick={() => setOwnerTab('couriers')}
            className={`min-h-8 px-1 rounded-lg text-[10.5px] font-bold truncate cursor-pointer ${
              ownerTab === 'couriers'
                ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Kuryerlər ({courierTrackingOrders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={ownerTab === 'catalog'}
            onClick={() => setOwnerTab('catalog')}
            className={`min-h-8 px-1 rounded-lg text-[10.5px] font-bold truncate cursor-pointer ${
              ownerTab === 'catalog'
                ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Vitrin & Reklam
          </button>
        </div>
      )}

      {isMarketOwner && ownerTab === 'couriers' && (
        <CourierFleetTab
          ownerUid={account?.uid ?? 'demo_market_01'}
          managedStore={managedStore}
          storeCallouts={scopedCallouts}
          courierTrackingOrders={courierTrackingOrders}
          dispatchableOrders={dispatchableOrders}
          standbyCourier={standbyCourier}
          marketLimitReached={marketLimitReached}
          onCreateCallout={() => {
            const next = createCourierCallout({
              storeId: managedStore.id,
              storeName: account?.marketName || managedStore.name,
              storeAddress: account?.marketAddress || managedStore.address,
              storeCoords: managedStore.coords,
              storePhone: contactPhone,
            });
            setCallouts(next);
            onShowToast('Kuryerlərə çağırış göndərildi');
          }}
          onCancelCallout={(id) => {
            setCallouts(cancelCourierCallout(id));
            onShowToast('Kuryer çağırışı dayandırıldı');
          }}
          onAssignOrderToCourier={(order, courierName) =>
            handleDispatchCourier(order.id, courierName)
          }
          onProceedToMap={onProceedToMap}
          onShowToast={onShowToast}
        />
      )}

      {activePortal !== 'delivery' && (!isMarketOwner || ownerTab === 'orders') && (
        <MaterialOrdersTab
          activePortal={activePortal}
          isMarketOwner={isMarketOwner}
          orders={scopedOrders}
          requestedOrders={requestedOrders}
          callouts={scopedCallouts}
          standbyCourier={standbyCourier}
          marketLimitReached={marketLimitReached}
          onApproveOrder={(orderId) => {
            onOrdersChanged(
              advanceMaterialOrderStatus(
                orderId,
                'employer_approved',
                isMarketOwner ? 'market' : 'employer',
                isMarketOwner
                  ? 'Market sifarişi təsdiqlədi və materialları hazırlayır.'
                  : 'İşsahibi material smetasını təsdiqlədi.'
              )
            );
            onShowToast('Sifariş təsdiqləndi');
          }}
          onRejectOrder={(orderId) => {
            onOrdersChanged(
              rejectMaterialOrder(
                orderId,
                isMarketOwner ? 'market' : 'employer',
                'Sifariş mağaza/sifarişçi tərəfindən ləğv edildi.'
              )
            );
            onShowToast('Sifariş ləğv edildi');
          }}
          onDispatchPickup={(orderId) => {
            if (marketLimitReached) {
              onShowToast('Günlük market sifariş limitinə çatdınız.');
              return;
            }
            onOrdersChanged(
              advanceMaterialOrderStatus(
                orderId,
                'dispatched',
                'market',
                'Material hazırdır. Usta özü təhvil alacaq.'
              )
            );
            onShowToast('Ustaya bildiriş göndərildi!');
          }}
          onDispatchCourierDirect={(orderId, courierName) =>
            handleDispatchCourier(orderId, courierName)
          }
          onOpenQrScanner={(order, courierName) => setQrScanTarget({ order, courierName })}
          onSendMessage={(orderId, recipient, text) => {
            const prefix = recipient === 'courier' ? '[Karqoya] ' : '[Ustaya] ';
            const senderRole =
              activePortal === 'market'
                ? 'market'
                : activePortal === 'employer'
                  ? 'employer'
                  : 'worker';
            onOrdersChanged(sendMaterialOrderMessage(orderId, senderRole, `${prefix}${text}`));
            onShowToast('Mesaj çatdırıldı');
          }}
        />
      )}

      {(!isMarketOwner || ownerTab === 'catalog') && (
        <StoreCatalogTab
          isMarketOwner={isMarketOwner}
          managedStoreId={managedStore.id}
          activeJob={activeJob}
          customProducts={customProducts}
          onOrderProduct={handleOrderProduct}
          onDeleteCustomProduct={(id) => {
            setCustomProducts(deleteCustomMarketProduct(id));
            onShowToast('Məhsul kataloqdan silindi');
          }}
          onContactParty={(store, party) =>
            onShowToast(
              party === 'worker'
                ? `Usta ilə qorunan əlaqə (${store.maskedProxy}) açıldı`
                : `İşsahibi ilə qorunan əlaqə (${store.maskedProxy}) açıldı`
            )
          }
        />
      )}

      {showCourierTrackingModal && (
        <CourierTrackingModal
          orders={courierTrackingOrders}
          onClose={() => setShowCourierTrackingModal(false)}
          onProceedToMap={onProceedToMap}
        />
      )}

      {qrScanTarget && (
        <QrScannerModal
          orderNumber={qrScanTarget.order.jobNumber}
          workerName={qrScanTarget.order.workerName}
          jobAddress={qrScanTarget.order.jobAddress}
          courierNameOverride={qrScanTarget.courierName}
          onClose={() => setQrScanTarget(null)}
          onScanned={(qrCode, courierName) => {
            handleDispatchCourier(qrScanTarget.order.id, courierName, qrCode);
            setQrScanTarget(null);
          }}
        />
      )}
    </div>
  );
}
