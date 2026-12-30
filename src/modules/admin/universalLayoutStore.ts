import { recordAuditEvent } from '../../core/auditLedger.ts';
import { storageGet, storageSet } from '../../core/storage.ts';

export const UNIVERSAL_UI_LAYOUT_KEY = 'worklife_universal_ui_layout_v1';
export const UNIVERSAL_MANAGEMENT_GLOBAL_KEY = 'worklife_universal_ui_layout_management_global_v1';
export const FLOATING_DESIGN_POS_KEY = 'worklife_floating_design_pos_v1';
export const DPAD_POS_KEY = 'worklife_dpad_pos_v1';

export const getUniversalAccountLayoutKey = (accountUid: string): string =>
  `worklife_universal_ui_layout_user_v1_${accountUid || 'default'}`;

export type UniversalSize = 'sm' | 'md' | 'lg';

export interface UniversalItemOffset {
  x: number;
  y: number;
}

export interface UniversalActionSpec {
  kind:
    | 'admin_tab'
    | 'user_tab'
    | 'user_portal'
    | 'user_menu_sub'
    | 'user_account_sub'
    | 'toggle_admin_user'
    | 'click_selector';
  value: string;
}

export interface UniversalPastedItem {
  id: string;
  sourceZoneId: string;
  sourceItemKey: string;
  sourceTestId?: string;
  label: string;
  targetContextKey: string;
  offsetX: number;
  offsetY: number;
  size: UniversalSize;
  actionSpec: UniversalActionSpec;
}

export type UniversalShapePreset =
  | 'default'
  | 'sharp'
  | 'soft'
  | 'card'
  | 'pill'
  | 'circle'
  | 'glass';

export type UniversalBorderStyle = 'solid' | 'dashed' | 'dotted';
export type UniversalShadowPreset = 'none' | 'soft' | 'gold_glow' | 'emerald_glow' | 'glass_blur';
export type UniversalTextAlign = 'left' | 'center' | 'right';
export type UniversalDepth3dPreset = 'none' | 'titan_3d' | 'crystal_bevel' | 'deep_press';
export type UniversalHoverAnim = 'none' | 'lift' | 'pulse' | 'shimmer' | 'press';
export type UniversalBadgeTone = 'rose' | 'emerald' | 'amber' | 'sky';
export type UniversalIconPosition = 'left' | 'right' | 'top' | 'only';

export interface UniversalItemStyle {
  widthPx?: number;
  heightPx?: number;
  scalePct?: number;
  bgColor?: string;
  gradientEnabled?: boolean;
  bgColor2?: string;
  gradientAngleDeg?: number;
  textColor?: string;
  borderWidthPx?: number;
  borderColor?: string;
  borderStyle?: UniversalBorderStyle;
  shapePreset?: UniversalShapePreset;
  borderRadiusPx?: number;
  fontSizePx?: number;
  fontWeight?: 400 | 500 | 600 | 700 | 800 | 900;
  textAlign?: UniversalTextAlign;
  opacityPct?: number;
  paddingPx?: number;
  shadowPreset?: UniversalShadowPreset;
  rawBoxShadow?: string;
  customLabel?: string;
  depth3dPreset?: UniversalDepth3dPreset;
  hoverAnim?: UniversalHoverAnim;
  glassBlurPx?: number;
  badgeText?: string;
  badgeTone?: UniversalBadgeTone;
  badgePulse?: boolean;
  iconPosition?: UniversalIconPosition;
}

export interface UniversalZoneOverride {
  order: string[];
  hidden: string[];
  sizes: Record<string, UniversalSize>;
  offsets?: Record<string, UniversalItemOffset>;
  opacities?: Record<string, number>;
  styles?: Record<string, UniversalItemStyle>;
}

export interface UniversalUiLayoutMap {
  version: 1;
  zones: Record<string, UniversalZoneOverride>;
  pastedItems?: Record<string, UniversalPastedItem[]>;
  updatedAtIso: string;
  updatedBy?: string;
}

export interface FloatingDesignPos {
  x: number;
  y: number;
  collapsed: boolean;
}

export interface FloatingDpadPos {
  x: number;
  y: number;
}

const listeners = new Set<() => void>();

