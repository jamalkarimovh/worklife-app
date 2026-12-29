import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import type { Coordinates } from '../../../core/countryConfig.ts';
import { loadPersistedDraft, savePersistedDraft } from '../../../core/draftPersistence.ts';
import { createBakuCanvasTileLayer, type MapColorTheme } from '../bakuFallbackTileLayer.ts';

export const ONLINE_TILE_PROVIDERS = [
  {
    id: 'google-maps',
    url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&hl=az',
    maxZoom: 20,
    maxNativeZoom: 20,
  },
  {
    id: 'osm-standard',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    maxZoom: 19,
    maxNativeZoom: 19,
  },
  {
    id: 'esri-streets',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    maxZoom: 19,
    maxNativeZoom: 18,
  },
] as const;

export interface MapLayerHandles {
  userLayer: L.LayerGroup;
  jobsLayer: L.LayerGroup;
  marketsLayer: L.LayerGroup;
  couriersLayer: L.LayerGroup;
  routeLayer: L.LayerGroup;
}

interface SavedCameraState {
  lat: number;
  lng: number;
  zoom: number;
}

/**
 * Converts a screen-space drag delta (dx, dy) into Leaflet map panBy([panX, panY])
 * accounting for the stage's CSS rotation (-bearingDeg).
 */
