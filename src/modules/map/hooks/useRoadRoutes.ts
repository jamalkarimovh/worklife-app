import { useEffect, useMemo, useState } from 'react';
import type { Coordinates } from '../../../core/countryConfig.ts';
import { fetchRoadRoute, type RoadRouteResult, type TravelMode } from '../../../services/mobilityService.ts';
import { MARKET_STORES, type CourierCallout, type MaterialOrder } from '../../../services/worklifeStore.ts';

export function useRoadRoutes(params: {
  isWorker: boolean;
  isDelivery: boolean;
  isOnline: boolean;
  userPos: Coordinates;
  activeWorkerTargetCoords?: Coordinates;
  travelMode?: TravelMode;
  courierCallouts: CourierCallout[];
  selectedCourierCalloutStoreId: string | null;
  courierDispatchedOrders: MaterialOrder[];
}) {
  const {
    isWorker,
    isDelivery,
    isOnline,
    userPos,
    activeWorkerTargetCoords,
    travelMode = 'driving',
    courierCallouts,
    selectedCourierCalloutStoreId,
    courierDispatchedOrders,
  } = params;

  const workerRouteKey =
    isWorker && isOnline && activeWorkerTargetCoords
      ? `${travelMode}:${userPos.lat.toFixed(4)},${userPos.lng.toFixed(4)}->${activeWorkerTargetCoords.lat.toFixed(4)},${activeWorkerTargetCoords.lng.toFixed(4)}`
      : null;

  const [workerRouteEntry, setWorkerRouteEntry] = useState<{
    key: string;
    route: RoadRouteResult;
  } | null>(null);
  const [courierRoadRoutes, setCourierRoadRoutes] = useState<Record<string, RoadRouteResult>>({});
  const [deliveryOrderRoutes, setDeliveryOrderRoutes] = useState<Record<string, RoadRouteResult>>(
    {}
  );

  // Worker road route for selected job
  useEffect(() => {
    if (!workerRouteKey || !activeWorkerTargetCoords) return;

    const controller = new AbortController();
    void fetchRoadRoute(userPos, activeWorkerTargetCoords, controller.signal, travelMode).then(
      (route) => {
        if (!controller.signal.aborted) {
          setWorkerRouteEntry({ key: workerRouteKey, route });
        }
      }
    );
    return () => controller.abort();
  }, [workerRouteKey, userPos, activeWorkerTargetCoords, travelMode]);

  // Courier callout routes
  useEffect(() => {
    if (!isDelivery) return;

    const targets = courierCallouts.filter(
      (c) =>
        c.status !== 'arrived' &&
        (c.status === 'accepted_viewing' ||
          c.status === 'en_route' ||
          c.storeId === selectedCourierCalloutStoreId)
    );
    if (targets.length === 0) return;

    const controller = new AbortController();
    targets.forEach((c) => {
      void fetchRoadRoute(userPos, c.storeCoords, controller.signal).then((route) => {
        if (!controller.signal.aborted) {
          setCourierRoadRoutes((prev) => ({ ...prev, [c.id]: route }));
        }
      });
    });

    return () => controller.abort();
  }, [isDelivery, courierCallouts, selectedCourierCalloutStoreId, userPos]);

  // Courier active dispatched delivery road routes (store -> worker job site)
  useEffect(() => {
    if (!isDelivery || courierDispatchedOrders.length === 0) return;

    const controller = new AbortController();
    courierDispatchedOrders.forEach((ord) => {
      if (!ord.jobCoords) return;
      const store = MARKET_STORES.find((s) => s.id === ord.storeId) ?? MARKET_STORES[0];
      void fetchRoadRoute(store.coords, ord.jobCoords, controller.signal).then((route) => {
        if (!controller.signal.aborted) {
          setDeliveryOrderRoutes((prev) => ({ ...prev, [ord.id]: route }));
        }
      });
    });

    return () => controller.abort();
  }, [isDelivery, courierDispatchedOrders]);

  const activeRoadRoute =
    workerRouteKey && workerRouteEntry?.key === workerRouteKey ? workerRouteEntry.route : null;

  const activeCourierRoadRoutes = useMemo(() => {
    if (!isDelivery) return {};
    const validIds = new Set(courierCallouts.filter((c) => c.status !== 'arrived').map((c) => c.id));
    const filtered: Record<string, RoadRouteResult> = {};
    for (const [id, route] of Object.entries(courierRoadRoutes)) {
      if (validIds.has(id)) filtered[id] = route;
    }
    return filtered;
  }, [isDelivery, courierCallouts, courierRoadRoutes]);

  const activeDeliveryOrderRoutes = useMemo(
    () => (isDelivery && courierDispatchedOrders.length > 0 ? deliveryOrderRoutes : {}),
    [isDelivery, courierDispatchedOrders.length, deliveryOrderRoutes]
  );

  return {
    activeRoadRoute,
    courierRoadRoutes: activeCourierRoadRoutes,
    deliveryOrderRoutes: activeDeliveryOrderRoutes,
  };
}