export function subscribeUniversalLayout(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notifyUniversalListeners(): void {
  for (const cb of listeners) {
    try {
      cb();
    } catch {
      // Ignore subscriber error
    }
  }
}

export function getDefaultUniversalUiLayout(): UniversalUiLayoutMap {
  return {
    version: 1,
    zones: {},
    pastedItems: {},
    updatedAtIso: new Date().toISOString(),
  };
}

function dedupeStrings(arr: unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of arr) {
    if (typeof v === 'string' && v.trim() && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

function clampUniversalOffset(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(-4000, Math.min(4000, Math.round(val)));
}

export interface QuickAddButtonPreset {
  id: string;
  label: string;
  actionSpec: UniversalActionSpec;
}

export const UNIVERSAL_QUICK_ADD_PRESETS: QuickAddButtonPreset[] = [
  { id: 'home', label: 'Əsas Səhifə', actionSpec: { kind: 'user_tab', value: 'home' } },
  { id: 'map', label: 'Xəritə', actionSpec: { kind: 'user_tab', value: 'map' } },
  { id: 'notifications', label: 'Bildirişlər', actionSpec: { kind: 'user_tab', value: 'notifications' } },
  { id: 'messages', label: 'Mesajlar', actionSpec: { kind: 'user_tab', value: 'messages' } },
  { id: 'menu', label: 'Menyu', actionSpec: { kind: 'user_tab', value: 'menu' } },
  { id: 'profile', label: 'Profil', actionSpec: { kind: 'user_tab', value: 'profile' } },
  { id: 'adm_users', label: 'Üzvlər Paneli', actionSpec: { kind: 'admin_tab', value: 'users' } },
  { id: 'adm_finance', label: 'Maliyyə Paneli', actionSpec: { kind: 'admin_tab', value: 'finance' } },
  { id: 'adm_jobs', label: 'Elanlar Paneli', actionSpec: { kind: 'admin_tab', value: 'jobs' } },
  { id: 'adm_roles', label: 'Yetkiləndir', actionSpec: { kind: 'admin_tab', value: 'roles' } },
  { id: 'adm_themes', label: 'Temalar', actionSpec: { kind: 'admin_tab', value: 'themes' } },
];

export function normalizeUniversalUiLayout(
  raw: Partial<UniversalUiLayoutMap> | null | undefined
): UniversalUiLayoutMap {
  const def = getDefaultUniversalUiLayout();
  if (!raw || typeof raw !== 'object') {
    return def;
  }
  const cleanZones: Record<string, UniversalZoneOverride> = {};
  if (raw.zones && typeof raw.zones === 'object') {
    for (const [zoneId, z] of Object.entries(raw.zones)) {
      if (!zoneId || !z || typeof z !== 'object') continue;
      const order = Array.isArray(z.order) ? dedupeStrings(z.order) : [];
      const hidden = Array.isArray(z.hidden) ? dedupeStrings(z.hidden) : [];
      const sizes: Record<string, UniversalSize> = {};
      if (z.sizes && typeof z.sizes === 'object') {
        for (const [k, s] of Object.entries(z.sizes)) {
          if (s === 'sm' || s === 'md' || s === 'lg') {
            sizes[k] = s;
          }
        }
      }
      const offsets: Record<string, UniversalItemOffset> = {};
      if (z.offsets && typeof z.offsets === 'object') {
        for (const [k, off] of Object.entries(z.offsets)) {
          if (
            off &&
            typeof off === 'object' &&
            typeof off.x === 'number' &&
            typeof off.y === 'number' &&
            (off.x !== 0 || off.y !== 0)
          ) {
            offsets[k] = {
              x: clampUniversalOffset(off.x),
              y: clampUniversalOffset(off.y),
            };
          }
        }
      }
      const opacities: Record<string, number> = {};
      if (z.opacities && typeof z.opacities === 'object') {
        for (const [k, op] of Object.entries(z.opacities)) {
          if (typeof op === 'number' && Number.isFinite(op) && op < 1) {
            opacities[k] = Math.max(0.3, Math.min(1, Number(op.toFixed(2))));
          }
        }
      }
      const styles: Record<string, UniversalItemStyle> = {};
      if (z.styles && typeof z.styles === 'object') {
        for (const [k, st] of Object.entries(z.styles)) {
          const clean = sanitizeUniversalItemStyle(st);
          if (clean && Object.keys(clean).length > 0) {
            styles[k] = clean;
          }
        }
      }
      if (
        order.length > 0 ||
        hidden.length > 0 ||
        Object.keys(sizes).length > 0 ||
        Object.keys(offsets).length > 0 ||
        Object.keys(opacities).length > 0 ||
        Object.keys(styles).length > 0
      ) {
        cleanZones[zoneId] = { order, hidden, sizes, offsets, opacities, styles };
      }
    }
  }

  const cleanPasted: Record<string, UniversalPastedItem[]> = {};
  if (raw.pastedItems && typeof raw.pastedItems === 'object') {
    for (const [ctxKey, items] of Object.entries(raw.pastedItems)) {
      if (!ctxKey || !Array.isArray(items) || items.length === 0) continue;
      const valid = items
        .filter((it) => it && typeof it.id === 'string' && typeof it.label === 'string' && it.actionSpec)
        .map((it) => ({
          ...it,
          offsetX: clampUniversalOffset(it.offsetX),
          offsetY: clampUniversalOffset(it.offsetY),
          size: (it.size === 'sm' || it.size === 'lg' ? it.size : 'md') as UniversalSize,
        }));
      if (valid.length > 0) {
        cleanPasted[ctxKey] = valid;
      }
    }
  }

  return {
    version: 1,
    zones: cleanZones,
    pastedItems: cleanPasted,
    updatedAtIso:
      typeof raw.updatedAtIso === 'string' && raw.updatedAtIso
        ? raw.updatedAtIso
        : def.updatedAtIso,
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
  };
}

export function loadUniversalUiLayout(accountUid?: string): UniversalUiLayoutMap {
  const baseRaw = storageGet<Partial<UniversalUiLayoutMap> | null>(
    UNIVERSAL_UI_LAYOUT_KEY,
    null
  );
  const mgmtRaw = storageGet<Partial<UniversalUiLayoutMap> | null>(
    UNIVERSAL_MANAGEMENT_GLOBAL_KEY,
    null
  );
  const base = normalizeUniversalUiLayout(baseRaw);
  const mgmt = mgmtRaw ? normalizeUniversalUiLayout(mgmtRaw) : null;

  if (!accountUid) {
    if (mgmt && mgmt.updatedAtIso > base.updatedAtIso) return mgmt;
    return base;
  }

  const acctRaw = storageGet<Partial<UniversalUiLayoutMap> | null>(
    getUniversalAccountLayoutKey(accountUid),
    null
  );
  const acct = acctRaw ? normalizeUniversalUiLayout(acctRaw) : null;

  const candidates = [base, ...(mgmt ? [mgmt] : []), ...(acct ? [acct] : [])];
  candidates.sort((a, b) => (a.updatedAtIso > b.updatedAtIso ? -1 : a.updatedAtIso < b.updatedAtIso ? 1 : 0));
  return candidates[0];
}

export function saveUniversalUiLayout(
  map: UniversalUiLayoutMap,
  actorUid?: string
): UniversalUiLayoutMap {
  const normalized = normalizeUniversalUiLayout({
    ...map,
    updatedAtIso: new Date().toISOString(),
    updatedBy: actorUid ?? map.updatedBy,
  });
  storageSet(UNIVERSAL_UI_LAYOUT_KEY, normalized);
  if (actorUid) {
    storageSet(getUniversalAccountLayoutKey(actorUid), normalized);
    recordAuditEvent({
      action: 'ADMIN_ACTION',
      actorUid,
      targetId: UNIVERSAL_UI_LAYOUT_KEY,
      summary: 'Qlobal Dizayn düzülüşü cari hesab üçün təsdiqləndi və tətbiq edildi',
    });
  }
  notifyUniversalListeners();
  return normalized;
}

export function publishUniversalLayoutForManagement(
  map: UniversalUiLayoutMap,
  actorUid: string
): UniversalUiLayoutMap {
  const normalized = normalizeUniversalUiLayout({
    ...map,
    updatedAtIso: new Date().toISOString(),
    updatedBy: actorUid,
  });
  storageSet(UNIVERSAL_UI_LAYOUT_KEY, normalized);
  storageSet(UNIVERSAL_MANAGEMENT_GLOBAL_KEY, normalized);
  storageSet(getUniversalAccountLayoutKey(actorUid), normalized);
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    actorUid,
    targetId: UNIVERSAL_MANAGEMENT_GLOBAL_KEY,
    summary: 'Dizayn Pultu dəyişiklikləri bütün idarə heyəti üçün tətbiq edildi',
  });
  notifyUniversalListeners();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('worklife:management-layout-broadcast', { detail: normalized })
    );
  }
  return normalized;
}

