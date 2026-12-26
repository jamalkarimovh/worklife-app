import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import type { Coordinates } from '../../../core/countryConfig.ts';
import { calculateDistanceKm } from '../../../services/mobilityService.ts';

function isValidCoordinate(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return false;
  // Guard against uninitialized (0, 0) null-island readings
  if (Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001) return false;
  return true;
}

export function computeTravelBearingDeg(from: Coordinates, to: Coordinates): number {
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const deg = (Math.atan2(y, x) * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

/**
 * Filters out indoor GPS / Wi-Fi / cell-tower ping-ponging so the map never drifts
 * left and right while the user is stationary.
 */
export function shouldAcceptLocationUpdate(params: {
  prevCoords: Coordinates;
  nextCoords: Coordinates;
  prevAccuracyM: number | null;
  prevTimestampMs: number;
  nextAccuracyM?: number | null;
  nowMs: number;
  hasInitialCenter: boolean;
}): boolean {
  const {
    prevCoords,
    nextCoords,
    prevAccuracyM,
    prevTimestampMs,
    nextAccuracyM,
    nowMs,
    hasInitialCenter,
  } = params;
  if (!isValidCoordinate(nextCoords.lat, nextCoords.lng)) return false;
  if (!hasInitialCenter) return true;

  const acc =
    typeof nextAccuracyM === 'number' && Number.isFinite(nextAccuracyM) && nextAccuracyM > 0
      ? nextAccuracyM
      : null;

  // Reject coarse cell/Wi-Fi fixes (> 60m) if we already have a fresh fine GPS fix (< 45s old)
  if (
    acc !== null &&
    acc > 60 &&
    prevAccuracyM !== null &&
    prevAccuracyM <= 25 &&
    nowMs - prevTimestampMs < 45_000
  ) {
    return false;
  }

  const distMeters = calculateDistanceKm(prevCoords, nextCoords) * 1000;
  // Movement must exceed both 12m baseline AND 65% of the fix's uncertainty radius
  const minMoveMeters = acc !== null ? Math.max(12, Math.min(45, acc * 0.65)) : 12;
  return distMeters >= minMoveMeters;
}

interface NativeLocationPayload {
  coords: Coordinates;
  accuracy?: number;
  heading?: number;
  speed?: number;
}

function readNativeAndroidLocationPayload(): NativeLocationPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.WorkLifeNativeBridge?.getLastKnownLocation?.();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      lat?: unknown;
      lng?: unknown;
      accuracy?: unknown;
      heading?: unknown;
      speed?: unknown;
    };
    const lat = Number(parsed?.lat);
    const lng = Number(parsed?.lng);
    if (!isValidCoordinate(lat, lng)) return null;
    const accuracy =
      typeof parsed?.accuracy === 'number' && Number.isFinite(parsed.accuracy)
        ? parsed.accuracy
        : undefined;
    const heading =
      typeof parsed?.heading === 'number' && Number.isFinite(parsed.heading)
        ? parsed.heading
        : undefined;
    const speed =
      typeof parsed?.speed === 'number' && Number.isFinite(parsed.speed)
        ? parsed.speed
        : undefined;
    return {
      coords: {
        lat: Number(lat.toFixed(5)),
        lng: Number(lng.toFixed(5)),
      },
      accuracy,
      heading,
      speed,
    };
  } catch {
    return null;
  }
}

function readNativeAndroidLocation(): Coordinates | null {
  return readNativeAndroidLocationPayload()?.coords ?? null;
}

export function readFreshDeviceLocation(): Coordinates | null {
  return readNativeAndroidLocation();
}

export type LiveGpsStatus = 'idle' | 'locating' | 'live' | 'denied' | 'unavailable';
export type GpsErrorReason = 'denied' | 'timeout' | 'unavailable' | 'unsupported';