export function rotateScreenDragToMapPan(
  dx: number,
  dy: number,
  bearingDeg: number
): [number, number] {
  const rad = (bearingDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const negDx = -dx;
  const negDy = -dy;
  return [negDx * cos - negDy * sin, negDx * sin + negDy * cos];
}

export type MapTileProviderId = 'google-maps' | 'osm-standard' | 'esri-streets' | 'offline';

export function useLeafletMap(params: {
  initialCenter: Coordinates;
  pickingBoltLocation: boolean;
  onPickedCenterChange: (coords: Coordinates) => void;
  mapBearingRef?: { current: number };
  onUserManualPan?: () => void;
  theme?: MapColorTheme;
  persistenceKey?: string;
  mountKey?: string;
  preferredProvider?: MapTileProviderId;
}) {
  const {
    initialCenter,
    pickingBoltLocation,
    onPickedCenterChange,
    mapBearingRef,
    onUserManualPan,
    theme = 'light',
    persistenceKey,
    mountKey = 'default',
    preferredProvider = 'google-maps',
  } = params;

  const viewportElRef = useRef<HTMLDivElement | null>(null);
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<MapLayerHandles | null>(null);
  const fallbackTileRef = useRef<L.GridLayer | null>(null);
  const onlineTileRef = useRef<L.TileLayer | null>(null);
  const pickingRef = useRef(pickingBoltLocation);
  const onPickedRef = useRef(onPickedCenterChange);
  const onManualPanRef = useRef(onUserManualPan);
  const persistKeyRef = useRef(persistenceKey);
  const [mapReadyVersion, setMapReadyVersion] = useState(0);
  const [currentZoom, setCurrentZoom] = useState(13);

  useEffect(() => {
    pickingRef.current = pickingBoltLocation;
    onPickedRef.current = onPickedCenterChange;
    onManualPanRef.current = onUserManualPan;
    persistKeyRef.current = persistenceKey;
  }, [pickingBoltLocation, onPickedCenterChange, onUserManualPan, persistenceKey]);

  useEffect(() => {
    const container = mapElRef.current;
    if (!container || mapRef.current) return;

    let disposed = false;

    const savedCam = persistenceKey
      ? loadPersistedDraft<SavedCameraState | null>(`map_cam:${persistenceKey}`, null)
      : null;

    // Disable Leaflet's flaky WebView touch/drag handlers and drive panning & 2-finger pinch
    // via our rotation-aware native touch/mouse controller below so 1-finger panning NEVER zooms.
    const map = L.map(container, {
      center: savedCam ? [savedCam.lat, savedCam.lng] : [initialCenter.lat, initialCenter.lng],
      zoom: savedCam ? Math.min(19, Math.max(6, Math.round(savedCam.zoom))) : 13,
      minZoom: 4,
      maxZoom: 19,
      zoomSnap: 1,
      zoomDelta: 1,
      zoomControl: false,
      attributionControl: false,
      preferCanvas: true,
      fadeAnimation: false,
      zoomAnimation: false,
      markerZoomAnimation: false,
      dragging: false,
      touchZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      bounceAtZoomLimits: false,
      scrollWheelZoom: false,
    });

    // Layer 1: Offline Obsidian Gold Pro vector canvas base (zIndex 1)
    fallbackTileRef.current = createBakuCanvasTileLayer(theme).addTo(map);

    // Layer 2: Real detailed streets, houses, buildings, and addresses (zIndex 2) with multi-provider auto-fallback
    const attachOnlineProvider = (providerIdx: number) => {
      if (disposed || providerIdx >= ONLINE_TILE_PROVIDERS.length) return;
      const provider = ONLINE_TILE_PROVIDERS[providerIdx];
      let errorCount = 0;
      let switched = false;

      const tileLayer = L.tileLayer(provider.url, {
        maxZoom: provider.maxZoom,
        maxNativeZoom: provider.maxNativeZoom,
        zIndex: 2,
        className: 'wl-real-tile-layer',
        keepBuffer: 2,
        updateWhenZooming: false,
        updateWhenIdle: true,
      });

      tileLayer.on('tileload', () => {
        errorCount = 0;
      });

      tileLayer.on('tileerror', () => {
        if (disposed || switched) return;
        errorCount += 1;
        if (errorCount >= 2 && providerIdx + 1 < ONLINE_TILE_PROVIDERS.length) {
          switched = true;
          if (onlineTileRef.current === tileLayer) {
            tileLayer.remove();
            onlineTileRef.current = null;
          }
          attachOnlineProvider(providerIdx + 1);
        }
      });

      onlineTileRef.current = tileLayer.addTo(map);
    };

    attachOnlineProvider(0);

    const userLayer = L.layerGroup().addTo(map);
    const jobsLayer = L.layerGroup().addTo(map);
    const marketsLayer = L.layerGroup().addTo(map);
    const couriersLayer = L.layerGroup().addTo(map);
    const routeLayer = L.layerGroup().addTo(map);

    const saveCamera = () => {
      const k = persistKeyRef.current;
      if (!k) return;
      const c = map.getCenter();
      savePersistedDraft<SavedCameraState>(`map_cam:${k}`, {
        lat: Number(c.lat.toFixed(5)),
        lng: Number(c.lng.toFixed(5)),
        zoom: map.getZoom(),
      });
    };

    const emitPickedCenter = () => {
      if (!pickingRef.current) return;
      const c = map.getCenter();
      onPickedRef.current({
        lat: Number(c.lat.toFixed(5)),
        lng: Number(c.lng.toFixed(5)),
      });
    };

    map.on('moveend', () => {
      if (isUserDragging) return;
      saveCamera();
      emitPickedCenter();
    });

    map.on('zoomend', () => {
      try {
        setCurrentZoom(Math.round(map.getZoom()));
      } catch {
        // Safe in jsdom
      }
      if (isUserDragging) return;
      saveCamera();
    });

    // Bulletproof 1-finger pan + 2-finger pinch + mouse/pointer drag controller (rotation-aware, RAF-batched)
    const gestureTarget = viewportElRef.current ?? container;
    const isMapControlElement = (target: EventTarget | null): boolean => {
      return target instanceof Element && Boolean(target.closest('[data-map-control="true"]'));
    };

    let isUserDragging = false;
    let pendingDx = 0;
    let pendingDy = 0;
    let panRafId: number | null = null;
    let touchMode: 'none' | 'pan' | 'pinch' = 'none';
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let lastMoveTime = 0;
    let velocityX = 0;
    let velocityY = 0;
    let didPan = false;
    let pinchStartDist = 0;
    let pinchStartZoom = 15;
    let pendingPinchZoom: number | null = null;
    let pinchRafId: number | null = null;
    let mouseDragging = false;
    let mouseStartX = 0;
    let mouseStartY = 0;
    let mouseLastX = 0;
    let mouseLastY = 0;
    let mouseDidPan = false;

    const getBearing = () => mapBearingRef?.current ?? 0;

    const flushPendingPan = () => {
      if (panRafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(panRafId);
        panRafId = null;
      }
      if (Math.abs(pendingDx) < 0.01 && Math.abs(pendingDy) < 0.01) {
        pendingDx = 0;
        pendingDy = 0;
        return;
      }
      const dx = pendingDx;
      const dy = pendingDy;
      pendingDx = 0;
      pendingDy = 0;
      const [panX, panY] = rotateScreenDragToMapPan(dx, dy, getBearing());
      map.panBy([panX, panY], { animate: false, noMoveStart: true });
    };

    const flushPendingPinchZoom = () => {
      if (pinchRafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(pinchRafId);
        pinchRafId = null;
      }
      if (pendingPinchZoom === null) return;
      const target = pendingPinchZoom;
      pendingPinchZoom = null;
      if (Math.abs(target - map.getZoom()) < 0.08) return;
      map.setZoom(target, { animate: false });
    };

    const queuePinchZoom = (nextZoom: number) => {
      pendingPinchZoom = nextZoom;
      if (typeof requestAnimationFrame === 'function') {
        if (pinchRafId === null) {
          pinchRafId = requestAnimationFrame(() => {
            pinchRafId = null;
            flushPendingPinchZoom();
          });
        }
      } else {
        flushPendingPinchZoom();
      }
    };

    const queuePanDelta = (dx: number, dy: number) => {
      pendingDx += dx;
      pendingDy += dy;
      if (typeof requestAnimationFrame === 'function') {
        if (panRafId === null) {
          panRafId = requestAnimationFrame(() => {
            panRafId = null;
            flushPendingPan();
          });
        }
      } else {
        flushPendingPan();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (isMapControlElement(e.target)) return;
      if (e.touches.length === 1) {
        e.stopPropagation();
        map.stop();
        const t = e.touches[0];
        touchMode = 'pan';
        startX = t.clientX;
        startY = t.clientY;
        lastX = t.clientX;
        lastY = t.clientY;
        lastMoveTime = Date.now();
        velocityX = 0;
        velocityY = 0;
        didPan = false;
      } else if (e.touches.length >= 2) {
        e.preventDefault();
        e.stopPropagation();
        map.stop();
        flushPendingPan();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        touchMode = 'pinch';
        isUserDragging = true;
        pinchStartDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        pinchStartZoom = map.getZoom();
        didPan = true;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchMode === 'none') return;
      if (touchMode === 'pan' && e.touches.length === 1) {
        e.preventDefault();
        e.stopPropagation();
        const t = e.touches[0];
        const dx = t.clientX - lastX;
        const dy = t.clientY - lastY;
        if (Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2) return;

        if (!didPan && Math.hypot(t.clientX - startX, t.clientY - startY) > 3) {
          didPan = true;
          isUserDragging = true;
          onManualPanRef.current?.();
        }

        const now = Date.now();
        const dt = Math.max(8, now - lastMoveTime);
        velocityX = velocityX * 0.4 + (dx / dt) * 0.6;
        velocityY = velocityY * 0.4 + (dy / dt) * 0.6;
        lastMoveTime = now;
        lastX = t.clientX;
        lastY = t.clientY;

        queuePanDelta(dx, dy);
      } else if (e.touches.length >= 2) {
        e.preventDefault();
        e.stopPropagation();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        if (touchMode !== 'pinch' || pinchStartDist < 10) {
          touchMode = 'pinch';
          isUserDragging = true;
          pinchStartDist = Math.max(10, dist);
          pinchStartZoom = map.getZoom();
          return;
        }
        const scale = dist / pinchStartDist;
        const zoomDelta = Math.log2(Math.max(0.25, Math.min(4, scale)));
        const nextZoom = Math.min(19, Math.max(4, pinchStartZoom + zoomDelta));
        queuePinchZoom(nextZoom);
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (touchMode === 'pan' && e.touches.length === 0) {
        flushPendingPan();
        isUserDragging = false;
        if (didPan) {
          const speed = Math.hypot(velocityX, velocityY);
          if (speed > 0.18) {
            const glideDx = Math.max(-140, Math.min(140, velocityX * 140));
            const glideDy = Math.max(-140, Math.min(140, velocityY * 140));
            const [panX, panY] = rotateScreenDragToMapPan(glideDx, glideDy, getBearing());
            map.panBy([panX, panY], { animate: true, duration: 0.22 });
          } else {
            saveCamera();
            emitPickedCenter();
          }
        }
        touchMode = 'none';
      } else if (touchMode === 'pinch' && e.touches.length === 1) {
        // Transition smoothly back to 1-finger pan if user lifts one finger after pinching
        flushPendingPinchZoom();
        flushPendingPan();
        const t = e.touches[0];
        touchMode = 'pan';
        startX = t.clientX;
        startY = t.clientY;
        lastX = t.clientX;
        lastY = t.clientY;
        velocityX = 0;
        velocityY = 0;
        didPan = true;
      } else if (e.touches.length === 0) {
        flushPendingPinchZoom();
        flushPendingPan();
        isUserDragging = false;
        saveCamera();
        touchMode = 'none';
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || isMapControlElement(e.target)) return;
      map.stop();
      mouseDragging = true;
      mouseStartX = e.clientX;
      mouseStartY = e.clientY;
      mouseLastX = e.clientX;
      mouseLastY = e.clientY;
      mouseDidPan = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!mouseDragging) return;
      const dx = e.clientX - mouseLastX;
      const dy = e.clientY - mouseLastY;
      if (Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2) return;
      if (!mouseDidPan && Math.hypot(e.clientX - mouseStartX, e.clientY - mouseStartY) > 3) {
        mouseDidPan = true;
        isUserDragging = true;
        onManualPanRef.current?.();
      }
      mouseLastX = e.clientX;
      mouseLastY = e.clientY;
      queuePanDelta(dx, dy);
    };

    const handleMouseUp = () => {
      if (!mouseDragging) return;
      flushPendingPan();
      mouseDragging = false;
      isUserDragging = false;
      if (mouseDidPan) {
        saveCamera();
        emitPickedCenter();
      }
    };

    let penPointerId: number | null = null;
    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'pen' || touchMode !== 'none' || mouseDragging) return;
      if (isMapControlElement(e.target)) return;
      map.stop();
      penPointerId = e.pointerId;
      mouseStartX = e.clientX;
      mouseStartY = e.clientY;
      mouseLastX = e.clientX;
      mouseLastY = e.clientY;
      mouseDidPan = false;
    };
    const handlePointerMove = (e: PointerEvent) => {
      if (penPointerId === null || e.pointerId !== penPointerId) return;
      const dx = e.clientX - mouseLastX;
      const dy = e.clientY - mouseLastY;
      if (Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2) return;
      if (!mouseDidPan && Math.hypot(e.clientX - mouseStartX, e.clientY - mouseStartY) > 3) {
        mouseDidPan = true;
        isUserDragging = true;
        onManualPanRef.current?.();
      }
      mouseLastX = e.clientX;
      mouseLastY = e.clientY;
      queuePanDelta(dx, dy);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (penPointerId === null || e.pointerId !== penPointerId) return;
      flushPendingPan();
      penPointerId = null;
      isUserDragging = false;
      if (mouseDidPan) {
        saveCamera();
        emitPickedCenter();
      }
    };

    // Deterministic mouse-wheel zoom handler (eliminates Windows trackpad/wheel bounce & reversal)
    let lastWheelZoomTs = 0;
    const handleWheelZoom = (e: WheelEvent) => {
      if (isMapControlElement(e.target)) return;
      if (Math.abs(e.deltaY) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      const now = Date.now();
      if (now - lastWheelZoomTs < 85) return;
      lastWheelZoomTs = now;
      map.stop();
      const cur = map.getZoom();
      const nextZoom =
        e.deltaY < 0
          ? Math.min(19, Math.floor(cur) + 1)
          : Math.max(4, Math.ceil(cur) - 1);
      if (nextZoom !== cur) {
        map.setZoom(nextZoom, { animate: false });
        setCurrentZoom(nextZoom);
      }
    };

    gestureTarget.addEventListener('touchstart', handleTouchStart, { passive: false });
    gestureTarget.addEventListener('touchmove', handleTouchMove, { passive: false });
    gestureTarget.addEventListener('touchend', handleTouchEnd, { passive: true });
    gestureTarget.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    gestureTarget.addEventListener('wheel', handleWheelZoom, { passive: false });
    gestureTarget.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    gestureTarget.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    mapRef.current = map;
    layersRef.current = {
      userLayer,
      jobsLayer,
      marketsLayer,
      couriersLayer,
      routeLayer,
    };
    setMapReadyVersion((v) => v + 1);

    const invalidateSafe = () => {
      if (disposed) return;
      if (container.clientWidth > 0 && container.clientHeight > 0) {
        map.invalidateSize({ animate: false, pan: false });
      }
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        invalidateSafe();
      });
      resizeObserver.observe(container);
    }

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        invalidateSafe();
      }
    };

    window.addEventListener('resize', invalidateSafe);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const timer180 = window.setTimeout(invalidateSafe, 180);
    const timer500 = window.setTimeout(invalidateSafe, 500);

    return () => {
      disposed = true;
      if (panRafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(panRafId);
        panRafId = null;
      }
      window.clearTimeout(timer180);
      window.clearTimeout(timer500);
      gestureTarget.removeEventListener('touchstart', handleTouchStart);
      gestureTarget.removeEventListener('touchmove', handleTouchMove);
      gestureTarget.removeEventListener('touchend', handleTouchEnd);
      gestureTarget.removeEventListener('touchcancel', handleTouchEnd);
      gestureTarget.removeEventListener('wheel', handleWheelZoom);
      if (pinchRafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(pinchRafId);
        pinchRafId = null;
      }
      gestureTarget.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      gestureTarget.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', invalidateSafe);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      map.remove();
      mapRef.current = null;
      fallbackTileRef.current = null;
      onlineTileRef.current = null;
      layersRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mountKey]);

  // Re-theme offline fallback canvas dynamically on Light/Dark toggle without touching online tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (fallbackTileRef.current) {
      fallbackTileRef.current.remove();
    }
    fallbackTileRef.current = createBakuCanvasTileLayer(theme).addTo(map);
  }, [theme]);

  // Switch online tile provider dynamically (Google / OSM / Esri / Offline vector canvas)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (onlineTileRef.current) {
      onlineTileRef.current.remove();
      onlineTileRef.current = null;
    }
    if (preferredProvider === 'offline') {
      try {
        map.invalidateSize({ animate: false, pan: false });
      } catch {
        // Safe in jsdom
      }
      return;
    }
    const provider =
      ONLINE_TILE_PROVIDERS.find((p) => p.id === preferredProvider) ?? ONLINE_TILE_PROVIDERS[0];
    const startIdx = ONLINE_TILE_PROVIDERS.findIndex((p) => p.id === provider.id);
    let disposed = false;

    const attachByIdx = (idx: number) => {
      if (disposed || idx < 0 || idx >= ONLINE_TILE_PROVIDERS.length) return;
      const pv = ONLINE_TILE_PROVIDERS[idx];
      let errs = 0;
      let switched = false;
      const tl = L.tileLayer(pv.url, {
        maxZoom: pv.maxZoom,
        maxNativeZoom: pv.maxNativeZoom,
        zIndex: 2,
        className: 'wl-real-tile-layer',
        keepBuffer: 2,
        updateWhenZooming: false,
        updateWhenIdle: true,
      });
      tl.on('tileload', () => {
        errs = 0;
      });
      tl.on('tileerror', () => {
        if (disposed || switched) return;
        errs += 1;
        if (errs >= 2 && idx + 1 < ONLINE_TILE_PROVIDERS.length) {
          switched = true;
          if (onlineTileRef.current === tl) {
            tl.remove();
            onlineTileRef.current = null;
          }
          attachByIdx(idx + 1);
        }
      });
      onlineTileRef.current = tl.addTo(map);
    };
    attachByIdx(startIdx >= 0 ? startIdx : 0);
    return () => {
      disposed = true;
    };
  }, [preferredProvider, mapReadyVersion]);

  const flyTo = useCallback((coords: Coordinates, zoom: number) => {
    mapRef.current?.flyTo([coords.lat, coords.lng], zoom, { duration: 0.45 });
  }, []);

  /**
   * Waze follow camera: centers Leaflet directly on the user's position while MapCanvas
   * anchors the rotating stage pivot at 66% viewport height so rotating never triggers
   * competing Leaflet pan animations or jitter.
   */
  const centerOnUserWithOffset = useCallback(
    (
      coords: Coordinates,
      _bearingDeg = 0,
      _verticalOffsetRatio = 0.16,
      zoom?: number,
      animate = true
    ) => {
      const map = mapRef.current;
      if (!map) return;
      const targetZoom = zoom ?? map.getZoom();
      map.setView([coords.lat, coords.lng], targetZoom, {
        animate,
        duration: animate ? 0.35 : 0,
      });
    },
    []
  );

  const zoomIn = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.stop();
    const next = Math.min(19, Math.floor(map.getZoom()) + 1);
    map.setZoom(next, { animate: false });
    setCurrentZoom(next);
  }, []);
  const zoomOut = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.stop();
    const next = Math.max(4, Math.ceil(map.getZoom()) - 1);
    map.setZoom(next, { animate: false });
    setCurrentZoom(next);
  }, []);

  return {
    viewportElRef,
    mapElRef,
    mapRef,
    layersRef,
    mapReadyVersion,
    currentZoom,
    flyTo,
    centerOnUserWithOffset,
    zoomIn,
    zoomOut,
  };
}
