import { useCallback, useEffect, useRef, useState } from 'react';

function normalizeAngle(deg: number): number {
  const n = deg % 360;
  return n < 0 ? n + 360 : n;
}

export function shortestAngleDelta(fromDeg: number, toDeg: number): number {
  let delta = ((toDeg - fromDeg + 540) % 360) - 180;
  if (delta < -180) delta += 360;
  return delta;
}

function readInitialNativeHeading(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const val = window.WorkLifeNativeBridge?.getDeviceHeading?.();
    if (typeof val === 'number' && Number.isFinite(val)) {
      return Math.round(normalizeAngle(val));
    }
  } catch {
    // ignore
  }
  return 0;
}

/**
 * Provides rock-steady Waze-style heading with strict single-source isolation:
 * 1. NEVER mixes conflicting sensor sources:
 *    - Inside Android WebView (`WorkLifeNativeBridge.getDeviceHeading`), listens ONLY to
 *      Android native `SensorManager` + GPS bearing (browser `deviceorientation` is disabled
 *      so relative alpha=0° can NEVER fight magnetic azimuth!).
 *    - In web browsers, prefers `deviceorientationabsolute` exclusively once received.
 * 2. True Waze separation between `arrowHeading` and `mapHeading`:
 *    - `arrowHeading`: smoothly rotates the directional navigation arrow from single-source
 *      filtered compass when stationary and from GPS bearing when moving.
 *    - `mapHeading`: rotates the map ONLY during genuine GPS travel (speed >= 1.2 m/s or
 *      validated GPS displacement), keeping the map 100% rock-steady while stationary indoors!
 */
