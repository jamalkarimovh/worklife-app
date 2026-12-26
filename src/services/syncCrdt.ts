interface OrderMessageLike {
  sender?: string;
  text?: string;
  time?: string;
  [key: string]: unknown;
}

interface MaterialOrderLike {
  id?: string;
  status?: string;
  workerId?: string;
  itemsList?: string[];
  itemsSummary?: string;
  deliveryMethod?: string;
  deliveryMethodSelectedByWorker?: boolean;
  deliveryMethodUpdatedAtIso?: string;
  workerOrderConfirmed?: boolean;
  workerOrderConfirmedAtIso?: string;
  totalAmount?: number;
  vehicleType?: string;
  approvedAtIso?: string;
  qrScannedAtIso?: string;
  courierPickedUpAtIso?: string;
  courierDeliveredAtIso?: string;
  workerReceivedAtIso?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
  messages?: OrderMessageLike[];
  [key: string]: unknown;
}

interface CourierCalloutLike {
  id?: string;
  status?: string;
  handoverStage?: string;
  linkedOrderId?: string;
  linkedJobNumber?: number;
  linkedWorkerName?: string;
  deliveryAddress?: string;
  deliveryCoords?: unknown;
  vehicleType?: string;
  courierQrCode?: string;
  acceptedAtIso?: string;
  departedAtIso?: string;
  arrivedAtIso?: string;
  handedOverAtIso?: string;
  createdAtIso?: string;
  [key: string]: unknown;
}

const ORDER_STATUS_RANK: Record<string, number> = {
  requested: 1,
  employer_approved: 2,
  dispatched: 3,
  courier_delivered: 4,
  delivered: 5,
};

const CALLOUT_STATUS_RANK: Record<string, number> = {
  calling: 1,
  accepted_viewing: 2,
  en_route: 3,
  arrived: 4,
};

const HANDOVER_STAGE_RANK: Record<string, number> = {
  none: 0,
  ready_for_qr: 1,
  handed_over: 2,
};

