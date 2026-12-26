import { Router, type Request, type Response } from 'express';
import {
  buildAzTrafficFallbackRoute,
  type RoadRouteResult,
  type RouteManeuver,
  type TravelMode,
} from '../../src/services/mobilityService.ts';

interface CachedRouteEntry {
  route: RoadRouteResult;
  expiresAtMs: number;
}

const MAX_CACHE_ENTRIES = 200;
const ACCURATE_TTL_MS = 10 * 60 * 1000;
const FALLBACK_TTL_MS = 15 * 1000;
const FETCH_TIMEOUT_MS = 6500;

function translateOsrmModifier(mod?: string): string {
  if (mod === 'left' || mod === 'sharp left' || mod === 'slight left') return 'Sola dönün';
  if (mod === 'right' || mod === 'sharp right' || mod === 'slight right') return 'Sağa dönün';
  if (mod === 'uturn') return 'Geriyə icazəli dönüş edin';
  return 'Yolboyu düz davam edin';
}

function isValidCoord(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

async function fetchOsrmCandidate(
  url: string,
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  travelMode: TravelMode
): Promise<RoadRouteResult | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'WorkLife-Server/41.0 (contact@worklife.az)' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      routes?: Array<{
        distance: number;
        duration: number;
        geometry?: { coordinates?: [number, number][] };
        legs?: Array<{
          steps?: Array<{
            distance?: number;
            name?: string;
            maneuver?: { modifier?: string; type?: string };
          }>;
        }>;
      }>;
    };
    const r = data.routes?.[0];
    if (!r || !r.geometry?.coordinates || r.geometry.coordinates.length < 2) return null;

    const steps = r.legs?.[0]?.steps ?? [];
    const maneuvers: RouteManeuver[] =
      steps.length > 0
        ? steps.slice(0, 6).map((st) => ({
            instruction: `${translateOsrmModifier(st.maneuver?.modifier)}${
              st.name ? ` (${st.name})` : ''
            }`,
            distanceM: Math.max(10, Math.round(st.distance ?? 50)),
            ruleTag: travelMode === 'walking' ? 'crosswalk' : 'turn',
          }))
        : buildAzTrafficFallbackRoute(from, to, travelMode).maneuvers;

    return {
      points: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      distanceKm: Number(Math.max(0.1, r.distance / 1000).toFixed(2)),
      durationMinutes: Math.max(2, Math.round(r.duration / 60)),
      isRoadAccurate: true,
      travelMode,
      maneuvers,
      azTrafficCompliant: true,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function createRoutingRouter() {
  const router = Router();
  const cache = new Map<string, CachedRouteEntry>();

  const setCache = (key: string, route: RoadRouteResult) => {
    if (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey !== undefined) cache.delete(oldestKey);
    }
    const ttl = route.isRoadAccurate ? ACCURATE_TTL_MS : FALLBACK_TTL_MS;
    cache.set(key, { route, expiresAtMs: Date.now() + ttl });
  };

  router.get('/', async (req: Request, res: Response) => {
    const fromLat = Number(req.query.fromLat);
    const fromLng = Number(req.query.fromLng);
    const toLat = Number(req.query.toLat);
    const toLng = Number(req.query.toLng);
    const mode: TravelMode = req.query.mode === 'walking' ? 'walking' : 'driving';

    if (!isValidCoord(fromLat, fromLng) || !isValidCoord(toLat, toLng)) {
      res.status(400).json({
        error: 'INVALID_COORDINATES',
        message: 'Valid fromLat, fromLng, toLat, toLng query parameters are required.',
      });
      return;
    }

    const from = { lat: fromLat, lng: fromLng };
    const to = { lat: toLat, lng: toLng };
    const cacheKey = `${mode}:${fromLat.toFixed(4)},${fromLng.toFixed(4)}->${toLat.toFixed(4)},${toLng.toFixed(4)}`;

    const existing = cache.get(cacheKey);
    if (existing && existing.expiresAtMs > Date.now()) {
      res.json({ apiVersion: 'v1', route: existing.route, cached: true });
      return;
    }

    if (process.env.NODE_ENV !== 'test') {
      const profile = mode === 'walking' ? 'foot' : 'driving';
      const osmProfile = mode === 'walking' ? 'routed-foot' : 'routed-car';
      const primaryUrl = `https://router.project-osrm.org/route/v1/${profile}/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=true`;
      const mirrorUrl = `https://routing.openstreetmap.de/${osmProfile}/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=true`;

      const primary = await fetchOsrmCandidate(primaryUrl, from, to, mode);
      if (primary) {
        setCache(cacheKey, primary);
        res.json({ apiVersion: 'v1', route: primary, cached: false });
        return;
      }

      const mirror = await fetchOsrmCandidate(mirrorUrl, from, to, mode);
      if (mirror) {
        setCache(cacheKey, mirror);
        res.json({ apiVersion: 'v1', route: mirror, cached: false });
        return;
      }
    }

    const fallback = buildAzTrafficFallbackRoute(from, to, mode);
    setCache(cacheKey, fallback);
    res.json({ apiVersion: 'v1', route: fallback, cached: false });
  });

  return router;
}
