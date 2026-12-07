import type { Coordinates } from '../../core/countryConfig.ts';
import { recordAuditEvent, sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { resolveCourierProfileByName } from './courierStore.ts';
import {
  MARKET_CUSTOM_PRODUCTS_KEY,
  MARKET_ORDERS_KEY,
  MARKET_PROMOS_KEY,
  notifyStateChange,
} from './eventBus.ts';
import type {
  CustomMarketProduct,
  MarketPromotion,
  MarketStoreItem,
  MaterialDeliveryMethod,
  MaterialOrder,
  ProfessionId,
} from './types.ts';
import { adjustWallet } from './walletStore.ts';

export const MARKET_STORES: MarketStoreItem[] = [
  {
    id: 'mkt_elektrik_1',
    name: 'VoltPro Elektrik Mərkəzi',
    specialtyAz: 'Kabel, Schneider avtomatlar, LED və şit avadanlığı',
    specialtyRu: 'Кабели, автоматы Schneider, LED и щитовое оборудование',
    specialtyEn: 'Cables, Schneider breakers, LED & panel hardware',
    coords: { lat: 40.4028, lng: 49.8698 },
    address: 'Nərimanov r., Təbriz küç. 68',
    rating: 4.9,
    deliveryMinutes: 22,
    maskedProxy: 'WL-MKT-104',
    products: [
      {
        id: 'p1',
        nameAz: 'Schneider 25A Avtomat Qoruyucu',
        nameRu: 'Автомат защиты Schneider 25A',
        nameEn: 'Schneider 25A Circuit Breaker',
        price: 14,
        category: 'electrician',
      },
      {
        id: 'p2',
        nameAz: 'NYM Mis Kabel 3x2.5 (10 metr)',
        nameRu: 'Медный кабель NYM 3x2.5 (10 м)',
        nameEn: 'NYM Copper Cable 3x2.5 (10m)',
        price: 22,
        category: 'electrician',
      },
      {
        id: 'p3',
        nameAz: 'Legrand İkili Torpaqlı Rozetka',
        nameRu: 'Двойная розетка Legrand с заземлением',
        nameEn: 'Legrand Dual Grounded Outlet',
        price: 11,
        category: 'electrician',
      },
    ],
  },
  {
    id: 'mkt_santex_2',
    name: 'AquaMaster Santexnika',
    specialtyAz: 'PPR borular, Grohe kranlar, kombi kollektorları və sifonlar',
    specialtyRu: 'Трубы PPR, смесители Grohe, коллекторы комби и сифоны',
    specialtyEn: 'PPR pipes, Grohe faucets, boiler manifolds & traps',
    coords: { lat: 40.3895, lng: 49.8421 },
    address: 'Nəsimi r., Azadlıq pr. 112',
    rating: 4.8,
    deliveryMinutes: 25,
    maskedProxy: 'WL-MKT-209',
    products: [
      {
        id: 'p4',
        nameAz: 'Firat PPR İsti Su Borusu + Fitinq dəsti',
        nameRu: 'Труба горячей воды Firat PPR + фитинги',
        nameEn: 'Firat PPR Hot Water Pipe + Fittings Kit',
        price: 19,
        category: 'plumber',
      },
      {
        id: 'p5',
        nameAz: 'Keramik Mətbəx Su Qarışdırıcısı',
        nameRu: 'Керамический кухонный смеситель',
        nameEn: 'Ceramic Kitchen Mixer Tap',
        price: 45,
        category: 'plumber',
      },
    ],
  },
  {
    id: 'mkt_net_3',
    name: 'FiberNet & Təhlükəsizlik Mağazası',
    specialtyAz: 'Wi-Fi 6 routerlər, Cat6 kabel, fiber patch-cord və IP kameralar',
    specialtyRu: 'Wi-Fi 6 роутеры, кабель Cat6, оптические патч-корды и IP камеры',
    specialtyEn: 'Wi-Fi 6 routers, Cat6 cable, fiber patch-cords & IP cameras',
    coords: { lat: 40.3798, lng: 49.8535 },
    address: '28 May, Şəmsi Bədəlbəyli küç. 34',
    rating: 4.9,
    deliveryMinutes: 18,
    maskedProxy: 'WL-MKT-315',
    products: [
      {
        id: 'p6',
        nameAz: 'TP-Link Archer AX53 Gigabit Wi-Fi 6 Router',
        nameRu: 'Гигабитный роутер TP-Link Archer AX53 Wi-Fi 6',
        nameEn: 'TP-Link Archer AX53 Gigabit Wi-Fi 6 Router',
        price: 115,
        category: 'internet',
      },
      {
        id: 'p7',
        nameAz: 'Cat6 Saf Mis Şəbəkə Kabeli (25m) + RJ45 başlıqlar',
        nameRu: 'Сетевой кабель Cat6 медь (25м) + коннекторы RJ45',
        nameEn: 'Cat6 Pure Copper LAN Cable (25m) + RJ45 plugs',
        price: 26,
        category: 'internet',
      },
    ],
  },
];

export function loadMarketOrders(): MaterialOrder[] {
  const list = storageGet<unknown>(MARKET_ORDERS_KEY, []);
  return Array.isArray(list) ? (list as MaterialOrder[]) : [];
}

export function createMaterialOrder(params: {
  jobId: string;
  jobNumber: number;
  storeId: string;
  storeName: string;
  workerName: string;
  workerPhone?: string;
  workerAvatarUrl?: string;
  workerRating?: number;
  workerProfession?: ProfessionId;
  employerName: string;
  jobAddress?: string;
  jobCoords?: Coordinates;
  itemsSummary: string;
  totalAmount: number;
  deliveryMethod?: MaterialDeliveryMethod;
  paymentMethod?: 'wallet' | 'm10' | 'gpay' | 'card' | 'cash';
  workerConfirmed?: boolean;
  actorUid: string;
}): MaterialOrder[] {
  const existing = loadMarketOrders();
  const deliveryMethod: MaterialDeliveryMethod = params.deliveryMethod ?? 'delivery';
  const paymentMethod = params.paymentMethod ?? 'cash';
  const next: MaterialOrder = {
    id: `mord_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    jobId: params.jobId,
    jobNumber: params.jobNumber,
    storeId: params.storeId,
    storeName: params.storeName,
    workerName: params.workerName,
    workerPhone: params.workerPhone,
    workerAvatarUrl: params.workerAvatarUrl,
    workerRating: params.workerRating,
    workerProfession: params.workerProfession,
    employerName: params.employerName,
    jobAddress: params.jobAddress ? sanitizeText(params.jobAddress, 140) : undefined,
    jobCoords: params.jobCoords,
    itemsSummary: sanitizeText(params.itemsSummary, 220),
    totalAmount: Math.max(1, Math.round(params.totalAmount)),
    deliveryMethod,
    paymentMethod,
    workerConfirmed: params.workerConfirmed ?? true,
    status: 'requested',
    messages: [
      {
        sender: 'worker',
        text: `Sifariş #${params.jobNumber} (${deliveryMethod === 'pickup' ? 'Özüm götürəcəm' : 'Çatdırılma gərəklidir'}) təsdiqləndi və göndərildi.`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ],
    createdAtIso: new Date().toISOString(),
  };
  const updated = [next, ...existing];
  storageSet(MARKET_ORDERS_KEY, updated);
  recordAuditEvent({
    actorUid: params.actorUid,
    action: 'MARKET_ORDER_SENT',
    targetId: next.id,
    summary: `Material order (${next.totalAmount} AZN, ${deliveryMethod}) sent to ${params.storeName}`,
  });
  notifyStateChange();
  return updated;
}

export function advanceMaterialOrderStatus(
  orderId: string,
  nextStatus: 'employer_approved' | 'dispatched' | 'delivered',
  senderRole: 'employer' | 'market' | 'delivery',
  note: string
): MaterialOrder[] {
  const orders = loadMarketOrders().map((o) => {
    if (o.id !== orderId || o.status === 'rejected') return o;
    if (nextStatus === 'employer_approved' && o.status === 'requested') {
      adjustWallet({
        escrowDelta: 0,
        workerDelta: 0,
        marketDelta: o.totalAmount,
        tx: {
          title: `${o.storeName} (#${o.jobNumber} material təsdiqi)`,
          amount: o.totalAmount,
          method: 'card',
          type: 'market_split',
        },
      });
    }
    return {
      ...o,
      status: nextStatus,
      messages: [
        ...o.messages,
        {
          sender: senderRole,
          text: sanitizeText(note, 180),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
  });
  storageSet(MARKET_ORDERS_KEY, orders);
  notifyStateChange();
  return orders;
}

export function rejectMaterialOrder(
  orderId: string,
  actorRole: 'employer' | 'market',
  reason = 'Sifariş ləğv edildi.'
): MaterialOrder[] {
  const cleanReason = sanitizeText(reason, 180) || 'Sifariş ləğv edildi.';
  const orders = loadMarketOrders().map((o) => {
    if (o.id !== orderId || o.status === 'delivered' || o.status === 'rejected') return o;
    return {
      ...o,
      status: 'rejected' as const,
      rejectionReason: cleanReason,
      messages: [
        ...o.messages,
        {
          sender: actorRole,
          text: `İmtina edildi: ${cleanReason}`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
  });
  storageSet(MARKET_ORDERS_KEY, orders);
  recordAuditEvent({
    actorUid: actorRole,
    action: 'MARKET_ORDER_REJECTED',
    targetId: orderId,
    summary: `Order ${orderId} rejected by ${actorRole}`,
  });
  notifyStateChange();
  return orders;
}

export function dispatchMaterialOrderToCourier(
  orderId: string,
  courierName = 'Rəşad Kuryer',
  qrCode?: string
): { ok: boolean; orders: MaterialOrder[]; error?: string } {
  const courierProfile = resolveCourierProfileByName(courierName);
  const nowIso = new Date().toISOString();
  const cleanQr = qrCode ? sanitizeText(qrCode, 40) : courierProfile.qrCode;
  let found = false;

  const orders = loadMarketOrders().map((o) => {
    if (o.id !== orderId) return o;
    found = true;
    const store = MARKET_STORES.find((s) => s.id === o.storeId) ?? MARKET_STORES[0];
    return {
      ...o,
      status: 'dispatched' as const,
      courierQrCode: cleanQr || courierProfile.qrCode,
      courierName: courierProfile.courierName,
      courierAvatarUrl: courierProfile.courierAvatarUrl,
      courierPhone: courierProfile.courierPhone,
      courierVehicle: courierProfile.courierVehicle,
      courierVehicleBrand: courierProfile.courierVehicleBrand,
      courierVehicleColor: courierProfile.courierVehicleColor,
      courierVehiclePlate: courierProfile.courierVehiclePlate,
      courierVehiclePhotoUrl: courierProfile.courierVehiclePhotoUrl,
      courierRating: courierProfile.courierRating,
      courierCoords: courierProfile.courierCoords ?? store.coords,
      qrScannedAtIso: nowIso,
      messages: [
        ...o.messages,
        {
          sender: 'market' as const,
          text: `Material kuryerə (${courierProfile.courierName}) təhvil verildi və yola salındı.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
  });

  if (!found) {
    return { ok: false, orders, error: 'Sifariş tapılmadı.' };
  }

  storageSet(MARKET_ORDERS_KEY, orders);
  recordAuditEvent({
    actorUid: 'market',
    action: 'MATERIAL_QR_DISPATCHED',
    targetId: orderId,
    summary: `Order ${orderId} dispatched to courier ${courierProfile.courierName}`,
  });
  notifyStateChange();
  return { ok: true, orders };
}

export function getTodayMarketAcceptedCount(
  orders: MaterialOrder[],
  storeId?: string
): number {
  const todayKey = new Date().toISOString().slice(0, 10);
  return orders.filter((o) => {
    if (storeId && o.storeId !== storeId) return false;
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
}

export function sendMaterialOrderMessage(
  orderId: string,
  senderRole: 'worker' | 'employer' | 'market' | 'delivery',
  text: string
): MaterialOrder[] {
  const clean = sanitizeText(text, 200).trim();
  if (!clean) return loadMarketOrders();
  const orders = loadMarketOrders().map((o) => {
    if (o.id !== orderId) return o;
    return {
      ...o,
      messages: [
        ...o.messages,
        {
          sender: senderRole,
          text: clean,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
  });
  storageSet(MARKET_ORDERS_KEY, orders);
  notifyStateChange();
  return orders;
}

export function courierConfirmPickupFromMarket(orderId: string): MaterialOrder[] {
  const nowIso = new Date().toISOString();
  const orders = loadMarketOrders().map((o) => {
    if (o.id !== orderId || o.status === 'rejected' || o.status === 'delivered') return o;
    const store = MARKET_STORES.find((s) => s.id === o.storeId) ?? MARKET_STORES[0];
    const dest = o.jobCoords ?? store.coords;
    const midCoords: Coordinates = {
      lat: Number((store.coords.lat + (dest.lat - store.coords.lat) * 0.35).toFixed(5)),
      lng: Number((store.coords.lng + (dest.lng - store.coords.lng) * 0.35).toFixed(5)),
    };
    return {
      ...o,
      courierPickedUpAtIso: nowIso,
      courierCoords: midCoords,
      messages: [
        ...o.messages,
        {
          sender: 'delivery' as const,
          text: 'Kuryer malı marketdən təhvil aldı və ünvana yola düşdü.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
  });
  storageSet(MARKET_ORDERS_KEY, orders);
  recordAuditEvent({
    actorUid: 'delivery',
    action: 'MATERIAL_COURIER_PICKED_UP',
    targetId: orderId,
    summary: `Courier picked up order ${orderId} from market`,
  });
  notifyStateChange();
  return orders;
}

export function updateCourierLivePosition(
  orderId: string,
  progressRatio: number
): MaterialOrder[] {
  const clamped = Math.max(0, Math.min(1, progressRatio));
  const orders = loadMarketOrders().map((o) => {
    if (o.id !== orderId || o.status === 'rejected' || o.status === 'delivered') return o;
    const store = MARKET_STORES.find((s) => s.id === o.storeId) ?? MARKET_STORES[0];
    const dest = o.jobCoords ?? store.coords;
    return {
      ...o,
      courierCoords: {
        lat: Number((store.coords.lat + (dest.lat - store.coords.lat) * clamped).toFixed(5)),
        lng: Number((store.coords.lng + (dest.lng - store.coords.lng) * clamped).toFixed(5)),
      },
    };
  });
  storageSet(MARKET_ORDERS_KEY, orders);
  notifyStateChange();
  return orders;
}

export function completeMaterialDelivery(orderId: string): MaterialOrder[] {
  const nowIso = new Date().toISOString();
  const orders = loadMarketOrders().map((o) => {
    if (o.id !== orderId || o.status === 'rejected' || o.status === 'delivered') return o;
    return {
      ...o,
      status: 'courier_delivered' as const,
      courierPickedUpAtIso: o.courierPickedUpAtIso ?? nowIso,
      courierDeliveredAtIso: nowIso,
      courierCoords: o.jobCoords ?? o.courierCoords,
      messages: [
        ...o.messages,
        {
          sender: 'delivery' as const,
          text: 'Kuryer təhvil aldığı malı ustaya təhvil verdi — ustanın təsdiqi gözlənilir.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
  });
  storageSet(MARKET_ORDERS_KEY, orders);
  recordAuditEvent({
    actorUid: 'delivery',
    action: 'MATERIAL_COURIER_DELIVERED',
    targetId: orderId,
    summary: `Courier marked order ${orderId} delivered (pending worker confirmation)`,
  });
  notifyStateChange();
  return orders;
}

export function confirmMaterialReceivedByWorker(
  orderId: string,
  workerUid: string
): MaterialOrder[] {
  const nowIso = new Date().toISOString();
  const orders = loadMarketOrders().map((o) => {
    if (o.id !== orderId) return o;
    return {
      ...o,
      status: 'delivered' as const,
      workerConfirmed: true,
      workerReceivedAtIso: nowIso,
      messages: [
        ...o.messages,
        {
          sender: 'worker' as const,
          text: 'Usta malı təhvil aldığını təsdiqlədi — Kuryer və Usta təsdiqi tamamlandı!',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
  });
  storageSet(MARKET_ORDERS_KEY, orders);
  recordAuditEvent({
    actorUid: workerUid,
    action: 'MATERIAL_RECEIVED',
    targetId: orderId,
    summary: `Worker confirmed material receipt for order ${orderId}`,
  });
  notifyStateChange();
  return orders;
}

const DEFAULT_PROMOS: MarketPromotion[] = [
  {
    id: 'promo_voltpro_1',
    storeId: 'mkt_elektrik_1',
    storeName: 'VoltPro Elektrik Mərkəzi',
    title: 'Schneider Avtomatlarda -15% Kampaniya',
    badgeText: '-15% Endirim',
    description: 'Ustalar üçün 30 dəqiqəyə birbaşa ünvana çatdırılma və topdan qiymət.',
    coords: { lat: 40.4028, lng: 49.8698 },
    address: 'Nərimanov r., Təbriz küç. 68',
    active: true,
    createdAtIso: '2026-12-01T10:00:00.000Z',
  },
];

export function loadMarketPromotions(): MarketPromotion[] {
  const parsed = storageGet<unknown>(MARKET_PROMOS_KEY, null);
  return Array.isArray(parsed) ? (parsed as MarketPromotion[]) : DEFAULT_PROMOS;
}

export function createMarketPromotion(params: {
  storeId: string;
  storeName: string;
  title: string;
  badgeText: string;
  description: string;
  coords: Coordinates;
  address: string;
}): MarketPromotion[] {
  const existing = loadMarketPromotions();
  const next: MarketPromotion = {
    id: `promo_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    storeId: params.storeId,
    storeName: sanitizeText(params.storeName, 80),
    title: sanitizeText(params.title, 90),
    badgeText: sanitizeText(params.badgeText, 30) || 'Kampaniya',
    description: sanitizeText(params.description, 180),
    coords: params.coords,
    address: sanitizeText(params.address, 100),
    active: true,
    createdAtIso: new Date().toISOString(),
  };
  const updated = [next, ...existing];
  storageSet(MARKET_PROMOS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function toggleMarketPromotion(promoId: string): MarketPromotion[] {
  const updated = loadMarketPromotions().map((p) =>
    p.id === promoId ? { ...p, active: !p.active } : p
  );
  storageSet(MARKET_PROMOS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function deleteMarketPromotion(promoId: string): MarketPromotion[] {
  const updated = loadMarketPromotions().filter((p) => p.id !== promoId);
  storageSet(MARKET_PROMOS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function loadCustomMarketProducts(): CustomMarketProduct[] {
  const list = storageGet<unknown>(MARKET_CUSTOM_PRODUCTS_KEY, []);
  return Array.isArray(list) ? (list as CustomMarketProduct[]) : [];
}

export function addCustomMarketProduct(params: {
  storeId: string;
  nameAz: string;
  price: number;
  category: ProfessionId;
}): CustomMarketProduct[] {
  const existing = loadCustomMarketProducts();
  const next: CustomMarketProduct = {
    id: `cprod_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    storeId: params.storeId,
    nameAz: sanitizeText(params.nameAz, 80),
    price: Math.max(1, Math.round(params.price)),
    category: params.category,
  };
  const updated = [next, ...existing];
  storageSet(MARKET_CUSTOM_PRODUCTS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function updateCustomMarketProduct(
  productId: string,
  patch: Partial<Pick<CustomMarketProduct, 'nameAz' | 'price' | 'category'>>
): CustomMarketProduct[] {
  const updated = loadCustomMarketProducts().map((p) => {
    if (p.id !== productId) return p;
    return {
      ...p,
      nameAz: patch.nameAz !== undefined ? sanitizeText(patch.nameAz, 80) || p.nameAz : p.nameAz,
      price: patch.price !== undefined ? Math.max(1, Math.round(patch.price)) : p.price,
      category: patch.category ?? p.category,
    };
  });
  storageSet(MARKET_CUSTOM_PRODUCTS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function deleteCustomMarketProduct(productId: string): CustomMarketProduct[] {
  const updated = loadCustomMarketProducts().filter((p) => p.id !== productId);
  storageSet(MARKET_CUSTOM_PRODUCTS_KEY, updated);
  notifyStateChange();
  return updated;
}
