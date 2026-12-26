import type { Coordinates } from '../../core/countryConfig.ts';
import { formatMarketCategoriesSummary, sanitizeStringSelection } from '../../core/registrationCatalogs.ts';
import { isSafeImageUrl, recordAuditEvent, sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import {
  loadCourierCallouts,
  markCourierDeliveryCompleted,
  resolveCourierProfileByName,
} from './courierStore.ts';
import {
  issueCourierHandoverWaybill,
  issueWorkerMaterialWaybill,
} from './receiptsStore.ts';
import {
  MARKET_BLOCKED_WORKERS_KEY,
  MARKET_CUSTOM_PRODUCTS_KEY,
  MARKET_CUSTOM_STORES_KEY,
  MARKET_ORDERS_KEY,
  MARKET_PROMOS_KEY,
  notifyStateChange,
} from './eventBus.ts';
import type {
  CourierVehicleType,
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

export function loadCustomMarketStores(): MarketStoreItem[] {
  const list = storageGet<unknown>(MARKET_CUSTOM_STORES_KEY, []);
  if (!Array.isArray(list)) return [];
  return (list as MarketStoreItem[]).filter(
    (s) => Boolean(s && typeof s.id === 'string' && typeof s.name === 'string')
  );
}

export function loadAllMarketStores(): MarketStoreItem[] {
  const custom = loadCustomMarketStores();
  const seen = new Set(MARKET_STORES.map((s) => s.id));
  const extra = custom.filter((s) => !seen.has(s.id));
  return [...MARKET_STORES, ...extra];
}

const DEFAULT_BAKU_CENTER: Coordinates = { lat: 40.4093, lng: 49.8671 };

function computeDeterministicMarketCoords(seedStr: string): Coordinates {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) | 0;
  }
  const abs = Math.abs(hash);
  const latOffset = ((abs % 100) - 50) * 0.00045;
  const lngOffset = (((Math.floor(abs / 100)) % 100) - 50) * 0.00055;
  return {
    lat: Number((DEFAULT_BAKU_CENTER.lat + latOffset).toFixed(5)),
    lng: Number((DEFAULT_BAKU_CENTER.lng + lngOffset).toFixed(5)),
  };
}

/**
 * Returns ONLY registered/real market locations (custom stores + registered market accounts).
 * Hardcoded demo stores (VoltPro, AquaMaster, FiberNet) are intentionally EXCLUDED.
 */
