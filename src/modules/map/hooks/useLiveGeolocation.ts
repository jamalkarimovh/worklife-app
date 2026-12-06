import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import type { Coordinates } from '../../../core/countryConfig.ts';
import { calculateDistanceKm } from '../../../services/mobilityService.ts';

export function useLiveGeolocation(
  fallbackCenter: Coordinates,
  defaultPosition?: Coordinates,
  onRecenterFlyTo?: (coords: Coordinates, zoom: number) => void,
  onGpsError?: () => void
) {
  const defaultLat = defaultPosition?.lat;
  const defaultLng = defaultPosition?.lng;

  const [userPos, setUserPos] = useState<Coordinates>(() =>
    defaultLat !== undefined && defaultLng !== undefined
      ? { lat: defaultLat, lng: defaultLng }
      : fallbackCenter
  );

  const liveGpsPosRef = useRef<Coordinates | null>(null);
  const hasCenteredOnLiveGpsRef = useRef(false);
  const lastCommittedPosRef = useRef<Coordinates>(userPos);

  const commitPositionIfMoved = useCallback(
    (next: Coordinates, allowInitialCenter: boolean) => {
      liveGpsPosRef.current = next;
      const distKm = calculateDistanceKm(lastCommittedPosRef.current, next);
      // Skip updates under 15 meters (0.015 km) to avoid OSRM & marker thrashing
      if (distKm < 0.015 && hasCenteredOnLiveGpsRef.current) {
        return;
      }
      lastCommittedPosRef.current = next;
      setUserPos(next);
      if (allowInitialCenter && !hasCenteredOnLiveGpsRef.current) {
        hasCenteredOnLiveGpsRef.current = true;
        onRecenterFlyTo?.(next, 14);
      }
    },
    [onRecenterFlyTo]
  );

  useEffect(() => {
    const shouldUseLiveGps =
      Capacitor.isNativePlatform() || (defaultLat === undefined && defaultLng === undefined);
    if (!shouldUseLiveGps || typeof navigator === 'undefined' || !navigator.geolocation) {
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        commitPositionIfMoved(
          {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          },
          true
        );
      },
      () => {
        // Non-blocking fallback
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        commitPositionIfMoved(
          {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          },
          false
        );
      },
      () => {
        // Non-blocking fallback
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [commitPositionIfMoved, defaultLat, defaultLng]);

  const handleRecenter = useCallback(() => {
    if (liveGpsPosRef.current) {
      onRecenterFlyTo?.(liveGpsPosRef.current, 14);
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next = {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          };
          liveGpsPosRef.current = next;
          lastCommittedPosRef.current = next;
          setUserPos(next);
          onRecenterFlyTo?.(next, 14);
        },
        () => {
          onGpsError?.();
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }

    const fallback =
      defaultLat !== undefined && defaultLng !== undefined
        ? { lat: defaultLat, lng: defaultLng }
        : fallbackCenter;
    onRecenterFlyTo?.(fallback, 13);
  }, [defaultLat, defaultLng, fallbackCenter, onGpsError, onRecenterFlyTo]);

  return { userPos, setUserPos, handleRecenter };
}
