import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildBoltDeepLink,
  buildBoltNativeIntentUri,
  buildCurvedRoutePoints,
  buildUberUniversalLink,
  buildWazeDeepLink,
  buildWazeNativeUri,
  calculateDistanceKm,
  clearRoadRouteCache,
  estimateRideFare,
  estimateRideMinutes,
  fetchRoadRoute,
  getTransitRoutesForDestination,
} from '../../services/mobilityService.ts';

describe('mobilityService', () => {
  const from = { lat: 40.4093, lng: 49.8671 };
  const to = { lat: 40.3768, lng: 49.8262 };

  beforeEach(() => {
    clearRoadRouteCache();
  });

  it('calculates Baku Narimanov <-> Yasamal distance (~5.0 km)', () => {
    const dist = calculateDistanceKm(from, to);
    expect(dist).toBeGreaterThan(4.8);
    expect(dist).toBeLessThan(5.3);
  });

  it('builds curved fallback points, fare, and ETA estimates', () => {
    const pts = buildCurvedRoutePoints(from, to, 10);
    expect(pts).toHaveLength(11);
    expect(estimateRideMinutes(5)).toBe(16);
    expect(estimateRideFare(5)).toBe('6.0');
  });

  it('fetches OSRM road route, caches result, and falls back offline', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        routes: [
          {
            distance: 6200,
            duration: 720,
            geometry: {
              coordinates: [
                [49.8671, 40.4093],
                [49.84, 40.39],
                [49.8262, 40.3768],
              ],
            },
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const r1 = await fetchRoadRoute(from, to);
    expect(r1.isRoadAccurate).toBe(true);
    expect(r1.distanceKm).toBe(6.2);
    expect(r1.durationMinutes).toBe(12);
    expect(r1.points).toHaveLength(3);

    // Second call hits LRU cache without extra fetch
    const r2 = await fetchRoadRoute(from, to);
    expect(r2).toEqual(r1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    clearRoadRouteCache();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const fallback = await fetchRoadRoute(from, to);
    expect(fallback.isRoadAccurate).toBe(false);
    expect(fallback.points.length).toBeGreaterThan(5);
  });

  it('builds deep links and transit routes across locales', () => {
    expect(buildBoltDeepLink(from, to)).toContain('bolt.eu');
    expect(buildBoltNativeIntentUri(from, to)).toContain('bolt://ride');
    expect(buildUberUniversalLink(from, to, 'Test Job')).toContain('m.uber.com');
    expect(buildWazeDeepLink(to)).toContain('waze.com/ul');
    expect(buildWazeNativeUri(to)).toContain('waze://?ll=');

    const routesEn = getTransitRoutesForDestination(101, 5, 'en', 'AZ');
    expect(routesEn.length).toBeGreaterThanOrEqual(2);
  });
});