export function loadRegisteredMarketStores(): MarketStoreItem[] {
  const custom = loadCustomMarketStores();
  const byOwnerIdx = new Map<string, number>();
  const seenIds = new Set<string>();
  const result: MarketStoreItem[] = custom.map((s, idx) => {
    seenIds.add(s.id);
    const owner = (s.ownerUid || '').trim();
    if (owner) byOwnerIdx.set(owner, idx);
    return { ...s };
  });

  type RawMarketSourceEntry = {
    uid?: string;
    displayName?: string;
    phone?: string;
    whatsappNumber?: string;
    whatsappBusinessNumber?: string;
    cityAddress?: string;
    marketName?: string;
    marketAddress?: string;
    marketHours?: string;
    marketCoords?: Coordinates;
    marketCategories?: string[];
    activePortal?: string;
    ownedPortals?: string[];
    accountStatus?: string;
    email?: string;
  };

  const absorbEntry = (u: RawMarketSourceEntry | null | undefined, fallbackUid?: string) => {
    if (!u || typeof u !== 'object') return;
    const uid = (u.uid || fallbackUid || '').trim();
    if (!uid || u.accountStatus === 'deleted') return;
    const emailLower = (u.email || '').trim().toLowerCase();
    if (emailLower === 'demo.user@worklife.az' || uid.startsWith('demo_')) return;
    if (uid === 'usr_admin' || uid === 'usr_super' || uid.startsWith('subadmin_')) return;
    const hasMarketPortal =
      u.activePortal === 'market' ||
      (Array.isArray(u.ownedPortals) && u.ownedPortals.includes('market'));
    const cleanMarketName =
      (typeof u.marketName === 'string' && u.marketName.trim()) ||
      (typeof u.displayName === 'string' && u.displayName.trim()) ||
      '';
    if (!hasMarketPortal || !cleanMarketName) return;

    const hasValidCoords =
      Boolean(u.marketCoords) &&
      Number.isFinite(u.marketCoords!.lat) &&
      Number.isFinite(u.marketCoords!.lng) &&
      !(Math.abs(u.marketCoords!.lat) < 0.0001 && Math.abs(u.marketCoords!.lng) < 0.0001);
    const cats = sanitizeStringSelection(u.marketCategories);
    const catSummary = formatMarketCategoriesSummary(cats);

    const existingIdx = byOwnerIdx.get(uid);
    if (existingIdx !== undefined) {
      const prev = result[existingIdx];
      const nextCats = cats.length > 0 ? cats : prev.categories;
      const nextSpec =
        catSummary || (prev.specialtyAz && prev.specialtyAz !== 'Qeydiyyatdan keçmiş market'
          ? prev.specialtyAz
          : 'Qeydiyyatdan keçmiş market');
      result[existingIdx] = {
        ...prev,
        name: prev.name || sanitizeText(cleanMarketName, 80),
        address: prev.address || sanitizeText(u.marketAddress || u.cityAddress || 'Bakı, Azərbaycan', 140),
        coords: hasValidCoords ? u.marketCoords! : prev.coords,
        categories: nextCats,
        specialtyAz: nextSpec,
        specialtyRu: nextSpec,
        specialtyEn: nextSpec,
      };
      return;
    }

    const storeId = `mkt_reg_${uid}`;
    if (seenIds.has(storeId)) return;
    seenIds.add(storeId);
    byOwnerIdx.set(uid, result.length);

    const spec = catSummary || 'Qeydiyyatdan keçmiş market';
    result.push({
      id: storeId,
      name: sanitizeText(cleanMarketName, 80),
      specialtyAz: spec,
      specialtyRu: spec,
      specialtyEn: spec,
      coords: hasValidCoords ? u.marketCoords! : computeDeterministicMarketCoords(uid),
      address: sanitizeText(u.marketAddress || u.cityAddress || 'Bakı, Azərbaycan', 140),
      rating: 5.0,
      deliveryMinutes: 25,
      maskedProxy: `WL-MKT-${uid.slice(-4).toUpperCase()}`,
      phone: u.phone ? sanitizeText(u.phone, 32) : undefined,
      whatsapp: u.whatsappBusinessNumber || u.whatsappNumber || u.phone || undefined,
      workHours: u.marketHours ? sanitizeText(u.marketHours, 40) : '09:00 – 20:00',
      ownerUid: uid,
      isCustom: true,
      categories: cats.length > 0 ? cats : undefined,
      products: [],
    });
  };

  const dirRaw = storageGet<unknown>('worklife_user_directory_v1', []);
  if (Array.isArray(dirRaw)) {
    for (const item of dirRaw) absorbEntry(item as RawMarketSourceEntry);
  }

  const presenceRaw = storageGet<unknown>('worklife_online_presence_v1', null);
  if (presenceRaw && typeof presenceRaw === 'object' && !Array.isArray(presenceRaw)) {
    for (const [keyUid, item] of Object.entries(presenceRaw as Record<string, unknown>)) {
      absorbEntry(item as RawMarketSourceEntry, keyUid);
    }
  }

  return result;
}

