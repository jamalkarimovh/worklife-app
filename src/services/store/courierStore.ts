import type { Coordinates } from '../../core/countryConfig.ts';
import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { buildLocalAvatarSvgDataUri, buildLocalVehicleSvgDataUri } from '../../shared/utils/avatarFallback.ts';
import { COURIER_CALLOUTS_KEY, COURIER_QR_KEY, notifyStateChange } from './eventBus.ts';
import type { CourierCallout, CourierQrSession, MaterialOrder } from './types.ts';

export const EXTRA_COURIER_POOL = [
  {
    name: 'Elvin Kuryer',
    phone: '+994 55 312 45 80',
    plate: '90-WL-712',
    brand: 'Kia Rio (Pikap)',
    color: 'Gümüşü',
    avatar: buildLocalAvatarSvgDataUri('Elvin Kuryer'),
    vehiclePhoto: buildLocalVehicleSvgDataUri('90-WL-712'),
    rating: 4.8,
  },
  {
    name: 'Tural Kuryer',
    phone: '+994 70 615 22 90',
    plate: '10-WL-518',
    brand: 'Toyota Prius',
    color: 'Ağ',
    avatar: buildLocalAvatarSvgDataUri('Tural Kuryer'),
    vehiclePhoto: buildLocalVehicleSvgDataUri('10-WL-518'),
    rating: 4.9,
  },
  {
    name: 'Nihad Kuryer',
    phone: '+994 51 820 14 60',
    plate: '99-WL-305',
    brand: 'Chevrolet Aveo',
    color: 'Göy',
    avatar: buildLocalAvatarSvgDataUri('Nihad Kuryer'),
    vehiclePhoto: buildLocalVehicleSvgDataUri('99-WL-305'),
    rating: 4.7,
  },
] as const;

function buildDefaultCourierQrSession(
  courierName = 'Rəşad Kuryer',
  courierCoords: Coordinates = { lat: 40.3794, lng: 49.8481 }
): CourierQrSession {
  return {
    qrCode: 'WL-KURYER-2026',
    courierName,
    courierAvatarUrl: buildLocalAvatarSvgDataUri(courierName),
    courierPhone: '+994 50 777 45 12',
    courierVehicle: 'Toyota Prius (Ağ) · 99-WL-206',
    courierVehicleBrand: 'Toyota Prius',
    courierVehicleColor: 'Ağ',
    courierVehiclePlate: '99-WL-206',
    courierVehiclePhotoUrl: buildLocalVehicleSvgDataUri('99-WL-206'),
    courierRating: 4.9,
    courierCoords,
    updatedAtIso: new Date().toISOString(),
  };
}

/**
 * Pure read of the active courier QR session (never mutates storage during render).
 */
export function getOrCreateCourierQrSession(
  courierName = 'Rəşad Kuryer',
  courierCoords: Coordinates = { lat: 40.3794, lng: 49.8481 }
): CourierQrSession {
  const defaultSession = buildDefaultCourierQrSession(courierName, courierCoords);
  const parsed = storageGet<Partial<CourierQrSession> | null>(COURIER_QR_KEY, null);
  if (parsed?.qrCode) {
    return {
      ...defaultSession,
      ...parsed,
    };
  }
  return defaultSession;
}

export function updateCourierProfileSession(params: {
  courierName: string;
  courierPhone: string;
  courierAvatarUrl?: string;
  clearAvatar?: boolean;
  vehicleBrand: string;
  vehicleColor: string;
  vehiclePlate: string;
  vehiclePhotoUrl?: string;
}): CourierQrSession {
  const prev = getOrCreateCourierQrSession(params.courierName);
  const brand = sanitizeText(params.vehicleBrand, 50) || prev.courierVehicleBrand;
  const color = sanitizeText(params.vehicleColor, 30) || prev.courierVehicleColor;
  const plate = sanitizeText(params.vehiclePlate, 24).toUpperCase() || prev.courierVehiclePlate;
  const safeName = sanitizeText(params.courierName, 60) || prev.courierName;
  const nextAvatar = params.clearAvatar
    ? buildLocalAvatarSvgDataUri(safeName)
    : params.courierAvatarUrl || prev.courierAvatarUrl;

  const session: CourierQrSession = {
    ...prev,
    courierName: safeName,
    courierPhone: sanitizeText(params.courierPhone, 32) || prev.courierPhone,
    courierAvatarUrl: nextAvatar,
    courierVehicleBrand: brand,
    courierVehicleColor: color,
    courierVehiclePlate: plate,
    courierVehicle: `${brand} (${color}) · ${plate}`,
    courierVehiclePhotoUrl: params.vehiclePhotoUrl || prev.courierVehiclePhotoUrl,
    updatedAtIso: new Date().toISOString(),
  };
  storageSet(COURIER_QR_KEY, session);
  notifyStateChange();
  return session;
}