function parseIsoMs(iso?: string): number {
  if (typeof iso !== 'string' || !iso) return 0;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

function orderRecencyMs(o: MaterialOrderLike): number {
  return Math.max(
    parseIsoMs(o.updatedAtIso),
    parseIsoMs(o.workerReceivedAtIso),
    parseIsoMs(o.courierDeliveredAtIso),
    parseIsoMs(o.courierPickedUpAtIso),
    parseIsoMs(o.qrScannedAtIso),
    parseIsoMs(o.deliveryMethodUpdatedAtIso),
    parseIsoMs(o.approvedAtIso),
    parseIsoMs(o.createdAtIso)
  );
}

function calloutRecencyMs(c: CourierCalloutLike): number {
  return Math.max(
    parseIsoMs(c.handedOverAtIso),
    parseIsoMs(c.arrivedAtIso),
    parseIsoMs(c.departedAtIso),
    parseIsoMs(c.acceptedAtIso),
    parseIsoMs(c.createdAtIso)
  );
}

function mergeOrderMessages(
  a?: OrderMessageLike[],
  b?: OrderMessageLike[]
): OrderMessageLike[] {
  const seen = new Set<string>();
  const out: OrderMessageLike[] = [];
  for (const list of [Array.isArray(a) ? a : [], Array.isArray(b) ? b : []]) {
    for (const msg of list) {
      if (!msg || typeof msg !== 'object') continue;
      const key = `${String(msg.sender ?? '')}|${String(msg.text ?? '')}|${String(msg.time ?? '')}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(msg);
    }
  }
  return out;
}

function pickWinningOrderStatus(a?: string, b?: string): string {
  if (a === 'delivered' || b === 'delivered') return 'delivered';
  if (a === 'rejected' || b === 'rejected') {
    const other = a === 'rejected' ? b : a;
    if (other === 'dispatched' || other === 'courier_delivered') return other;
    return 'rejected';
  }
  const rankA = ORDER_STATUS_RANK[a ?? ''] ?? 0;
  const rankB = ORDER_STATUS_RANK[b ?? ''] ?? 0;
  if (rankA >= rankB) return a ?? b ?? 'requested';
  return b ?? a ?? 'requested';
}

function mergeSingleMaterialOrder(
  prev: MaterialOrderLike,
  incoming: MaterialOrderLike
): MaterialOrderLike {
  const prevRec = orderRecencyMs(prev);
  const incRec = orderRecencyMs(incoming);
  const newer = incRec >= prevRec ? incoming : prev;
  const older = newer === incoming ? prev : incoming;
  const winningStatus = pickWinningOrderStatus(prev.status, incoming.status);

  const prevItemsLen = Array.isArray(prev.itemsList) ? prev.itemsList.length : 0;
  const incItemsLen = Array.isArray(incoming.itemsList) ? incoming.itemsList.length : 0;
  const chosenItemsList =
    Array.isArray(newer.itemsList) && newer.itemsList.length > 0
      ? newer.itemsList
      : incItemsLen >= prevItemsLen
        ? incoming.itemsList
        : prev.itemsList;

  const isPlaceholderSummary = (s?: string) =>
    !s || s.includes('ilkin əlaqə') || s.includes('siyahısı hazırlanır');
  const chosenSummary = !isPlaceholderSummary(newer.itemsSummary)
    ? newer.itemsSummary
    : !isPlaceholderSummary(older.itemsSummary)
      ? older.itemsSummary
      : newer.itemsSummary ?? older.itemsSummary;

  const prevDelivMs = parseIsoMs(prev.deliveryMethodUpdatedAtIso);
  const incDelivMs = parseIsoMs(incoming.deliveryMethodUpdatedAtIso);
  const deliveryWinner =
    incDelivMs > prevDelivMs
      ? incoming
      : prevDelivMs > incDelivMs
        ? prev
        : newer;

  return {
    ...older,
    ...newer,
    status: winningStatus,
    workerId: newer.workerId || older.workerId,
    deliveryMethod: deliveryWinner.deliveryMethod ?? newer.deliveryMethod ?? older.deliveryMethod,
    deliveryMethodSelectedByWorker: Boolean(
      prev.deliveryMethodSelectedByWorker || incoming.deliveryMethodSelectedByWorker
    ),
    deliveryMethodUpdatedAtIso:
      Math.max(prevDelivMs, incDelivMs) > 0
        ? new Date(Math.max(prevDelivMs, incDelivMs)).toISOString()
        : newer.deliveryMethodUpdatedAtIso || older.deliveryMethodUpdatedAtIso,
    workerOrderConfirmed: Boolean(prev.workerOrderConfirmed || incoming.workerOrderConfirmed),
    workerOrderConfirmedAtIso:
      newer.workerOrderConfirmedAtIso || older.workerOrderConfirmedAtIso,
    approvedAtIso: newer.approvedAtIso || older.approvedAtIso,
    qrScannedAtIso: newer.qrScannedAtIso || older.qrScannedAtIso,
    courierPickedUpAtIso: newer.courierPickedUpAtIso || older.courierPickedUpAtIso,
    courierDeliveredAtIso: newer.courierDeliveredAtIso || older.courierDeliveredAtIso,
    workerReceivedAtIso: newer.workerReceivedAtIso || older.workerReceivedAtIso,
    vehicleType: newer.vehicleType || older.vehicleType,
    itemsList: chosenItemsList,
    itemsSummary: chosenSummary,
    messages: mergeOrderMessages(prev.messages, incoming.messages),
    updatedAtIso:
      Math.max(prevRec, incRec) > 0
        ? new Date(Math.max(prevRec, incRec)).toISOString()
        : newer.updatedAtIso || older.updatedAtIso,
  };
}

export function mergeMarketOrdersJson(
  existingValue: string | null | undefined,
  incomingValue: string
): string {
  try {
    const existingArr = existingValue ? (JSON.parse(existingValue) as unknown) : [];
    const incomingArr = JSON.parse(incomingValue) as unknown;
    if (!Array.isArray(incomingArr)) return incomingValue;

    const byId = new Map<string, MaterialOrderLike>();
    const absorb = (arr: unknown) => {
      if (!Array.isArray(arr)) return;
      for (const raw of arr) {
        if (!raw || typeof raw !== 'object') continue;
        const item = raw as MaterialOrderLike;
        const id = typeof item.id === 'string' ? item.id.trim() : '';
        if (!id) continue;
        const prev = byId.get(id);
        byId.set(id, prev ? mergeSingleMaterialOrder(prev, item) : item);
      }
    };

    absorb(existingArr);
    absorb(incomingArr);

    return JSON.stringify(
      Array.from(byId.values())
        .sort((a, b) => orderRecencyMs(b) - orderRecencyMs(a))
        .slice(0, 500)
    );
  } catch {
    return incomingValue;
  }
}

export function mergeCourierCalloutsJson(
  existingValue: string | null | undefined,
  incomingValue: string,
  deletedCalloutIds?: Set<string>
): string {
  try {
    const existingArr = existingValue ? (JSON.parse(existingValue) as unknown) : [];
    const incomingArr = JSON.parse(incomingValue) as unknown;
    if (!Array.isArray(incomingArr)) return incomingValue;

    const byId = new Map<string, CourierCalloutLike>();
    const absorb = (arr: unknown) => {
      if (!Array.isArray(arr)) return;
      for (const raw of arr) {
        if (!raw || typeof raw !== 'object') continue;
        const item = raw as CourierCalloutLike;
        const id = typeof item.id === 'string' ? item.id.trim() : '';
        if (!id || deletedCalloutIds?.has(id)) continue;
        const prev = byId.get(id);
        if (!prev) {
          byId.set(id, item);
          continue;
        }
        const prevRank = CALLOUT_STATUS_RANK[prev.status ?? ''] ?? 0;
        const incRank = CALLOUT_STATUS_RANK[item.status ?? ''] ?? 0;
        const prevHandover = HANDOVER_STAGE_RANK[prev.handoverStage ?? 'none'] ?? 0;
        const incHandover = HANDOVER_STAGE_RANK[item.handoverStage ?? 'none'] ?? 0;
        const newer =
          incRank > prevRank || (incRank === prevRank && calloutRecencyMs(item) >= calloutRecencyMs(prev))
            ? item
            : prev;
        const older = newer === item ? prev : item;

        byId.set(id, {
          ...older,
          ...newer,
          status: incRank >= prevRank ? item.status : prev.status,
          handoverStage: incHandover >= prevHandover ? item.handoverStage : prev.handoverStage,
          linkedOrderId: newer.linkedOrderId || older.linkedOrderId,
          linkedJobNumber: newer.linkedJobNumber ?? older.linkedJobNumber,
          linkedWorkerName: newer.linkedWorkerName || older.linkedWorkerName,
          deliveryAddress: newer.deliveryAddress || older.deliveryAddress,
          deliveryCoords: newer.deliveryCoords ?? older.deliveryCoords,
          vehicleType: newer.vehicleType || older.vehicleType,
          courierQrCode: newer.courierQrCode || older.courierQrCode,
          acceptedAtIso: newer.acceptedAtIso || older.acceptedAtIso,
          departedAtIso: newer.departedAtIso || older.departedAtIso,
          arrivedAtIso: newer.arrivedAtIso || older.arrivedAtIso,
          handedOverAtIso: newer.handedOverAtIso || older.handedOverAtIso,
        });
      }
    };

    absorb(existingArr);
    absorb(incomingArr);

    return JSON.stringify(
      Array.from(byId.values())
        .sort((a, b) => calloutRecencyMs(b) - calloutRecencyMs(a))
        .slice(0, 200)
    );
  } catch {
    return incomingValue;
  }
}

interface MarketStoreLike {
  id?: string;
  ownerUid?: string;
  name?: string;
  address?: string;
  phone?: string;
  whatsapp?: string;
  workHours?: string;
  coords?: { lat?: number; lng?: number };
  updatedAtIso?: string;
  [key: string]: unknown;
}

function isValidStoreCoords(coords?: { lat?: number; lng?: number }): boolean {
  return (
    Boolean(coords) &&
    typeof coords!.lat === 'number' &&
    Number.isFinite(coords!.lat) &&
    typeof coords!.lng === 'number' &&
    Number.isFinite(coords!.lng) &&
    !(Math.abs(coords!.lat) < 0.0001 && Math.abs(coords!.lng) < 0.0001)
  );
}

/**
 * Union-merges registered custom market stores by ownerUid / id so an empty device
 * can never overwrite or drop markets registered on another device.
 */
export function mergeMarketCustomStoresJson(
  existingValue: string | null | undefined,
  incomingValue: string
): string {
  try {
    const existingArr = existingValue ? (JSON.parse(existingValue) as unknown) : [];
    const incomingArr = JSON.parse(incomingValue) as unknown;
    if (!Array.isArray(incomingArr)) return incomingValue;

    const byKey = new Map<string, MarketStoreLike>();
    const absorb = (arr: unknown) => {
      if (!Array.isArray(arr)) return;
      for (const raw of arr) {
        if (!raw || typeof raw !== 'object') continue;
        const item = raw as MarketStoreLike;
        const id = typeof item.id === 'string' ? item.id.trim() : '';
        if (!id) continue;
        const owner = typeof item.ownerUid === 'string' ? item.ownerUid.trim() : '';
        const mergeKey = owner ? `owner:${owner}` : `id:${id}`;
        const prev = byKey.get(mergeKey);
        if (!prev) {
          byKey.set(mergeKey, item);
          continue;
        }
        const prevMs = parseIsoMs(prev.updatedAtIso);
        const incMs = parseIsoMs(item.updatedAtIso);
        const newer = incMs >= prevMs ? item : prev;
        const older = newer === item ? prev : item;
        const chosenCoords = isValidStoreCoords(newer.coords)
          ? newer.coords
          : isValidStoreCoords(older.coords)
            ? older.coords
            : newer.coords ?? older.coords;
        byKey.set(mergeKey, {
          ...older,
          ...newer,
          id: older.id || newer.id,
          name: newer.name && newer.name.trim() ? newer.name : older.name,
          address: newer.address && newer.address.trim() ? newer.address : older.address,
          phone: newer.phone || older.phone,
          whatsapp: newer.whatsapp || older.whatsapp,
          workHours: newer.workHours || older.workHours,
          coords: chosenCoords,
          updatedAtIso:
            Math.max(prevMs, incMs) > 0
              ? new Date(Math.max(prevMs, incMs)).toISOString()
              : newer.updatedAtIso || older.updatedAtIso,
        });
      }
    };

    absorb(existingArr);
    absorb(incomingArr);

    return JSON.stringify(
      Array.from(byKey.values())
        .sort((a, b) => parseIsoMs(b.updatedAtIso) - parseIsoMs(a.updatedAtIso))
        .slice(0, 500)
    );
  } catch {
    return incomingValue;
  }
}