export function upsertRegisteredMarketStore(params: {
  ownerUid: string;
  name: string;
  address?: string;
  coords?: Coordinates;
  phone?: string;
  whatsapp?: string;
  workHours?: string;
  specialtyAz?: string;
  categories?: string[];
}): MarketStoreItem {
  const cleanName = sanitizeText(params.name, 80);
  const existing = loadCustomMarketStores();
  const idx = existing.findIndex((s) => s.ownerUid === params.ownerUid);
  const hasValidCoords =
    Boolean(params.coords) &&
    Number.isFinite(params.coords!.lat) &&
    Number.isFinite(params.coords!.lng) &&
    !(Math.abs(params.coords!.lat) < 0.0001 && Math.abs(params.coords!.lng) < 0.0001);
  const cleanCategories =
    params.categories !== undefined ? sanitizeStringSelection(params.categories) : undefined;
  const catSummary = cleanCategories ? formatMarketCategoriesSummary(cleanCategories) : '';

  if (idx >= 0) {
    const prev = existing[idx];
    const spec =
      params.specialtyAz !== undefined
        ? sanitizeText(params.specialtyAz, 180) || catSummary || prev.specialtyAz
        : catSummary || prev.specialtyAz;
    const updated: MarketStoreItem = {
      ...prev,
      name: cleanName || prev.name,
      specialtyAz: spec,
      specialtyRu: spec,
      specialtyEn: spec,
      categories: cleanCategories !== undefined ? cleanCategories : prev.categories,
      address:
        params.address !== undefined
          ? sanitizeText(params.address, 140) || prev.address
          : prev.address,
      coords: hasValidCoords ? params.coords! : prev.coords,
      phone: params.phone !== undefined ? sanitizeText(params.phone, 32) || prev.phone : prev.phone,
      whatsapp:
        params.whatsapp !== undefined
          ? sanitizeText(params.whatsapp, 32) || prev.whatsapp
          : prev.whatsapp,
      workHours:
        params.workHours !== undefined
          ? sanitizeText(params.workHours, 40) || prev.workHours
          : prev.workHours,
      ownerUid: params.ownerUid,
      isCustom: true,
      updatedAtIso: new Date().toISOString(),
    };
    const nextList = [...existing];
    nextList[idx] = updated;
    storageSet(MARKET_CUSTOM_STORES_KEY, nextList);
    notifyStateChange();
    return updated;
  }

  return createCustomMarketStore({
    name: cleanName || 'Market',
    specialtyAz: params.specialtyAz || catSummary || 'Qeydiyyatdan keçmiş market',
    address: params.address || 'Bakı, Azərbaycan',
    coords: hasValidCoords ? params.coords! : computeDeterministicMarketCoords(params.ownerUid),
    phone: params.phone,
    whatsapp: params.whatsapp,
    workHours: params.workHours,
    ownerUid: params.ownerUid,
    categories: cleanCategories,
  });
}

