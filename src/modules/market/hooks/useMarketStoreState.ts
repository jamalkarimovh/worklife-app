import { useEffect, useMemo, useState } from 'react';
import { MARKET_SUBSCRIPTION_TIERS, type PortalId } from '../../../core/countryConfig.ts';
import {
  MARKET_STORES,
  getOrCreateCourierQrSession,
  getTodayMarketAcceptedCount,
  loadCourierCallouts,
  loadCustomMarketProducts,
  loadMarketPromotions,
  subscribeWorkLifeState,
  type CourierCallout,
  type CourierQrSession,
  type CustomMarketProduct,
  type MarketPromotion,
  type MaterialOrder,
} from '../../../services/worklifeStore.ts';
import { useAuth } from '../../auth/AuthModule.tsx';

export function useMarketStoreState(activePortal: PortalId, orders: MaterialOrder[]) {
  const { account, contactPhone, whatsappPhone } = useAuth();
  const isMarketOwner = activePortal === 'market';
  const marketTier = account?.marketSubscriptionTier ?? 'standart';
  const marketTierConfig = MARKET_SUBSCRIPTION_TIERS[marketTier] ?? MARKET_SUBSCRIPTION_TIERS.standart;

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
      setPromos(loadMarketPromotions());
      setCustomProducts(loadCustomMarketProducts());
      setCallouts(loadCourierCallouts());
      setStandbyCourier(getOrCreateCourierQrSession());
    });
  }, []);

  const managedStore = useMemo(
    () =>
      managedStoreId === 'all'
        ? MARKET_STORES[0]
        : MARKET_STORES.find((s) => s.id === managedStoreId) ?? MARKET_STORES[0],
    [managedStoreId]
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

  const marketLimitReached =
    marketTierConfig.dailyOrderLimit !== null &&
    todayMarketAccepted >= marketTierConfig.dailyOrderLimit;

  return {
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
