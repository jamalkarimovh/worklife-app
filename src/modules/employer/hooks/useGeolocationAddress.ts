import { useCallback, useEffect, useRef, useState } from 'react';
import { findNearestAzRegion, type Coordinates } from '../../../core/countryConfig.ts';
import { getCloudApiBaseUrl } from '../../../services/cloudSync.ts';

const AZ_STREET_DIRECTORY: ReadonlyArray<{
  address: string;
  lat: number;
  lng: number;
}> = [
  { address: 'Bakı, Nərimanov rayonu, Təbriz küçəsi', lat: 40.4028, lng: 49.8698 },
  { address: 'Bakı, Nəsimi rayonu, Azadlıq prospekti', lat: 40.3895, lng: 49.8421 },
  { address: 'Bakı, Səbail rayonu, Nizami küçəsi', lat: 40.3712, lng: 49.8392 },
  { address: 'Bakı, Yasamal rayonu, İnşaatçılar prospekti', lat: 40.3832, lng: 49.8089 },
  { address: 'Bakı, Xətai rayonu, Babək prospekti', lat: 40.3822, lng: 49.8825 },
  { address: 'Bakı, Binəqədi rayonu, 8-ci mikrorayon', lat: 40.4272, lng: 49.8415 },
  { address: 'Bakı, Nizami rayonu, Qara Qarayev prospekti', lat: 40.4152, lng: 49.9344 },
  { address: 'Bakı, Suraxanı rayonu, Əmircan qəsəbəsi', lat: 40.4222, lng: 49.9921 },
  { address: 'Bakı, Xəzər rayonu, Mərdəkan qəsəbəsi', lat: 40.4912, lng: 50.1433 },
  { address: 'Bakı, 28 May, Şəmsi Bədəlbəyli küçəsi', lat: 40.3798, lng: 49.8535 },
  { address: 'Sumqayıt şəhəri, Heydər Əliyev prospekti', lat: 40.5855, lng: 49.6317 },
  { address: 'Xırdalan şəhəri, Heydər Əliyev prospekti', lat: 40.4481, lng: 49.755 },
  { address: 'Gəncə şəhəri, Cavad xan küçəsi', lat: 40.6828, lng: 46.3606 },
  { address: 'Mingəçevir şəhəri, Heydər Əliyev prospekti', lat: 40.7703, lng: 47.0496 },
  { address: 'Lənkəran şəhəri, Həzi Aslanov küçəsi', lat: 38.7543, lng: 48.8506 },
  { address: 'Şəki şəhəri, M.Ə.Rəsulzadə prospekti', lat: 41.1919, lng: 47.1706 },
  { address: 'Naxçıvan şəhəri, Heydər Əliyev prospekti', lat: 39.2089, lng: 45.4122 },
  { address: 'Quba şəhəri, Fətəli xan küçəsi', lat: 41.3611, lng: 48.5134 },
  { address: 'Qəbələ şəhəri, İsmayıl bəy Qutqaşınlı küçəsi', lat: 40.9814, lng: 47.8458 },
];

/**
 * Deterministic human-readable Azerbaijan street/city/settlement address (zero raw coordinates).
 */
export function resolveFallbackAzAddress(coords: Coordinates): string {
  let nearest = AZ_STREET_DIRECTORY[0];
  let bestDistSq = Infinity;
  for (const item of AZ_STREET_DIRECTORY) {
    const dSq = (item.lat - coords.lat) ** 2 + (item.lng - coords.lng) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      nearest = item;
    }
  }
  if (bestDistSq < 0.08) {
    return nearest.address;
  }
  const region = findNearestAzRegion(coords);
  return `${region.nameAz}, mərkəzi küçə`;
}

/**
 * Reverse geocodes coordinates into a human-readable city, district, street/settlement address.
 * Never returns raw GPS numbers.
 */
export async function reverseGeocodeCoords(coords: Coordinates): Promise<string> {
  const isTestMode =
    typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';
  const fallback = resolveFallbackAzAddress(coords);
  if (isTestMode) return fallback;

  try {
    const baseUrl = getCloudApiBaseUrl();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `${baseUrl}/api/v1/geocode/reverse?lat=${encodeURIComponent(String(coords.lat))}&lng=${encodeURIComponent(String(coords.lng))}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as { address?: string };
      if (json?.address && json.address.trim()) {
        return json.address.trim();
      }
    }
  } catch {
    // Try OpenStreetMap Nominatim directly before falling back
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(coords.lat))}&lon=${encodeURIComponent(String(coords.lng))}&accept-language=az`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        address?: {
          city?: string;
          town?: string;
          village?: string;
          suburb?: string;
          city_district?: string;
          road?: string;
          house_number?: string;
        };
      };
      const a = data.address;
      if (a) {
        const parts = [
          a.city || a.town || a.village,
          a.city_district || a.suburb,
          [a.road, a.house_number].filter(Boolean).join(' '),
        ].filter((p): p is string => Boolean(p && p.trim()));
        if (parts.length > 0) return parts.join(', ');
      }
    }
  } catch {
    // Clean deterministic AZ street/district fallback
  }

  return fallback;
}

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

      const finishWithCoords = async (coords: Coordinates) => {
        const exactAddress = await reverseGeocodeCoords(coords);
        if (!isMountedRef.current || requestTokenRef.current !== token) return;
        setLocating(false);
        onResolved(coords, exactAddress);
      };

      // Check native Android GPS bridge first for instant accurate fix
      if (typeof window !== 'undefined' && window.WorkLifeNativeBridge?.getLastKnownLocation) {
        try {
          const raw = window.WorkLifeNativeBridge.getLastKnownLocation();
          if (raw) {
            const parsed = JSON.parse(raw) as { lat?: unknown; lng?: unknown };
            const lat = Number(parsed?.lat);
            const lng = Number(parsed?.lng);
            if (Number.isFinite(lat) && Number.isFinite(lng) && (Math.abs(lat) > 0.001 || Math.abs(lng) > 0.001)) {
              setLocating(true);
              void finishWithCoords({ lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) });
              return;
            }
          }
        } catch {
          // Fall through to navigator.geolocation
        }
      }

      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setLocating(true);
        void finishWithCoords(fallbackCoords);
        return;
      }

      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!isMountedRef.current || requestTokenRef.current !== token) return;
          const nextCoords: Coordinates = {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          };
          void finishWithCoords(nextCoords);
        },
        () => {
          if (!isMountedRef.current || requestTokenRef.current !== token) return;
          setGpsError('GPS dəqiqləşdirilmədi — xəritə mərkəzinin ünvanı tətbiq edildi.');
          void finishWithCoords(fallbackCoords);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
      );
    },
    [fallbackCoords]
  );

  return { locating, gpsError, resolveCurrentAddress, cancelPending };
}