export function createCustomMarketStore(params: {
  name: string;
  specialtyAz: string;
  address: string;
  coords: Coordinates;
  phone?: string;
  whatsapp?: string;
  workHours?: string;
  deliveryMinutes?: number;
  ownerUid?: string;
  categories?: string[];
}): MarketStoreItem {
  const existing = loadCustomMarketStores();
  const suffix = Math.floor(400 + Math.random() * 599);
  const spec = sanitizeText(params.specialtyAz, 180) || 'Elektrik, santexnika və tikinti materialları';
  const cleanCategories = sanitizeStringSelection(params.categories);
  const created: MarketStoreItem = {
    id: `mkt_custom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: sanitizeText(params.name, 80),
    specialtyAz: spec,
    specialtyRu: spec,
    specialtyEn: spec,
    coords: params.coords,
    address: sanitizeText(params.address, 140),
    rating: 5.0,
    deliveryMinutes: Math.max(10, Math.min(90, Math.round(params.deliveryMinutes ?? 25))),
    maskedProxy: `WL-MKT-${suffix}`,
    phone: params.phone ? sanitizeText(params.phone, 32) : undefined,
    whatsapp: params.whatsapp ? sanitizeText(params.whatsapp, 32) : undefined,
    workHours: params.workHours ? sanitizeText(params.workHours, 40) : '09:00 – 20:00',
    ownerUid: params.ownerUid,
    isCustom: true,
    categories: cleanCategories.length > 0 ? cleanCategories : undefined,
    updatedAtIso: new Date().toISOString(),
    products: [],
  };
  storageSet(MARKET_CUSTOM_STORES_KEY, [created, ...existing]);
  recordAuditEvent({
    actorUid: params.ownerUid ?? 'market_owner',
    action: 'MARKET_STORE_CREATED',
    targetId: created.id,
    summary: `Custom market store "${created.name}" created at ${created.address}`,
  });
  notifyStateChange();
  return created;
}

export function deleteCustomMarketStore(storeId: string): MarketStoreItem[] {
  const updated = loadCustomMarketStores().filter((s) => s.id !== storeId);
  storageSet(MARKET_CUSTOM_STORES_KEY, updated);
  notifyStateChange();
  return updated;
}

export interface MarketWorkerBlockRecord {
  jobId: string;
  storeId: string;
  workerId?: string;
  workerName?: string;
  blockedAtIso: string;
}

export function loadBlockedMarketWorkers(): MarketWorkerBlockRecord[] {
  const list = storageGet<unknown>(MARKET_BLOCKED_WORKERS_KEY, []);
  return Array.isArray(list) ? (list as MarketWorkerBlockRecord[]) : [];
}

export function isWorkerBlockedByMarket(
  jobId: string,
  storeId: string,
  workerId?: string,
  workerName?: string
): boolean {
  const cleanWid = (workerId ?? '').trim().toLowerCase();
  const cleanName = (workerName ?? '').trim().toLowerCase();
  return loadBlockedMarketWorkers().some((rec) => {
    if (rec.jobId !== jobId || rec.storeId !== storeId) return false;
    if (cleanWid && rec.workerId && rec.workerId.trim().toLowerCase() === cleanWid) return true;
    if (cleanName && rec.workerName && rec.workerName.trim().toLowerCase() === cleanName) return true;
    // If block record has neither specific id/name match, fall back to job+store match when no filter provided
    return !cleanWid && !cleanName;
  });
}

export function blockWorkerForMarketOnJob(params: {
  jobId: string;
  storeId: string;
  workerId?: string;
  workerName?: string;
}): MarketWorkerBlockRecord[] {
  const existing = loadBlockedMarketWorkers();
  if (isWorkerBlockedByMarket(params.jobId, params.storeId, params.workerId, params.workerName)) {
    return existing;
  }
  const updated: MarketWorkerBlockRecord[] = [
    {
      jobId: params.jobId,
      storeId: params.storeId,
      workerId: params.workerId,
      workerName: params.workerName,
      blockedAtIso: new Date().toISOString(),
    },
    ...existing,
  ];
  storageSet(MARKET_BLOCKED_WORKERS_KEY, updated);
  notifyStateChange();
  return updated;
}

function normalizeMaterialOrder(raw: unknown): MaterialOrder | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Partial<MaterialOrder>;
  if (!o.id || typeof o.id !== 'string') return null;
  return {
    ...o,
    id: o.id,
    jobId: typeof o.jobId === 'string' ? o.jobId : '',
    jobNumber: typeof o.jobNumber === 'number' && Number.isFinite(o.jobNumber) ? o.jobNumber : 0,
    storeId: typeof o.storeId === 'string' && o.storeId ? o.storeId : MARKET_STORES[0].id,
    storeName: typeof o.storeName === 'string' && o.storeName ? o.storeName : MARKET_STORES[0].name,
    workerName: typeof o.workerName === 'string' && o.workerName ? o.workerName : 'Usta',
    workerRating:
      typeof o.workerRating === 'number' && Number.isFinite(o.workerRating)
        ? o.workerRating
        : undefined,
    employerName: typeof o.employerName === 'string' && o.employerName ? o.employerName : 'İşsahibi',
    itemsSummary: typeof o.itemsSummary === 'string' ? o.itemsSummary : '',
    itemsList: Array.isArray(o.itemsList)
      ? o.itemsList
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => sanitizeText(item, 140))
      : undefined,
    vehicleType:
      o.vehicleType === 'moto' ||
      o.vehicleType === 'sedan' ||
      o.vehicleType === 'minivan' ||
      o.vehicleType === 'pickup' ||
      o.vehicleType === 'truck'
        ? o.vehicleType
        : undefined,
    totalAmount:
      typeof o.totalAmount === 'number' && Number.isFinite(o.totalAmount) ? o.totalAmount : 0,
    deliveryMethod: o.deliveryMethod === 'pickup' ? 'pickup' : 'delivery',
    deliveryMethodSelectedByWorker: Boolean(o.deliveryMethodSelectedByWorker),
    deliveryMethodUpdatedAtIso:
      typeof o.deliveryMethodUpdatedAtIso === 'string' && o.deliveryMethodUpdatedAtIso
        ? o.deliveryMethodUpdatedAtIso
        : undefined,
    status: o.status ?? 'requested',
    createdAtIso:
      typeof o.createdAtIso === 'string' && o.createdAtIso
        ? o.createdAtIso
        : new Date().toISOString(),
    messages: Array.isArray(o.messages) ? o.messages : [],
    updatedAtIso:
      typeof o.updatedAtIso === 'string' && o.updatedAtIso
        ? o.updatedAtIso
        : undefined,
  };
}

export function loadMarketOrders(): MaterialOrder[] {
  const list = storageGet<unknown>(MARKET_ORDERS_KEY, []);
  if (!Array.isArray(list)) return [];
  const normalized: MaterialOrder[] = [];
  for (const item of list) {
    const clean = normalizeMaterialOrder(item);
    if (clean) normalized.push(clean);
  }
  return normalized;
}

export function createMaterialOrder(params: {
  jobId: string;
  jobNumber: number;
  storeId: string;
  storeName: string;
  workerId?: string;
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
  const effectiveWorkerId = params.workerId ?? params.actorUid;
  // Block worker from re-contacting a market that rejected them for this job
  if (
    isWorkerBlockedByMarket(params.jobId, params.storeId, effectiveWorkerId, params.workerName)
  ) {
    return existing;
  }

  const deliveryMethod: MaterialDeliveryMethod = params.deliveryMethod ?? 'delivery';
  const paymentMethod = params.paymentMethod ?? 'cash';
  const next: MaterialOrder = {
    id: `mord_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    jobId: params.jobId,
    jobNumber: params.jobNumber,
    storeId: params.storeId,
    storeName: params.storeName,
    workerId: effectiveWorkerId,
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
    updatedAtIso: new Date().toISOString(),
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
      updatedAtIso: new Date().toISOString(),
      ...(nextStatus === 'employer_approved'
        ? { approvedAtIso: new Date().toISOString() }
        : {}),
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
  const current = loadMarketOrders();
  const target = current.find((o) => o.id === orderId);
  const orders = current.map((o) => {
    if (o.id !== orderId || o.status === 'delivered' || o.status === 'rejected') return o;
    return {
      ...o,
      status: 'rejected' as const,
      rejectionReason: cleanReason,
      updatedAtIso: new Date().toISOString(),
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
  if (actorRole === 'market' && target) {
    blockWorkerForMarketOnJob({
      jobId: target.jobId,
      storeId: target.storeId,
      workerId: target.workerId,
      workerName: target.workerName,
    });
  }
  recordAuditEvent({
    actorUid: actorRole,
    action: 'MARKET_ORDER_REJECTED',
    targetId: orderId,
    summary: `Order ${orderId} rejected by ${actorRole}`,
  });
  notifyStateChange();
  return orders;
}

export function updateMaterialOrderDetails(
  orderId: string,
  patch: {
    itemsList?: string[];
    itemsSummary?: string;
    deliveryMethod?: MaterialDeliveryMethod;
    deliveryMethodSelectedByWorker?: boolean;
    workerOrderConfirmed?: boolean;
    workerOrderConfirmedAtIso?: string;
    totalAmount?: number;
    vehicleType?: CourierVehicleType;
  }
): MaterialOrder[] {
  const nowIso = new Date().toISOString();
  const orders = loadMarketOrders().map((o) => {
    if (o.id !== orderId) return o;
    const cleanItemsList =
      patch.itemsList !== undefined
        ? patch.itemsList
            .map((item) => sanitizeText(item, 140))
            .filter((item) => item.length > 0)
        : o.itemsList;
    const nextSummary =
      patch.itemsSummary !== undefined
        ? sanitizeText(patch.itemsSummary, 220)
        : cleanItemsList && cleanItemsList.length > 0
          ? sanitizeText(cleanItemsList.join(', '), 220)
          : o.itemsSummary;
    const deliveryTouched =
      patch.deliveryMethod !== undefined || patch.deliveryMethodSelectedByWorker !== undefined;
    return {
      ...o,
      itemsList: cleanItemsList,
      itemsSummary: nextSummary,
      deliveryMethod: patch.deliveryMethod ?? o.deliveryMethod,
      deliveryMethodSelectedByWorker: deliveryTouched
        ? (patch.deliveryMethodSelectedByWorker ?? true)
        : o.deliveryMethodSelectedByWorker,
      deliveryMethodUpdatedAtIso: deliveryTouched ? nowIso : o.deliveryMethodUpdatedAtIso,
      workerOrderConfirmed: patch.workerOrderConfirmed ?? o.workerOrderConfirmed,
      workerOrderConfirmedAtIso: patch.workerOrderConfirmedAtIso ?? o.workerOrderConfirmedAtIso,
      totalAmount:
        patch.totalAmount !== undefined
          ? Math.max(1, Math.round(patch.totalAmount))
          : o.totalAmount,
      vehicleType: patch.vehicleType ?? o.vehicleType,
      updatedAtIso: nowIso,
    };
  });
  storageSet(MARKET_ORDERS_KEY, orders);
  notifyStateChange();
  return orders;
}

export function dispatchMaterialOrderToCourier(
  orderId: string,
  courierName = 'Kuryer',
  qrCode?: string,
  vehicleType?: CourierVehicleType
): { ok: boolean; orders: MaterialOrder[]; error?: string } {
  const courierProfile = resolveCourierProfileByName(courierName);
  const allCallouts = loadCourierCallouts();
  const nowIso = new Date().toISOString();
  const cleanQr = qrCode ? sanitizeText(qrCode, 40) : courierProfile.qrCode;
  let found = false;

  const orders = loadMarketOrders().map((o) => {
    if (o.id !== orderId) return o;
    found = true;
    const allStores = loadAllMarketStores();
    const store = allStores.find((s) => s.id === o.storeId) ?? MARKET_STORES[0];
    const matchedCallout =
      allCallouts.find(
        (c) =>
          c.storeId === o.storeId &&
          (c.linkedOrderId === o.id || c.courierName === courierProfile.courierName)
      ) ?? allCallouts.find((c) => c.storeId === o.storeId);
    const resolvedVehicleType: CourierVehicleType =
      vehicleType ?? matchedCallout?.vehicleType ?? o.vehicleType ?? 'sedan';
    return {
      ...o,
      status: 'dispatched' as const,
      vehicleType: resolvedVehicleType,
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
      updatedAtIso: nowIso,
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
  const dispatchedOrder = orders.find((o) => o.id === orderId);
  if (dispatchedOrder) {
    issueCourierHandoverWaybill({
      refId: orderId,
      jobId: dispatchedOrder.jobId,
      jobNumber: dispatchedOrder.jobNumber,
      orderId: dispatchedOrder.id,
      storeName: dispatchedOrder.storeName,
      courierName: dispatchedOrder.courierName || courierProfile.courierName,
      workerName: dispatchedOrder.workerName,
      itemsSummary: dispatchedOrder.itemsSummary,
    });
  }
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
      updatedAtIso: new Date().toISOString(),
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
    const allStores = loadAllMarketStores();
    const store = allStores.find((s) => s.id === o.storeId) ?? MARKET_STORES[0];
    const dest = o.jobCoords ?? store.coords;
    const midCoords: Coordinates = {
      lat: Number((store.coords.lat + (dest.lat - store.coords.lat) * 0.35).toFixed(5)),
      lng: Number((store.coords.lng + (dest.lng - store.coords.lng) * 0.35).toFixed(5)),
    };
    return {
      ...o,
      courierPickedUpAtIso: nowIso,
      courierCoords: midCoords,
      updatedAtIso: nowIso,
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
  markCourierDeliveryCompleted(nowIso);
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
    const allStores = loadAllMarketStores();
    const store = allStores.find((s) => s.id === o.storeId) ?? MARKET_STORES[0];
    const dest = o.jobCoords ?? store.coords;
    return {
      ...o,
      courierCoords: {
        lat: Number((store.coords.lat + (dest.lat - store.coords.lat) * clamped).toFixed(5)),
        lng: Number((store.coords.lng + (dest.lng - store.coords.lng) * clamped).toFixed(5)),
      },
      updatedAtIso: new Date().toISOString(),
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
      updatedAtIso: nowIso,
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
  markCourierDeliveryCompleted(nowIso);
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
      updatedAtIso: nowIso,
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
  const receivedOrder = orders.find((o) => o.id === orderId);
  if (receivedOrder) {
    issueWorkerMaterialWaybill({
      orderId: receivedOrder.id,
      jobId: receivedOrder.jobId,
      jobNumber: receivedOrder.jobNumber,
      storeName: receivedOrder.storeName,
      courierName: receivedOrder.courierName,
      workerName: receivedOrder.workerName,
      workerId: receivedOrder.workerId || workerUid,
      itemsSummary: receivedOrder.itemsSummary,
    });
  }
  recordAuditEvent({
    actorUid: workerUid,
    action: 'MATERIAL_RECEIVED',
    targetId: orderId,
    summary: `Worker confirmed material receipt for order ${orderId}`,
  });
  notifyStateChange();
  return orders;
}

const DEFAULT_PROMOS: MarketPromotion[] = [];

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
  photoDataUrl?: string;
  coords: Coordinates;
  address: string;
}): MarketPromotion[] {
  const existing = loadMarketPromotions();
  const safePhoto =
    params.photoDataUrl && isSafeImageUrl(params.photoDataUrl) ? params.photoDataUrl : undefined;
  const next: MarketPromotion = {
    id: `promo_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    storeId: params.storeId,
    storeName: sanitizeText(params.storeName, 80),
    title: sanitizeText(params.title, 90),
    badgeText: sanitizeText(params.badgeText, 30) || 'Kampaniya',
    description: sanitizeText(params.description, 800),
    photoDataUrl: safePhoto,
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
  photoDataUrl?: string;
  inStock?: boolean;
  stockQty?: number;
}): CustomMarketProduct[] {
  const existing = loadCustomMarketProducts();
  const next: CustomMarketProduct = {
    id: `cprod_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    storeId: params.storeId,
    nameAz: sanitizeText(params.nameAz, 80),
    price: Math.max(1, Math.round(params.price)),
    category: params.category,
    photoDataUrl: params.photoDataUrl,
    inStock: params.inStock ?? true,
    stockQty:
      typeof params.stockQty === 'number' && Number.isFinite(params.stockQty)
        ? Math.max(0, Math.round(params.stockQty))
        : undefined,
  };
  const updated = [next, ...existing];
  storageSet(MARKET_CUSTOM_PRODUCTS_KEY, updated);
  notifyStateChange();
  return updated;
}

export function updateCustomMarketProduct(
  productId: string,
  patch: Partial<
    Pick<CustomMarketProduct, 'nameAz' | 'price' | 'category' | 'photoDataUrl' | 'inStock' | 'stockQty'>
  >
): CustomMarketProduct[] {
  const updated = loadCustomMarketProducts().map((p) => {
    if (p.id !== productId) return p;
    return {
      ...p,
      nameAz: patch.nameAz !== undefined ? sanitizeText(patch.nameAz, 80) || p.nameAz : p.nameAz,
      price: patch.price !== undefined ? Math.max(1, Math.round(patch.price)) : p.price,
      category: patch.category ?? p.category,
      photoDataUrl: patch.photoDataUrl !== undefined ? patch.photoDataUrl : p.photoDataUrl,
      inStock: patch.inStock !== undefined ? patch.inStock : p.inStock,
      stockQty:
        patch.stockQty !== undefined && Number.isFinite(patch.stockQty)
          ? Math.max(0, Math.round(patch.stockQty))
          : p.stockQty,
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
