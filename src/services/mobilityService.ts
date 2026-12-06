import type { MouseEvent } from 'react';
import {
  getActiveCountry,
  type Coordinates,
  type LanguageCode,
} from '../core/countryConfig.ts';
import { createLruCache } from '../core/storage.ts';

export interface TransitRouteInfo {
  number: string;
  type: 'bus' | 'metro';
  corridor: string;
  etaMinutes: number;
  walkMinutes: number;
}

export function calculateDistanceKm(a: Coordinates, b: Coordinates): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Number((2 * R * Math.asin(Math.sqrt(h))).toFixed(2));
}

export function buildCurvedRoutePoints(
  from: Coordinates,
  to: Coordinates,
  steps = 20
): [number, number][] {
  const midLat = (from.lat + to.lat) / 2;
  const midLng = (from.lng + to.lng) / 2;
  const dLat = to.lat - from.lat;
  const dLng = to.lng - from.lng;
  const ctrlLat = midLat - dLng * 0.1;
  const ctrlLng = midLng + dLat * 0.1;

  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    pts.push([
      inv * inv * from.lat + 2 * inv * t * ctrlLat + t * t * to.lat,
      inv * inv * from.lng + 2 * inv * t * ctrlLng + t * t * to.lng,
    ]);
  }
  return pts;
}

export interface RoadRouteResult {
  points: [number, number][];
  distanceKm: number;
  durationMinutes: number;
  isRoadAccurate: boolean;
}

const routeCache = createLruCache<string, RoadRouteResult>(120, 10 * 60 * 1000);

/**
 * Fetches real street/transport road route & distance via OSRM,
 * bounded by an LRU cache and clean offline fallback.
 */
export async function fetchRoadRoute(
  from: Coordinates,
  to: Coordinates,
  externalSignal?: AbortSignal
): Promise<RoadRouteResult> {
  const key = `${from.lat.toFixed(4)},${from.lng.toFixed(4)}->${to.lat.toFixed(4)},${to.lng.toFixed(4)}`;
  const cached = routeCache.get(key);
  if (cached) return cached;

  const ctrl = new AbortController();
  const onExternalAbort = () => ctrl.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      ctrl.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  const timer = typeof window !== 'undefined' ? window.setTimeout(() => ctrl.abort(), 3500) : 0;

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: ctrl.signal });

    if (res.ok) {
      const data = (await res.json()) as {
        routes?: Array<{
          distance: number;
          duration: number;
          geometry?: { coordinates?: [number, number][] };
        }>;
      };
      const r = data.routes?.[0];
      if (r && r.geometry?.coordinates && r.geometry.coordinates.length > 1) {
        const result: RoadRouteResult = {
          points: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
          distanceKm: Number((r.distance / 1000).toFixed(2)),
          durationMinutes: Math.max(2, Math.round(r.duration / 60)),
          isRoadAccurate: true,
        };
        routeCache.set(key, result);
        return result;
      }
    }
  } catch {
    // Fallback below when offline, aborted, or OSRM unavailable
  } finally {
    if (timer) window.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }

  const straight = calculateDistanceKm(from, to);
  const roadDist = Number((straight * 1.28).toFixed(2));
  const fallback: RoadRouteResult = {
    points: buildCurvedRoutePoints(from, to),
    distanceKm: roadDist,
    durationMinutes: estimateRideMinutes(roadDist),
    isRoadAccurate: false,
  };
  routeCache.set(key, fallback);
  return fallback;
}

export function clearRoadRouteCache(): void {
  routeCache.clear();
}

export function estimateRideMinutes(distanceKm: number): number {
  return Math.max(4, Math.round(distanceKm * 2.7 + 2));
}

export function estimateRideFare(distanceKm: number, factor = 1): string {
  return Math.max(2.5, 1.9 + distanceKm * 0.82 * factor).toFixed(1);
}

export function buildBoltDeepLink(origin: Coordinates, dest: Coordinates): string {
  return `https://bolt.eu/en/ride/?pickup_lat=${origin.lat.toFixed(5)}&pickup_lng=${origin.lng.toFixed(5)}&dropoff_lat=${dest.lat.toFixed(5)}&dropoff_lng=${dest.lng.toFixed(5)}`;
}

export function buildBoltNativeIntentUri(origin: Coordinates, dest: Coordinates): string {
  return `bolt://ride?pickup_lat=${origin.lat.toFixed(5)}&pickup_lon=${origin.lng.toFixed(5)}&dropoff_lat=${dest.lat.toFixed(5)}&dropoff_lon=${dest.lng.toFixed(5)}`;
}

export function buildUberUniversalLink(
  origin: Coordinates,
  dest: Coordinates,
  label: string
): string {
  return `https://m.uber.com/ul/?action=setPickup&pickup[latitude]=${origin.lat.toFixed(5)}&pickup[longitude]=${origin.lng.toFixed(5)}&dropoff[latitude]=${dest.lat.toFixed(5)}&dropoff[longitude]=${dest.lng.toFixed(5)}&dropoff[nickname]=${encodeURIComponent(label)}`;
}

export function buildWazeDeepLink(dest: Coordinates): string {
  return `https://waze.com/ul?ll=${dest.lat.toFixed(5)},${dest.lng.toFixed(5)}&navigate=yes`;
}

export function buildWazeNativeUri(dest: Coordinates): string {
  return `waze://?ll=${dest.lat.toFixed(5)},${dest.lng.toFixed(5)}&navigate=yes`;
}

/**
 * Prevents double navigation (intent + target="_blank") on Android devices.
 */
export function openExternalNavigationLink(
  e: MouseEvent<HTMLAnchorElement>,
  nativeUri: string,
  webFallbackUrl: string
): void {
  if (typeof navigator === 'undefined') return;
  if (/Android/i.test(navigator.userAgent)) {
    e.preventDefault();
    window.location.href = nativeUri;
    window.setTimeout(() => {
      window.open(webFallbackUrl, '_blank', 'noopener,noreferrer');
    }, 800);
  }
}

export function getTransitRoutesForDestination(
  seedNumber: number,
  distanceKm: number,
  locale: LanguageCode,
  countryCode = 'AZ'
): TransitRouteInfo[] {
  const country = getActiveCountry(countryCode);
  if (country.transitSets.length === 0) return [];

  const set = country.transitSets[Math.abs(seedNumber) % country.transitSets.length];
  const baseMinutes = Math.max(8, Math.round(distanceKm * 4.2 + 5));

  return set.map((item, idx) => ({
    number: item.number,
    type: item.type,
    corridor: item.corridor[locale] || item.corridor.az,
    etaMinutes: item.type === 'metro' ? Math.max(7, baseMinutes - 2) : baseMinutes + idx * 4,
    walkMinutes: 3 + idx * 2,
  }));
}
