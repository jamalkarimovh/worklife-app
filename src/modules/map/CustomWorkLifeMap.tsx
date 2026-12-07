import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { OBSIDIAN_GOLD_PRO_PALETTE } from './bakuFallbackTileLayer.ts';
import {
  MARKET_SUBSCRIPTION_TIERS,
  SUBSCRIPTION_TIERS,
  getActiveCountry,
  type Coordinates,
  type PortalId,
} from '../../core/countryConfig.ts';
import { usePersistedState } from '../../core/draftPersistence.ts';
import { useI18n } from '../../core/locales/i18n.tsx';
import { useTheme } from '../../core/theme.tsx';
import { calculateDistanceKm, type TravelMode } from '../../services/mobilityService.ts';
import {
  MARKET_STORES,
  acknowledgeWorkerArrivalByEmployer,
  approveWorkerForJob,
  cancelJobListing,
  completeJobWithPin,
  createJobListing,
  createMaterialOrder,
  getOrCreateCourierQrSession,
  loadCourierCallouts,
  loadJobs,
  loadMarketOrders,
  loadMarketPromotions,
  markJobCancelled,
  markWorkerArrivedAtJob,
  rateCompletedJobWorker,
  rejectWorkerReservation,
  reopenJobToMap,
  reserveJobByWorker,
  subscribeWorkLifeState,
  toggleJobShowMarkets,
  verifyJobHandoverPin,
  workerWithdrawFromJob,
  type CourierCallout,
  type JobListing,
  type MarketPromotion,
  type MaterialOrder,
  type ProfessionId,
} from '../../services/worklifeStore.ts';
import { useAuth } from '../auth/AuthModule.tsx';
import type { DraftJobPayload } from '../employer/EmployerPanel.tsx';
import type { MenuSubView } from '../menu/MenuProfileModules.tsx';
import { CompanyMapView } from './components/CompanyMapView.tsx';
import { DeliveryMapView } from './components/DeliveryMapView.tsx';
import { EmployerMapView } from './components/EmployerMapView.tsx';
import { MapCanvas } from './components/MapCanvas.tsx';
import { MarketMapView } from './components/MarketMapView.tsx';
import { WorkerMapView, type WorkerVisibleJobEntry } from './components/WorkerMapView.tsx';
import { useLeafletMap } from './hooks/useLeafletMap.ts';
import { useLiveGeolocation } from './hooks/useLiveGeolocation.ts';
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
  initialSharedJobId?: string | null;
  externalPendingDraft?: DraftJobPayload | null;
  externalPickingBoltLocation?: boolean;
  onClearExternalBoltPick?: () => void;
  onClearFocusedMarketOrder?: () => void;
  onOpenMenuSubView?: (subView: MenuSubView, jobId?: string) => void;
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
      markers.push({
        jobId: job.id,
        jobNumber: job.jobNumber,
        workerId: res.workerId,
        workerName: res.workerName,
        coords: arrived
          ? job.exactCoords
          : (res.workerCoords ?? fallbackPeerPosition ?? job.approxCoords),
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
  initialSharedJobId,
  externalPendingDraft,
  externalPickingBoltLocation,
  onClearExternalBoltPick,
  onClearFocusedMarketOrder,
  onOpenMenuSubView,
  onSelectProfession,
  onJobsChanged,
  onShowToast,
}: CustomWorkLifeMapProps) {
  const { t } = useI18n();
  const { theme } = useTheme();
  const { account, contactPhone, whatsappPhone, email, setSubscriptionTier } = useAuth();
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
  const [pickingBoltLocation, setPickingBoltLocation] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<DraftJobPayload | null>(null);
  const [pickedCenter, setPickedCenter] = useState<Coordinates>(
    defaultPosition ?? country.defaultCenter
  );

  const [marketLayer, setMarketLayer] = usePersistedState<'promos' | 'deliveries' | 'demand'>(
    `${persistenceScope}:marketLayer`,
    'promos'
  );
  const [mapStyle, setMapStyle] = usePersistedState<'obsidian' | 'daylight'>(
    `${persistenceScope}:mapStyle`,
    'obsidian'
  );
  const [selectedStoreId, setSelectedStoreId] = useState<string>(MARKET_STORES[0].id);
  const [selectedMarketWorkerOrderId, setSelectedMarketWorkerOrderId] = useState<string | null>(
    null
  );
  const [selectedWorkerMarketId, setSelectedWorkerMarketId] = useState<string | null>(null);
  const [selectedCourierCalloutStoreId, setSelectedCourierCalloutStoreId] = useState<string | null>(
    null
  );

  const [marketPromos, setMarketPromos] = useState<MarketPromotion[]>(() => loadMarketPromotions());
  const [marketOrders, setMarketOrders] = useState<MaterialOrder[]>(() => loadMarketOrders());
  const [courierCallouts, setCourierCallouts] = useState<CourierCallout[]>(() =>
    loadCourierCallouts()
  );

  const cancelTimersRef = useRef<number[]>([]);
  const radiusCircleRef = useRef<L.Circle | null>(null);

  useEffect(() => {
    return () => {
      cancelTimersRef.current.forEach((id) => window.clearTimeout(id));
      cancelTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setMarketPromos(loadMarketPromotions());
      setMarketOrders(loadMarketOrders());
      setCourierCallouts(loadCourierCallouts());
    });
  }, []);

  const effectivePickingBoltLocation = pickingBoltLocation || Boolean(externalPickingBoltLocation);
  const effectivePendingDraft = pendingDraft ?? externalPendingDraft ?? null;

  const { mapElRef, mapRef, layersRef, mapReadyVersion, flyTo, zoomIn, zoomOut } = useLeafletMap({
    initialCenter: defaultPosition ?? country.defaultCenter,
    pickingBoltLocation: effectivePickingBoltLocation,
    onPickedCenterChange: setPickedCenter,
    theme,
    persistenceKey: `${persistenceScope}_${activePortal}`,
    mountKey: activePortal,
  });

  const handleGpsError = useCallback(() => {
    onShowToast(t('map.gpsEnablePrompt'));
  }, [onShowToast, t]);

  const { userPos, handleRecenter } = useLiveGeolocation(
    country.defaultCenter,
    defaultPosition,
    flyTo,
    handleGpsError
  );

  const employerMyJobs = useMemo(
    () => jobs.filter((j) => j.employerId === currentUid),
    [jobs, currentUid]
  );

  useEffect(() => {
    if (initialSharedJobId) {
      setSelectedJobId(initialSharedJobId);
    }
  }, [initialSharedJobId, setSelectedJobId]);

  const workerVisibleEntries = useMemo<WorkerVisibleJobEntry[]>(() => {
    const entries: WorkerVisibleJobEntry[] = [];
    for (const j of jobs) {
      if (j.status === 'completed') continue;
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
      const distanceKm = calculateDistanceKm(userPos, displayCoords);
      if (distanceKm <= radiusKm) {
        entries.push({ job: j, displayCoords, distanceKm, isAssignedToMe });
      }
    }
    return entries.sort((a, b) => a.distanceKm - b.distanceKm);
  }, [jobs, selectedProfession, selectedProfessions, currentUid, userPos, radiusKm]);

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
          j.showMarketsToWorker !== false &&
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

  const { activeRoadRoute, courierRoadRoutes, deliveryOrderRoutes } = useRoadRoutes({
    isWorker,
    isDelivery,
    isOnline,
    userPos,
    activeWorkerTargetCoords: routeTargetEntry?.displayCoords,
    travelMode,
    courierCallouts,
    selectedCourierCalloutStoreId,
    courierDispatchedOrders,
  });

  // Render user dot & radius circle
  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers) return;

    layers.userLayer.clearLayers();
    if (radiusCircleRef.current) {
      radiusCircleRef.current.remove();
      radiusCircleRef.current = null;
    }

    if (!isCompany && (!isWorker || isOnline)) {
      radiusCircleRef.current = L.circle([userPos.lat, userPos.lng], {
        radius: radiusKm * 1000,
        color: '#92400E',
        weight: 2.5,
        opacity: 0.9,
        fillColor: '#0F172A',
        fillOpacity: 0.22,
        interactive: false,
        className: 'wl-view-radius-circle',
      }).addTo(map);
    }

    L.marker([userPos.lat, userPos.lng], {
      icon: createUserDotIcon(),
      interactive: false,
      zIndexOffset: 500,
    }).addTo(layers.userLayer);
  }, [isCompany, isOnline, isWorker, layersRef, mapReadyVersion, mapRef, radiusKm, userPos]);

  // Render portal-specific markers (jobs, markets, couriers)
  useEffect(() => {
    const layers = layersRef.current;
    if (!layers) return;

    layers.jobsLayer.clearLayers();
    layers.marketsLayer.clearLayers();
    layers.couriersLayer.clearLayers();

    if (isEmployer) {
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

      for (const job of employerMyJobs) {
        if (job.status !== 'open' || job.removedFromPublicMap) continue;
        L.marker([job.exactCoords.lat, job.exactCoords.lng], {
          icon: createEmployerJobPinIcon(
            job.jobNumber,
            job.price,
            job.currencySymbol,
            job.priceNegotiable ? t('emp.priceNegotiable') : undefined
          ),
        }).addTo(layers.jobsLayer);
      }
      return;
    }

    if (isMarket) {
      for (const store of MARKET_STORES) {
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

      if (marketLayer === 'demand') {
        for (const job of jobs) {
          if (job.status !== 'open' || job.removedFromPublicMap) continue;
          L.marker([job.approxCoords.lat, job.approxCoords.lng], {
            icon: createEmployerJobPinIcon(
              job.jobNumber,
              job.price,
              job.currencySymbol,
              job.priceNegotiable ? t('emp.priceNegotiable') : undefined
            ),
          }).addTo(layers.jobsLayer);
        }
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
        onShowToast(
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
            onShowToast(`Usta seçildi: ${ord.workerName} (#${ord.jobNumber})`);
          });
          workerPin.addTo(layers.jobsLayer);
        }

        if (
          marketLayer === 'deliveries' &&
          (ord.status === 'dispatched' || ord.status === 'courier_delivered') &&
          ord.courierCoords
        ) {
          L.marker([ord.courierCoords.lat, ord.courierCoords.lng], {
            icon: createCourierLivePinIcon(ord.courierName || 'Kuryer'),
            zIndexOffset: 550,
          }).addTo(layers.couriersLayer);
        }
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
      const storeBestCallout = new Map<string, CourierCallout>();
      for (const call of courierCallouts) {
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
        const callPin = L.marker([call.storeCoords.lat, call.storeCoords.lng], {
          icon: createCalloutStorePinIcon(call.storeName, call.status),
          zIndexOffset: 700,
        });
        callPin.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          setSelectedCourierCalloutStoreId(call.storeId);
          onShowToast(`${call.storeName} çağırışı açıldı`);
        });
        callPin.addTo(layers.marketsLayer);
      }

      for (const ord of courierDispatchedOrders) {
        const store = MARKET_STORES.find((s) => s.id === ord.storeId) ?? MARKET_STORES[0];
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
      // Nearby Markets when employer approved & enabled markets
      if (workerApprovedMarketJobs.length > 0) {
        const approvedJob = workerApprovedMarketJobs[0];
        for (const store of MARKET_STORES) {
          const distKm = calculateDistanceKm(approvedJob.exactCoords, store.coords);
          if (distKm > 12) continue;
          const activePromo = marketPromos.find((p) => p.storeId === store.id && p.active);
          const mktPin = L.marker([store.coords.lat, store.coords.lng], {
            icon: createStorePinIcon({
              name: store.name,
              badgeText: activePromo?.badgeText,
              promoTitle: activePromo?.title,
              isSelected: selectedWorkerMarketId === store.id,
            }),
            zIndexOffset: 650,
          });
          mktPin.on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            setSelectedWorkerMarketId(store.id);
            onShowToast(`${store.name} seçildi`);
          });
          mktPin.addTo(layers.marketsLayer);
        }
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
        });
        marker.addTo(layers.jobsLayer);
      }
    }
  }, [
    courierCallouts,
    courierDispatchedOrders,
    employerMyJobs,
    isDelivery,
    isEmployer,
    isMarket,
    isOnline,
    isWorker,
    jobs,
    layersRef,
    mapReadyVersion,
    marketLayer,
    marketOrders,
    marketPromos,
    onShowToast,
    peerPosition,
    selectedJobId,
    selectedMarketWorkerOrderId,
    selectedStoreId,
    selectedWorkerMarketId,
    setSelectedJobId,
    t,
    workerApprovedMarketJobs,
    workerVisibleEntries,
  ]);

  // Render routes & ETA chips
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
        const pts: [number, number][] = road?.points ?? [
          [userPos.lat, userPos.lng],
          [call.storeCoords.lat, call.storeCoords.lng],
        ];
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
        const dKm = road?.distanceKm ?? calculateDistanceKm(userPos, call.storeCoords);
        const mins = road?.durationMinutes ?? Math.max(4, Math.round(dKm * 2.5 + 2));
        L.marker(mid, {
          icon: createEtaChipIcon(`🚗 ${dKm} km • ${mins} ${t('map.etaMin')}`, 'amber'),
          interactive: false,
        }).addTo(layers.routeLayer);
      }

      for (const ord of courierDispatchedOrders) {
        if (!ord.jobCoords) continue;
        const store = MARKET_STORES.find((s) => s.id === ord.storeId) ?? MARKET_STORES[0];
        const road = deliveryOrderRoutes[ord.id];
        const pts: [number, number][] = road?.points ?? [
          [store.coords.lat, store.coords.lng],
          [ord.jobCoords.lat, ord.jobCoords.lng],
        ];
        L.polyline(pts, {
          color: '#38BDF8',
          weight: 8,
          opacity: 0.28,
        }).addTo(layers.routeLayer);
        L.polyline(pts, {
          color: '#38BDF8',
          weight: 3.5,
          opacity: 0.9,
          dashArray: road?.isRoadAccurate ? undefined : '6, 6',
        }).addTo(layers.routeLayer);

        const mid = pts[Math.floor(pts.length / 2)] ?? [ord.jobCoords.lat, ord.jobCoords.lng];
        const dKm = road?.distanceKm ?? calculateDistanceKm(store.coords, ord.jobCoords);
        const mins = road?.durationMinutes ?? Math.max(4, Math.round(dKm * 2.5 + 2));
        L.marker(mid, {
          icon: createEtaChipIcon(`🚚 ${dKm} km • ${mins} ${t('map.etaMin')}`, 'sky'),
          interactive: false,
        }).addTo(layers.routeLayer);
      }
      return;
    }

    if (isWorker && isOnline && routeTargetEntry && activeRoadRoute) {
      L.polyline(activeRoadRoute.points, {
        color: OBSIDIAN_GOLD_PRO_PALETTE.accent,
        weight: 10,
        opacity: 0.32,
      }).addTo(layers.routeLayer);
      L.polyline(activeRoadRoute.points, {
        color: travelMode === 'walking' ? '#FBBF24' : OBSIDIAN_GOLD_PRO_PALETTE.accent,
        weight: 4,
        opacity: 0.96,
        dashArray: travelMode === 'walking' ? '6, 6' : undefined,
      }).addTo(layers.routeLayer);

      // Turn/junction dot markers in Obsidian Gold Pro accent
      const stepStride = Math.max(1, Math.floor(activeRoadRoute.points.length / 4));
      for (let i = stepStride; i < activeRoadRoute.points.length - 1; i += stepStride) {
        L.circleMarker(activeRoadRoute.points[i], {
          radius: 4,
          color: OBSIDIAN_GOLD_PRO_PALETTE.cardBg,
          weight: 1.5,
          fillColor: OBSIDIAN_GOLD_PRO_PALETTE.accent,
          fillOpacity: 1,
          interactive: false,
        }).addTo(layers.routeLayer);
      }

      const mid = activeRoadRoute.points[Math.floor(activeRoadRoute.points.length / 2)];
      if (mid) {
        L.marker(mid, {
          icon: createEtaChipIcon(
            `${travelMode === 'walking' ? '🚶' : '🚗'} ${activeRoadRoute.distanceKm} km • ${activeRoadRoute.durationMinutes} ${t('map.etaMin')}`,
            'amber'
          ),
          interactive: false,
        }).addTo(layers.routeLayer);
      }
    }
  }, [
    routeTargetEntry,
    activeRoadRoute,
    travelMode,
    courierCallouts,
    courierDispatchedOrders,
    courierRoadRoutes,
    deliveryOrderRoutes,
    isDelivery,
    isOnline,
    isWorker,
    layersRef,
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

  const renderCanvas = () => (
    <MapCanvas
      mapElRef={mapElRef}
      theme={theme}
      mapStyle={mapStyle}
      pickingBoltLocation={effectivePickingBoltLocation}
      onToggleMapStyle={() => setMapStyle((s) => (s === 'obsidian' ? 'daylight' : 'obsidian'))}
      onZoomIn={zoomIn}
      onZoomOut={zoomOut}
      onRecenter={handleRecenter}
    />
  );

  if (isCompany) {
    return <CompanyMapView renderMapCanvas={renderCanvas} onShowToast={onShowToast} />;
  }

  if (isEmployer) {
    return (
      <EmployerMapView
        employerMyJobs={employerMyJobs}
        selectedProfession={selectedProfession}
        onSelectProfession={onSelectProfession}
        draftPersistenceKey={`${persistenceScope}:create_job_draft`}
        userPos={userPos}
        pickingBoltLocation={effectivePickingBoltLocation}
        pickedCenter={pickedCenter}
        pendingDraft={effectivePendingDraft}
        showCreateWizard={showCreateWizard}
        onOpenCreateWizard={() => setShowCreateWizard(true)}
        onOpenCreateJobInMenu={onOpenMenuSubView ? () => onOpenMenuSubView('create_job') : undefined}
        onOpenInProgressInMenu={
          onOpenMenuSubView ? (jobId) => onOpenMenuSubView('in_progress_jobs', jobId) : undefined
        }
        onAcknowledgeWorkerArrival={(jobId) => {
          onJobsChanged(acknowledgeWorkerArrivalByEmployer(jobId, currentUid));
          onShowToast(t('emp.workerArrivedAckToast'));
        }}
        onCloseCreateWizard={() => setShowCreateWizard(false)}
        onStartBoltMapPick={(draft) => {
          setPendingDraft(draft);
          setShowCreateWizard(false);
          setPickingBoltLocation(true);
          onShowToast(t('map.pickCenterHint'));
        }}
        onCancelBoltMapPick={() => {
          setPickingBoltLocation(false);
          setPendingDraft(null);
          onClearExternalBoltPick?.();
        }}
        onConfirmBoltLocation={() => {
          if (effectivePendingDraft) publishDraft(effectivePendingDraft, pickedCenter);
        }}
        onConfirmAndPublish={publishDraft}
        onCancelJob={(jobId) => {
          const marked = markJobCancelled(jobId, currentUid);
          onJobsChanged(marked);
          onShowToast('Elan ləğv edildi! İşçiyə 5 saniyəlik bildiriş göstərilir...');
          const tid = window.setTimeout(() => {
            onJobsChanged(cancelJobListing(jobId, currentUid));
          }, 5000);
          cancelTimersRef.current.push(tid);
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
              paymentMethod: 'card',
              paymentMethods: ['card', 'cash'],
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
        dailyOrderLimit={
          (
            MARKET_SUBSCRIPTION_TIERS[account?.marketSubscriptionTier ?? 'standart'] ??
            MARKET_SUBSCRIPTION_TIERS.standart
          ).dailyOrderLimit
        }
        marketLayer={marketLayer}
        onChangeMarketLayer={setMarketLayer}
        selectedStoreId={selectedStoreId}
        selectedMarketWorkerOrderId={activeMarketWorkerOrderId}
        onSelectWorkerOrder={(orderId) => setSelectedMarketWorkerOrderId(orderId)}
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
        onSelectCalloutStoreId={setSelectedCourierCalloutStoreId}
        courierDispatchedOrders={courierDispatchedOrders}
        onOrdersUpdated={setMarketOrders}
        courierRoadRoutes={courierRoadRoutes}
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
      workerVisibleEntries={workerVisibleEntries}
      activeEntry={activeEntry}
      activeRoadRoute={activeRoadRoute}
      travelMode={travelMode}
      onChangeTravelMode={setTravelMode}
      onSelectJobId={setSelectedJobId}
      workerApprovedMarketJobs={workerApprovedMarketJobs}
      selectedWorkerMarketId={selectedWorkerMarketId}
      onCloseSelectedMarket={() => setSelectedWorkerMarketId(null)}
      marketOrders={marketOrders}
      onOrdersUpdated={setMarketOrders}
      onReserveJob={(job, etaMin) => {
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
          workerCoords: userPos,
        });
        onJobsChanged(updated);
        onShowToast(t('map.reservedWaiting'));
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
      onShowToast={onShowToast}
      renderMapCanvas={renderCanvas}
    />
  );
}
