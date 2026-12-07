import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import type { Coordinates } from '../../../core/countryConfig.ts';
import { loadPersistedDraft, savePersistedDraft } from '../../../core/draftPersistence.ts';
import { createBakuCanvasTileLayer, type MapColorTheme } from '../bakuFallbackTileLayer.ts';

export const ONLINE_TILE_PROVIDERS = [
  {
    id: 'osm-standard',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    maxZoom: 19,
    maxNativeZoom: 19,
  },
  {
    id: 'osm-de',
    url: 'https://tile.openstreetmap.de/{z}/{x}/{y}.png',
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

export function useLeafletMap(params: {
  initialCenter: Coordinates;
  pickingBoltLocation: boolean;
  onPickedCenterChange: (coords: Coordinates) => void;
  theme?: MapColorTheme;
  persistenceKey?: string;
  mountKey?: string;
}) {
  const {
    initialCenter,
    pickingBoltLocation,
    onPickedCenterChange,
    theme = 'light',
    persistenceKey,
    mountKey = 'default',
  } = params;

  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<MapLayerHandles | null>(null);
  const fallbackTileRef = useRef<L.GridLayer | null>(null);
  const onlineTileRef = useRef<L.TileLayer | null>(null);
  const pickingRef = useRef(pickingBoltLocation);
  const onPickedRef = useRef(onPickedCenterChange);
  const persistKeyRef = useRef(persistenceKey);
  const [mapReadyVersion, setMapReadyVersion] = useState(0);

  useEffect(() => {
    pickingRef.current = pickingBoltLocation;
    onPickedRef.current = onPickedCenterChange;
    persistKeyRef.current = persistenceKey;
  }, [pickingBoltLocation, onPickedCenterChange, persistenceKey]);

  useEffect(() => {
    const container = mapElRef.current;
    if (!container || mapRef.current) return;

    let disposed = false;

    const savedCam = persistenceKey
      ? loadPersistedDraft<SavedCameraState | null>(`map_cam:${persistenceKey}`, null)
      : null;

    const map = L.map(container, {
      center: savedCam ? [savedCam.lat, savedCam.lng] : [initialCenter.lat, initialCenter.lng],
      zoom: savedCam ? Math.min(19, Math.max(10, savedCam.zoom)) : 15,
      minZoom: 4,
      maxZoom: 19,
      zoomControl: false,
      attributionControl: false,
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
        updateWhenIdle: false,
      });

      tileLayer.on('tileload', () => {
        errorCount = 0;
      });

      tileLayer.on('tileerror', () => {
        if (disposed || switched) return;
        errorCount += 1;
        if (errorCount >= 3 && providerIdx + 1 < ONLINE_TILE_PROVIDERS.length) {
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

    map.on('moveend', () => {
      saveCamera();
      if (!pickingRef.current) return;
      const c = map.getCenter();
      onPickedRef.current({
        lat: Number(c.lat.toFixed(5)),
        lng: Number(c.lng.toFixed(5)),
      });
    });

    map.on('zoomend', saveCamera);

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
      window.clearTimeout(timer180);
      window.clearTimeout(timer500);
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

  const flyTo = useCallback((coords: Coordinates, zoom: number) => {
    mapRef.current?.flyTo([coords.lat, coords.lng], zoom, { duration: 0.45 });
  }, []);

  const zoomIn = useCallback(() => mapRef.current?.zoomIn(), []);
  const zoomOut = useCallback(() => mapRef.current?.zoomOut(), []);

  return {
    mapElRef,
    mapRef,
    layersRef,
    mapReadyVersion,
    flyTo,
    zoomIn,
    zoomOut,
  };
}
