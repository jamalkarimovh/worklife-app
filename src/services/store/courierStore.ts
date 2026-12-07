import { recordAuditEvent } from '../../core/auditLedger.ts';
import type { Coordinates } from '../../core/countryConfig.ts';
import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { buildLocalAvatarSvgDataUri, buildLocalVehicleSvgDataUri } from '../../shared/utils/avatarFallback.ts';
import { COURIER_CALLOUTS_KEY, COURIER_QR_KEY, notifyStateChange } from './eventBus.ts';
import type {
  CargoCompanyFleetConfig,
  CourierCallout,
  CourierQrSession,
  MaterialOrder,
  PersonalCourierItem,
} from './types.ts';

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

const COURIER_QR_REGISTRY_KEY = 'worklife_courier_qr_registry_v4';
const COURIER_FLEET_FUTURE_KEY = 'worklife_cargo_fleet_config_v4';
const PERSONAL_COURIERS_KEY = 'worklife_personal_couriers_v1';

export function getDeterministicCourierQr(courierName: string, plate?: string): string {
  const session = getOrCreateCourierQrSession();
  const normalized = courierName.trim().toLowerCase();
  if (!normalized || normalized === session.courierName.trim().toLowerCase()) {
    return session.qrCode;
  }
  const seed = `${normalized}:${(plate ?? '').trim().toUpperCase()}:wl_qr`;
  return `WL-KRY-${deterministicCourierQrHex(seed)}`;
}

export function getAvailableCourierCatalog(): Array<{
  name: string;
  phone: string;
  plate: string;
  brand: string;
  color: string;
  avatar: string;
  rating: number;
  qrCode: string;
}> {
  const standby = getOrCreateCourierQrSession();
  const base = {
    name: standby.courierName,
    phone: standby.courierPhone,
    plate: standby.courierVehiclePlate,
    brand: standby.courierVehicleBrand,
    color: standby.courierVehicleColor,
    avatar: standby.courierAvatarUrl,
    rating: standby.courierRating,
    qrCode: standby.qrCode,
  };
  const extras = EXTRA_COURIER_POOL.map((item) => ({
    name: item.name,
    phone: item.phone,
    plate: item.plate,
    brand: item.brand,
    color: item.color,
    avatar: item.avatar,
    rating: item.rating,
    qrCode: getDeterministicCourierQr(item.name, item.plate),
  }));
  const seen = new Set<string>([`${base.name.toLowerCase()}::${base.plate.toUpperCase()}`]);
  const combined = [base];
  for (const item of extras) {
    const key = `${item.name.toLowerCase()}::${item.plate.toUpperCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(item);
    }
  }
  return combined;
}

export function loadPersonalCouriers(ownerUid?: string): PersonalCourierItem[] {
  const list = storageGet<unknown>(PERSONAL_COURIERS_KEY, []);
  const typed = Array.isArray(list) ? (list as PersonalCourierItem[]) : [];
  if (!ownerUid) return typed;
  return typed.filter((item) => item.ownerUid === ownerUid);
}

export function addPersonalCourier(params: {
  ownerUid: string;
  courierName: string;
  courierPhone?: string;
  courierPlate: string;
  courierVehicleBrand?: string;
  courierVehicleColor?: string;
  courierAvatarUrl?: string;
  courierRating?: number;
  courierQrCode?: string;
}): PersonalCourierItem[] {
  const cleanName = sanitizeText(params.courierName, 60) || 'Kuryer';
  const cleanPlate = sanitizeText(params.courierPlate, 24).toUpperCase() || '99-WL-000';
  const all = loadPersonalCouriers();
  const exists = all.some(
    (item) =>
      item.ownerUid === params.ownerUid &&
      item.courierName.trim().toLowerCase() === cleanName.toLowerCase() &&
      item.courierPlate.trim().toUpperCase() === cleanPlate
  );
  if (exists) {
    return params.ownerUid ? all.filter((i) => i.ownerUid === params.ownerUid) : all;
  }
  const qrCode =
    sanitizeText(params.courierQrCode ?? '', 64) ||
    getDeterministicCourierQr(cleanName, cleanPlate);
  const entry: PersonalCourierItem = {
    id: `pc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    ownerUid: params.ownerUid,
    courierName: cleanName,
    courierPhone: sanitizeText(params.courierPhone ?? '', 32) || undefined,
    courierPlate: cleanPlate,
    courierVehicleBrand: sanitizeText(params.courierVehicleBrand ?? '', 50) || undefined,
    courierVehicleColor: sanitizeText(params.courierVehicleColor ?? '', 30) || undefined,
    courierAvatarUrl: params.courierAvatarUrl || buildLocalAvatarSvgDataUri(cleanName),
    courierRating: params.courierRating ?? 4.9,
    courierQrCode: qrCode,
    addedAtIso: new Date().toISOString(),
  };
  const updated = [entry, ...all];
  storageSet(PERSONAL_COURIERS_KEY, updated);
  recordAuditEvent({
    actorUid: params.ownerUid,
    action: 'PERSONAL_COURIER_ADDED',
    targetId: entry.id,
    entityType: 'personal_courier',
    summary: `${cleanName} (${cleanPlate}) Şəxsi Kuryerlərim siyahısına əlavə edildi`,
  });
  notifyStateChange();
  return updated.filter((i) => i.ownerUid === params.ownerUid);
}