export function resetUniversalUiLayout(actorUid?: string): UniversalUiLayoutMap {
  const def = getDefaultUniversalUiLayout();
  return saveUniversalUiLayout(def, actorUid);
}

export function loadFloatingDesignPos(): FloatingDesignPos {
  const def: FloatingDesignPos = { x: -1, y: -1, collapsed: false };
  const raw = storageGet<Partial<FloatingDesignPos> | null>(FLOATING_DESIGN_POS_KEY, null);
  if (!raw || typeof raw !== 'object') return def;
  return {
    x: typeof raw.x === 'number' ? raw.x : -1,
    y: typeof raw.y === 'number' ? raw.y : -1,
    collapsed: Boolean(raw.collapsed),
  };
}

export function saveFloatingDesignPos(pos: FloatingDesignPos): FloatingDesignPos {
  storageSet(FLOATING_DESIGN_POS_KEY, pos);
  return pos;
}

export function loadDpadPos(): FloatingDpadPos {
  const def: FloatingDpadPos = { x: -1, y: -1 };
  const raw = storageGet<Partial<FloatingDpadPos> | null>(DPAD_POS_KEY, null);
  if (!raw || typeof raw !== 'object') return def;
  return {
    x: typeof raw.x === 'number' ? raw.x : -1,
    y: typeof raw.y === 'number' ? raw.y : -1,
  };
}

export function saveDpadPos(pos: FloatingDpadPos): FloatingDpadPos {
  storageSet(DPAD_POS_KEY, pos);
  return pos;
}

// ---------- PURE ZONE MUTATION ENGINE ----------

function ensureZone(
  map: UniversalUiLayoutMap,
  zoneId: string,
  currentKeys: string[] = []
): UniversalZoneOverride {
  const existing = map.zones[zoneId];
  const baseOrder = existing?.order ?? [];
  const mergedOrder = dedupeStrings([...baseOrder, ...currentKeys]);
  return {
    order: mergedOrder,
    hidden: [...(existing?.hidden ?? [])],
    sizes: { ...(existing?.sizes ?? {}) },
    offsets: { ...(existing?.offsets ?? {}) },
    opacities: { ...(existing?.opacities ?? {}) },
  };
}

export function reorderUniversalZoneItem(
  map: UniversalUiLayoutMap,
  zoneId: string,
  currentKeys: string[],
  fromKey: string,
  toKey: string
): UniversalUiLayoutMap {
  if (!fromKey || !toKey || fromKey === toKey) return map;
  const zone = ensureZone(map, zoneId, currentKeys);
  const fromIdx = zone.order.indexOf(fromKey);
  const toIdx = zone.order.indexOf(toKey);
  if (fromIdx === -1 || toIdx === -1) return map;
  const nextOrder = [...zone.order];
  const [moved] = nextOrder.splice(fromIdx, 1);
  nextOrder.splice(toIdx, 0, moved);
  return {
    ...map,
    zones: {
      ...map.zones,
      [zoneId]: {
        ...zone,
        order: nextOrder,
      },
    },
  };
}

export function stepUniversalZoneItem(
  map: UniversalUiLayoutMap,
  zoneId: string,
  currentKeys: string[],
  itemKey: string,
  direction: -1 | 1
): UniversalUiLayoutMap {
  const zone = ensureZone(map, zoneId, currentKeys);
  const idx = zone.order.indexOf(itemKey);
  if (idx === -1) return map;
  const targetIdx = idx + direction;
  if (targetIdx < 0 || targetIdx >= zone.order.length) return map;
  return reorderUniversalZoneItem(
    map,
    zoneId,
    zone.order,
    itemKey,
    zone.order[targetIdx]
  );
}

