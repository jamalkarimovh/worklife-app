import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Coordinates } from '../../../core/countryConfig.ts';
import {
  clearRoadRouteCache,
  fetchRoadRoute,
  type RoadRouteResult,
  type TravelMode,
} from '../../../services/mobilityService.ts';
import {
  MARKET_STORES,
  loadAllMarketStores,
  type CourierCallout,
  type MaterialOrder,
} from '../../../services/worklifeStore.ts';

export interface EmployerApprovedWorkerRouteTarget {
  key: string;
  workerCoords: Coordinates;
  jobCoords: Coordinates;
}

export interface MarketOrderRouteTarget {
  key: string;
  storeCoords: Coordinates;
  jobCoords: Coordinates;
}

export function useRoadRoutes(params: {
  isWorker: boolean;
  isDelivery: boolean;
  isEmployer?: boolean;
  isMarket?: boolean;
  isOnline: boolean;
  userPos: Coordinates;
  activeWorkerTargetCoords?: Coordinates;
  selectedWorkerMarketCoords?: Coordinates | null;
  approvedJobCoords?: Coordinates | null;
  employerApprovedWorkers?: EmployerApprovedWorkerRouteTarget[];
  marketSelectedOrderRouteTarget?: MarketOrderRouteTarget | null;
  travelMode?: TravelMode;
  courierCallouts: CourierCallout[];
  selectedCourierCalloutStoreId: string | null;
  courierDispatchedOrders: MaterialOrder[];
}) {
  const {
    isWorker,
    isDelivery,
    isEmployer = false,
    isMarket = false,
    isOnline,
    userPos,
    activeWorkerTargetCoords,
    selectedWorkerMarketCoords = null,
    approvedJobCoords = null,
    employerApprovedWorkers = [],
    marketSelectedOrderRouteTarget = null,
    travelMode = 'driving',
    courierCallouts,
    selectedCourierCalloutStoreId,
    courierDispatchedOrders,
  } = params;

  const userLat = userPos.lat;
  const userLng = userPos.lng;
  const workerTargetLat = activeWorkerTargetCoords?.lat;
  const workerTargetLng = activeWorkerTargetCoords?.lng;
  const mktLat = selectedWorkerMarketCoords?.lat;
  const mktLng = selectedWorkerMarketCoords?.lng;
  const jobLat = approvedJobCoords?.lat;
  const jobLng = approvedJobCoords?.lng;
  const mktOrdStoreLat = marketSelectedOrderRouteTarget?.storeCoords.lat;
  const mktOrdStoreLng = marketSelectedOrderRouteTarget?.storeCoords.lng;
  const mktOrdJobLat = marketSelectedOrderRouteTarget?.jobCoords.lat;
  const mktOrdJobLng = marketSelectedOrderRouteTarget?.jobCoords.lng;

  const workerRouteKey =
    isWorker && isOnline && workerTargetLat !== undefined && workerTargetLng !== undefined
      ? `${travelMode}:${userLat.toFixed(4)},${userLng.toFixed(4)}->${workerTargetLat.toFixed(4)},${workerTargetLng.toFixed(4)}`
      : null;

  const workerMarketRouteKey =
    isWorker && mktLat !== undefined && mktLng !== undefined
      ? `driving:${userLat.toFixed(4)},${userLng.toFixed(4)}->${mktLat.toFixed(4)},${mktLng.toFixed(4)}`
      : null;

  const jobToMarketRouteKey =
    isWorker &&
    jobLat !== undefined &&
    jobLng !== undefined &&
    mktLat !== undefined &&
    mktLng !== undefined
      ? `driving:${jobLat.toFixed(4)},${jobLng.toFixed(4)}->${mktLat.toFixed(4)},${mktLng.toFixed(4)}`
      : null;

  const marketOrderRouteKey =
    isMarket &&
    mktOrdStoreLat !== undefined &&
    mktOrdStoreLng !== undefined &&
    mktOrdJobLat !== undefined &&
    mktOrdJobLng !== undefined
      ? `driving:${mktOrdStoreLat.toFixed(4)},${mktOrdStoreLng.toFixed(4)}->${mktOrdJobLat.toFixed(4)},${mktOrdJobLng.toFixed(4)}`
      : null;

  const employerTargetsKey = useMemo(() => {
    if (!isEmployer || employerApprovedWorkers.length === 0) return '';
    return employerApprovedWorkers
      .map(
        (t) =>
          `${t.key}:${t.workerCoords.lat.toFixed(4)},${t.workerCoords.lng.toFixed(4)}->${t.jobCoords.lat.toFixed(4)},${t.jobCoords.lng.toFixed(4)}`
      )
      .join('|');
  }, [isEmployer, employerApprovedWorkers]);

  const courierCalloutsKey = useMemo(() => {
    if (!isDelivery) return '';
    return courierCallouts
      .filter(
        (c) =>
          c.status !== 'arrived' &&
          (c.status === 'accepted_viewing' ||
            c.status === 'en_route' ||
            c.storeId === selectedCourierCalloutStoreId)
      )
      .map(
        (c) =>
          `${c.id}:${userLat.toFixed(4)},${userLng.toFixed(4)}->${c.storeCoords.lat.toFixed(4)},${c.storeCoords.lng.toFixed(4)}`
      )
      .join('|');
  }, [isDelivery, courierCallouts, selectedCourierCalloutStoreId, userLat, userLng]);

  const deliveryOrdersKey = useMemo(() => {
    if (!isDelivery || courierDispatchedOrders.length === 0) return '';
    const stores = loadAllMarketStores();
    return courierDispatchedOrders
      .filter((ord) => Boolean(ord.jobCoords))
      .map((ord) => {
        const store = stores.find((s) => s.id === ord.storeId) ?? stores[0] ?? MARKET_STORES[0];
        return `${ord.id}:${store.coords.lat.toFixed(4)},${store.coords.lng.toFixed(4)}->${ord.jobCoords!.lat.toFixed(4)},${ord.jobCoords!.lng.toFixed(4)}`;
      })
      .join('|');
  }, [isDelivery, courierDispatchedOrders]);

  const [workerRouteEntry, setWorkerRouteEntry] = useState<{
    key: string;
    route: RoadRouteResult;
  } | null>(null);
  const [workerMarketRouteEntry, setWorkerMarketRouteEntry] = useState<{
    key: string;
    route: RoadRouteResult;
  } | null>(null);
  const [jobToMarketRouteEntry, setJobToMarketRouteEntry] = useState<{
    key: string;
    route: RoadRouteResult;
  } | null>(null);
  const [marketOrderRouteEntry, setMarketOrderRouteEntry] = useState<{
    key: string;
    route: RoadRouteResult;
  } | null>(null);
  const [employerApprovedWorkerRoutes, setEmployerApprovedWorkerRoutes] = useState<
    Record<string, RoadRouteResult>
  >({});
  const [courierRoadRoutes, setCourierRoadRoutes] = useState<Record<string, RoadRouteResult>>({});
  const [deliveryOrderRoutes, setDeliveryOrderRoutes] = useState<Record<string, RoadRouteResult>>(
    {}
  );
  const [routeRefreshTick, setRouteRefreshTick] = useState(0);

  const refreshRoutes = useCallback(() => {
    clearRoadRouteCache();
    setRouteRefreshTick((t) => t + 1);
  }, []);

  // Worker driving road route for selected/assigned job
  useEffect(() => {
    if (!workerRouteKey || workerTargetLat === undefined || workerTargetLng === undefined) return;

    const controller = new AbortController();
    void fetchRoadRoute(
      { lat: userLat, lng: userLng },
      { lat: workerTargetLat, lng: workerTargetLng },
      controller.signal,
      travelMode
    ).then((route) => {
      if (!controller.signal.aborted) {
        setWorkerRouteEntry((prev) =>
          prev?.key === workerRouteKey && prev.route === route
            ? prev
            : { key: workerRouteKey, route }
        );
      }
    });
    return () => controller.abort();
  }, [workerRouteKey, userLat, userLng, workerTargetLat, workerTargetLng, travelMode, routeRefreshTick]);

  // Worker -> selected Market driving road route
  useEffect(() => {
    if (!workerMarketRouteKey || mktLat === undefined || mktLng === undefined) return;

    const controller = new AbortController();
    void fetchRoadRoute(
      { lat: userLat, lng: userLng },
      { lat: mktLat, lng: mktLng },
      controller.signal,
      'driving'
    ).then((route) => {
      if (!controller.signal.aborted) {
        setWorkerMarketRouteEntry((prev) =>
          prev?.key === workerMarketRouteKey && prev.route === route
            ? prev
            : { key: workerMarketRouteKey, route }
        );
      }
    });
    return () => controller.abort();
  }, [workerMarketRouteKey, userLat, userLng, mktLat, mktLng, routeRefreshTick]);

  // Approved Job -> selected Market driving road route
  useEffect(() => {
    if (
      !jobToMarketRouteKey ||
      jobLat === undefined ||
      jobLng === undefined ||
      mktLat === undefined ||
      mktLng === undefined
    ) {
      return;
    }

    const controller = new AbortController();
    void fetchRoadRoute(
      { lat: jobLat, lng: jobLng },
      { lat: mktLat, lng: mktLng },
      controller.signal,
      'driving'
    ).then((route) => {
      if (!controller.signal.aborted) {
        setJobToMarketRouteEntry((prev) =>
          prev?.key === jobToMarketRouteKey && prev.route === route
            ? prev
            : { key: jobToMarketRouteKey, route }
        );
      }
    });
    return () => controller.abort();
  }, [jobToMarketRouteKey, jobLat, jobLng, mktLat, mktLng, routeRefreshTick]);

  // Employer approved worker -> homeowner exact address driving road routes
  useEffect(() => {
    if (!employerTargetsKey) return;

    const controller = new AbortController();
    const parsedTargets = employerTargetsKey.split('|').map((entry) => {
      const colonIdx = entry.indexOf(':');
      const key = entry.slice(0, colonIdx);
      const [fromPart, toPart] = entry.slice(colonIdx + 1).split('->');
      const [wLat, wLng] = fromPart.split(',').map(Number);
      const [jLat, jLng] = toPart.split(',').map(Number);
      return { key, wLat, wLng, jLat, jLng };
    });

    parsedTargets.forEach((target) => {
      void fetchRoadRoute(
        { lat: target.wLat, lng: target.wLng },
        { lat: target.jLat, lng: target.jLng },
        controller.signal,
        'driving'
      ).then((route) => {
        if (!controller.signal.aborted) {
          setEmployerApprovedWorkerRoutes((prev) =>
            prev[target.key] === route ? prev : { ...prev, [target.key]: route }
          );
        }
      });
    });
    return () => controller.abort();
  }, [employerTargetsKey, routeRefreshTick]);

  // Market selected order store -> worker job site driving road route
  useEffect(() => {
    if (
      !marketOrderRouteKey ||
      mktOrdStoreLat === undefined ||
      mktOrdStoreLng === undefined ||
      mktOrdJobLat === undefined ||
      mktOrdJobLng === undefined
    ) {
      return;
    }

    const controller = new AbortController();
    void fetchRoadRoute(
      { lat: mktOrdStoreLat, lng: mktOrdStoreLng },
      { lat: mktOrdJobLat, lng: mktOrdJobLng },
      controller.signal,
      'driving'
    ).then((route) => {
      if (!controller.signal.aborted) {
        setMarketOrderRouteEntry((prev) =>
          prev?.key === marketOrderRouteKey && prev.route === route
            ? prev
            : { key: marketOrderRouteKey, route }
        );
      }
    });
    return () => controller.abort();
  }, [marketOrderRouteKey, mktOrdStoreLat, mktOrdStoreLng, mktOrdJobLat, mktOrdJobLng, routeRefreshTick]);

  // Courier callout routes
  useEffect(() => {
    if (!courierCalloutsKey) return;

    const controller = new AbortController();
    courierCalloutsKey.split('|').forEach((entry) => {
      const colonIdx = entry.indexOf(':');
      const id = entry.slice(0, colonIdx);
      const [fromPart, toPart] = entry.slice(colonIdx + 1).split('->');
      const [uLat, uLng] = fromPart.split(',').map(Number);
      const [sLat, sLng] = toPart.split(',').map(Number);
      void fetchRoadRoute(
        { lat: uLat, lng: uLng },
        { lat: sLat, lng: sLng },
        controller.signal,
        'driving'
      ).then((route) => {
        if (!controller.signal.aborted) {
          setCourierRoadRoutes((prev) =>
            prev[id] === route ? prev : { ...prev, [id]: route }
          );
        }
      });
    });

    return () => controller.abort();
  }, [courierCalloutsKey, routeRefreshTick]);

  // Courier active dispatched delivery road routes (store -> worker job site)
  useEffect(() => {
    if (!deliveryOrdersKey) return;

    const controller = new AbortController();
    deliveryOrdersKey.split('|').forEach((entry) => {
      const colonIdx = entry.indexOf(':');
      const id = entry.slice(0, colonIdx);
      const [fromPart, toPart] = entry.slice(colonIdx + 1).split('->');
      const [sLat, sLng] = fromPart.split(',').map(Number);
      const [jLat, jLng] = toPart.split(',').map(Number);
      void fetchRoadRoute(
        { lat: sLat, lng: sLng },
        { lat: jLat, lng: jLng },
        controller.signal,
        'driving'
      ).then((route) => {
        if (!controller.signal.aborted) {
          setDeliveryOrderRoutes((prev) =>
            prev[id] === route ? prev : { ...prev, [id]: route }
          );
        }
      });
    });

    return () => controller.abort();
  }, [deliveryOrdersKey, routeRefreshTick]);

  const activeRoadRoute =
    workerRouteKey && workerRouteEntry?.key === workerRouteKey ? workerRouteEntry.route : null;

  const workerMarketRoadRoute =
    workerMarketRouteKey && workerMarketRouteEntry?.key === workerMarketRouteKey
      ? workerMarketRouteEntry.route
      : null;

  const jobToMarketRoadRoute =
    jobToMarketRouteKey && jobToMarketRouteEntry?.key === jobToMarketRouteKey
      ? jobToMarketRouteEntry.route
      : null;

  const marketOrderRoadRoute =
    marketOrderRouteKey && marketOrderRouteEntry?.key === marketOrderRouteKey
      ? marketOrderRouteEntry.route
      : null;

  const activeEmployerApprovedWorkerRoutes = useMemo(() => {
    if (!isEmployer || employerApprovedWorkers.length === 0) return {};
    const validKeys = new Set(employerApprovedWorkers.map((t) => t.key));
    const filtered: Record<string, RoadRouteResult> = {};
    for (const [k, r] of Object.entries(employerApprovedWorkerRoutes)) {
      if (validKeys.has(k)) filtered[k] = r;
    }
    return filtered;
  }, [isEmployer, employerApprovedWorkers, employerApprovedWorkerRoutes]);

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
    workerMarketRoadRoute,
    jobToMarketRoadRoute,
    employerApprovedWorkerRoutes: activeEmployerApprovedWorkerRoutes,
    marketOrderRoadRoute,
    courierRoadRoutes: activeCourierRoadRoutes,
    deliveryOrderRoutes: activeDeliveryOrderRoutes,
    refreshRoutes,
  };
}