export function registerCourierQrSession(qrCode: string, courierName: string): CourierQrSession {
  const prev = getOrCreateCourierQrSession(courierName);
  const session: CourierQrSession = {
    ...prev,
    qrCode: sanitizeText(qrCode, 40) || prev.qrCode,
    courierName: sanitizeText(courierName, 60) || prev.courierName,
    updatedAtIso: new Date().toISOString(),
  };
  storageSet(COURIER_QR_KEY, session);
  notifyStateChange();
  return session;
}

export function resolveCourierProfileByName(courierName?: string): CourierQrSession {
  const base = getOrCreateCourierQrSession();
  const cleanTarget = (courierName ?? '').trim().toLowerCase();
  if (!cleanTarget || cleanTarget === base.courierName.trim().toLowerCase()) {
    return base;
  }

  const fromPool = EXTRA_COURIER_POOL.find(
    (c) => c.name.trim().toLowerCase() === cleanTarget
  );
  if (fromPool) {
    return {
      ...base,
      courierName: fromPool.name,
      courierAvatarUrl: fromPool.avatar,
      courierPhone: fromPool.phone,
      courierVehicleBrand: fromPool.brand,
      courierVehicleColor: fromPool.color,
      courierVehiclePlate: fromPool.plate,
      courierVehicle: `${fromPool.brand} (${fromPool.color}) · ${fromPool.plate}`,
      courierVehiclePhotoUrl: fromPool.vehiclePhoto,
      courierRating: fromPool.rating,
    };
  }

  const fromCallout = loadCourierCallouts().find(
    (c) => c.courierName.trim().toLowerCase() === cleanTarget
  );
  if (fromCallout) {
    return {
      ...base,
      courierName: fromCallout.courierName,
      courierAvatarUrl: fromCallout.courierAvatarUrl ?? buildLocalAvatarSvgDataUri(fromCallout.courierName),
      courierPhone: fromCallout.courierPhone ?? base.courierPhone,
      courierVehicleBrand: fromCallout.courierVehicleBrand ?? base.courierVehicleBrand,
      courierVehiclePlate: fromCallout.courierPlate,
      courierVehicle: `${fromCallout.courierVehicleBrand ?? base.courierVehicleBrand} · ${fromCallout.courierPlate}`,
      courierRating: fromCallout.courierRating ?? base.courierRating,
      courierCoords: fromCallout.courierCoords,
    };
  }

  return {
    ...base,
    courierName: sanitizeText(courierName ?? base.courierName, 60) || base.courierName,
  };
}

export function loadCourierCallouts(): CourierCallout[] {
  const list = storageGet<unknown>(COURIER_CALLOUTS_KEY, []);
  return Array.isArray(list) ? (list as CourierCallout[]) : [];
}