export function toggleUniversalHiddenItem(
  map: UniversalUiLayoutMap,
  zoneId: string,
  itemKey: string
): UniversalUiLayoutMap {
  const zone = ensureZone(map, zoneId);
  const exists = zone.hidden.includes(itemKey);
  const nextHidden = exists
    ? zone.hidden.filter((k) => k !== itemKey)
    : [...zone.hidden, itemKey];
  return {
    ...map,
    zones: {
      ...map.zones,
      [zoneId]: {
        ...zone,
        hidden: nextHidden,
      },
    },
  };
}

export function cycleUniversalItemSize(
  map: UniversalUiLayoutMap,
  zoneId: string,
  itemKey: string,
  explicit?: UniversalSize
): UniversalUiLayoutMap {
  const zone = ensureZone(map, zoneId);
  const current: UniversalSize = zone.sizes[itemKey] || 'md';
  const nextSize: UniversalSize =
    explicit ?? (current === 'md' ? 'lg' : current === 'lg' ? 'sm' : 'md');
  const nextSizes = { ...zone.sizes };
  if (nextSize === 'md') {
    delete nextSizes[itemKey];
  } else {
    nextSizes[itemKey] = nextSize;
  }
  return {
    ...map,
    zones: {
      ...map.zones,
      [zoneId]: {
        ...zone,
        sizes: nextSizes,
      },
    },
  };
}

export function resetUniversalZone(
  map: UniversalUiLayoutMap,
  zoneId: string
): UniversalUiLayoutMap {
  if (!map.zones[zoneId]) return map;
  const nextZones = { ...map.zones };
  delete nextZones[zoneId];
  return {
    ...map,
    zones: nextZones,
  };
}

export function listUniversalHiddenItems(
  map: UniversalUiLayoutMap
): Array<{ zoneId: string; itemKey: string }> {
  const out: Array<{ zoneId: string; itemKey: string }> = [];
  for (const [zoneId, z] of Object.entries(map.zones)) {
    for (const itemKey of z.hidden) {
      out.push({ zoneId, itemKey });
    }
  }
  return out;
}

export function countUniversalHiddenItems(map: UniversalUiLayoutMap): number {
  return listUniversalHiddenItems(map).length;
}

export function nudgeUniversalItemOffset(
  map: UniversalUiLayoutMap,
  zoneId: string,
  itemKey: string,
  dx: number,
  dy: number
): UniversalUiLayoutMap {
  const zone = ensureZone(map, zoneId);
  const current = zone.offsets?.[itemKey] ?? { x: 0, y: 0 };
  const nextX = clampUniversalOffset(current.x + dx);
  const nextY = clampUniversalOffset(current.y + dy);
  const nextOffsets = { ...(zone.offsets ?? {}) };
  if (nextX === 0 && nextY === 0) {
    delete nextOffsets[itemKey];
  } else {
    nextOffsets[itemKey] = { x: nextX, y: nextY };
  }
  return {
    ...map,
    zones: {
      ...map.zones,
      [zoneId]: {
        ...zone,
        offsets: nextOffsets,
      },
    },
  };
}

export function resetUniversalItemOffset(
  map: UniversalUiLayoutMap,
  zoneId: string,
  itemKey: string
): UniversalUiLayoutMap {
  const existing = map.zones[zoneId];
  if (!existing?.offsets?.[itemKey]) return map;
  const nextOffsets = { ...existing.offsets };
  delete nextOffsets[itemKey];
  return {
    ...map,
    zones: {
      ...map.zones,
      [zoneId]: {
        ...existing,
        offsets: nextOffsets,
      },
    },
  };
}

export function nudgeUniversalGroupOffsets(
  map: UniversalUiLayoutMap,
  items: Array<{ zoneId: string; itemKey: string }>,
  dx: number,
  dy: number
): UniversalUiLayoutMap {
  let next = map;
  for (const it of items) {
    next = nudgeUniversalItemOffset(next, it.zoneId, it.itemKey, dx, dy);
  }
  return next;
}

export function cycleUniversalItemOpacity(
  map: UniversalUiLayoutMap,
  zoneId: string,
  itemKey: string
): UniversalUiLayoutMap {
  const zone = ensureZone(map, zoneId);
  const current = zone.opacities?.[itemKey] ?? 1;
  const nextOpacity =
    current >= 0.95 ? 0.75 : current >= 0.7 ? 0.5 : current >= 0.45 ? 0.35 : 1;
  const nextOpacities = { ...(zone.opacities ?? {}) };
  if (nextOpacity >= 0.99) {
    delete nextOpacities[itemKey];
  } else {
    nextOpacities[itemKey] = nextOpacity;
  }
  return {
    ...map,
    zones: {
      ...map.zones,
      [zoneId]: {
        ...zone,
        opacities: nextOpacities,
      },
    },
  };
}

export function alignUniversalZoneOffsets(
  map: UniversalUiLayoutMap,
  zoneId: string,
  gridPx = 16
): UniversalUiLayoutMap {
  const existing = map.zones[zoneId];
  if (!existing?.offsets) return map;
  const nextOffsets: Record<string, UniversalItemOffset> = {};
  for (const [k, off] of Object.entries(existing.offsets)) {
    const sx = Math.round(off.x / gridPx) * gridPx;
    const sy = Math.round(off.y / gridPx) * gridPx;
    if (sx !== 0 || sy !== 0) {
      nextOffsets[k] = {
        x: clampUniversalOffset(sx),
        y: clampUniversalOffset(sy),
      };
    }
  }
  return {
    ...map,
    zones: {
      ...map.zones,
      [zoneId]: {
        ...existing,
        offsets: nextOffsets,
      },
    },
  };
}

