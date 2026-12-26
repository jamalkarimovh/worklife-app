import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { OBSIDIAN_GOLD_PRO_PALETTE } from './bakuFallbackTileLayer.ts';
import {
  AZERBAIJAN_REGIONS,
  SUBSCRIPTION_TIERS,
  getActiveCountry,
  type Coordinates,
  type PortalId,
} from '../../core/countryConfig.ts';
import {
  loadPersistedDraft,
  savePersistedDraft,
  usePersistedState,
} from '../../core/draftPersistence.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { getCourierVehicleOption } from '../../shared/components/CourierVehicleIcon.tsx';
import { useTheme } from '../../core/theme.tsx';
import {
  estimateRideMinutes,
  estimateRoadDistanceKm,
  type TravelMode,
} from '../../services/mobilityService.ts';
import {
  MAP_THEMES,
  getNextMapTheme,
  loadMapTheme,
  saveMapTheme,
  subscribeMapTheme,
  type MapThemeId,
} from './mapThemeStore.ts';
import {
  MARKET_STORES,
  acknowledgeWorkerArrivalByEmployer,
  approveWorkerForJob,
  cancelJobListing,
  completeJobWithPin,
  createJobListing,
  createMaterialOrder,
  filterVisibleCalloutsForCourier,
  getOrCreateCourierQrSession,
  isWorkerBlockedByMarket,
  loadAllMarketStores,
  loadCourierCallouts,
  loadJobs,
  loadMarketOrders,
  loadMarketPromotions,
  loadRegisteredMarketStores,
  markWorkerArrivedAtJob,
  rateCompletedJobWorker,
  rejectWorkerReservation,
  reopenJobToMap,
  reserveJobByWorker,
  subscribeWorkLifeState,
  toggleJobShowMarkets,
  updateCourierLiveCoords,
  updateJobListing,
  updateWorkerLiveCoords,
  upsertRegisteredMarketStore,
  verifyJobHandoverPin,
  workerWithdrawFromJob,
  type CourierCallout,
  type JobListing,
  type MarketPromotion,
  type MaterialOrder,
  type ProfessionId,
} from '../../services/worklifeStore.ts';
import { useAuth } from '../auth/AuthModule.tsx';
import {
  resolveFallbackAzAddress,
  reverseGeocodeCoords,
} from '../employer/hooks/useGeolocationAddress.ts';
import type { DraftJobPayload } from '../employer/EmployerPanel.tsx';
import type { MenuSubView } from '../menu/MenuProfileModules.tsx';
import { CompanyMapView } from './components/CompanyMapView.tsx';
import { DeliveryMapView } from './components/DeliveryMapView.tsx';
import { EmployerMapView } from './components/EmployerMapView.tsx';
import { MapCanvas, type MapSearchResultItem } from './components/MapCanvas.tsx';
import { MarketMapView } from './components/MarketMapView.tsx';
import { WorkerMapView, type WorkerVisibleJobEntry } from './components/WorkerMapView.tsx';
import { useLeafletMap } from './hooks/useLeafletMap.ts';
import { useLiveGeolocation } from './hooks/useLiveGeolocation.ts';
import { useLiveHeading } from './hooks/useLiveHeading.ts';
import { useRoadRoutes } from './hooks/useRoadRoutes.ts';
import {
  createApprovedWorkerPinIcon,
  createCalloutStorePinIcon,
  createCourierLivePinIcon,
  createDeliveryEndpointPinIcon,
  createEmployerJobPinIcon,
  createEtaChipIcon,
  createStandbyCourierPinIcon,
  createStorePinIcon,
  createUserDotIcon,
  createWorkerJobPinIcon,
  createWorkerOrderPinIcon,
} from './mapIcons.ts';

interface CustomWorkLifeMapProps {
  persistenceScope?: string;
  activePortal: PortalId;
  jobs: JobListing[];
  selectedProfession: ProfessionId | 'all';
  defaultPosition?: Coordinates;
  peerPosition?: Coordinates;
  peerLabel?: string;
  focusedMarketOrderId?: string | null;
  focusedJobId?: string | null;
  onClearFocusedJobId?: () => void;
  initialSharedJobId?: string | null;
  externalPendingDraft?: DraftJobPayload | null;
  externalPickingBoltLocation?: boolean;
  onClearExternalBoltPick?: () => void;
  externalPickingMarketLocation?: boolean;
  onConfirmExternalMarketLocation?: (coords: Coordinates, address: string) => void;
  onCancelExternalMarketLocation?: () => void;
  onClearFocusedMarketOrder?: () => void;
  onOpenMenuSubView?: (subView: MenuSubView, jobId?: string) => void;
  viewMode?: 'map' | 'operations' | 'full' | 'split';
  onOpenOperationsTab?: () => void;
  onOpenMapTab?: () => void;
  onSelectProfession: (p: ProfessionId | 'all') => void;
  onJobsChanged: (next: JobListing[]) => void;
  onShowToast: (msg: string) => void;
}

export interface EmployerApprovedWorkerMarker {
  jobId: string;
  jobNumber: number;
  workerId: string;
  workerName: string;
  coords: Coordinates;
  arrived: boolean;
}

export function getEmployerApprovedWorkerMarkers(
  employerJobs: JobListing[],
  fallbackPeerPosition?: Coordinates
): EmployerApprovedWorkerMarker[] {
  const markers: EmployerApprovedWorkerMarker[] = [];
  for (const job of employerJobs) {
    if (job.status !== 'assigned') continue;
    const approvedIds = new Set<string>([
      ...(job.selectedWorkerId ? [job.selectedWorkerId] : []),
      ...(job.approvedWorkerIds ?? []),
    ]);
    const approvedReservations = job.reservations.filter(
      (r) => r.status === 'approved' || approvedIds.has(r.workerId)
    );
    const arrived = Boolean(job.workerArrivedAtIso);
    for (const res of approvedReservations) {
      const hasValidWorkerCoords =
        Boolean(res.workerCoords) &&
        Number.isFinite(res.workerCoords!.lat) &&
        Number.isFinite(res.workerCoords!.lng) &&
        !(Math.abs(res.workerCoords!.lat) < 0.0001 && Math.abs(res.workerCoords!.lng) < 0.0001);
      markers.push({
        jobId: job.id,
        jobNumber: job.jobNumber,
        workerId: res.workerId,
        workerName: res.workerName,
        coords: arrived
          ? job.exactCoords
          : hasValidWorkerCoords
            ? res.workerCoords!
            : (fallbackPeerPosition ?? job.approxCoords),
        arrived,
      });
    }
  }
  return markers;
}