export function createCourierCallout(params: {
  storeId: string;
  storeName: string;
  storeAddress: string;
  storeCoords: Coordinates;
  storePhone?: string;
}): CourierCallout[] {
  const existingActive = loadCourierCallouts().filter((c) => c.status !== 'arrived');
  const courierSession = getOrCreateCourierQrSession();
  const sameStoreCount = existingActive.filter((c) => c.storeId === params.storeId).length;
  const extraCourier =
    sameStoreCount > 0
      ? EXTRA_COURIER_POOL[(sameStoreCount - 1) % EXTRA_COURIER_POOL.length]
      : null;

  const next: CourierCallout = {
    id: `call_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    callNumber: sameStoreCount + 1,
    storeId: params.storeId,
    storeName: sanitizeText(params.storeName, 80),
    storeAddress: sanitizeText(params.storeAddress, 140),
    storeCoords: params.storeCoords,
    storePhone: params.storePhone,
    courierName: extraCourier ? extraCourier.name : courierSession.courierName,
    courierPhone: extraCourier ? extraCourier.phone : courierSession.courierPhone,
    courierPlate: extraCourier ? extraCourier.plate : courierSession.courierVehiclePlate,
    courierVehicleBrand: extraCourier ? extraCourier.brand : courierSession.courierVehicleBrand,
    courierAvatarUrl: extraCourier ? extraCourier.avatar : courierSession.courierAvatarUrl,
    courierRating: extraCourier ? extraCourier.rating : courierSession.courierRating,
    courierCoords: {
      lat: courierSession.courierCoords.lat + sameStoreCount * 0.004,
      lng: courierSession.courierCoords.lng - sameStoreCount * 0.004,
    },
    status: 'calling',
    createdAtIso: new Date().toISOString(),
  };
  const updated = [next, ...existingActive];
  storageSet(COURIER_CALLOUTS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function cancelCourierCallout(calloutId: string): CourierCallout[] {
  const updated = loadCourierCallouts().filter((c) => c.id !== calloutId);
  storageSet(COURIER_CALLOUTS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function revertCourierCalloutStep(calloutId: string): CourierCallout[] {
  const updated = loadCourierCallouts().map((c) => {
    if (c.id !== calloutId) return c;
    if (c.status === 'en_route') {
      return { ...c, status: 'accepted_viewing' as const, departedAtIso: undefined };
    }
    if (c.status === 'accepted_viewing') {
      return { ...c, status: 'calling' as const, acceptedAtIso: undefined };
    }
    return c;
  });
  storageSet(COURIER_CALLOUTS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function openCourierCalloutDetails(calloutId: string): CourierCallout[] {
  const all = loadCourierCallouts();
  const target = all.find((c) => c.id === calloutId && c.status === 'calling');
  if (!target) return all;

  const hasOtherActiveOrder = all.some(
    (c) =>
      c.id !== calloutId &&
      (c.status === 'accepted_viewing' || c.status === 'en_route')
  );
  if (hasOtherActiveOrder) return all;

  const nowIso = new Date().toISOString();
  const updated = all.map((c) =>
    c.id === calloutId && c.status === 'calling'
      ? { ...c, status: 'accepted_viewing' as const, acceptedAtIso: nowIso }
      : c
  );
  storageSet(COURIER_CALLOUTS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function startCourierEnRoute(calloutId: string): CourierCallout[] {
  const all = loadCourierCallouts();
  const target = all.find((c) => c.id === calloutId);
  if (!target) return all;

  const hasOtherActiveOrder = all.some(
    (c) =>
      c.id !== calloutId &&
      (c.status === 'accepted_viewing' || c.status === 'en_route')
  );
  if (hasOtherActiveOrder) return all;

  const nowIso = new Date().toISOString();
  const updated = all.map((c) =>
    c.id === calloutId
      ? { ...c, status: 'en_route' as const, departedAtIso: nowIso }
      : c
  );
  storageSet(COURIER_CALLOUTS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function markCourierArrived(calloutId: string): CourierCallout[] {
  const updated = loadCourierCallouts().map((c) =>
    c.id === calloutId ? { ...c, status: 'arrived' as const } : c
  );
  storageSet(COURIER_CALLOUTS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function getTodayCourierAcceptedCount(
  callouts: CourierCallout[],
  orders: MaterialOrder[]
): number {
  const todayKey = new Date().toISOString().slice(0, 10);
  const acceptedCalls = callouts.filter((c) => {
    if (c.status !== 'accepted_viewing' && c.status !== 'en_route' && c.status !== 'arrived') {
      return false;
    }
    const dateStr = (c.acceptedAtIso || c.departedAtIso || c.createdAtIso || '').slice(0, 10);
    return dateStr === todayKey;
  }).length;
  const acceptedDeliveries = orders.filter((o) => {
    if (o.deliveryMethod === 'pickup') return false;
    if (
      o.status !== 'dispatched' &&
      o.status !== 'courier_delivered' &&
      o.status !== 'delivered'
    ) {
      return false;
    }
    const dateStr = (o.qrScannedAtIso || o.createdAtIso || '').slice(0, 10);
    return dateStr === todayKey;
  }).length;
  return acceptedCalls + acceptedDeliveries;
}