export function inferActionSpecForElement(
  itemKey: string,
  testId?: string
): UniversalActionSpec {
  const key = (testId || itemKey).trim();
  if (key.startsWith('home-portal-card-')) {
    return { kind: 'user_portal', value: key.slice('home-portal-card-'.length) };
  }
  if (key.startsWith('bottom-nav-')) {
    return { kind: 'user_tab', value: key.slice('bottom-nav-'.length) };
  }
  if (key.startsWith('account-menu-')) {
    return { kind: 'user_account_sub', value: key.slice('account-menu-'.length) };
  }
  if (key.startsWith('admin-tab-')) {
    return { kind: 'admin_tab', value: key.slice('admin-tab-'.length) };
  }
  if (key === 'menu-employer-published-jobs-card') {
    return { kind: 'user_menu_sub', value: 'published_jobs' };
  }
  if (key === 'admin-switch-user-view-btn') {
    return { kind: 'toggle_admin_user', value: 'toggle' };
  }
  return { kind: 'click_selector', value: key };
}

export function pasteUniversalItem(
  map: UniversalUiLayoutMap,
  payload: Omit<UniversalPastedItem, 'id'>,
  hideSource = true
): { nextMap: UniversalUiLayoutMap; pastedItem: UniversalPastedItem } {
  const pastedItem: UniversalPastedItem = {
    ...payload,
    id: `pst_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
  };
  const currentMap = map.pastedItems ?? {};
  const list = [...(currentMap[payload.targetContextKey] ?? []), pastedItem];
  let nextMap: UniversalUiLayoutMap = {
    ...map,
    pastedItems: {
      ...currentMap,
      [payload.targetContextKey]: list,
    },
  };
  if (hideSource && payload.sourceZoneId && payload.sourceItemKey) {
    const zone = ensureZone(nextMap, payload.sourceZoneId);
    if (!zone.hidden.includes(payload.sourceItemKey)) {
      nextMap = {
        ...nextMap,
        zones: {
          ...nextMap.zones,
          [payload.sourceZoneId]: {
            ...zone,
            hidden: [...zone.hidden, payload.sourceItemKey],
          },
        },
      };
    }
  }
  return { nextMap, pastedItem };
}

export function nudgePastedItemOffset(
  map: UniversalUiLayoutMap,
  contextKey: string,
  pastedId: string,
  dx: number,
  dy: number
): UniversalUiLayoutMap {
  const currentMap = map.pastedItems ?? {};
  const list = currentMap[contextKey];
  if (!list || list.length === 0) return map;
  return {
    ...map,
    pastedItems: {
      ...currentMap,
      [contextKey]: list.map((it) =>
        it.id === pastedId
          ? {
              ...it,
              offsetX: clampUniversalOffset(it.offsetX + dx),
              offsetY: clampUniversalOffset(it.offsetY + dy),
            }
          : it
      ),
    },
  };
}

export function addCustomButtonToContext(
  map: UniversalUiLayoutMap,
  params: {
    label: string;
    targetContextKey: string;
    actionSpec: UniversalActionSpec;
    size?: UniversalSize;
  }
): { nextMap: UniversalUiLayoutMap; addedItem: UniversalPastedItem } {
  const { nextMap, pastedItem } = pasteUniversalItem(
    map,
    {
      sourceZoneId: '',
      sourceItemKey: '',
      label: params.label.trim() || 'Yeni Düymə',
      targetContextKey: params.targetContextKey,
      offsetX: 0,
      offsetY: 0,
      size: params.size ?? 'md',
      actionSpec: params.actionSpec,
    },
    false
  );
  return { nextMap, addedItem: pastedItem };
}

export function cyclePastedItemSize(
  map: UniversalUiLayoutMap,
  contextKey: string,
  pastedId: string
): UniversalUiLayoutMap {
  const currentMap = map.pastedItems ?? {};
  const list = currentMap[contextKey];
  if (!list || list.length === 0) return map;
  return {
    ...map,
    pastedItems: {
      ...currentMap,
      [contextKey]: list.map((it) => {
        if (it.id !== pastedId) return it;
        const nextSize: UniversalSize =
          it.size === 'md' ? 'lg' : it.size === 'lg' ? 'sm' : 'md';
        return { ...it, size: nextSize };
      }),
    },
  };
}

export function removePastedItem(
  map: UniversalUiLayoutMap,
  contextKey: string,
  pastedId: string,
  restoreSource = true
): UniversalUiLayoutMap {
  const currentMap = map.pastedItems ?? {};
  const list = currentMap[contextKey];
  if (!list || list.length === 0) return map;
  const target = list.find((it) => it.id === pastedId);
  if (!target) return map;

  const remaining = list.filter((it) => it.id !== pastedId);
  const nextPasted = { ...currentMap };
  if (remaining.length > 0) {
    nextPasted[contextKey] = remaining;
  } else {
    delete nextPasted[contextKey];
  }

  let nextMap: UniversalUiLayoutMap = {
    ...map,
    pastedItems: nextPasted,
  };

  if (restoreSource && target.sourceZoneId && target.sourceItemKey) {
    const srcZone = nextMap.zones[target.sourceZoneId];
    if (srcZone?.hidden.includes(target.sourceItemKey)) {
      nextMap = {
        ...nextMap,
        zones: {
          ...nextMap.zones,
          [target.sourceZoneId]: {
            ...srcZone,
            hidden: srcZone.hidden.filter((k) => k !== target.sourceItemKey),
          },
        },
      };
    }
  }
  return nextMap;
}

const VALID_SHAPE_PRESETS = new Set<UniversalShapePreset>([
  'default',
  'sharp',
  'soft',
  'card',
  'pill',
  'circle',
  'glass',
]);
const VALID_BORDER_STYLES = new Set<UniversalBorderStyle>(['solid', 'dashed', 'dotted']);
const VALID_SHADOW_PRESETS = new Set<UniversalShadowPreset>([
  'none',
  'soft',
  'gold_glow',
  'emerald_glow',
  'glass_blur',
]);
const VALID_TEXT_ALIGNS = new Set<UniversalTextAlign>(['left', 'center', 'right']);
const VALID_FONT_WEIGHTS = new Set<number>([400, 500, 600, 700, 800, 900]);
const VALID_DEPTH_3D = new Set<UniversalDepth3dPreset>([
  'none',
  'titan_3d',
  'crystal_bevel',
  'deep_press',
]);
const VALID_HOVER_ANIMS = new Set<UniversalHoverAnim>([
  'none',
  'lift',
  'pulse',
  'shimmer',
  'press',
]);
const VALID_BADGE_TONES = new Set<UniversalBadgeTone>(['rose', 'emerald', 'amber', 'sky']);
const VALID_ICON_POS = new Set<UniversalIconPosition>(['left', 'right', 'top', 'only']);

function sanitizeCssColor(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim().slice(0, 64);
  if (!trimmed) return undefined;
  if (/^#([0-9a-fA-F]{3,8})$/.test(trimmed)) return trimmed;
  if (/^rgba?\([\d\s.,%]+\)$/.test(trimmed)) return trimmed;
  return undefined;
}

function clampNum(val: unknown, min: number, max: number): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function sanitizeUniversalItemStyle(raw: unknown): UniversalItemStyle | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Partial<UniversalItemStyle>;
  const out: UniversalItemStyle = {};

  const widthPx = clampNum(src.widthPx, 24, 1600);
  if (widthPx !== undefined) out.widthPx = widthPx;
  const heightPx = clampNum(src.heightPx, 20, 1200);
  if (heightPx !== undefined) out.heightPx = heightPx;
  const scalePct = clampNum(src.scalePct, 70, 160);
  if (scalePct !== undefined) out.scalePct = scalePct;

  const bgColor = sanitizeCssColor(src.bgColor);
  if (bgColor) out.bgColor = bgColor;
  if (typeof src.gradientEnabled === 'boolean') out.gradientEnabled = src.gradientEnabled;
  const bgColor2 = sanitizeCssColor(src.bgColor2);
  if (bgColor2) out.bgColor2 = bgColor2;
  const angle = clampNum(src.gradientAngleDeg, 0, 360);
  if (angle !== undefined) out.gradientAngleDeg = angle;

  const textColor = sanitizeCssColor(src.textColor);
  if (textColor) out.textColor = textColor;
  const borderWidthPx = clampNum(src.borderWidthPx, 0, 8);
  if (borderWidthPx !== undefined) out.borderWidthPx = borderWidthPx;
  const borderColor = sanitizeCssColor(src.borderColor);
  if (borderColor) out.borderColor = borderColor;
  if (src.borderStyle && VALID_BORDER_STYLES.has(src.borderStyle)) {
    out.borderStyle = src.borderStyle;
  }
  if (src.shapePreset && VALID_SHAPE_PRESETS.has(src.shapePreset)) {
    out.shapePreset = src.shapePreset;
  }
  const radius = clampNum(src.borderRadiusPx, 0, 999);
  if (radius !== undefined) out.borderRadiusPx = radius;

  const fontSizePx = clampNum(src.fontSizePx, 9, 28);
  if (fontSizePx !== undefined) out.fontSizePx = fontSizePx;
  if (typeof src.fontWeight === 'number' && VALID_FONT_WEIGHTS.has(src.fontWeight)) {
    out.fontWeight = src.fontWeight;
  }
  if (src.textAlign && VALID_TEXT_ALIGNS.has(src.textAlign)) {
    out.textAlign = src.textAlign;
  }
  const opacityPct = clampNum(src.opacityPct, 30, 100);
  if (opacityPct !== undefined) out.opacityPct = opacityPct;
  const paddingPx = clampNum(src.paddingPx, 0, 32);
  if (paddingPx !== undefined) out.paddingPx = paddingPx;
  if (src.shadowPreset && VALID_SHADOW_PRESETS.has(src.shadowPreset)) {
    out.shadowPreset = src.shadowPreset;
  }
  if (typeof src.rawBoxShadow === 'string' && src.rawBoxShadow.trim() && src.rawBoxShadow !== 'none') {
    out.rawBoxShadow = src.rawBoxShadow.trim().slice(0, 180);
  }
  if (typeof src.customLabel === 'string' && src.customLabel.trim()) {
    out.customLabel = src.customLabel.trim().slice(0, 80);
  }
  if (src.depth3dPreset && VALID_DEPTH_3D.has(src.depth3dPreset)) {
    out.depth3dPreset = src.depth3dPreset;
  }
  if (src.hoverAnim && VALID_HOVER_ANIMS.has(src.hoverAnim)) {
    out.hoverAnim = src.hoverAnim;
  }
  const glassBlurPx = clampNum(src.glassBlurPx, 0, 24);
  if (glassBlurPx !== undefined) out.glassBlurPx = glassBlurPx;
  if (typeof src.badgeText === 'string' && src.badgeText.trim()) {
    out.badgeText = src.badgeText.trim().slice(0, 16);
  }
  if (src.badgeTone && VALID_BADGE_TONES.has(src.badgeTone)) {
    out.badgeTone = src.badgeTone;
  }
  if (typeof src.badgePulse === 'boolean') {
    out.badgePulse = src.badgePulse;
  }
  if (src.iconPosition && VALID_ICON_POS.has(src.iconPosition)) {
    out.iconPosition = src.iconPosition;
  }
  return out;
}

export function setUniversalItemStyle(
  map: UniversalUiLayoutMap,
  zoneId: string,
  itemKey: string,
  patch: Partial<UniversalItemStyle>
): UniversalUiLayoutMap {
  const curZone = map.zones[zoneId] || { order: [], hidden: [], sizes: {}, offsets: {}, opacities: {}, styles: {} };
  const prevStyle = curZone.styles?.[itemKey] || {};
  const merged = sanitizeUniversalItemStyle({ ...prevStyle, ...patch }) || {};
  const nextStyles = { ...(curZone.styles || {}) };
  if (Object.keys(merged).length > 0) {
    nextStyles[itemKey] = merged;
  } else {
    delete nextStyles[itemKey];
  }
  return {
    ...map,
    zones: {
      ...map.zones,
      [zoneId]: {
        ...curZone,
        styles: nextStyles,
      },
    },
  };
}

export function resetUniversalItemStyle(
  map: UniversalUiLayoutMap,
  zoneId: string,
  itemKey: string
): UniversalUiLayoutMap {
  const curZone = map.zones[zoneId];
  if (!curZone?.styles || !(itemKey in curZone.styles)) return map;
  const nextStyles = { ...curZone.styles };
  delete nextStyles[itemKey];
  return {
    ...map,
    zones: {
      ...map.zones,
      [zoneId]: {
        ...curZone,
        styles: nextStyles,
      },
    },
  };
}

const SHAPE_RADIUS_MAP: Record<UniversalShapePreset, string | undefined> = {
  default: undefined,
  sharp: '0px',
  soft: '10px',
  card: '18px',
  pill: '999px',
  circle: '50%',
  glass: '16px',
};

const SHADOW_VALUE_MAP: Record<UniversalShadowPreset, string | undefined> = {
  none: 'none',
  soft: '0 8px 24px rgba(0, 0, 0, 0.28)',
  gold_glow: '0 0 18px rgba(212, 175, 55, 0.52)',
  emerald_glow: '0 0 18px rgba(16, 185, 129, 0.48)',
  glass_blur: '0 10px 30px rgba(0, 0, 0, 0.3)',
};

export function resolveStyleToCssProperties(
  style: UniversalItemStyle | undefined | null
): Record<string, string> {
  if (!style) return {};
  const css: Record<string, string> = {};

  if (style.widthPx !== undefined) css.width = `${style.widthPx}px`;
  if (style.heightPx !== undefined) css.height = `${style.heightPx}px`;

  if (style.gradientEnabled && style.bgColor) {
    const c2 = style.bgColor2 || '#0B4F3F';
    const angle = style.gradientAngleDeg ?? 135;
    css.background = `linear-gradient(${angle}deg, ${style.bgColor}, ${c2})`;
  } else if (style.bgColor) {
    css.backgroundColor = style.bgColor;
    if (style.shapePreset === 'glass') {
      css.backdropFilter = 'blur(12px)';
    }
  } else if (style.shapePreset === 'glass') {
    css.backgroundColor = 'rgba(15, 23, 42, 0.45)';
    css.backdropFilter = 'blur(12px)';
  }

  if (style.textColor) css.color = style.textColor;

  if (style.borderWidthPx !== undefined) {
    css.borderWidth = `${style.borderWidthPx}px`;
    css.borderStyle = style.borderStyle || 'solid';
  } else if (style.borderStyle) {
    css.borderStyle = style.borderStyle;
  }
  if (style.borderColor) {
    css.borderColor = style.borderColor;
    if (style.borderWidthPx === undefined) {
      css.borderStyle = style.borderStyle || 'solid';
    }
  }

  if (style.borderRadiusPx !== undefined) {
    css.borderRadius = style.borderRadiusPx >= 900 ? '999px' : `${style.borderRadiusPx}px`;
  } else if (style.shapePreset && SHAPE_RADIUS_MAP[style.shapePreset]) {
    css.borderRadius = SHAPE_RADIUS_MAP[style.shapePreset]!;
  }

  if (style.fontSizePx !== undefined) css.fontSize = `${style.fontSizePx}px`;
  if (style.fontWeight !== undefined) css.fontWeight = String(style.fontWeight);
  if (style.textAlign) css.textAlign = style.textAlign;
  if (style.opacityPct !== undefined && style.opacityPct < 100) {
    css.opacity = String(Number((style.opacityPct / 100).toFixed(2)));
  }
  if (style.paddingPx !== undefined) css.padding = `${style.paddingPx}px`;

  if (style.shadowPreset) {
    const sh = SHADOW_VALUE_MAP[style.shadowPreset];
    if (sh) css.boxShadow = sh;
    if (style.shadowPreset === 'glass_blur') {
      css.backdropFilter = 'blur(12px)';
    }
  } else if (style.rawBoxShadow) {
    css.boxShadow = style.rawBoxShadow;
  }

  if (style.depth3dPreset === 'titan_3d') {
    css.boxShadow =
      '0 8px 20px -4px rgba(0, 0, 0, 0.72), 0 3px 0 rgba(5, 16, 30, 0.96), inset 0 1px 0 rgba(255, 255, 255, 0.28), inset 0 -2px 4px rgba(0, 0, 0, 0.48)';
  } else if (style.depth3dPreset === 'crystal_bevel') {
    css.boxShadow =
      '0 10px 26px rgba(14, 165, 233, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.36), inset 0 -2px 6px rgba(15, 23, 42, 0.65)';
  } else if (style.depth3dPreset === 'deep_press') {
    css.boxShadow =
      'inset 0 3px 8px rgba(0, 0, 0, 0.68), inset 0 -1px 0 rgba(255, 255, 255, 0.16), 0 2px 6px rgba(0, 0, 0, 0.35)';
  }

  if (style.glassBlurPx !== undefined && style.glassBlurPx > 0) {
    css.backdropFilter = `blur(${style.glassBlurPx}px)`;
  }

  return css;
}

export function rgbToHex(input: string | undefined | null): string | undefined {
  if (!input) return undefined;
  const trimmed = input.trim();
  if (/^#([0-9a-fA-F]{6})$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#([0-9a-fA-F]{3})$/.test(trimmed)) {
    const [, r, g, b] = trimmed.match(/^#(.)(.)(.)$/) || [];
    return r ? `#${r}${r}${g}${g}${b}${b}`.toUpperCase() : undefined;
  }
  const m = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/);
  if (!m) return undefined;
  if (m[4] !== undefined && Number(m[4]) === 0) return undefined;
  const toHex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
  return `#${toHex(m[1])}${toHex(m[2])}${toHex(m[3])}`.toUpperCase();
}

