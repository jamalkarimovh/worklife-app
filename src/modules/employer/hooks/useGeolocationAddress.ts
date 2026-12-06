import { useCallback, useEffect, useRef, useState } from 'react';
import type { Coordinates } from '../../../core/countryConfig.ts';

export function useGeolocationAddress(fallbackCoords: Coordinates) {
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const requestTokenRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      requestTokenRef.current += 1;
    };
  }, []);

  const cancelPending = useCallback(() => {
    requestTokenRef.current += 1;
    setLocating(false);
  }, []);

  const resolveCurrentAddress = useCallback(
    (onResolved: (coords: Coordinates, formattedLabel: string) => void) => {
      const token = requestTokenRef.current + 1;
      requestTokenRef.current = token;
      setGpsError(null);

      const formatLabel = (coords: Coordinates) =>
        `Hazırki konum (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`;

      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        onResolved(fallbackCoords, formatLabel(fallbackCoords));
        return;
      }

      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!isMountedRef.current || requestTokenRef.current !== token) return;
          setLocating(false);
          const nextCoords: Coordinates = {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          };
          onResolved(nextCoords, formatLabel(nextCoords));
        },
        () => {
          if (!isMountedRef.current || requestTokenRef.current !== token) return;
          setLocating(false);
          setGpsError('GPS dəqiqləşdirilmədi — xəritə mərkəzi tətbiq edildi.');
          onResolved(fallbackCoords, formatLabel(fallbackCoords));
        },
        { enableHighAccuracy: true, timeout: 3000, maximumAge: 10000 }
      );
    },
    [fallbackCoords]
  );

  return { locating, gpsError, resolveCurrentAddress, cancelPending };
}