export function CustomWorkLifeMap({
  persistenceScope = 'main',
  activePortal,
  jobs,
  selectedProfession,
  defaultPosition,
  peerPosition,
  focusedMarketOrderId,
  focusedJobId,
  onClearFocusedJobId,
  initialSharedJobId,
  externalPendingDraft,
  externalPickingBoltLocation,
  onClearExternalBoltPick,
  externalPickingMarketLocation,
  onConfirmExternalMarketLocation,
  onCancelExternalMarketLocation,
  onClearFocusedMarketOrder,
  onOpenMenuSubView,
  viewMode = 'full',
  onOpenOperationsTab,
  onOpenMapTab,
  onSelectProfession,
  onJobsChanged,
  onShowToast,
}: CustomWorkLifeMapProps) {
  const { t, locale } = useI18n();
  const { theme } = useTheme();
  const { account, contactPhone, whatsappPhone, email, setSubscriptionTier, updateProfileInfo } =
    useAuth();
  const country = getActiveCountry(account?.countryCode || 'AZ');

  const isEmployer = activePortal === 'employer';
  const isMarket = activePortal === 'market';
  const isDelivery = activePortal === 'delivery';
  const isCompany = activePortal === 'company';
  const isWorker = !isEmployer && !isMarket && !isDelivery && !isCompany;

  const currentTier = account?.subscriptionTier ?? 'standart';
  const tierConfig = SUBSCRIPTION_TIERS[currentTier] ?? SUBSCRIPTION_TIERS.standart;
  const currentUid = account?.uid ?? 'usr_guest';
  const currentName = account?.displayName ?? 'WorkLife İstifadəçi';

  const [isOnline, setIsOnline] = useState(true);
  const [customRadiusKm, setCustomRadiusKm] = useState<number | null>(null);
  const radiusKm =
    customRadiusKm !== null ? Math.min(customRadiusKm, tierConfig.radiusKm) : tierConfig.radiusKm;
  const [selectedJobId, setSelectedJobId] = usePersistedState<string | null>(
    `${persistenceScope}:selectedJobId`,
    initialSharedJobId ?? null
  );
  const [selectedProfessions, setSelectedProfessions] = usePersistedState<ProfessionId[]>(
    `${persistenceScope}:selectedProfessions`,
    []
  );
  const [travelMode, setTravelMode] = usePersistedState<TravelMode>(
    `${persistenceScope}:travelMode`,
    'driving'
  );
  const [showCreateWizard, setShowCreateWizard] = usePersistedState<boolean>(
    `${persistenceScope}:showCreateWizard`,
    false
  );
  const [editingJob, setEditingJob] = useState<JobListing | null>(null);
  const [pickingBoltLocation, setPickingBoltLocation] = useState(false);
  const [pickingMarketLocation, setPickingMarketLocation] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<DraftJobPayload | null>(null);
  const [pickedCenter, setPickedCenter] = useState<Coordinates>(
    defaultPosition ?? country.defaultCenter
  );

  const [marketLayer, setMarketLayer] = usePersistedState<'promos' | 'deliveries' | 'demand'>(
    `${persistenceScope}:marketLayer`,
    'promos'
  );
  const [mapTheme, setMapTheme] = useState<MapThemeId>(() => loadMapTheme());
  useEffect(() => {
    return subscribeMapTheme(() => setMapTheme(loadMapTheme()));
  }, []);
  const mapStyle: 'obsidian' | 'daylight' = mapTheme === 'warm-sand' ? 'daylight' : 'obsidian';
  const [mapViewMode, setMapViewMode] = usePersistedState<'google' | 'waze'>(
    'worklife_map_view_mode_v1',
    'google'
  );
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  const [wazeHeadingUp, setWazeHeadingUp] = useState(true);
  const [isFollowingUser, setIsFollowingUser] = useState(true);
  const onShowToastRef = useRef(onShowToast);
  const onOpenOperationsTabRef = useRef(onOpenOperationsTab);
  useEffect(() => {
    onShowToastRef.current = onShowToast;
  }, [onShowToast]);
  useEffect(() => {
    onOpenOperationsTabRef.current = onOpenOperationsTab;
  }, [onOpenOperationsTab]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>(MARKET_STORES[0].id);
  const [selectedMarketWorkerOrderId, setSelectedMarketWorkerOrderId] = useState<string | null>(
    null
  );
  const [selectedWorkerMarketId, setSelectedWorkerMarketId] = useState<string | null>(null);
  const [selectedCourierCalloutStoreId, setSelectedCourierCalloutStoreId] = useState<string | null>(
    null
  );

  const isDesktopSplit = viewMode === 'split';
  const showMap = viewMode !== 'operations';
  const showOperations = viewMode !== 'map';

  const [allMarketStores, setAllMarketStores] = useState(() => loadAllMarketStores());
  const [registeredMarketStores, setRegisteredMarketStores] = useState(() =>
    loadRegisteredMarketStores()
  );
  const [marketPromos, setMarketPromos] = useState<MarketPromotion[]>(() => loadMarketPromotions());
  const [marketOrders, setMarketOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());
  const [courierCallouts, setCourierCallouts] = useState<CourierCallout[]>(() =>
    loadCourierCallouts()
  );

  const cancelTimersRef = useRef<number[]>([]);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const autoFramedApprovedJobRef = useRef<string | null>(null);
  const lastMarketGpsSyncRef = useRef<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    return () => {
      cancelTimersRef.current.forEach((id) => window.clearTimeout(id));
      cancelTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setAllMarketStores(loadAllMarketStores());
      setRegisteredMarketStores(loadRegisteredMarketStores());
      setMarketPromos(loadMarketPromotions());
      setMarketOrders(loadMarketOrders());
      setCourierCallouts(loadCourierCallouts());
    });
  }, []);

  const effectivePickingBoltLocation = pickingBoltLocation || Boolean(externalPickingBoltLocation);
  const effectivePickingMarketLocation =
    pickingMarketLocation || Boolean(externalPickingMarketLocation);
  const effectivePickingAnyLocation =
    effectivePickingBoltLocation || effectivePickingMarketLocation;
  const effectivePendingDraft = pendingDraft ?? externalPendingDraft ?? null;

  const pickedCoordsKey = `${pickedCenter.lat.toFixed(5)},${pickedCenter.lng.toFixed(5)}`;
  const [marketResolvedEntry, setMarketResolvedEntry] = useState<{
    key: string;
    address: string;
  } | null>(null);
  useEffect(() => {
    if (!effectivePickingMarketLocation) return;
    let active = true;
    const targetCoords = { lat: pickedCenter.lat, lng: pickedCenter.lng };
    const key = `${targetCoords.lat.toFixed(5)},${targetCoords.lng.toFixed(5)}`;
    void reverseGeocodeCoords(targetCoords).then((addr) => {
      if (active && addr) {
        setMarketResolvedEntry({ key, address: addr });
      }
    });
    return () => {
      active = false;
    };
  }, [effectivePickingMarketLocation, pickedCenter.lat, pickedCenter.lng]);
  const marketPickedAddress =
    marketResolvedEntry?.key === pickedCoordsKey
      ? marketResolvedEntry.address
      : resolveFallbackAzAddress(pickedCenter);

  const { arrowHeading: heading, mapHeading, reportGpsMotion } = useLiveHeading();
  const activeMapBearing = wazeHeadingUp && !effectivePickingAnyLocation ? mapHeading : 0;
  const mapBearingRef = useRef<number>(activeMapBearing);
  useEffect(() => {
    mapBearingRef.current = activeMapBearing;
  }, [activeMapBearing]);

  const handleManualMapPan = useCallback(() => {
    setIsFollowingUser(false);
  }, []);

  const {
    viewportElRef,
    mapElRef,
    mapRef,
    layersRef,
    mapReadyVersion,
    flyTo,
    centerOnUserWithOffset,
    zoomIn,
    zoomOut,
  } = useLeafletMap({
    initialCenter: defaultPosition ?? country.defaultCenter,
    pickingBoltLocation: effectivePickingAnyLocation,
    onPickedCenterChange: setPickedCenter,
    mapBearingRef,
    onUserManualPan: handleManualMapPan,
    theme,
    persistenceKey: `${persistenceScope}_${activePortal}`,
    mountKey: activePortal,
  });

  const handleGpsError = useCallback(() => {
    onShowToast(t('map.gpsEnablePrompt'));
  }, [onShowToast, t]);

  const handleRecenterWithWazeOffset = useCallback(
    (coords: Coordinates, zoom: number) => {
      const bearing = wazeHeadingUp && !effectivePickingAnyLocation ? mapBearingRef.current : 0;
      centerOnUserWithOffset(coords, bearing, wazeHeadingUp ? 0.18 : 0.1, zoom, true);
    },
    [centerOnUserWithOffset, effectivePickingAnyLocation, wazeHeadingUp]
  );

  const { userPos, hasLiveGps, getLatestCoords, handleRecenter: rawHandleRecenter } =
    useLiveGeolocation(
      country.defaultCenter,
      defaultPosition,
      handleRecenterWithWazeOffset,
      handleGpsError,
      reportGpsMotion
    );

  const handleRecenter = useCallback(() => {
    setIsFollowingUser(true);
    setWazeHeadingUp(true);
    rawHandleRecenter();
  }, [rawHandleRecenter]);

  const handleToggleHeadingMode = useCallback(() => {
    setWazeHeadingUp((prev) => {
      const next = !prev;
      setIsFollowingUser(true);
      onShowToast(
        next
          ? 'Waze naviqasiya rejimi aktivdir (xəritə yönə görə dönür)'
          : 'Şimal yuxarı xəritə rejimi aktivdir'
      );
      return next;
    });
  }, [onShowToast]);

  // Waze follow camera: pan ONLY when user position actually changes (rotation pivots cleanly around userPos at 66% height with zero panning!)
  useEffect(() => {
    if (!isFollowingUser || effectivePickingAnyLocation) return;
    if (!mapRef.current) return;
    centerOnUserWithOffset(userPos, 0, 0.16, undefined, true);
  }, [
    centerOnUserWithOffset,
    effectivePickingAnyLocation,
    isFollowingUser,
    mapReadyVersion,
    mapRef,
    userPos,
  ]);

  // Item #15 & #6: Ensure Leaflet recalculates viewport dimensions immediately and after layout settles when Fullscreen or viewMode toggles
  useEffect(() => {
    if (!showMap) return;
    mapRef.current?.invalidateSize({ animate: false, pan: false });
    const timer = window.setTimeout(() => {
      mapRef.current?.invalidateSize({ animate: false, pan: false });
      if (isFollowingUser && !effectivePickingAnyLocation) {
        centerOnUserWithOffset(userPos, 0, 0.16, undefined, false);
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [
    centerOnUserWithOffset,
    effectivePickingAnyLocation,
    isFollowingUser,
    isMapFullscreen,
    mapRef,
    showMap,
    userPos,
    viewMode,
  ]);

  // Item #1: Continuously keep the worker's real live GPS coordinates synced on active/pending reservations
  useEffect(() => {
    if (!isWorker || !hasLiveGps || !currentUid) return;
    const hasMyActiveRes = jobs.some(
      (j) =>
        (j.status === 'open' || j.status === 'assigned') &&
        j.reservations.some(
          (r) => r.workerId === currentUid && (r.status === 'pending' || r.status === 'approved')
        )
    );
    if (!hasMyActiveRes) return;
    const updated = updateWorkerLiveCoords(currentUid, userPos);
    if (updated !== jobs) {
      onJobsChanged(updated);
    }
  }, [isWorker, hasLiveGps, currentUid, userPos, jobs, onJobsChanged]);

  // Continuously broadcast live courier GPS coordinates into active callouts & deliveries
  useEffect(() => {
    if (!isDelivery || !hasLiveGps) return;
    updateCourierLiveCoords(userPos, currentName);
  }, [isDelivery, hasLiveGps, userPos, currentName]);

  // Keep registered Market account's GPS location synced on the shared map (> ~50m delta guard), unless owner pinned exact storefront location
  useEffect(() => {
    if (!isMarket || !account || account.uid === 'usr_guest' || account.uid.startsWith('demo_')) {
      return;
    }
    if (effectivePickingMarketLocation || account.marketCoords) {
      return;
    }
    if (
      account.accountType === 'admin' ||
      account.accountType === 'super_admin' ||
      account.accountType === 'staff'
    ) {
      return;
    }
    const prev = lastMarketGpsSyncRef.current;
    if (
      prev &&
      Math.abs(prev.lat - userPos.lat) < 0.0005 &&
      Math.abs(prev.lng - userPos.lng) < 0.0005
    ) {
      return;
    }
    lastMarketGpsSyncRef.current = { lat: userPos.lat, lng: userPos.lng };
    upsertRegisteredMarketStore({
      ownerUid: account.uid,
      name: account.marketName || account.displayName,
      address: account.marketAddress || account.cityAddress || 'Bakı, Azərbaycan',
      coords: userPos,
      phone: contactPhone || undefined,
      whatsapp: whatsappPhone || contactPhone || undefined,
      workHours: account.marketHours,
    });
  }, [isMarket, account, effectivePickingMarketLocation, userPos, contactPhone, whatsappPhone]);

  const employerMyJobs = useMemo(
    () => jobs.filter((j) => j.employerId === currentUid && j.status !== 'cancelled'),
    [jobs, currentUid]
  );

  useEffect(() => {
    if (initialSharedJobId) {
      setSelectedJobId(initialSharedJobId);
    }
  }, [initialSharedJobId, setSelectedJobId]);

  useEffect(() => {
    if (!focusedJobId) return;
    const target = jobs.find((j) => j.id === focusedJobId);
    const timer = window.setTimeout(() => {
      setSelectedJobId(focusedJobId);
      if (target) {
        setIsFollowingUser(false);
        flyTo(target.exactCoords, 15);
      }
      onClearFocusedJobId?.();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [flyTo, focusedJobId, jobs, onClearFocusedJobId, setSelectedJobId]);

  const workerVisibleEntries = useMemo<WorkerVisibleJobEntry[]>(() => {
    const entries: WorkerVisibleJobEntry[] = [];
    for (const j of jobs) {
      if (j.status === 'completed' || j.status === 'cancelled') continue;
      if (selectedProfessions.length > 0) {
        if (!selectedProfessions.includes(j.professionId)) continue;
      } else if (selectedProfession !== 'all' && j.professionId !== selectedProfession) {
        continue;
      }
      const isAssignedToMe =
        (j.status === 'assigned' && j.selectedWorkerId === currentUid) ||
        Boolean(j.approvedWorkerIds?.includes(currentUid));
      if (j.status === 'assigned' && !isAssignedToMe) continue;
      const displayCoords = isAssignedToMe ? j.exactCoords : j.approxCoords;
      const distanceKm = estimateRoadDistanceKm(userPos, displayCoords, 'driving');
      // Item #1: All city jobs are visible without subscription/radius restrictions
      entries.push({ job: j, displayCoords, distanceKm, isAssignedToMe });
    }
    return entries.sort((a, b) => a.distanceKm - b.distanceKm);
  }, [jobs, selectedProfession, selectedProfessions, currentUid, userPos]);

  const activeEntry = useMemo(
    () => workerVisibleEntries.find((e) => e.job.id === selectedJobId) ?? null,
    [workerVisibleEntries, selectedJobId]
  );

  const assignedWorkerEntry = useMemo(
    () => (isWorker ? workerVisibleEntries.find((e) => e.isAssignedToMe) ?? null : null),
    [isWorker, workerVisibleEntries]
  );

  const routeTargetEntry = activeEntry ?? assignedWorkerEntry;

  const workerApprovedMarketJobs = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.status === 'assigned' &&
          (j.selectedWorkerId === currentUid ||
            j.approvedWorkerIds?.includes(currentUid) ||
            j.reservations.some((r) => r.workerId === currentUid && r.status === 'approved'))
      ),
    [jobs, currentUid]
  );

  const courierDispatchedOrders = useMemo(
    () =>
      marketOrders.filter(
        (o) =>
          (o.status === 'dispatched' || o.status === 'courier_delivered') &&
          o.deliveryMethod !== 'pickup'
      ),
    [marketOrders]
  );

  // When a Worker's reservation is accepted or worker arrives / markets sync, auto-frame map to show Worker + job + nearest registered markets
  useEffect(() => {
    if (!isWorker || !showMap || workerApprovedMarketJobs.length === 0) return;
    const map = mapRef.current;
    if (!map) return;
    const approvedJob = workerApprovedMarketJobs[0];
    const visibleMarkets = registeredMarketStores
      .map((s) => ({
        store: s,
        km: estimateRoadDistanceKm(approvedJob.exactCoords, s.coords, 'driving'),
      }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 3);
    const frameKey = `${approvedJob.id}:${visibleMarkets.length > 0 ? 'm' : '0'}:${approvedJob.workerArrivedAtIso ? 'arr' : 'way'}`;
    if (autoFramedApprovedJobRef.current === frameKey) return;
    autoFramedApprovedJobRef.current = frameKey;

    const pts: [number, number][] = [
      [userPos.lat, userPos.lng],
      [approvedJob.exactCoords.lat, approvedJob.exactCoords.lng],
      ...visibleMarkets.map((m): [number, number] => [m.store.coords.lat, m.store.coords.lng]),
    ];
    try {
      const bounds = L.latLngBounds(pts);
      if (bounds.isValid()) {
        const timer = window.setTimeout(() => {
          setIsFollowingUser(false);
          map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15, animate: true });
        }, 0);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore fitBounds error in jsdom/unmounted container
    }
  }, [currentUid, isWorker, mapReadyVersion, mapRef, registeredMarketStores, showMap, userPos, workerApprovedMarketJobs]);

  const selectedWorkerMarketCoords = useMemo(() => {
    if (!isWorker || !selectedWorkerMarketId) return null;
    const found = allMarketStores.find((s) => s.id === selectedWorkerMarketId);
    return found?.coords ?? null;
  }, [allMarketStores, isWorker, selectedWorkerMarketId]);

  const approvedJobCoords = workerApprovedMarketJobs[0]?.exactCoords ?? null;

  const employerApprovedWorkers = useMemo(() => {
    if (!isEmployer) return [];
    return getEmployerApprovedWorkerMarkers(employerMyJobs, peerPosition)
      .map((wm) => {
        const job = employerMyJobs.find((j) => j.id === wm.jobId);
        if (!job) return null;
        return {
          key: `${wm.jobId}:${wm.workerId}`,
          workerCoords: wm.coords,
          jobCoords: job.exactCoords,
        };
      })
      .filter((x): x is { key: string; workerCoords: Coordinates; jobCoords: Coordinates } => Boolean(x));
  }, [employerMyJobs, isEmployer, peerPosition]);

  const activeMarketWorkerOrderIdForRoute = focusedMarketOrderId ?? selectedMarketWorkerOrderId;
  const marketSelectedOrderRouteTarget = useMemo(() => {
    if (!isMarket || !activeMarketWorkerOrderIdForRoute) return null;
    const ord = marketOrders.find((o) => o.id === activeMarketWorkerOrderIdForRoute);
    if (!ord?.jobCoords) return null;
    const store = allMarketStores.find((s) => s.id === ord.storeId) ?? allMarketStores[0] ?? MARKET_STORES[0];
    return {
      key: ord.id,
      storeCoords: store.coords,
      jobCoords: ord.jobCoords,
    };
  }, [activeMarketWorkerOrderIdForRoute, allMarketStores, isMarket, marketOrders]);

  const {
    activeRoadRoute,
    workerMarketRoadRoute,
    jobToMarketRoadRoute,
    employerApprovedWorkerRoutes,
    marketOrderRoadRoute,
    courierRoadRoutes,
    deliveryOrderRoutes,
    refreshRoutes,
  } = useRoadRoutes({
    isWorker,
    isDelivery,
    isEmployer,
    isMarket,
    isOnline,
    userPos,
    activeWorkerTargetCoords: routeTargetEntry?.displayCoords,
    selectedWorkerMarketCoords,
    approvedJobCoords,
    employerApprovedWorkers,
    marketSelectedOrderRouteTarget,
    travelMode,
    courierCallouts,
    selectedCourierCalloutStoreId,
    courierDispatchedOrders,
  });

  // Render Waze-style directional user navigation arrow (replaces static blue dot)
  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers) return;

    layers.userLayer.clearLayers();
    userMarkerRef.current = null;
    if (radiusCircleRef.current) {
      radiusCircleRef.current.remove();
      radiusCircleRef.current = null;
    }

    const marker = L.marker([userPos.lat, userPos.lng], {
      icon: createUserDotIcon(heading),
      interactive: false,
      zIndexOffset: 900,
    }).addTo(layers.userLayer);
    userMarkerRef.current = marker;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layersRef, mapReadyVersion, mapRef, userPos]);

  // Smoothly rotate user navigation arrow in-place using continuous unwrapped heading so crossing North never spins backwards
  useEffect(() => {
    const el = userMarkerRef.current?.getElement();
    const wrap = el?.querySelector('.wl-nav-arrow-wrap') as HTMLElement | null;
    if (!wrap) return;
    const safeDeg = Number.isFinite(heading) ? heading : 0;
    const normalizedDeg = ((safeDeg % 360) + 360) % 360;
    wrap.style.transform = `rotate(${safeDeg}deg)`;
    wrap.dataset.heading = String(Math.round(normalizedDeg));
  }, [heading]);

  // Render portal-specific markers (jobs, markets, couriers)
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;

    layers.jobsLayer.clearLayers();
    layers.marketsLayer.clearLayers();
    layers.couriersLayer.clearLayers();

    if (isEmployer) {
      for (const store of registeredMarketStores) {
        const activePromo = marketPromos.find((p) => p.storeId === store.id && p.active);
        const mktPin = L.marker([store.coords.lat, store.coords.lng], {
          icon: createStorePinIcon({
            name: store.name,
            badgeText: activePromo?.badgeText,
            promoTitle: activePromo?.title,
          }),
          zIndexOffset: 280,
        });
        mktPin.on('click', () => {
          onShowToastRef.current(`${store.name} · ${store.address}`);
        });
        mktPin.addTo(layers.marketsLayer);
      }

      const approvedMarkers = getEmployerApprovedWorkerMarkers(employerMyJobs, peerPosition);
      if (approvedMarkers.length > 0) {
        // After Employer approves a worker, show ONLY approved worker location(s) on Employer's map
        for (const wm of approvedMarkers) {
          L.marker([wm.coords.lat, wm.coords.lng], {
            icon: createApprovedWorkerPinIcon(wm.workerName, wm.jobNumber, wm.arrived),
            zIndexOffset: 650,
          }).addTo(layers.jobsLayer);
        }
        return;
      }

      for (const job of jobs) {
        if (job.status !== 'open' || job.removedFromPublicMap) continue;
        const coords = job.employerId === currentUid ? job.exactCoords : job.approxCoords;
        const jobPin = L.marker([coords.lat, coords.lng], {
          icon: createEmployerJobPinIcon(
            job.jobNumber,
            job.price,
            job.currencySymbol,
            job.priceNegotiable ? t('emp.priceNegotiable') : undefined
          ),
          zIndexOffset: job.employerId === currentUid ? 520 : 420,
        });
        jobPin.on('click', () => {
          onShowToastRef.current(`#${job.jobNumber} · ${job.title}`);
        });
        jobPin.addTo(layers.jobsLayer);
      }
      return;
    }

    if (isMarket) {
      for (const store of registeredMarketStores) {
        const activePromo = marketPromos.find((p) => p.storeId === store.id && p.active);
        const marker = L.marker([store.coords.lat, store.coords.lng], {
          icon: createStorePinIcon({
            name: store.name,
            badgeText: activePromo?.badgeText,
            promoTitle: activePromo?.title,
            isSelected: selectedStoreId === store.id,
            isDimmed: marketLayer === 'demand',
          }),
          zIndexOffset: selectedStoreId === store.id ? 600 : 300,
        });
        marker.on('click', () => setSelectedStoreId(store.id));
        marker.addTo(layers.marketsLayer);
      }

      for (const job of jobs) {
        if (job.status !== 'open' || job.removedFromPublicMap) continue;
        const jobPin = L.marker([job.approxCoords.lat, job.approxCoords.lng], {
          icon: createEmployerJobPinIcon(
            job.jobNumber,
            job.price,
            job.currencySymbol,
            job.priceNegotiable ? t('emp.priceNegotiable') : undefined
          ),
          zIndexOffset: marketLayer === 'demand' ? 520 : 380,
        });
        jobPin.on('click', () => {
          onShowToastRef.current(`#${job.jobNumber} · ${job.title}`);
        });
        jobPin.addTo(layers.jobsLayer);
      }

      const standbyCourier = getOrCreateCourierQrSession();
      const standbyPin = L.marker(
        [standbyCourier.courierCoords.lat, standbyCourier.courierCoords.lng],
        {
          icon: createStandbyCourierPinIcon(
            standbyCourier.courierName,
            standbyCourier.courierVehiclePlate
          ),
          zIndexOffset: 560,
        }
      );
      standbyPin.on('click', () => {
        onShowToastRef.current(
          `Kuryer hazırdır: ${standbyCourier.courierName} (${standbyCourier.courierVehiclePlate})`
        );
      });
      standbyPin.addTo(layers.couriersLayer);

      for (const ord of marketOrders) {
        if (ord.status === 'delivered' || ord.status === 'rejected') continue;
        if (ord.jobCoords) {
          const workerPin = L.marker([ord.jobCoords.lat, ord.jobCoords.lng], {
            icon: createWorkerOrderPinIcon({
              workerName: ord.workerName,
              jobNumber: ord.jobNumber,
              status: ord.status,
              isSelected: selectedMarketWorkerOrderId === ord.id,
            }),
            zIndexOffset: 580,
          });
          workerPin.on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            setSelectedMarketWorkerOrderId(ord.id);
            if (!showOperations && onOpenOperationsTabRef.current) onOpenOperationsTabRef.current();
            onShowToastRef.current(`Usta seçildi: ${ord.workerName} (#${ord.jobNumber})`);
          });
          workerPin.addTo(layers.jobsLayer);
        }

        if (
          (ord.status === 'dispatched' || ord.status === 'courier_delivered') &&
          ord.deliveryMethod !== 'pickup' &&
          ord.courierCoords
        ) {
          L.marker([ord.courierCoords.lat, ord.courierCoords.lng], {
            icon: createCourierLivePinIcon(ord.courierName || 'Kuryer'),
            zIndexOffset: 590,
          }).addTo(layers.couriersLayer);
        }
      }

      // Also render active en-route callout couriers live on Market map
      for (const call of courierCallouts) {
        if (call.status !== 'accepted_viewing' && call.status !== 'en_route') continue;
        if (!call.courierCoords) continue;
        L.marker([call.courierCoords.lat, call.courierCoords.lng], {
          icon: createCourierLivePinIcon(call.courierName || 'Kuryer'),
          zIndexOffset: 610,
        }).addTo(layers.couriersLayer);
      }
      return;
    }

    if (isDelivery) {
      // Group active callouts by storeId and pick highest-priority status
      const statusPriority: Record<string, number> = {
        en_route: 3,
        accepted_viewing: 2,
        calling: 1,
      };
      const visibleCourierCallouts = filterVisibleCalloutsForCourier(
        courierCallouts,
        courierDispatchedOrders
      );
      const storeBestCallout = new Map<string, CourierCallout>();
      for (const call of visibleCourierCallouts) {
        if (call.status === 'arrived') continue;
        const existing = storeBestCallout.get(call.storeId);
        if (
          !existing ||
          (statusPriority[call.status] ?? 0) > (statusPriority[existing.status] ?? 0)
        ) {
          storeBestCallout.set(call.storeId, call);
        }
      }

      for (const call of storeBestCallout.values()) {
        const vehicleOpt = getCourierVehicleOption(call.vehicleType);
        const vehicleLabel = vehicleOpt.labels[locale] ?? vehicleOpt.labels.az;
        const callPin = L.marker([call.storeCoords.lat, call.storeCoords.lng], {
          icon: createCalloutStorePinIcon(call.storeName, call.status, vehicleLabel),
          zIndexOffset: 700,
        });
        callPin.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          setSelectedCourierCalloutStoreId(call.storeId);
          if (!showOperations && onOpenOperationsTabRef.current) onOpenOperationsTabRef.current();
          onShowToastRef.current(`${call.storeName} çağırışı açıldı · ${vehicleLabel}`);
        });
        callPin.addTo(layers.marketsLayer);
      }

      for (const store of registeredMarketStores) {
        if (storeBestCallout.has(store.id)) continue;
        const activePromo = marketPromos.find((p) => p.storeId === store.id && p.active);
        const mktPin = L.marker([store.coords.lat, store.coords.lng], {
          icon: createStorePinIcon({
            name: store.name,
            badgeText: activePromo?.badgeText,
            promoTitle: activePromo?.title,
          }),
          zIndexOffset: 280,
        });
        mktPin.on('click', () => {
          onShowToastRef.current(`${store.name} · ${store.address}`);
        });
        mktPin.addTo(layers.marketsLayer);
      }

      for (const job of jobs) {
        if (job.status !== 'open' || job.removedFromPublicMap) continue;
        const jobPin = L.marker([job.approxCoords.lat, job.approxCoords.lng], {
          icon: createEmployerJobPinIcon(
            job.jobNumber,
            job.price,
            job.currencySymbol,
            job.priceNegotiable ? t('emp.priceNegotiable') : undefined
          ),
          zIndexOffset: 360,
        });
        jobPin.on('click', () => {
          onShowToastRef.current(`#${job.jobNumber} · ${job.title}`);
        });
        jobPin.addTo(layers.jobsLayer);
      }

      for (const ord of courierDispatchedOrders) {
        const store = allMarketStores.find((s) => s.id === ord.storeId) ?? MARKET_STORES[0];
        L.marker([store.coords.lat, store.coords.lng], {
          icon: createDeliveryEndpointPinIcon(`🏪 ${store.name.split(' ')[0]}`, 'store'),
        }).addTo(layers.marketsLayer);

        if (ord.jobCoords) {
          L.marker([ord.jobCoords.lat, ord.jobCoords.lng], {
            icon: createDeliveryEndpointPinIcon(
              `📍 ${ord.workerName.split(' ')[0]}`,
              'worker'
            ),
          }).addTo(layers.jobsLayer);
        }
      }
      return;
    }

    if (isWorker) {
      // Always render ALL registered Market locations on Worker map permanently (including after arriving at the address)
      const approvedJob = workerApprovedMarketJobs[0];
      for (const store of registeredMarketStores) {
        const activePromo = marketPromos.find((p) => p.storeId === store.id && p.active);
        const roadKmBadge = approvedJob
          ? `${estimateRoadDistanceKm(approvedJob.exactCoords, store.coords, 'driving')} km`
          : undefined;
        const mktPin = L.marker([store.coords.lat, store.coords.lng], {
          icon: createStorePinIcon({
            name: store.name,
            badgeText: activePromo?.badgeText || roadKmBadge,
            promoTitle: activePromo?.title,
            isSelected: selectedWorkerMarketId === store.id,
          }),
          zIndexOffset: selectedWorkerMarketId === store.id ? 680 : 320,
        });
        mktPin.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          setSelectedWorkerMarketId(store.id);
          if (!showOperations && onOpenOperationsTabRef.current) onOpenOperationsTabRef.current();
          onShowToastRef.current(`${store.name} seçildi`);
        });
        mktPin.addTo(layers.marketsLayer);
      }

      // Render live moving Courier GPS icons for this worker's active deliveries
      for (const ord of marketOrders) {
        if (ord.deliveryMethod === 'pickup') continue;
        if (ord.status !== 'dispatched' && ord.status !== 'courier_delivered') continue;
        if (!ord.courierCoords) continue;
        const isMine =
          !ord.workerId ||
          ord.workerId === currentUid ||
          workerApprovedMarketJobs.some((j) => j.id === ord.jobId);
        if (!isMine) continue;
        L.marker([ord.courierCoords.lat, ord.courierCoords.lng], {
          icon: createCourierLivePinIcon(ord.courierName || 'Kuryer'),
          zIndexOffset: 620,
        }).addTo(layers.couriersLayer);
      }

      if (!isOnline) return;

      for (const entry of workerVisibleEntries) {
        const { job, displayCoords, isAssignedToMe } = entry;
        if (job.removedFromPublicMap) continue;
        const isSelected = job.id === selectedJobId;
        const isCancelled = job.status === 'cancelled';

        const marker = L.marker([displayCoords.lat, displayCoords.lng], {
          icon: createWorkerJobPinIcon({
            isCancelled,
            isSelected,
            isAssignedToMe,
            isCrewJob: Boolean(job.isCrewJob),
            approvedCount: job.approvedWorkerIds?.length ?? 0,
            requiredCount: job.requiredWorkers ?? 1,
            price: job.price,
            currencySymbol: job.currencySymbol,
            priceLabel: job.priceNegotiable ? t('emp.priceNegotiable') : undefined,
            urgent: job.urgent,
          }),
          zIndexOffset: isSelected ? 700 : 100,
        });

        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          setSelectedJobId(job.id);
          if (!showOperations && onOpenOperationsTabRef.current) onOpenOperationsTabRef.current();
        });
        marker.addTo(layers.jobsLayer);
      }
    }
  }, [
    allMarketStores,
    registeredMarketStores,
    courierCallouts,
    courierDispatchedOrders,
    currentUid,
    employerMyJobs,
    isDelivery,
    isEmployer,
    isMarket,
    isOnline,
    isWorker,
    jobs,
    layersRef,
    locale,
    mapReadyVersion,
    marketLayer,
    marketOrders,
    marketPromos,
    peerPosition,
    selectedJobId,
    selectedMarketWorkerOrderId,
    selectedStoreId,
    selectedWorkerMarketId,
    setSelectedJobId,
    showOperations,
    t,
    workerApprovedMarketJobs,
    workerVisibleEntries,
  ]);

  // Item #26: Hide selected worker market if that market blocked this worker
  const effectiveSelectedWorkerMarketId = useMemo(() => {
    if (marketOrders.length < 0) return null;
    if (!isWorker || !selectedWorkerMarketId || workerApprovedMarketJobs.length === 0) {
      return selectedWorkerMarketId;
    }
    const approvedJob = workerApprovedMarketJobs[0];
    return isWorkerBlockedByMarket(approvedJob.id, selectedWorkerMarketId, currentUid)
      ? null
      : selectedWorkerMarketId;
  }, [currentUid, isWorker, marketOrders.length, selectedWorkerMarketId, workerApprovedMarketJobs]);

  // Render routes & ETA chips — STRICTLY real driving/walking street routes (zero straight air-line fallbacks!)
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;
    layers.routeLayer.clearLayers();

    if (isDelivery) {
      for (const call of courierCallouts) {
        if (call.status === 'arrived') continue;
        const isVisibleRoute =
          call.status === 'accepted_viewing' ||
          call.status === 'en_route' ||
          call.storeId === selectedCourierCalloutStoreId;
        if (!isVisibleRoute) continue;

        const road = courierRoadRoutes[call.id];
        if (!road || !road.isRoadAccurate || road.points.length < 2) continue;
        const pts: [number, number][] = road.points;
        L.polyline(pts, {
          color: OBSIDIAN_GOLD_PRO_PALETTE.accent,
          weight: 10,
          opacity: 0.32,
        }).addTo(layers.routeLayer);
        L.polyline(pts, {
          color: OBSIDIAN_GOLD_PRO_PALETTE.accent,
          weight: 4,
          opacity: 0.95,
        }).addTo(layers.routeLayer);

        const mid = pts[Math.floor(pts.length / 2)] ?? [call.storeCoords.lat, call.storeCoords.lng];
        L.marker(mid, {
          icon: createEtaChipIcon(
            `🚗 ${road.distanceKm} km • ${road.durationMinutes} ${t('map.etaMin')}`,
            'amber'
          ),
          interactive: false,
        }).addTo(layers.routeLayer);
      }

      for (const ord of courierDispatchedOrders) {
        if (!ord.jobCoords) continue;
        const road = deliveryOrderRoutes[ord.id];
        if (!road || !road.isRoadAccurate || road.points.length < 2) continue;
        const pts: [number, number][] = road.points;
        L.polyline(pts, {
          color: '#38BDF8',
          weight: 8,
          opacity: 0.28,
        }).addTo(layers.routeLayer);
        L.polyline(pts, {
          color: '#38BDF8',
          weight: 3.5,
          opacity: 0.9,
        }).addTo(layers.routeLayer);

        const mid = pts[Math.floor(pts.length / 2)] ?? [ord.jobCoords.lat, ord.jobCoords.lng];
        L.marker(mid, {
          icon: createEtaChipIcon(
            `🚚 ${road.distanceKm} km • ${road.durationMinutes} ${t('map.etaMin')}`,
            'sky'
          ),
          interactive: false,
        }).addTo(layers.routeLayer);
      }
      return;
    }

    if (isEmployer && employerApprovedWorkers.length > 0) {
      for (const target of employerApprovedWorkers) {
        const road = employerApprovedWorkerRoutes[target.key];
        if (!road || !road.isRoadAccurate || road.points.length < 2) continue;
        L.polyline(road.points, {
          color: OBSIDIAN_GOLD_PRO_PALETTE.accent,
          weight: 9,
          opacity: 0.28,
        }).addTo(layers.routeLayer);
        L.polyline(road.points, {
          color: OBSIDIAN_GOLD_PRO_PALETTE.accent,
          weight: 4,
          opacity: 0.95,
        }).addTo(layers.routeLayer);
        const mid = road.points[Math.floor(road.points.length / 2)];
        if (mid) {
          L.marker(mid, {
            icon: createEtaChipIcon(
              `🚗 ${road.distanceKm} km • ${road.durationMinutes} ${t('map.etaMin')}`,
              'amber'
            ),
            interactive: false,
          }).addTo(layers.routeLayer);
        }
      }
      return;
    }

    if (isMarket && marketSelectedOrderRouteTarget) {
      const road = marketOrderRoadRoute;
      if (!road || !road.isRoadAccurate || road.points.length < 2) return;
      L.polyline(road.points, {
        color: '#38BDF8',
        weight: 8,
        opacity: 0.28,
      }).addTo(layers.routeLayer);
      L.polyline(road.points, {
        color: '#38BDF8',
        weight: 4,
        opacity: 0.94,
      }).addTo(layers.routeLayer);
      const mid = road.points[Math.floor(road.points.length / 2)];
      if (mid) {
        L.marker(mid, {
          icon: createEtaChipIcon(
            `🚚 ${road.distanceKm} km • ${road.durationMinutes} ${t('map.etaMin')}`,
            'sky'
          ),
          interactive: false,
        }).addTo(layers.routeLayer);
      }
      return;
    }

    if (isWorker && isOnline && routeTargetEntry) {
      const roadToDraw = activeRoadRoute;
      if (roadToDraw && roadToDraw.isRoadAccurate && roadToDraw.points.length >= 2) {
        L.polyline(roadToDraw.points, {
          color: OBSIDIAN_GOLD_PRO_PALETTE.accent,
          weight: 10,
          opacity: 0.32,
        }).addTo(layers.routeLayer);
        L.polyline(roadToDraw.points, {
          color: travelMode === 'walking' ? '#FBBF24' : OBSIDIAN_GOLD_PRO_PALETTE.accent,
          weight: 4,
          opacity: 0.96,
          dashArray: travelMode === 'walking' ? '6, 6' : undefined,
        }).addTo(layers.routeLayer);

        // Turn/junction dot markers in Obsidian Gold Pro accent
        const stepStride = Math.max(1, Math.floor(roadToDraw.points.length / 4));
        for (let i = stepStride; i < roadToDraw.points.length - 1; i += stepStride) {
          L.circleMarker(roadToDraw.points[i], {
            radius: 4,
            color: OBSIDIAN_GOLD_PRO_PALETTE.cardBg,
            weight: 1.5,
            fillColor: OBSIDIAN_GOLD_PRO_PALETTE.accent,
            fillOpacity: 1,
            interactive: false,
          }).addTo(layers.routeLayer);
        }

        const mid = roadToDraw.points[Math.floor(roadToDraw.points.length / 2)];
        if (mid) {
          L.marker(mid, {
            icon: createEtaChipIcon(
              `${travelMode === 'walking' ? '🚶' : '🚗'} ${roadToDraw.distanceKm} km • ${roadToDraw.durationMinutes} ${t('map.etaMin')}`,
              'amber'
            ),
            interactive: false,
          }).addTo(layers.routeLayer);
        }
      }
    }

    if (isWorker && selectedWorkerMarketCoords) {
      const mktRoad = workerMarketRoadRoute;
      if (mktRoad && mktRoad.isRoadAccurate && mktRoad.points.length >= 2) {
        L.polyline(mktRoad.points, {
          color: '#10B981',
          weight: 8,
          opacity: 0.25,
        }).addTo(layers.routeLayer);
        L.polyline(mktRoad.points, {
          color: '#10B981',
          weight: 3.5,
          opacity: 0.95,
        }).addTo(layers.routeLayer);

        const mktMid = mktRoad.points[Math.floor(mktRoad.points.length / 2)];
        if (mktMid) {
          L.marker(mktMid, {
            icon: createEtaChipIcon(
              `🏪 ${mktRoad.distanceKm} km • ${mktRoad.durationMinutes ?? estimateRideMinutes(mktRoad.distanceKm)} ${t('map.etaMin')}`,
              'sky'
            ),
            interactive: false,
          }).addTo(layers.routeLayer);
        }
      }
    }
  }, [
    allMarketStores,
    routeTargetEntry,
    activeRoadRoute,
    workerMarketRoadRoute,
    selectedWorkerMarketCoords,
    employerApprovedWorkers,
    employerApprovedWorkerRoutes,
    marketSelectedOrderRouteTarget,
    marketOrderRoadRoute,
    travelMode,
    courierCallouts,
    courierDispatchedOrders,
    courierRoadRoutes,
    deliveryOrderRoutes,
    isDelivery,
    isEmployer,
    isMarket,
    isOnline,
    isWorker,
    layersRef,
    locale,
    mapReadyVersion,
    selectedCourierCalloutStoreId,
    t,
    userPos,
  ]);

  const publishDraft = (draft: DraftJobPayload, coords: Coordinates) => {
    try {
      const created = createJobListing({
        professionId: draft.professionId,
        title: draft.title,
        exactAddressNote: draft.exactAddressNote,
        exactCoords: coords,
        price: draft.price,
        priceNegotiable: draft.priceNegotiable,
        paymentMethod: draft.paymentMethod,
        paymentMethods: draft.paymentMethods,
        urgent: draft.urgent,
        photoDataUrl: draft.photoDataUrl,
        photoDataUrls: draft.photoDataUrls,
        employerId: currentUid,
        employerName: currentName,
        countryCode: country.code,
      });
      onJobsChanged(loadJobs());
      setShowCreateWizard(false);
      setPickingBoltLocation(false);
      setPendingDraft(null);
      onClearExternalBoltPick?.();
      onShowToast(`#${created.jobNumber} elan xəritədə paylaşıldı`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Elan paylaşıla bilmədi');
    }
  };

  const workerNearestMarkets = useMemo(() => {
    if (!isWorker) return [];
    const approvedJob = workerApprovedMarketJobs[0];
    const origin = approvedJob?.exactCoords ?? userPos;
    return registeredMarketStores
      .map((store) => {
        const roadKm = estimateRoadDistanceKm(origin, store.coords, 'driving');
        return {
          store,
          roadKm,
          roadMin: estimateRideMinutes(roadKm),
        };
      })
      .sort((a, b) => a.roadKm - b.roadKm)
      .slice(0, 5);
  }, [currentUid, isWorker, registeredMarketStores, userPos, workerApprovedMarketJobs]);

  const handleChangeMapViewMode = useCallback(
    (mode: 'google' | 'waze') => {
      setMapViewMode(mode);
      if (mode === 'waze' && !effectivePickingAnyLocation) {
        setWazeHeadingUp(true);
      }
    },
    [effectivePickingAnyLocation, setMapViewMode]
  );

  const activeExternalNavTarget = useMemo<{ lat: number; lng: number; label?: string }>(() => {
    if (effectivePickingAnyLocation) {
      return { lat: pickedCenter.lat, lng: pickedCenter.lng, label: t('map.selectedLocation') };
    }
    if (isWorker && routeTargetEntry) {
      return {
        lat: routeTargetEntry.displayCoords.lat,
        lng: routeTargetEntry.displayCoords.lng,
        label: routeTargetEntry.job.title,
      };
    }
    if (isEmployer && employerMyJobs.length > 0) {
      const targetJob =
        employerMyJobs.find((j) => j.status === 'assigned' || j.status === 'open') ??
        employerMyJobs[0];
      return {
        lat: targetJob.exactCoords.lat,
        lng: targetJob.exactCoords.lng,
        label: targetJob.title,
      };
    }
    if (isDelivery) {
      const activeCall =
        courierCallouts.find((c) => c.storeId === selectedCourierCalloutStoreId) ??
        courierCallouts.find((c) => c.status !== 'arrived');
      if (activeCall) {
        return {
          lat: activeCall.storeCoords.lat,
          lng: activeCall.storeCoords.lng,
          label: activeCall.storeName,
        };
      }
      if (courierDispatchedOrders.length > 0) {
        const ord = courierDispatchedOrders[0];
        if (ord.jobCoords) {
          return { lat: ord.jobCoords.lat, lng: ord.jobCoords.lng, label: ord.workerName };
        }
      }
    }
    if (isMarket) {
      const store = allMarketStores.find((s) => s.id === selectedStoreId) ?? allMarketStores[0];
      if (store) {
        return { lat: store.coords.lat, lng: store.coords.lng, label: store.name };
      }
    }
    return { lat: userPos.lat, lng: userPos.lng };
  }, [
    allMarketStores,
    courierCallouts,
    courierDispatchedOrders,
    effectivePickingAnyLocation,
    employerMyJobs,
    isDelivery,
    isEmployer,
    isMarket,
    isWorker,
    pickedCenter.lat,
    pickedCenter.lng,
    routeTargetEntry,
    selectedCourierCalloutStoreId,
    selectedStoreId,
    t,
    userPos.lat,
    userPos.lng,
  ]);

  const [mapSearchQuery, setMapSearchQuery] = useState('');
  const [desktopMapMode, setDesktopMapMode] = usePersistedState<'workers' | 'orders' | 'couriers'>(
    `${persistenceScope}:desktop_map_mode`,
    'workers'
  );
  const employerApprovedCount = getEmployerApprovedWorkerMarkers(
    employerMyJobs,
    peerPosition
  ).length;
  const nearbyLiveCount = isEmployer
    ? employerApprovedCount
    : isWorker
      ? workerVisibleEntries.length
      : isMarket
        ? marketOrders.length + courierCallouts.length
        : courierCallouts.length;
  const regionLabel = country.code === 'AZ' ? 'Bakı' : country.code;
  const mapStatusSummary = isEmployer
    ? desktopMapMode === 'orders'
      ? `${regionLabel} ətrafı · ${employerMyJobs.filter((j) => j.status === 'open').length} açıq sifariş`
      : desktopMapMode === 'couriers'
        ? `${regionLabel} ətrafı · Kuryer rejimi`
        : `${regionLabel} ətrafı · ${nearbyLiveCount} aktiv qeyd yaxınlıqdadır`
    : isWorker
      ? `${regionLabel} ətrafı · ${workerVisibleEntries.length} açıq iş elanı`
      : isMarket
        ? `${regionLabel} ətrafı · ${marketOrders.length} sifariş · ${courierCallouts.length} çağırış`
        : `${regionLabel} ətrafı · ${courierCallouts.length} aktiv çağırış`;

  const mapSearchResults = useMemo<MapSearchResultItem[]>(() => {
    const q = mapSearchQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: MapSearchResultItem[] = [];
    for (const j of jobs) {
      if (
        j.title.toLowerCase().includes(q) ||
        j.exactAddressNote.toLowerCase().includes(q) ||
        String(j.jobNumber).includes(q)
      ) {
        hits.push({
          id: j.id,
          label: `#${j.jobNumber} · ${j.title}`,
          sublabel: j.exactAddressNote,
          kind: 'job',
          coords: j.exactCoords,
          zoom: 16,
        });
      }
      if (hits.length >= 3) break;
    }
    for (const st of registeredMarketStores) {
      if (
        st.name.toLowerCase().includes(q) ||
        st.address.toLowerCase().includes(q)
      ) {
        hits.push({
          id: st.id,
          label: st.name,
          sublabel: st.address,
          kind: 'market',
          coords: st.coords,
          zoom: 15,
        });
      }
      if (hits.length >= 5) break;
    }
    for (const reg of AZERBAIJAN_REGIONS) {
      if (
        reg.nameAz.toLowerCase().includes(q) ||
        reg.nameEn.toLowerCase().includes(q) ||
        reg.nameRu.toLowerCase().includes(q) ||
        reg.nameTr.toLowerCase().includes(q)
      ) {
        hits.push({
          id: reg.id,
          label: reg.nameAz,
          sublabel: 'Azərbaycan · Şəhər / Rayon',
          kind: 'region',
          coords: reg.coords,
          zoom: 12,
        });
      }
      if (hits.length >= 6) break;
    }
    return hits.slice(0, 6);
  }, [jobs, mapSearchQuery, registeredMarketStores]);

  const handleSelectMapSearchResult = useCallback(
    (item: MapSearchResultItem) => {
      setIsFollowingUser(false);
      flyTo(item.coords, item.zoom ?? 14);
      if (item.kind === 'job') setSelectedJobId(item.id);
      setMapSearchQuery(item.label);
      onShowToast(`Xəritə yönləndirildi: ${item.label}`);
    },
    [flyTo, onShowToast, setSelectedJobId]
  );

  const renderCanvas = () => (
    <MapCanvas
      viewportElRef={viewportElRef}
      mapElRef={mapElRef}
      theme={theme}
      mapStyle={mapStyle}
      mapTheme={mapTheme}
      tallMode={!showOperations}
      splitMode={isDesktopSplit}
      mapViewMode={mapViewMode}
      onChangeMapViewMode={handleChangeMapViewMode}
      externalNavTarget={activeExternalNavTarget}
      isFullscreen={isMapFullscreen}
      onToggleFullscreen={() => setIsMapFullscreen((v) => !v)}
      pickingBoltLocation={effectivePickingAnyLocation}
      onToggleMapStyle={() => {
        const nextTheme = getNextMapTheme(mapTheme);
        saveMapTheme(nextTheme);
        setMapTheme(nextTheme);
        const def = MAP_THEMES.find((m) => m.id === nextTheme);
        if (def) onShowToast(`Xəritə teması: ${def.names[locale] ?? def.names.az}`);
      }}
      onSelectMapTheme={(themeId) => {
        saveMapTheme(themeId);
        setMapTheme(themeId);
        const def = MAP_THEMES.find((m) => m.id === themeId);
        if (def) onShowToast(`Xəritə teması: ${def.names[locale] ?? def.names.az}`);
      }}
      onRefreshRoute={() => {
        refreshRoutes();
        onShowToast('Nəqliyyat yolu marşrutu yenilənir...');
      }}
      mapBearingDeg={activeMapBearing}
      wazeHeadingUp={wazeHeadingUp}
      isFollowingUser={isFollowingUser}
      onToggleHeadingMode={handleToggleHeadingMode}
      onZoomIn={zoomIn}
      onZoomOut={zoomOut}
      onRecenter={handleRecenter}
      statusSummary={isDesktopSplit ? mapStatusSummary : undefined}
      mapSearchQuery={mapSearchQuery}
      onChangeMapSearchQuery={isDesktopSplit ? setMapSearchQuery : undefined}
      mapSearchResults={isDesktopSplit ? mapSearchResults : []}
      onSelectMapSearchResult={isDesktopSplit ? handleSelectMapSearchResult : undefined}
    />
  );

  const focusCoordsOnDesktopMap = useCallback(
    (coords?: Coordinates | null, zoom = 16) => {
      if (!isDesktopSplit || !coords) return;
      if (!Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) return;
      if (Math.abs(coords.lat) < 0.0001 && Math.abs(coords.lng) < 0.0001) return;
      setIsFollowingUser(false);
      flyTo(coords, zoom);
    },
    [flyTo, isDesktopSplit]
  );

  if (isCompany) {
    return (
      <CompanyMapView
        showMap={showMap}
        showOperations={showOperations}
        isDesktopSplit={isDesktopSplit}
        onOpenMapTab={onOpenMapTab}
        onOpenOperationsTab={onOpenOperationsTab}
        renderMapCanvas={renderCanvas}
        onShowToast={onShowToast}
      />
    );
  }

  if (isEmployer) {
    return (
      <EmployerMapView
        employerMyJobs={employerMyJobs}
        selectedProfession={selectedProfession}
        focusedJobId={isDesktopSplit ? selectedJobId : null}
        onFocusJobOnMap={
          isDesktopSplit
            ? (job) => {
                setSelectedJobId(job.id);
                focusCoordsOnDesktopMap(job.exactCoords, 16);
              }
            : undefined
        }
        onSelectProfession={onSelectProfession}
        draftPersistenceKey={`${persistenceScope}:create_job_draft`}
        userPos={userPos}
        pickingBoltLocation={effectivePickingBoltLocation}
        pickedCenter={pickedCenter}
        pendingDraft={effectivePendingDraft}
        showCreateWizard={showCreateWizard}
        editingJob={editingJob}
        onOpenCreateWizard={() => {
          setEditingJob(null);
          setShowCreateWizard(true);
        }}
        onEditJob={(job) => {
          setEditingJob(job);
          setShowCreateWizard(false);
        }}
        onSaveEditedJob={(jobId, draft, coords) => {
          const next = updateJobListing(jobId, currentUid, {
            professionId: draft.professionId,
            title: draft.title,
            exactAddressNote: draft.exactAddressNote,
            exactCoords: coords,
            price: draft.price,
            priceNegotiable: draft.priceNegotiable,
            paymentMethod: draft.paymentMethod,
            paymentMethods: draft.paymentMethods,
            urgent: draft.urgent,
            photoDataUrl: draft.photoDataUrl,
            photoDataUrls: draft.photoDataUrls,
          });
          onJobsChanged(next);
          setEditingJob(null);
          setShowCreateWizard(false);
          onShowToast('Elan yeniləndi!');
        }}
        onOpenCreateJobInMenu={onOpenMenuSubView ? () => onOpenMenuSubView('create_job') : undefined}
        onOpenInProgressInMenu={
          onOpenMenuSubView ? (jobId) => onOpenMenuSubView('in_progress_jobs', jobId) : undefined
        }
        onAcknowledgeWorkerArrival={(jobId) => {
          onJobsChanged(acknowledgeWorkerArrivalByEmployer(jobId, currentUid));
          onShowToast(t('emp.workerArrivedAckToast'));
        }}
        onCloseCreateWizard={() => {
          setShowCreateWizard(false);
          setEditingJob(null);
        }}
        onStartBoltMapPick={(draft) => {
          setPendingDraft(draft);
          setShowCreateWizard(false);
          setPickingBoltLocation(true);
          if (!showMap && onOpenMapTab) onOpenMapTab();
          onShowToast(t('map.pickCenterHint'));
        }}
        onCancelBoltMapPick={() => {
          setPickingBoltLocation(false);
          setPendingDraft(null);
          onClearExternalBoltPick?.();
        }}
        onConfirmBoltLocation={(resolvedAddress) => {
          // Item #10: Save picked address & coords to draft only (do NOT publish immediately)
          const addressText = (resolvedAddress || '').trim() || 'Bakı, Azərbaycan';
          const draftKey = `${persistenceScope}:create_job_draft`;
          const existing = loadPersistedDraft<Record<string, unknown>>(draftKey, {});
          savePersistedDraft(draftKey, {
            ...existing,
            addressNote: addressText,
            resolvedCoords: pickedCenter,
          });
          const cameFromExternalMenu = Boolean(externalPickingBoltLocation);
          setPickingBoltLocation(false);
          setPendingDraft(null);
          onClearExternalBoltPick?.();
          if (cameFromExternalMenu && onOpenMenuSubView) {
            onOpenMenuSubView('create_job');
          } else {
            setShowCreateWizard(true);
          }
          onShowToast(`Ünvan yadda saxlanıldı: ${addressText}`);
        }}
        onConfirmAndPublish={publishDraft}
        onCancelJob={(jobId) => {
          const remaining = cancelJobListing(jobId, currentUid);
          onJobsChanged(remaining);
          onShowToast('Elan avtomatik bağlandı və sistemdən silindi.');
        }}
        onApproveWorker={(jobId, workerId) => {
          onJobsChanged(approveWorkerForJob(jobId, workerId, currentUid));
          onShowToast(t('emp.removedFromMapInfo'));
        }}
        onRejectWorker={(jobId, workerId) => {
          onJobsChanged(rejectWorkerReservation(jobId, workerId, currentUid));
        }}
        onReopenJob={(jobId) => {
          onJobsChanged(reopenJobToMap(jobId, currentUid));
        }}
        onToggleShowMarkets={(jobId, show) => {
          onJobsChanged(toggleJobShowMarkets(jobId, currentUid, show));
          onShowToast(
            show
              ? 'Marketlər aktiv edildi — usta ətrafdakı marketləri görür!'
              : 'Marketlər gizlədildi.'
          );
        }}
        onRateWorker={(jobId, stars, comment, workerId) => {
          onJobsChanged(rateCompletedJobWorker(jobId, currentUid, stars, comment, workerId));
          onShowToast(`Ustaya ${stars}/5 ulduz və rəy verildi!`);
        }}
        onCreateCrewJob={(payload) => {
          try {
            const created = createJobListing({
              professionId: payload.professionId,
              title: payload.title,
              exactAddressNote: payload.exactAddressNote,
              exactCoords: userPos,
              price: payload.price,
              paymentMethod: 'cash',
              paymentMethods: ['cash'],
              urgent: false,
              employerId: currentUid,
              employerName: currentName,
              isCrewJob: true,
              requiredWorkers: payload.requiredWorkers,
              countryCode: country.code,
            });
            onJobsChanged(loadJobs());
            onShowToast(
              `${payload.requiredWorkers} nəfərlik briqada elanı (#${created.jobNumber}) paylaşıldı!`
            );
          } catch (err) {
            onShowToast(err instanceof Error ? err.message : 'Briqada elanı paylaşıla bilmədi');
          }
        }}
        showMap={showMap}
        showOperations={showOperations}
        isDesktopSplit={isDesktopSplit}
        nearbyWorkersCount={employerApprovedCount}
        desktopMapMode={desktopMapMode}
        onChangeDesktopMapMode={(mode) => {
          setDesktopMapMode(mode);
          onShowToast(
            mode === 'orders'
              ? 'Xəritə rejimi: Sifariş xəritəsi'
              : mode === 'couriers'
                ? 'Xəritə rejimi: Kuryerlər'
                : 'Xəritə rejimi: Usta xəritəsi'
          );
        }}
        onOpenMapTab={onOpenMapTab}
        onOpenOperationsTab={onOpenOperationsTab}
        renderMapCanvas={renderCanvas}
      />
    );
  }

  if (isMarket) {
    const activeMarketWorkerOrderId = focusedMarketOrderId ?? selectedMarketWorkerOrderId;
    return (
      <MarketMapView
        accountUid={account?.uid}
        accountMarketName={account?.marketName}
        accountMarketAddress={account?.marketAddress}
        contactPhone={contactPhone}
        dailyOrderLimit={null}
        marketLayer={marketLayer}
        onChangeMarketLayer={setMarketLayer}
        selectedStoreId={selectedStoreId}
        selectedMarketWorkerOrderId={activeMarketWorkerOrderId}
        selectedOrderRoadRoute={marketOrderRoadRoute}
        onSelectWorkerOrder={(orderId) => {
          setSelectedMarketWorkerOrderId(orderId);
          if (isDesktopSplit) {
            const ord = marketOrders.find((o) => o.id === orderId);
            focusCoordsOnDesktopMap(ord?.jobCoords, 15);
          }
        }}
        onFocusMapCoords={isDesktopSplit ? focusCoordsOnDesktopMap : undefined}
        onCloseSelectedWorkerOrder={() => {
          setSelectedMarketWorkerOrderId(null);
          onClearFocusedMarketOrder?.();
        }}
        jobs={jobs}
        marketPromos={marketPromos}
        onPromosUpdated={setMarketPromos}
        marketOrders={marketOrders}
        onOrdersUpdated={setMarketOrders}
        courierCallouts={courierCallouts}
        onCalloutsUpdated={setCourierCallouts}
        onOpenTrackingInMenu={
          onOpenMenuSubView ? () => onOpenMenuSubView('courier_tracking') : undefined
        }
        onOpenArchiveInMenu={
          onOpenMenuSubView ? () => onOpenMenuSubView('market_archive') : undefined
        }
        onOpenRequestsInMenu={
          onOpenMenuSubView ? () => onOpenMenuSubView('market_requests') : undefined
        }
        onOpenMenuArrivedCouriers={
          onOpenMenuSubView ? () => onOpenMenuSubView('hub') : undefined
        }
        showMap={showMap}
        showOperations={showOperations}
        isDesktopSplit={isDesktopSplit}
        onOpenMapTab={onOpenMapTab}
        onOpenOperationsTab={onOpenOperationsTab}
        pickingMarketLocation={effectivePickingMarketLocation}
        marketPickedAddress={marketPickedAddress}
        onStartPickMarketLocation={() => {
          setPickingMarketLocation(true);
          if (!showMap && onOpenMapTab) onOpenMapTab();
          onShowToast('Xəritəni sürüşdürüb marketin dəqiq giriş nöqtəsini seçin');
        }}
        onConfirmPickMarketLocation={() => {
          const resolvedAddr = marketPickedAddress || 'Bakı, Azərbaycan';
          if (externalPickingMarketLocation && onConfirmExternalMarketLocation) {
            setPickingMarketLocation(false);
            onConfirmExternalMarketLocation(pickedCenter, resolvedAddr);
            return;
          }
          if (account && account.uid !== 'usr_guest') {
            updateProfileInfo({
              displayName: account.displayName,
              phone: contactPhone,
              marketCoords: pickedCenter,
              marketAddress: resolvedAddr,
            });
            if (!account.uid.startsWith('demo_')) {
              upsertRegisteredMarketStore({
                ownerUid: account.uid,
                name: account.marketName || account.displayName,
                address: resolvedAddr,
                coords: pickedCenter,
                phone: contactPhone || undefined,
                whatsapp: whatsappPhone || contactPhone || undefined,
                workHours: account.marketHours,
              });
            }
          }
          lastMarketGpsSyncRef.current = { lat: pickedCenter.lat, lng: pickedCenter.lng };
          setPickingMarketLocation(false);
          onShowToast(`Marketin dəqiq yeri yadda saxlanıldı: ${resolvedAddr}`);
        }}
        onCancelPickMarketLocation={() => {
          setPickingMarketLocation(false);
          onCancelExternalMarketLocation?.();
        }}
        onShowToast={onShowToast}
        renderMapCanvas={renderCanvas}
      />
    );
  }

  if (isDelivery) {
    return (
      <DeliveryMapView
        courierTier={account?.courierSubscriptionTier ?? 'standart'}
        userPos={userPos}
        courierCallouts={courierCallouts}
        onCalloutsUpdated={setCourierCallouts}
        selectedCourierCalloutStoreId={selectedCourierCalloutStoreId}
        onSelectCalloutStoreId={(storeId) => {
          setSelectedCourierCalloutStoreId(storeId);
          if (isDesktopSplit && storeId) {
            const call = courierCallouts.find((c) => c.storeId === storeId);
            const store = allMarketStores.find((s) => s.id === storeId);
            focusCoordsOnDesktopMap(call?.storeCoords ?? store?.coords, 16);
          }
        }}
        onFocusMapCoords={isDesktopSplit ? focusCoordsOnDesktopMap : undefined}
        courierDispatchedOrders={courierDispatchedOrders}
        onOrdersUpdated={setMarketOrders}
        courierRoadRoutes={courierRoadRoutes}
        onFocusDeliveryRoute={(ord) => {
          setIsFollowingUser(false);
          if (isDesktopSplit) {
            if (ord.jobCoords) {
              focusCoordsOnDesktopMap(ord.jobCoords, 16);
              onShowToast(`Xəritə təhvil ünvanına yönəldi: ${ord.jobAddress || ord.workerName}`);
            }
            return;
          }
          setIsMapFullscreen(true);
          if (!showMap && onOpenMapTab) onOpenMapTab();
          if (ord.jobCoords) {
            window.setTimeout(() => {
              mapRef.current?.invalidateSize();
              flyTo(ord.jobCoords!, 15);
            }, 90);
            onShowToast(`Təhvil marşrutu tam ekranda açıldı: ${ord.jobAddress || ord.workerName}`);
          }
        }}
        showMap={showMap}
        showOperations={showOperations}
        isDesktopSplit={isDesktopSplit}
        onOpenMapTab={onOpenMapTab}
        onOpenOperationsTab={onOpenOperationsTab}
        onShowToast={onShowToast}
        renderMapCanvas={renderCanvas}
      />
    );
  }

  return (
    <WorkerMapView
      currentUid={currentUid}
      currentName={currentName}
      avatarUrl={account?.avatarUrl}
      workerRating={account?.rating}
      contactPhone={contactPhone}
      whatsappPhone={whatsappPhone}
      email={email}
      userPos={userPos}
      isOnline={isOnline}
      onToggleOnline={() => setIsOnline((v) => !v)}
      currentTier={currentTier}
      onSelectTier={(tier) => {
        setCustomRadiusKm(null);
        setSubscriptionTier(tier);
      }}
      radiusKm={radiusKm}
      onChangeRadius={setCustomRadiusKm}
      selectedProfession={selectedProfession}
      selectedProfessions={selectedProfessions}
      onSelectProfession={onSelectProfession}
      onChangeSelectedProfessions={setSelectedProfessions}
      allOpenJobsCount={jobs.filter((j) => j.status === 'open').length}
      workerInProgressCount={
        jobs.filter(
          (j) =>
            (j.status === 'assigned' &&
              (j.selectedWorkerId === currentUid ||
                Boolean(j.approvedWorkerIds?.includes(currentUid)) ||
                (j.reservations ?? []).some(
                  (r) => r.workerId === currentUid && r.status === 'approved'
                ))) ||
            (j.status === 'open' &&
              (j.reservations ?? []).some(
                (r) => r.workerId === currentUid && r.status === 'pending'
              ))
        ).length
      }
      onOpenInProgressInMenu={
        onOpenMenuSubView ? () => onOpenMenuSubView('in_progress_jobs') : undefined
      }
      workerVisibleEntries={workerVisibleEntries}
      activeEntry={activeEntry}
      activeRoadRoute={activeRoadRoute}
      selectedMarketRoadRoute={workerMarketRoadRoute}
      jobToMarketRoadRoute={jobToMarketRoadRoute}
      travelMode={travelMode}
      onChangeTravelMode={setTravelMode}
      onSelectJobId={(jobId) => {
        setSelectedJobId(jobId);
        if (isDesktopSplit && jobId) {
          const entry = workerVisibleEntries.find((e) => e.job.id === jobId);
          const fallbackJob = jobs.find((j) => j.id === jobId);
          focusCoordsOnDesktopMap(entry?.displayCoords ?? fallbackJob?.exactCoords, 16);
        }
      }}
      onFocusMapCoords={isDesktopSplit ? focusCoordsOnDesktopMap : undefined}
      workerApprovedMarketJobs={workerApprovedMarketJobs}
      selectedWorkerMarketId={effectiveSelectedWorkerMarketId}
      onCloseSelectedMarket={() => setSelectedWorkerMarketId(null)}
      marketOrders={marketOrders}
      onOrdersUpdated={setMarketOrders}
      onReserveJob={(job, etaMin) => {
        const latestWorkerPos = getLatestCoords();
        const updated = reserveJobByWorker(job.id, {
          workerId: currentUid,
          workerName: currentName,
          avatarUrl: account?.avatarUrl,
          professionId: job.professionId,
          experienceYears: 5,
          rating: account?.rating ?? 4.9,
          completedJobs: account?.completedJobs ?? 64,
          verified: true,
          etaMinutes: etaMin,
          contactPhone,
          whatsappPhone,
          email,
          bio: `${t(`prof.${job.professionId}`)} sahəsi üzrə peşəkar xidmət.`,
          maskedProxy: `WL-WRK-${currentUid.slice(-4).toUpperCase()}`,
          workerIdCode: account?.userIdCode,
          workerCoords: latestWorkerPos,
        });
        onJobsChanged(updated);
        onShowToast(t('map.reservedWaiting'));
        if (typeof navigator !== 'undefined' && navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const liveLat = Number(pos.coords.latitude.toFixed(5));
              const liveLng = Number(pos.coords.longitude.toFixed(5));
              if (Number.isFinite(liveLat) && Number.isFinite(liveLng)) {
                const synced = updateWorkerLiveCoords(currentUid, { lat: liveLat, lng: liveLng });
                onJobsChanged(synced);
              }
            },
            () => {
              // Ignore if GPS unavailable
            },
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 3000 }
          );
        }
      }}
      onSendMaterialOrder={(
        job,
        storeId,
        storeName,
        itemsSummary,
        totalAmount,
        deliveryMethod,
        paymentMethod
      ) => {
        const next = createMaterialOrder({
          jobId: job.id,
          jobNumber: job.jobNumber,
          storeId,
          storeName,
          workerName: currentName,
          workerPhone: contactPhone,
          workerProfession: job.professionId,
          workerRating: account?.rating,
          workerAvatarUrl: account?.avatarUrl,
          employerName: job.employerName,
          jobAddress: job.exactAddressNote,
          jobCoords: job.exactCoords,
          itemsSummary,
          totalAmount,
          deliveryMethod,
          paymentMethod,
          workerConfirmed: true,
          actorUid: currentUid,
        });
        setMarketOrders(next);
        onShowToast(`${storeName} mağazasına sifariş göndərildi`);
      }}
      onVerifyPin={(jobId, pin) => verifyJobHandoverPin(jobId, pin, currentUid)}
      onMarkArrived={(jobId) => {
        const next = markWorkerArrivedAtJob(jobId, currentUid);
        onJobsChanged(next);
        onShowToast(`${t('worker.arrivedBtn')} · ${t('emp.workerArrivedFlashingBtn')}`);
      }}
      onOpenMaterialOrderInMenu={
        onOpenMenuSubView
          ? (job) => onOpenMenuSubView('worker_materials', job.id)
          : undefined
      }
      onNavigateToAddress={(job) => {
        setIsFollowingUser(false);
        if (!showMap && onOpenMapTab) onOpenMapTab();
        flyTo(job.exactCoords, 16);
        onShowToast(job.exactAddressNote);
      }}
      onWithdrawJob={(jobId) => {
        const next = workerWithdrawFromJob(jobId, currentUid, currentName);
        onJobsChanged(next);
        setSelectedJobId(null);
        onShowToast('Sifarişdən imtina etdiniz. İşsahibinə bildiriş göndərildi.');
      }}
      onCompleteWithPin={(jobId, pin) => {
        const res = completeJobWithPin(jobId, pin, currentUid);
        if (res.ok) {
          onJobsChanged(res.jobs);
          setSelectedJobId(null);
          onShowToast('Təhvil PIN-i təsdiqləndi! Ödəniş hesabınıza işləndi.');
          return true;
        }
        return false;
      }}
      showMap={showMap}
      showOperations={showOperations}
      isDesktopSplit={isDesktopSplit}
      onOpenMapTab={onOpenMapTab}
      onOpenOperationsTab={onOpenOperationsTab}
      nearestMarkets={workerNearestMarkets}
      onSelectWorkerMarketId={(storeId) => {
        setSelectedWorkerMarketId(storeId);
        const st = registeredMarketStores.find((s) => s.id === storeId);
        if (st) {
          setIsFollowingUser(false);
          flyTo(st.coords, 15);
        }
      }}
      onShowToast={onShowToast}
      renderMapCanvas={renderCanvas}
    />
  );
}