export function captureComputedStyleFromElement(el: HTMLElement): {
  style: UniversalItemStyle;
  width: number;
  height: number;
  x: number;
  y: number;
  label: string;
  kind: 'button' | 'section';
} {
  const rect = el.getBoundingClientRect();
  const cs = typeof window !== 'undefined' ? window.getComputedStyle(el) : null;
  const width = Math.max(48, Math.round(rect.width || 160));
  const height = Math.max(32, Math.round(rect.height || 40));
  const isButtonTag =
    el.tagName === 'BUTTON' ||
    el.tagName === 'A' ||
    el.getAttribute('role') === 'button' ||
    (width <= 280 && height <= 76);

  const rawBg = cs?.backgroundColor || '';
  const bgAlphaMatch = rawBg.match(/^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)$/);
  const bgColor =
    bgAlphaMatch && Number(bgAlphaMatch[1]) > 0 && Number(bgAlphaMatch[1]) < 1
      ? rawBg
      : cs
        ? rgbToHex(rawBg)
        : undefined;
  const textHex = cs ? rgbToHex(cs.color) : undefined;
  const borderColorHex = cs ? rgbToHex(cs.borderTopColor) : undefined;
  const borderWidthPx = cs ? Math.round(parseFloat(cs.borderTopWidth) || 0) : 0;
  const radiusPx = cs ? Math.round(parseFloat(cs.borderTopLeftRadius) || 0) : 8;
  const fontSizePx = cs ? Math.round(parseFloat(cs.fontSize) || 12) : 12;
  const rawWeight = cs ? Number.parseInt(cs.fontWeight, 10) : 700;
  const snappedWeight = (
    [400, 500, 600, 700, 800, 900].includes(rawWeight) ? rawWeight : 700
  ) as 400 | 500 | 600 | 700 | 800 | 900;
  const paddingPx = cs ? Math.round(parseFloat(cs.paddingLeft) || 8) : 8;
  const opacityPct = cs ? Math.round((parseFloat(cs.opacity) || 1) * 100) : 100;
  const rawBorderStyle = cs?.borderTopStyle;
  const borderStyle: UniversalBorderStyle =
    rawBorderStyle === 'dashed' || rawBorderStyle === 'dotted' ? rawBorderStyle : 'solid';
  const rawAlign = cs?.textAlign;
  const textAlign: UniversalTextAlign =
    rawAlign === 'left' || rawAlign === 'right' ? rawAlign : 'center';

  let shapePreset: UniversalShapePreset = 'soft';
  if (radiusPx <= 2) shapePreset = 'sharp';
  else if (radiusPx >= 999 || (width === height && radiusPx >= width / 2)) shapePreset = 'circle';
  else if (radiusPx >= Math.min(width, height) / 2 - 2) shapePreset = 'pill';
  else if (radiusPx >= 16) shapePreset = 'card';

  const style: UniversalItemStyle = {
    widthPx: width,
    heightPx: height,
    bgColor: bgColor || '#0B4F3F',
    textColor: textHex || '#FFFFFF',
    borderWidthPx,
    borderColor: borderColorHex || '#D4AF37',
    borderStyle,
    borderRadiusPx: radiusPx >= 900 ? 999 : radiusPx,
    shapePreset,
    fontSizePx: Math.max(9, Math.min(28, fontSizePx)),
    fontWeight: snappedWeight,
    textAlign,
    paddingPx: Math.max(0, Math.min(32, paddingPx)),
    opacityPct: Math.max(30, Math.min(100, opacityPct)),
    rawBoxShadow: cs && cs.boxShadow && cs.boxShadow !== 'none' ? cs.boxShadow.slice(0, 180) : undefined,
  };

  const label = (el.textContent || el.getAttribute('aria-label') || 'Klon Element')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48);

  return {
    style,
    width,
    height,
    x: Math.max(24, Math.round(rect.left + 24)),
    y: Math.max(64, Math.round(rect.top + 24)),
    label: label || 'Klon Element',
    kind: isButtonTag ? 'button' : 'section',
  };
}
