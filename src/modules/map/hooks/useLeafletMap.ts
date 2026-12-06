import { useCallback, useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Coordinates } from '../../../core/countryConfig.ts';
import { createBakuCanvasTileLayer } from '../bakuFallbackTileLayer.ts';

export interface MapLayerHandles {
  userLayer: L.LayerGroup;
  jobsLayer: L.LayerGroup;
  marketsLayer: L.LayerGroup;
  couriersLayer: L.LayerGroup;
  routeLayer: L.LayerGroup;
}

export function useLeafletMap(params: {
  initialCenter: Coordinates;
  pickingBoltLocation: boolean;
  onPickedCenterChange: (coords: Coordinates) => void;
}) {
  const { initialCenter, pickingBoltLocation, onPickedCenterChange } = params;

  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<MapLayerHandles | null>(null);
  const tileRef = useRef<L.GridLayer | null>(null);
  const pickingRef = useRef(pickingBoltLocation);
  const onPickedRef = useRef(onPickedCenterChange);

  useEffect(() => {
    pickingRef.current = pickingBoltLocation;
    onPickedRef.current = onPickedCenterChange;
  }, [pickingBoltLocation, onPickedCenterChange]);

  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [initialCenter.lat, initialCenter.lng],
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
    });

    // Local Baku Canvas vector map (no external API key required, instant offline/online rendering)
    const tileLayer = createBakuCanvasTileLayer().addTo(map);
    const userLayer = L.layerGroup().addTo(map);
    const jobsLayer = L.layerGroup().addTo(map);
    const marketsLayer = L.layerGroup().addTo(map);
    const couriersLayer = L.layerGroup().addTo(map);
    const routeLayer = L.layerGroup().addTo(map);

    map.on('moveend', () => {
      if (!pickingRef.current) return;
      const c = map.getCenter();
      onPickedRef.current({
        lat: Number(c.lat.toFixed(5)),
        lng: Number(c.lng.toFixed(5)),
      });
    });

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