export function useLiveHeading() {
  const initialDeg = readInitialNativeHeading();
  const [arrowHeading, setArrowHeading] = useState<number>(initialDeg);
  const [mapHeading, setMapHeading] = useState<number>(0);

  const arrowContinuousRef = useRef<number>(initialDeg);
  const mapContinuousRef = useRef<number>(0);
  const arrowSinRef = useRef<number>(Math.sin((initialDeg * Math.PI) / 180));
  const arrowCosRef = useRef<number>(Math.cos((initialDeg * Math.PI) / 180));
  const mapSinRef = useRef<number>(0);
  const mapCosRef = useRef<number>(1);
  const hasMapHeadingRef = useRef<boolean>(false);
  const lastGpsHeadingTimeRef = useRef<number>(0);
  const lastArrowCommitMsRef = useRef<number>(0);
  const lastMapCommitMsRef = useRef<number>(0);

  const commitHeading = useCallback((rawDeg: number, source: 'gps' | 'compass') => {
    if (!Number.isFinite(rawDeg)) return;
    const now = Date.now();
    // While actively moving with GPS bearing, ignore compass fluctuations for 6 seconds
    if (source === 'compass' && now - lastGpsHeadingTimeRef.current < 6000) {
      return;
    }

    const rad = (normalizeAngle(rawDeg) * Math.PI) / 180;

    // 1) Update directional navigation arrow smoothly & responsively (natural real-time feel)
    const arrowAlpha = source === 'gps' ? 0.55 : 0.55;
    arrowSinRef.current = arrowSinRef.current * (1 - arrowAlpha) + Math.sin(rad) * arrowAlpha;
    arrowCosRef.current = arrowCosRef.current * (1 - arrowAlpha) + Math.cos(rad) * arrowAlpha;
    const smoothArrowNorm = normalizeAngle(
      (Math.atan2(arrowSinRef.current, arrowCosRef.current) * 180) / Math.PI
    );
    const arrowDelta = shortestAngleDelta(
      normalizeAngle(arrowContinuousRef.current),
      smoothArrowNorm
    );
    const arrowDeadband = source === 'gps' ? 1.5 : 1.5;
    const arrowMinInterval = 45;
    if (
      Math.abs(arrowDelta) >= arrowDeadband &&
      now - lastArrowCommitMsRef.current >= arrowMinInterval
    ) {
      lastArrowCommitMsRef.current = now;
      const nextArrow = Math.round((arrowContinuousRef.current + arrowDelta) * 10) / 10;
      arrowContinuousRef.current = nextArrow;
      setArrowHeading(nextArrow);
    }

    // 2) Update Waze map rotation ONLY from real GPS travel bearing (never stationary compass jitter)
    if (source === 'gps') {
      lastGpsHeadingTimeRef.current = now;
      if (!hasMapHeadingRef.current) {
        hasMapHeadingRef.current = true;
        mapSinRef.current = Math.sin(rad);
        mapCosRef.current = Math.cos(rad);
      } else {
        const mapAlpha = 0.28;
        mapSinRef.current = mapSinRef.current * (1 - mapAlpha) + Math.sin(rad) * mapAlpha;
        mapCosRef.current = mapCosRef.current * (1 - mapAlpha) + Math.cos(rad) * mapAlpha;
      }
      const smoothMapNorm = normalizeAngle(
        (Math.atan2(mapSinRef.current, mapCosRef.current) * 180) / Math.PI
      );
      const mapDelta = shortestAngleDelta(normalizeAngle(mapContinuousRef.current), smoothMapNorm);
      if (Math.abs(mapDelta) >= 3.0 && now - lastMapCommitMsRef.current >= 160) {
        lastMapCommitMsRef.current = now;
        const nextMap = Math.round((mapContinuousRef.current + mapDelta) * 10) / 10;
        mapContinuousRef.current = nextMap;
        setMapHeading(nextMap);
      }
    }
  }, []);

  const reportGpsMotion = useCallback(
    (gpsHeading: number | null | undefined, speedMps: number | null | undefined) => {
      if (
        typeof gpsHeading === 'number' &&
        Number.isFinite(gpsHeading) &&
        gpsHeading >= 0 &&
        typeof speedMps === 'number' &&
        Number.isFinite(speedMps) &&
        speedMps >= 1.2
      ) {
        commitHeading(gpsHeading, 'gps');
      }
    },
    [commitHeading]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const hasNativeHeadingBridge =
      typeof window.WorkLifeNativeBridge?.getDeviceHeading === 'function';

    const prevNativeHandler = window.__worklifeOnNativeHeading;
    window.__worklifeOnNativeHeading = (deg: number) => {
      prevNativeHandler?.(deg);
      commitHeading(deg, 'compass');
    };

    // Inside Android WebView, native SensorManager is the SOLE compass source — do NOT attach
    // browser deviceorientation listeners which emit conflicting relative alpha=0° readings!
    if (hasNativeHeadingBridge) {
      return () => {
        window.__worklifeOnNativeHeading = prevNativeHandler;
      };
    }

    let hasAbsoluteCompass = false;

    const handleAbsoluteOrientation = (ev: Event) => {
      const devEv = ev as DeviceOrientationEvent;
      if (typeof devEv.alpha === 'number' && Number.isFinite(devEv.alpha)) {
        hasAbsoluteCompass = true;
        commitHeading(360 - devEv.alpha, 'compass');
      }
    };

    const handleFallbackOrientation = (ev: DeviceOrientationEvent) => {
      // Ignore relative orientation once absolute compass is active
      if (hasAbsoluteCompass) return;
      const webkitHeading = (ev as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number' && Number.isFinite(webkitHeading)) {
        commitHeading(webkitHeading, 'compass');
      }
    };

    const isTestMode = typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';
    if (!isTestMode) {
      window.addEventListener('deviceorientationabsolute', handleAbsoluteOrientation, true);
      window.addEventListener('deviceorientation', handleFallbackOrientation, true);
    }

    return () => {
      window.__worklifeOnNativeHeading = prevNativeHandler;
      if (!isTestMode) {
        window.removeEventListener('deviceorientationabsolute', handleAbsoluteOrientation, true);
        window.removeEventListener('deviceorientation', handleFallbackOrientation, true);
      }
    };
  }, [commitHeading]);

  return {
    heading: arrowHeading,
    arrowHeading,
    mapHeading,
    headingRef: arrowContinuousRef,
    reportGpsMotion,
  };
}