function classifyGeoError(err?: { code?: number } | null): GpsErrorReason {
  if (err?.code === 1) return 'denied';
  if (err?.code === 3) return 'timeout';
  return 'unavailable';
}

export function useLiveGeolocation(
  fallbackCenter: Coordinates,
  defaultPosition?: Coordinates,
  onRecenterFlyTo?: (coords: Coordinates, zoom: number) => void,
  onGpsError?: (reason?: GpsErrorReason) => void,
  onGpsMotion?: (heading: number | null | undefined, speedMps: number | null | undefined) => void
) {
  const defaultLat = defaultPosition?.lat;
  const defaultLng = defaultPosition?.lng;

  const [hasLiveGps, setHasLiveGps] = useState<boolean>(() => Boolean(readNativeAndroidLocation()));
  const [gpsStatus, setGpsStatus] = useState<LiveGpsStatus>(() => {
    if (readNativeAndroidLocation()) return 'live';
    if (typeof navigator === 'undefined' || !navigator.geolocation) return 'unavailable';
    return 'idle';
  });
  const [userPos, setUserPos] = useState<Coordinates>(() => {
    const nativeGps = readNativeAndroidLocation();
    if (nativeGps) return nativeGps;
    if (defaultLat !== undefined && defaultLng !== undefined && isValidCoordinate(defaultLat, defaultLng)) {
      return { lat: defaultLat, lng: defaultLng };
    }
    return fallbackCenter;
  });

  const liveGpsPosRef = useRef<Coordinates | null>(readNativeAndroidLocation());
  const hasCenteredOnLiveGpsRef = useRef(false);
  const lastCommittedPosRef = useRef<Coordinates>(userPos);
  const lastCommittedAccuracyRef = useRef<number | null>(null);
  const lastCommittedTimeRef = useRef<number>(0);

  const onRecenterFlyToRef = useRef(onRecenterFlyTo);
  const onGpsErrorRef = useRef(onGpsError);
  const onGpsMotionRef = useRef(onGpsMotion);
  useEffect(() => {
    onRecenterFlyToRef.current = onRecenterFlyTo;
  }, [onRecenterFlyTo]);
  useEffect(() => {
    onGpsErrorRef.current = onGpsError;
  }, [onGpsError]);
  useEffect(() => {
    onGpsMotionRef.current = onGpsMotion;
  }, [onGpsMotion]);

  const commitPositionIfMoved = useCallback(
    (
      next: Coordinates,
      allowInitialCenter: boolean,
      meta?: { accuracy?: number | null; heading?: number | null; speed?: number | null }
    ) => {
      if (!isValidCoordinate(next.lat, next.lng)) return;
      const now = Date.now();
      const accept = shouldAcceptLocationUpdate({
        prevCoords: lastCommittedPosRef.current,
        nextCoords: next,
        prevAccuracyM: lastCommittedAccuracyRef.current,
        prevTimestampMs: lastCommittedTimeRef.current,
        nextAccuracyM: meta?.accuracy,
        nowMs: now,
        hasInitialCenter: hasCenteredOnLiveGpsRef.current,
      });

      if (!accept) {
        setGpsStatus('live');
        setHasLiveGps(true);
        return;
      }

      const prevPos = lastCommittedPosRef.current;
      const elapsedSec = Math.max(0.5, (now - lastCommittedTimeRef.current) / 1000);
      const movedMeters = calculateDistanceKm(prevPos, next) * 1000;

      liveGpsPosRef.current = next;
      lastCommittedPosRef.current = next;
      if (typeof meta?.accuracy === 'number' && Number.isFinite(meta.accuracy)) {
        lastCommittedAccuracyRef.current = meta.accuracy;
      }
      lastCommittedTimeRef.current = now;
      setHasLiveGps(true);
      setGpsStatus('live');
      setUserPos(next);

      // Report genuine travel bearing to Waze heading controller when moving cleanly
      if (hasCenteredOnLiveGpsRef.current) {
        const hasFineAccuracy = !meta?.accuracy || meta.accuracy <= 35;
        if (
          typeof meta?.heading === 'number' &&
          Number.isFinite(meta.heading) &&
          typeof meta?.speed === 'number' &&
          meta.speed >= 1.2 &&
          hasFineAccuracy
        ) {
          onGpsMotionRef.current?.(meta.heading, meta.speed);
        } else if (hasFineAccuracy && movedMeters >= 14 && movedMeters / elapsedSec >= 1.0) {
          onGpsMotionRef.current?.(computeTravelBearingDeg(prevPos, next), movedMeters / elapsedSec);
        }
      }

      if (allowInitialCenter && !hasCenteredOnLiveGpsRef.current) {
        hasCenteredOnLiveGpsRef.current = true;
        onRecenterFlyToRef.current?.(next, 16);
      }
    },
    []
  );

  useEffect(() => {
    const isTestMode = typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';
    const hasNativeBridge =
      typeof window !== 'undefined' && Boolean(window.WorkLifeNativeBridge?.getLastKnownLocation);
    const shouldUseLiveGps =
      Capacitor.isNativePlatform() ||
      hasNativeBridge ||
      (!isTestMode && typeof navigator !== 'undefined' && Boolean(navigator.geolocation)) ||
      (defaultLat === undefined && defaultLng === undefined);

    if (!shouldUseLiveGps) return;

    const nativePayload = readNativeAndroidLocationPayload();
    if (nativePayload) {
      commitPositionIfMoved(nativePayload.coords, true, {
        accuracy: nativePayload.accuracy,
        heading: nativePayload.heading,
        speed: nativePayload.speed,
      });
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return;
    }

    let cancelled = false;
    let activeWatchId: number | null = null;
    let usingFallbackWatch = false;

    const applyPosition = (pos: GeolocationPosition, allowInitialCenter: boolean) => {
      if (cancelled) return;
      commitPositionIfMoved(
        {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        },
        allowInitialCenter,
        {
          accuracy: pos.coords.accuracy,
          heading: pos.coords.heading,
          speed: pos.coords.speed,
        }
      );
    };

    const locatingTimer = !nativePayload
      ? window.setTimeout(() => {
          if (!cancelled && !liveGpsPosRef.current) setGpsStatus('locating');
        }, 0)
      : null;

    navigator.geolocation.getCurrentPosition(
      (pos) => applyPosition(pos, true),
      (err) => {
        if (cancelled) return;
        const reason = classifyGeoError(err);
        if (reason === 'denied') {
          if (!liveGpsPosRef.current) setGpsStatus('denied');
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => applyPosition(pos, true),
          () => {
            if (!cancelled && !liveGpsPosRef.current) {
              setGpsStatus('unavailable');
            }
          },
          { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 10000 }
    );

    const startFallbackWatch = () => {
      if (cancelled || usingFallbackWatch) return;
      usingFallbackWatch = true;
      if (activeWatchId !== null) {
        navigator.geolocation.clearWatch(activeWatchId);
      }
      activeWatchId = navigator.geolocation.watchPosition(
        (pos) => applyPosition(pos, !hasCenteredOnLiveGpsRef.current),
        (err2) => {
          if (cancelled || liveGpsPosRef.current) return;
          setGpsStatus(classifyGeoError(err2) === 'denied' ? 'denied' : 'unavailable');
        },
        { enableHighAccuracy: false, timeout: 25000, maximumAge: 15000 }
      );
    };

    activeWatchId = navigator.geolocation.watchPosition(
      (pos) => applyPosition(pos, !hasCenteredOnLiveGpsRef.current),
      (err) => {
        if (cancelled) return;
        if (classifyGeoError(err) === 'denied') {
          if (!liveGpsPosRef.current) setGpsStatus('denied');
          return;
        }
        startFallbackWatch();
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );

    return () => {
      cancelled = true;
      if (locatingTimer !== null) {
        window.clearTimeout(locatingTimer);
      }
      if (activeWatchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(activeWatchId);
      }
    };
  }, [commitPositionIfMoved, defaultLat, defaultLng]);

  const getLatestCoords = useCallback((): Coordinates => {
    const nativeNow = readNativeAndroidLocation();
    if (nativeNow) {
      liveGpsPosRef.current = nativeNow;
      lastCommittedPosRef.current = nativeNow;
      setHasLiveGps(true);
      setGpsStatus('live');
      setUserPos(nativeNow);
      return nativeNow;
    }
    return liveGpsPosRef.current ?? lastCommittedPosRef.current ?? userPos;
  }, [userPos]);

  const handleRecenter = useCallback(() => {
    const nativeNow = readNativeAndroidLocation();
    if (nativeNow) {
      liveGpsPosRef.current = nativeNow;
      lastCommittedPosRef.current = nativeNow;
      setHasLiveGps(true);
      setGpsStatus('live');
      setUserPos(nativeNow);
      onRecenterFlyToRef.current?.(nativeNow, 16);
      return;
    }

    const fallback =
      defaultLat !== undefined && defaultLng !== undefined && isValidCoordinate(defaultLat, defaultLng)
        ? { lat: defaultLat, lng: defaultLng }
        : fallbackCenter;

    if (liveGpsPosRef.current) {
      // Immediately center on cached fix for instant UX, then keep going to fetch a fresh fix
      onRecenterFlyToRef.current?.(liveGpsPosRef.current, 16);
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      if (!liveGpsPosRef.current) {
        setGpsStatus('unavailable');
        onRecenterFlyToRef.current?.(fallback, 13);
      }
      onGpsErrorRef.current?.('unsupported');
      return;
    }

    if (!liveGpsPosRef.current) {
      setGpsStatus('locating');
    }

    const applyFreshFix = (pos: GeolocationPosition) => {
      const lat = Number(pos.coords.latitude.toFixed(5));
      const lng = Number(pos.coords.longitude.toFixed(5));
      if (!isValidCoordinate(lat, lng)) {
        if (!liveGpsPosRef.current) {
          setGpsStatus('unavailable');
          onRecenterFlyToRef.current?.(fallback, 13);
        }
        onGpsErrorRef.current?.('unavailable');
        return;
      }
      const next = { lat, lng };
      liveGpsPosRef.current = next;
      lastCommittedPosRef.current = next;
      lastCommittedTimeRef.current = Date.now();
      if (typeof pos.coords.accuracy === 'number' && Number.isFinite(pos.coords.accuracy)) {
        lastCommittedAccuracyRef.current = pos.coords.accuracy;
      }
      hasCenteredOnLiveGpsRef.current = true;
      setHasLiveGps(true);
      setGpsStatus('live');
      setUserPos(next);
      onRecenterFlyToRef.current?.(next, 16);
    };

    navigator.geolocation.getCurrentPosition(
      applyFreshFix,
      (err) => {
        const reason = classifyGeoError(err);
        if (reason === 'denied') {
          if (!liveGpsPosRef.current) {
            setGpsStatus('denied');
            onRecenterFlyToRef.current?.(fallback, 13);
          }
          onGpsErrorRef.current?.('denied');
          return;
        }
        navigator.geolocation.getCurrentPosition(
          applyFreshFix,
          (err2) => {
            const reason2 = classifyGeoError(err2);
            if (!liveGpsPosRef.current) {
              setGpsStatus(reason2 === 'denied' ? 'denied' : 'unavailable');
              onRecenterFlyToRef.current?.(fallback, 13);
            }
            onGpsErrorRef.current?.(reason2);
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 }
        );
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
    );
  }, [defaultLat, defaultLng, fallbackCenter]);

  return { userPos, setUserPos, hasLiveGps, gpsStatus, getLatestCoords, handleRecenter };
}
