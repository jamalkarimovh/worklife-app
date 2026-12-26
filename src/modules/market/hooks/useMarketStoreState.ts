import { useEffect, useMemo, useState } from 'react';
import { MARKET_SUBSCRIPTION_TIERS, type PortalId } from '../../../core/countryConfig.ts';
import {
  getOrCreateCourierQrSession,
  getTodayMarketAcceptedCount,
  loadAllMarketStores,
  loadCourierCallouts,
  loadCustomMarketProducts,
  loadMarketPromotions,
  subscribeWorkLifeState,
  type CourierCallout,
  type CourierQrSession,
  type CustomMarketProduct,
  type MarketPromotion,
  type MarketStoreItem,
  type MaterialOrder,
} from '../../../services/worklifeStore.ts';
import { useAuth } from '../../auth/AuthModule.tsx';

export function useMarketStoreState(activePortal: PortalId, orders: MaterialOrder[]) {
  const { account, contactPhone, whatsappPhone } = useAuth();
  const isMarketOwner = activePortal === 'market';
  const marketTier = account?.marketSubscriptionTier ?? 'standart';
  const marketTierConfig = MARKET_SUBSCRIPTION_TIERS[marketTier] ?? MARKET_SUBSCRIPTION_TIERS.standart;

  const [allStores, setAllStores] = useState<MarketStoreItem[]>(() => loadAllMarketStores());
  const [managedStoreId, setManagedStoreId] = useState<string>('all');
  const [promos, setPromos] = useState<MarketPromotion[]>(() => loadMarketPromotions());
  const [customProducts, setCustomProducts] = useState<CustomMarketProduct[]>(() =>
    loadCustomMarketProducts()
  );
  const [callouts, setCallouts] = useState<CourierCallout[]>(() => loadCourierCallouts());
  const [standbyCourier, setStandbyCourier] = useState<CourierQrSession>(() =>
    getOrCreateCourierQrSession()
  );

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setAllStores(loadAllMarketStores());
      setPromos(loadMarketPromotions());
      setCustomProducts(loadCustomMarketProducts());
      setCallouts(loadCourierCallouts());
      setStandbyCourier(getOrCreateCourierQrSession());
    });
  }, []);

  const managedStore = useMemo(
    () =>
      managedStoreId === 'all'
        ? allStores[0]
        : allStores.find((s) => s.id === managedStoreId) ?? allStores[0],
    [allStores, managedStoreId]
  );

  const scopedOrders = useMemo(
    () => (managedStoreId === 'all' ? orders : orders.filter((o) => o.storeId === managedStoreId)),
    [managedStoreId, orders]
  );

  const scopedCallouts = useMemo(
    () =>
      managedStoreId === 'all'
        ? callouts
        : callouts.filter((c) => c.storeId === managedStoreId),
    [callouts, managedStoreId]
  );

  const activePromos = useMemo(() => promos.filter((p) => p.active), [promos]);

  const requestedOrders = useMemo(
    () => scopedOrders.filter((o) => o.status === 'requested'),
    [scopedOrders]
  );

  const pendingOrdersCount = useMemo(
    () => scopedOrders.filter((o) => o.status === 'requested' || o.status === 'employer_approved').length,
    [scopedOrders]
  );

  const courierTrackingOrders = useMemo(
    () =>
      scopedOrders.filter(
        (o) =>
          o.status === 'dispatched' &&
          o.deliveryMethod !== 'pickup' &&
          Boolean(o.qrScannedAtIso)
      ),
    [scopedOrders]
  );

  const totalRevenue = useMemo(
    () =>
      scopedOrders
        .filter((o) => o.status !== 'requested' && o.status !== 'rejected')
        .reduce((acc, o) => acc + o.totalAmount, 0),
    [scopedOrders]
  );

  const todayMarketAccepted = useMemo(
    () => getTodayMarketAcceptedCount(orders, managedStoreId === 'all' ? undefined : managedStoreId),
    [managedStoreId, orders]
  );

  // Item #1: Subscriptions are disabled — no daily market order cap
  const effectiveMarketTierConfig = {
    ...marketTierConfig,
    dailyOrderLimit: null as number | null,
  };
  const marketLimitReached = false;

  return {
    account,
    contactPhone,
    whatsappPhone,
    isMarketOwner,
    marketTierConfig: effectiveMarketTierConfig,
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
    callouts,
    setCallouts,
    standbyCourier,
    scopedOrders,
    scopedCallouts,
    requestedOrders,
    pendingOrdersCount,
    courierTrackingOrders,
    totalRevenue,
    todayMarketAccepted,
    marketLimitReached,
  };
}
