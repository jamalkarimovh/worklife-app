import { useCallback, useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Coordinates } from '../../../core/countryConfig.ts';
import { loadPersistedDraft, savePersistedDraft } from '../../../core/draftPersistence.ts';
import { createBakuCanvasTileLayer, type MapColorTheme } from '../bakuFallbackTileLayer.ts';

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
}) {
  const {
    initialCenter,
    pickingBoltLocation,
    onPickedCenterChange,
    theme = 'light',
    persistenceKey,
  } = params;

  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<MapLayerHandles | null>(null);
  const tileRef = useRef<L.GridLayer | null>(null);
  const pickingRef = useRef(pickingBoltLocation);
  const onPickedRef = useRef(onPickedCenterChange);
  const persistKeyRef = useRef(persistenceKey);

  useEffect(() => {
    pickingRef.current = pickingBoltLocation;
    onPickedRef.current = onPickedCenterChange;
    persistKeyRef.current = persistenceKey;
  }, [pickingBoltLocation, onPickedCenterChange, persistenceKey]);

  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const savedCam = persistenceKey
      ? loadPersistedDraft<SavedCameraState | null>(`map_cam:${persistenceKey}`, null)
      : null;

    const map = L.map(mapElRef.current, {
      center: savedCam ? [savedCam.lat, savedCam.lng] : [initialCenter.lat, initialCenter.lng],
      zoom: savedCam ? savedCam.zoom : 12,
      zoomControl: false,
      attributionControl: false,
    });

    const tileLayer = createBakuCanvasTileLayer(theme).addTo(map);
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
    tileRef.current = tileLayer;
    layersRef.current = {
      userLayer,
      jobsLayer,
      marketsLayer,
      couriersLayer,
      routeLayer,
    };

    const timer = window.setTimeout(() => map.invalidateSize(), 180);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      layersRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-theme map layer dynamically on Light/Dark toggle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      tileRef.current.remove();
    }
    tileRef.current = createBakuCanvasTileLayer(theme).addTo(map);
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
    flyTo,
    zoomIn,
    zoomOut,
  };
}
