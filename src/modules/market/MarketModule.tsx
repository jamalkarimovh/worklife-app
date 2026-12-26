import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  MapPin,
  Megaphone,
  MessageSquare,
  PhoneCall,
  Send,
  Star,
  Trash2,
  Truck,
  Wallet,
  Wrench,
  XCircle,
} from 'lucide-react';
import { QrScannerModal } from '../../components/ui/QrTools.tsx';
import type { PortalId } from '../../core/countryConfig.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../core/security.ts';
import {
  addCustomMarketProduct,
  advanceMaterialOrderStatus,
  cancelCourierCallout,
  createCourierCallout,
  createCustomMarketStore,
  createMarketPromotion,
  createMaterialOrder,
  deleteCustomMarketProduct,
  deleteCustomMarketStore,
  deleteMarketPromotion,
  dispatchMaterialOrderToCourier,
  loadAllMarketStores,
  rejectMaterialOrder,
  sendMaterialOrderMessage,
  sendPersonalDirectMessage,
  toggleMarketPromotion,
  updateCustomMarketProduct,
  type CustomMarketProduct,
  type JobListing,
  type MarketStoreItem,
  type MaterialOrder,
} from '../../services/worklifeStore.ts';
import { AvatarBadge } from '../../shared/components/AvatarBadge.tsx';
import { ModalSheet } from '../../shared/components/ModalSheet.tsx';
import { buildSafeTelHref, buildSafeWhatsAppHref } from '../../shared/utils/contactLinks.ts';
import { CourierFleetTab } from './components/CourierFleetTab.tsx';
import { CourierTrackingModal } from './components/CourierTrackingModal.tsx';
import { MarketOwnerHero } from './components/MarketOwnerHero.tsx';
import { MaterialOrdersTab } from './components/MaterialOrdersTab.tsx';
import { ProductCreatorForm } from './components/ProductCreatorForm.tsx';
import { PromoCreatorForm } from './components/PromoCreatorForm.tsx';
import { PromotionsStrip } from './components/PromotionsStrip.tsx';
import { StoreCatalogTab } from './components/StoreCatalogTab.tsx';
import { StoreCreatorForm } from './components/StoreCreatorForm.tsx';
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
    allStores,
    setAllStores,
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

  const [ownerTab, setOwnerTab] = useState<'orders' | 'couriers'>('orders');
  const [showPromoForm, setShowPromoForm] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [showStoreForm, setShowStoreForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CustomMarketProduct | null>(null);
  const [showCourierTrackingModal, setShowCourierTrackingModal] = useState(false);
  const [showPromosModal, setShowPromosModal] = useState(false);
  const [showPendingWorkersModal, setShowPendingWorkersModal] = useState(false);
  const [showActiveCouriersModal, setShowActiveCouriersModal] = useState(false);
  const [showRevenueModal, setShowRevenueModal] = useState(false);
  const [contactTarget, setContactTarget] = useState<{
    store: MarketStoreItem;
    party: 'worker' | 'employer';
  } | null>(null);
  const [contactMessageDraft, setContactMessageDraft] = useState('');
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

  const resolvedContactInfo = (() => {
    if (!contactTarget) return null;
    const approvedWorker = activeJob?.reservations.find((r) => r.status === 'approved');
    if (contactTarget.party === 'worker') {
      return {
        label: 'Usta',
        peerId: approvedWorker?.workerId ?? `worker_${contactTarget.store.id}`,
        name: approvedWorker?.workerName ?? `${contactTarget.store.name} · Usta`,
        phone: approvedWorker?.contactPhone ?? contactTarget.store.phone ?? contactPhone,
        whatsapp: approvedWorker?.whatsappPhone ?? contactTarget.store.whatsapp ?? whatsappPhone,
        proxy: contactTarget.store.maskedProxy,
      };
    }
    return {
      label: 'İşsahibi',
      peerId: activeJob?.employerId ?? `employer_${contactTarget.store.id}`,
      name: activeJob?.employerName ?? `${contactTarget.store.name} · İşsahibi`,
      phone: contactTarget.store.phone ?? contactPhone,
      whatsapp: contactTarget.store.whatsapp ?? whatsappPhone,
      proxy: contactTarget.store.maskedProxy,
    };
  })();

  return (
    <div className="p-4 space-y-4">
      {isMarketOwner ? (
        <MarketOwnerHero
          store={managedStore}
          allStores={allStores}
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
            setShowStoreForm(false);
            setEditingProduct(null);
          }}
          onToggleProductForm={() => {
            setEditingProduct(null);
            setShowProductForm((v) => !v);
            setShowPromoForm(false);
            setShowStoreForm(false);
          }}
          onToggleStoreForm={() => {
            setShowStoreForm((v) => !v);
            setShowPromoForm(false);
            setShowProductForm(false);
            setEditingProduct(null);
          }}
          onOpenTrackingModal={() => setShowCourierTrackingModal(true)}
          onOpenPromosModal={() => setShowPromosModal(true)}
          onOpenPendingWorkers={() => setShowPendingWorkersModal(true)}
          onOpenActiveCouriersModal={() => setShowActiveCouriersModal(true)}
          onOpenRevenueModal={() => setShowRevenueModal(true)}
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

      {isMarketOwner && showStoreForm && (
        <StoreCreatorForm
          defaultPhone={contactPhone}
          defaultWhatsapp={whatsappPhone}
          onCreate={(payload) => {
            const created = createCustomMarketStore({
              ...payload,
              ownerUid: account?.uid,
            });
            setAllStores(loadAllMarketStores());
            setManagedStoreId(created.id);
            setShowStoreForm(false);
            setOwnerTab('orders');
            onShowToast(`${created.name} yaradıldı və xəritəyə əlavə edildi!`);
          }}
          onCancel={() => setShowStoreForm(false)}
        />
      )}

      {isMarketOwner && showPromoForm && (
        <PromoCreatorForm
          storeName={managedStore.name}
          onCreate={({ title, badgeText, description, photoDataUrl }) => {
            const next = createMarketPromotion({
              storeId: managedStore.id,
              storeName: managedStore.name,
              title,
              badgeText,
              description:
                description || `${managedStore.address} · Ustalar üçün sürətli çatdırılma`,
              photoDataUrl,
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

      {isMarketOwner && (showProductForm || editingProduct) && (
        <ProductCreatorForm
          key={editingProduct?.id ?? 'new-product'}
          storeName={managedStore.name}
          editingProduct={editingProduct}
          onCreate={({ nameAz, price, category, photoDataUrl, inStock, stockQty }) => {
            if (editingProduct) {
              const next = updateCustomMarketProduct(editingProduct.id, {
                nameAz,
                price,
                category,
                photoDataUrl,
                inStock,
                stockQty,
              });
              setCustomProducts(next);
              setEditingProduct(null);
              setShowProductForm(false);
              onShowToast(`${nameAz} yeniləndi!`);
            } else {
              const next = addCustomMarketProduct({
                storeId: managedStore.id,
                nameAz,
                price,
                category,
                photoDataUrl,
                inStock,
                stockQty,
              });
              setCustomProducts(next);
              setShowProductForm(false);
              onShowToast(`${nameAz} mağaza vitrininə əlavə edildi!`);
            }
          }}
          onCancel={() => {
            setShowProductForm(false);
            setEditingProduct(null);
          }}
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
            disabled
            aria-disabled="true"
            aria-selected={false}
            data-testid="market-tab-catalog-disabled"
            title="Gələcəkdə aktiv ediləcək"
            className="min-h-8 px-1 py-1 rounded-lg text-[9.5px] font-bold text-slate-400 dark:text-slate-500 bg-slate-200/60 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 cursor-not-allowed flex flex-col items-center justify-center leading-tight"
          >
            <span className="inline-flex items-center gap-0.5 truncate max-w-full">
              <Lock className="w-2.5 h-2.5 shrink-0 text-amber-500" />
              <span className="truncate">Vitrin & Reklam</span>
            </span>
            <span className="text-[8px] font-semibold text-amber-600 dark:text-amber-400 truncate max-w-full">
              Gələcəkdə aktiv ediləcək
            </span>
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

      {(!isMarketOwner || ownerTab === 'orders') && (
        <StoreCatalogTab
          stores={allStores}
          orders={scopedOrders}
          isMarketOwner={isMarketOwner}
          managedStoreId={managedStore.id}
          activeJob={activeJob}
          customProducts={customProducts}
          onOrderProduct={handleOrderProduct}
          onEditCustomProduct={(product) => {
            setEditingProduct(product);
            setShowProductForm(true);
            setShowPromoForm(false);
            setShowStoreForm(false);
          }}
          onDeleteCustomProduct={(id) => {
            setCustomProducts(deleteCustomMarketProduct(id));
            onShowToast('Məhsul kataloqdan silindi');
          }}
          onDeleteCustomStore={(storeId) => {
            deleteCustomMarketStore(storeId);
            setAllStores(loadAllMarketStores());
            if (managedStoreId === storeId) setManagedStoreId('all');
            onShowToast('Mağaza silindi');
          }}
          onContactParty={(store, party) => {
            setContactTarget({ store, party });
            setContactMessageDraft('');
          }}
          onSendOrderReply={(orderId, text) => {
            const senderRole =
              activePortal === 'market'
                ? 'market'
                : activePortal === 'employer'
                  ? 'employer'
                  : 'worker';
            onOrdersChanged(sendMaterialOrderMessage(orderId, senderRole, text));
            onShowToast('Mesaj çatdırıldı');
          }}
        />
      )}

      {contactTarget && resolvedContactInfo && (
        <ModalSheet
          title={`${resolvedContactInfo.label} ilə əlaqə · ${contactTarget.store.name}`}
          icon={<PhoneCall className="w-4 h-4 text-teal-600" />}
          onClose={() => setContactTarget(null)}
        >
          <div className="space-y-3" data-testid="market-contact-party-modal">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
              <p className="font-extrabold text-slate-900 dark:text-white">
                {resolvedContactInfo.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Qorunan əlaqə kodu: <span className="font-mono font-bold">{resolvedContactInfo.proxy}</span>
              </p>
              {resolvedContactInfo.phone && (
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Telefon: <span className="font-semibold">{resolvedContactInfo.phone}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {buildSafeTelHref(resolvedContactInfo.phone) && (
                <a
                  href={buildSafeTelHref(resolvedContactInfo.phone) ?? '#'}
                  data-testid="market-contact-call-link"
                  className="min-h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Zəng et</span>
                </a>
              )}
              {buildSafeWhatsAppHref(resolvedContactInfo.whatsapp || resolvedContactInfo.phone) && (
                <a
                  href={
                    buildSafeWhatsAppHref(
                      resolvedContactInfo.whatsapp || resolvedContactInfo.phone
                    ) ?? '#'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="market-contact-whatsapp-link"
                  className="min-h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const text = contactMessageDraft.trim();
                if (!text) return;
                sendPersonalDirectMessage({
                  threadId: `dm_market_${resolvedContactInfo.peerId}`,
                  senderUid: account?.uid ?? 'market_user',
                  senderName: account?.displayName ?? contactTarget.store.name,
                  text,
                  peerIdIfNew: resolvedContactInfo.peerId,
                  peerNameIfNew: resolvedContactInfo.name,
                  peerRoleIfNew: resolvedContactInfo.label,
                });
                setContactMessageDraft('');
                setContactTarget(null);
                onShowToast(`${resolvedContactInfo.name} ünvanına mesaj göndərildi!`);
              }}
              className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800"
            >
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                Tətbiq içi birbaşa mesaj göndər
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  data-testid="market-contact-msg-input"
                  maxLength={240}
                  value={contactMessageDraft}
                  onChange={(e) => setContactMessageDraft(e.target.value)}
                  placeholder="Material, qiymət və ya çatdırılma haqqında yazın..."
                  className="flex-1 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
                <button
                  type="submit"
                  data-testid="market-contact-msg-send"
                  className="min-h-10 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Göndər</span>
                </button>
              </div>
            </form>
          </div>
        </ModalSheet>
      )}

      {showCourierTrackingModal && (
        <CourierTrackingModal
          orders={courierTrackingOrders}
          onClose={() => setShowCourierTrackingModal(false)}
          onProceedToMap={onProceedToMap}
        />
      )}

      {showPendingWorkersModal && (() => {
        const pendingWorkerOrders = scopedOrders.filter(
          (o) => o.status === 'requested' || o.status === 'employer_approved'
        );
        return (
          <ModalSheet
            title={`Gözləyən Usta Müraciətləri (${pendingWorkerOrders.length})`}
            icon={<Wrench className="w-4 h-4 text-amber-600" />}
            closeLabel="Bağla"
            onClose={() => setShowPendingWorkersModal(false)}
          >
            <div data-testid="market-pending-workers-modal" className="space-y-3">
              <button
                type="button"
                data-testid="market-pending-workers-back-btn"
                onClick={() => setShowPendingWorkersModal(false)}
                className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Geri qayıt</span>
              </button>

              {pendingWorkerOrders.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                  Hazırda marketlə əlaqəyə girən gözləyən usta yoxdur.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {pendingWorkerOrders.map((ord) => (
                    <div
                      key={ord.id}
                      data-testid={`market-pending-worker-card-${ord.id}`}
                      className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2"
                    >
                      <div className="flex items-start gap-2.5">
                        <AvatarBadge
                          name={ord.workerName}
                          avatarUrl={ord.workerAvatarUrl}
                          sizeClassName="w-10 h-10 rounded-full shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                              {ord.workerName}
                            </p>
                            <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold shrink-0">
                              #{ord.jobNumber}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-slate-600 dark:text-slate-300">
                            {ord.workerProfession && (
                              <span className="font-semibold">
                                {t(`prof.${ord.workerProfession}`)}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-bold">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {(typeof ord.workerRating === 'number' && Number.isFinite(ord.workerRating)
                                ? ord.workerRating
                                : 4.9
                              ).toFixed(1)}
                            </span>
                            <span className="font-mono font-bold text-teal-700 dark:text-teal-300">
                              {ord.totalAmount} ₼
                            </span>
                          </div>
                          {ord.workerPhone && (
                            <p className="text-[11px] text-slate-700 dark:text-slate-200 flex items-center gap-1">
                              <PhoneCall className="w-3 h-3 text-teal-600 shrink-0" />
                              <span>{ord.workerPhone}</span>
                            </p>
                          )}
                          {ord.jobAddress && (
                            <p className="text-[11px] text-slate-700 dark:text-slate-200 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                              <span>{ord.jobAddress}</span>
                            </p>
                          )}
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 pt-0.5">
                            {ord.itemsSummary}
                          </p>
                        </div>
                      </div>

                      {ord.status === 'requested' && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            data-testid={`pending-worker-approve-${ord.id}`}
                            onClick={() => {
                              onOrdersChanged(
                                advanceMaterialOrderStatus(
                                  ord.id,
                                  'employer_approved',
                                  'market',
                                  'Market sifarişi təsdiqlədi və materialları hazırlayır.'
                                )
                              );
                              onShowToast('Usta müraciəti təsdiqləndi');
                            }}
                            className="min-h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Təsdiqlə</span>
                          </button>
                          <button
                            type="button"
                            data-testid={`pending-worker-reject-${ord.id}`}
                            onClick={() => {
                              onOrdersChanged(
                                rejectMaterialOrder(
                                  ord.id,
                                  'market',
                                  'Sifariş mağaza tərəfindən imtina edildi.'
                                )
                              );
                              onShowToast('Müraciət imtina edildi');
                            }}
                            className="min-h-9 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>İmtina</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </ModalSheet>
        );
      })()}

      {showPromosModal && (
        <ModalSheet
          title={`Reklamlar (${activePromos.length})`}
          icon={<Megaphone className="w-4 h-4 text-amber-600" />}
          closeLabel="Bağla"
          onClose={() => setShowPromosModal(false)}
        >
          <div data-testid="market-promos-modal" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowPromosModal(false)}
                className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Geri qayıt</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPromosModal(false);
                  setShowPromoForm(true);
                }}
                className="min-h-8 px-3 rounded-xl bg-amber-500 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>Reklam Yarat</span>
              </button>
            </div>

            {promos.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                Hazırda aktiv reklam elanı yoxdur.
              </div>
            ) : (
              <div className="space-y-2">
                {promos.map((pr) => (
                  <div
                    key={pr.id}
                    className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[9.5px] font-extrabold">
                          {pr.badgeText}
                        </span>
                        <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                          {pr.storeName}
                        </span>
                      </div>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {pr.title}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 whitespace-pre-line">
                        {pr.description}
                      </p>
                      {pr.photoDataUrl && isSafeImageUrl(pr.photoDataUrl) && (
                        <img
                          src={pr.photoDataUrl}
                          alt={pr.title}
                          className="mt-1.5 w-full max-h-40 rounded-lg object-cover border border-amber-200 dark:border-amber-800"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPromos(toggleMarketPromotion(pr.id))}
                        className={`min-h-8 px-2 rounded-lg text-[10px] font-bold cursor-pointer ${
                          pr.active
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {pr.active ? 'Aktiv' : 'Deaktiv'}
                      </button>
                      <button
                        type="button"
                        aria-label="Reklamı sil"
                        onClick={() => {
                          setPromos(deleteMarketPromotion(pr.id));
                          onShowToast('Reklam silindi');
                        }}
                        className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ModalSheet>
      )}

      {showActiveCouriersModal && (
        <ModalSheet
          title={`Yoldakı Kuryerlər (${courierTrackingOrders.length})`}
          icon={<Truck className="w-4 h-4 text-sky-600" />}
          closeLabel="Bağla"
          onClose={() => setShowActiveCouriersModal(false)}
        >
          <div data-testid="market-active-couriers-modal" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowActiveCouriersModal(false)}
                className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Geri qayıt</span>
              </button>
              {onProceedToMap && (
                <button
                  type="button"
                  onClick={() => {
                    setShowActiveCouriersModal(false);
                    onProceedToMap();
                  }}
                  className="min-h-8 px-3 rounded-xl bg-sky-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Xəritədə izlə</span>
                </button>
              )}
            </div>

            {courierTrackingOrders.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                Hazırda yolda olan kuryer çatdırılması yoxdur.
              </div>
            ) : (
              <div className="space-y-2">
                {courierTrackingOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-extrabold text-slate-900 dark:text-white truncate">
                        {ord.courierName || 'Təyin edilmiş Kuryer'}
                      </p>
                      <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-extrabold shrink-0">
                        #{ord.jobNumber} · {ord.totalAmount} ₼
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      Usta: <span className="font-bold">{ord.workerName}</span> · {ord.itemsSummary}
                    </p>
                    {ord.jobAddress && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                        <span>{ord.jobAddress}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </ModalSheet>
      )}

      {showRevenueModal && (() => {
        const confirmedOrders = scopedOrders.filter(
          (o) => o.status !== 'requested' && o.status !== 'rejected'
        );
        return (
          <ModalSheet
            title={`Təsdiqli Dövriyyə (${totalRevenue} ₼)`}
            icon={<Wallet className="w-4 h-4 text-emerald-600" />}
            closeLabel="Bağla"
            onClose={() => setShowRevenueModal(false)}
          >
            <div data-testid="market-revenue-modal" className="space-y-3">
              <button
                type="button"
                onClick={() => setShowRevenueModal(false)}
                className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Geri qayıt</span>
              </button>

              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
                <div>
                  <p className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                    Cəmi təsdiqli dövriyyə
                  </p>
                  <p className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                    {totalRevenue} ₼
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  {confirmedOrders.length} sifariş
                </span>
              </div>

              {confirmedOrders.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                  Hələ təsdiqlənmiş satış/dövriyyə qeydi yoxdur.
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                  {confirmedOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="font-extrabold text-slate-900 dark:text-white truncate">
                          #{ord.jobNumber} · {ord.storeName}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                          {ord.itemsSummary}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Usta: {ord.workerName} · Ödəniş: {(ord.paymentMethod || 'cash').toUpperCase()}
                        </p>
                      </div>
                      <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 shrink-0">
                        +{ord.totalAmount} ₼
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </ModalSheet>
        );
      })()}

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