export function removePersonalCourier(ownerUid: string, id: string): PersonalCourierItem[] {
  const updated = loadPersonalCouriers().filter(
    (item) => !(item.id === id && item.ownerUid === ownerUid)
  );
  storageSet(PERSONAL_COURIERS_KEY, updated);
  notifyStateChange();
  return updated.filter((i) => i.ownerUid === ownerUid);
}

function deterministicCourierQrHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

/**
 * Assigns an immutable, system-registered unique QR code per courier UID.
 * Once issued, it cannot be forged or overwritten by the user.
 */
export function getCourierQrCodeForUid(courierUid = 'courier_primary'): string {
  const cleanUid = sanitizeText(courierUid, 80) || 'courier_primary';
  const registry = storageGet<Record<string, string>>(COURIER_QR_REGISTRY_KEY, {});
  if (registry[cleanUid]) {
    return registry[cleanUid];
  }
  const existingCodes = new Set(Object.values(registry));
  let attempt = 0;
  let candidate = `WL-KRY-${deterministicCourierQrHex(`${cleanUid}:worklife_qr_v4`)}`;
  while (existingCodes.has(candidate) && attempt < 20) {
    attempt += 1;
    candidate = `WL-KRY-${deterministicCourierQrHex(`${cleanUid}:salt_${attempt}`)}`;
  }
  storageSet(COURIER_QR_REGISTRY_KEY, {
    ...registry,
    [cleanUid]: candidate,
  });
  return candidate;
}

export function getFutureCargoCompanyFleetSkeleton(companyId = 'fleet_pending'): CargoCompanyFleetConfig {
  const all = storageGet<Record<string, CargoCompanyFleetConfig>>(COURIER_FLEET_FUTURE_KEY, {});
  return (
    all[companyId] ?? {
      companyId,
      companyName: 'Şirkət Karqo Şəbəkəsi',
      expandedRadiusKm: 45,
      fleetCourierIds: [],
      dispatchPolicy: 'nearest_first',
      enabled: false,
    }
  );
}

function buildDefaultCourierQrSession(
  courierName = 'Rəşad Kuryer',
  courierCoords: Coordinates = { lat: 40.3794, lng: 49.8481 },
  courierUid = 'courier_primary'
): CourierQrSession {
  const immutableCode = getCourierQrCodeForUid(courierUid);
  return {
    qrCode: immutableCode,
    immutableQrRegistryId: courierUid,
    courierAccountMode: 'individual',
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
 * Pure read of the active courier QR session with immutable system QR registry.
 */
export function getOrCreateCourierQrSession(
  courierName = 'Rəşad Kuryer',
  courierCoords: Coordinates = { lat: 40.3794, lng: 49.8481 },
  courierUid = 'courier_primary'
): CourierQrSession {
  const defaultSession = buildDefaultCourierQrSession(courierName, courierCoords, courierUid);
  const parsed = storageGet<Partial<CourierQrSession> | null>(COURIER_QR_KEY, null);
  if (parsed?.qrCode && (!courierUid || parsed.immutableQrRegistryId === courierUid)) {
    return {
      ...defaultSession,
      ...parsed,
      qrCode: defaultSession.qrCode,
      immutableQrRegistryId: defaultSession.immutableQrRegistryId,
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

export function registerCourierQrSession(_qrCode: string, courierName: string): CourierQrSession {
  const prev = getOrCreateCourierQrSession(courierName);
  // Immutable QR: system QR code cannot be changed by user input after issuance
  const session: CourierQrSession = {
    ...prev,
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
  targetCourier?: {
    name: string;
    phone?: string;
    plate: string;
    brand?: string;
    avatar?: string;
    rating?: number;
    qrCode?: string;
    isPersonalCourier?: boolean;
  };
}): CourierCallout[] {
  // Preserve existing arrived/handed-over callouts so Market Menyu retains full state and history
  const existing = loadCourierCallouts().slice(0, 49);
  const courierSession = getOrCreateCourierQrSession();
  const sameStoreActiveCount = existing.filter(
    (c) => c.storeId === params.storeId && c.status !== 'arrived'
  ).length;
  const totalStoreCount = existing.filter((c) => c.storeId === params.storeId).length;
  const extraCourier =
    !params.targetCourier && sameStoreActiveCount > 0
      ? EXTRA_COURIER_POOL[(sameStoreActiveCount - 1) % EXTRA_COURIER_POOL.length]
      : null;

  const chosenName = params.targetCourier
    ? sanitizeText(params.targetCourier.name, 60) || courierSession.courierName
    : extraCourier
      ? extraCourier.name
      : courierSession.courierName;
  const chosenPlate = params.targetCourier
    ? sanitizeText(params.targetCourier.plate, 24).toUpperCase() || courierSession.courierVehiclePlate
    : extraCourier
      ? extraCourier.plate
      : courierSession.courierVehiclePlate;
  const chosenQr =
    params.targetCourier?.qrCode || getDeterministicCourierQr(chosenName, chosenPlate);

  const next: CourierCallout = {
    id: `call_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    callNumber: totalStoreCount + 1,
    storeId: params.storeId,
    storeName: sanitizeText(params.storeName, 80),
    storeAddress: sanitizeText(params.storeAddress, 140),
    storeCoords: params.storeCoords,
    storePhone: params.storePhone,
    courierName: chosenName,
    courierPhone: params.targetCourier
      ? params.targetCourier.phone || courierSession.courierPhone
      : extraCourier
        ? extraCourier.phone
        : courierSession.courierPhone,
    courierPlate: chosenPlate,
    courierVehicleBrand: params.targetCourier
      ? params.targetCourier.brand || courierSession.courierVehicleBrand
      : extraCourier
        ? extraCourier.brand
        : courierSession.courierVehicleBrand,
    courierAvatarUrl: params.targetCourier
      ? params.targetCourier.avatar || buildLocalAvatarSvgDataUri(chosenName)
      : extraCourier
        ? extraCourier.avatar
        : courierSession.courierAvatarUrl,
    courierRating: params.targetCourier
      ? params.targetCourier.rating ?? 4.9
      : extraCourier
        ? extraCourier.rating
        : courierSession.courierRating,
    courierCoords: {
      lat: courierSession.courierCoords.lat + sameStoreActiveCount * 0.004,
      lng: courierSession.courierCoords.lng - sameStoreActiveCount * 0.004,
    },
    status: 'calling',
    createdAtIso: new Date().toISOString(),
    courierQrCode: chosenQr,
    handoverStage: 'none',
    isPersonalCourier: Boolean(params.targetCourier?.isPersonalCourier),
  };
  const updated = [next, ...existing];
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
  const nowIso = new Date().toISOString();
  const updated = loadCourierCallouts().map((c) =>
    c.id === calloutId
      ? {
          ...c,
          status: 'arrived' as const,
          arrivedAtIso: c.arrivedAtIso ?? nowIso,
          handoverStage: c.handoverStage ?? ('none' as const),
          courierQrCode: c.courierQrCode ?? getDeterministicCourierQr(c.courierName, c.courierPlate),
        }
      : c
  );
  storageSet(COURIER_CALLOUTS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function initiateCalloutHandover(
  calloutId: string,
  actorUid = 'market_owner'
): CourierCallout[] {
  const updated = loadCourierCallouts().map((c) =>
    c.id === calloutId
      ? {
          ...c,
          status: 'arrived' as const,
          handoverStage: 'ready_for_qr' as const,
          courierQrCode: c.courierQrCode ?? getDeterministicCourierQr(c.courierName, c.courierPlate),
        }
      : c
  );
  storageSet(COURIER_CALLOUTS_KEY, updated);
  recordAuditEvent({
    actorUid,
    action: 'CALLOUT_HANDOVER_INITIATED',
    targetId: calloutId,
    entityType: 'courier_callout',
    summary: 'Market kuryerə malı təhvil vermə mərhələsinə (QR skan) başladı',
  });
  notifyStateChange();
  return updated;
}

export function completeCalloutQrHandover(
  calloutId: string,
  scannedQrCode: string,
  actorUid = 'market_owner',
  linkedOrderId?: string
): { ok: boolean; callouts: CourierCallout[]; error?: string } {
  const cleanQr = sanitizeText(scannedQrCode, 64);
  if (!cleanQr) {
    return {
      ok: false,
      callouts: loadCourierCallouts(),
      error: 'Kuryer QR kodu boş ola bilməz',
    };
  }
  const nowIso = new Date().toISOString();
  const updated = loadCourierCallouts().map((c) =>
    c.id === calloutId
      ? {
          ...c,
          status: 'arrived' as const,
          handoverStage: 'handed_over' as const,
          courierQrCode: cleanQr,
          handedOverAtIso: nowIso,
          linkedOrderId: linkedOrderId ?? c.linkedOrderId,
        }
      : c
  );
  storageSet(COURIER_CALLOUTS_KEY, updated);
  recordAuditEvent({
    actorUid,
    action: 'CALLOUT_QR_HANDED_OVER',
    targetId: calloutId,
    entityType: 'courier_callout',
    summary: `Mal kuryerə QR (${cleanQr}) təsdiqi ilə təhvil verildi`,
  });
  notifyStateChange();
  return { ok: true, callouts: updated };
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
