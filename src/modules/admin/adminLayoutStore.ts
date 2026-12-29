import { recordAuditEvent } from '../../core/auditLedger.ts';
import { storageGet, storageSet } from '../../core/storage.ts';

export type LayoutItemSize = 'sm' | 'md' | 'lg';
export type LayoutSurfaceId =
  | 'bottom_nav'
  | 'menu_grid'
  | 'overview_cards'
  | 'overview_blocks';

export interface AdminLayoutFolder {
  id: string;
  name: string;
  colorHex: string;
  surface: 'menu_grid' | 'overview_cards';
  itemIds: string[];
}

export interface AdminCustomLayoutConfig {
  version: 1;
  locked: boolean;
  bottomNavOrder: string[];
  overviewBlockOrder: string[];
  overviewCardOrder: string[];
  menuGridOrder: string[];
  hiddenItemIds: string[];
  itemSizes: Record<string, LayoutItemSize>;
  folders: AdminLayoutFolder[];
  pinnedToOverview: string[];
  pinnedToMenu: string[];
  updatedAtIso: string;
  updatedBy?: string;
}

export interface AdminLayoutPreset {
  id: string;
  name: string;
  builtIn?: boolean;
  layout: AdminCustomLayoutConfig;
  createdAtIso: string;
}

export const ADMIN_LAYOUT_GLOBAL_KEY = 'worklife_admin_layout_global_v1';
export const getAdminLayoutStorageKey = (accountUid: string): string =>
  `worklife_admin_layout_v1_${accountUid || 'default'}`;
export const getAdminLayoutPresetsKey = (accountUid: string): string =>
  `worklife_admin_layout_presets_v1_${accountUid || 'default'}`;

export const MATTE_FOLDER_COLORS = [
  '#FACC15',
  '#38BDF8',
  '#10B981',
  '#A855F7',
  '#F97316',
  '#EF4444',
] as const;

export const DEFAULT_BOTTOM_NAV_ORDER = [
  'overview',
  'users',
  'finance',
  'menu',
  'jobs',
  'map',
  'exchange',
  'archive',
  'system',
  'profile',
  'roles',
  'themes',
] as const;

export const DEFAULT_OVERVIEW_BLOCK_ORDER = [
  'speedometer',
  'live_metrics',
  'topology',
  'event_logs',
  'system_cards',
] as const;

export const DEFAULT_OVERVIEW_CARD_ORDER = [
  'admin-card-registered-employers',
  'admin-card-active-employers',
  'admin-card-registered-workers',
  'admin-card-online-workers',
  'admin-card-executing-workers',
  'admin-card-registered-couriers',
  'admin-card-online-couriers',
  'admin-card-executing-couriers',
  'admin-card-markets',
  'admin-card-material-orders',
  'admin-card-companies',
  'admin-card-open-jobs',
  'admin-card-assigned-jobs',
  'admin-card-completed-jobs',
  'admin-kpi-finance',
  'admin-card-receipts',
  'admin-card-reviews',
  'admin-card-sanctions',
  'admin-tab-super',
] as const;

export const DEFAULT_MENU_GRID_ORDER = [
  'operators',
  'alerts',
  'roles_auth',
  'security',
  'duties',
  'disputes',
  'reports',
  'themes_tile',
  'shortcuts',
  'user_view',
  'signout',
] as const;

export const LAYOUT_ITEM_LABELS: Record<string, string> = {
  // Bottom Nav Tabs
  overview: 'Əsas Paneli',
  users: 'Üzvlər Paneli',
  finance: 'Maliyyə Paneli',
  menu: 'Menyu Paneli',
  jobs: 'Elanlar Paneli',
  map: 'Canlı Xəritə',
  exchange: 'Vəzifə Mübadiləsi',
  archive: 'Arxiv Paneli',
  tasks: 'Tasks Paneli',
  roles: 'Yetkiləndir Paneli',
  themes: 'Temalar Paneli',
  themes_tile: 'Temalar (6 Stil)',
  system: 'Sistem Paneli',
  profile: 'Profil Paneli',
  // Overview Blocks
  speedometer: 'Sürət Spidometrləri',
  topology: 'Canlı Şəbəkə Topologiyası',
  live_metrics: 'Canlı Telemetry Göstəriciləri',
  event_logs: 'Canlı Hadisə Jurnalı',
  system_cards: 'Sistem Bölmələri Kartları',
  office_card: 'Ofis Ünvanı & Əlaqə Kartı',
  // Overview Cards
  'admin-card-registered-employers': 'Qeydiyyatda olan iş sahibləri',
  'admin-card-active-employers': 'Aktiv iş sahibləri',
  'admin-card-registered-workers': 'Qeydiyyatda olan ustalar',
  'admin-card-online-workers': 'Onlayn olan ustalar',
  'admin-card-executing-workers': 'İş icra edən ustalar',
  'admin-card-registered-couriers': 'Qeydiyyatda olan kuryerlər',
  'admin-card-online-couriers': 'Onlayn olan kuryerlər',
  'admin-card-executing-couriers': 'İş icra edən / Yolda kuryerlər',
  'admin-card-markets': 'Marketlər və Satış Nöqtələri',
  'admin-card-material-orders': 'Material Sifarişləri',
  'admin-card-companies': 'Şirkətlər, Obyektlər, Servislər',
  'admin-card-open-jobs': 'Açıq Elanlar',
  'admin-card-assigned-jobs': 'İcrada Olan İşlər',
  'admin-card-completed-jobs': 'Tamamlanmış İşlər',
  'admin-kpi-finance': 'Bank və Pul Köçürmələri',
  'admin-card-receipts': 'Qaimələr & Çeklər',
  'admin-card-reviews': 'Rəylər və Dəstək',
  'admin-card-sanctions': 'Bloklanmış / Ban Hesablar',
  'admin-tab-super': 'İdarə Heyəti · Admin 1–10+',
  // Menu Grid Tiles
  operators: 'Operatorlar',
  alerts: 'Bildirişlər',
  tasks_tile: 'Tapşırıqlar',
  roles_auth: 'Yetkiləndir',
  security: 'Təhlükəsizlik & Baxım',
  duties: 'Vəzifə & Peşələr',
  disputes: 'Şikayət & Mübahisə',
  reports: 'PDF & Özəl Çek',
  shortcuts: 'Mərkəzi İdarəetmə',
  user_view: 'Tətbiqə Bax',
  signout: 'Çıxış',
};

export function getLayoutItemLabel(
  itemId: string,
  folders: AdminLayoutFolder[] = []
): string {
  const folder = folders.find((f) => f.id === itemId);
  if (folder) return `📁 ${folder.name}`;
  if (itemId.startsWith('pin_menu:')) {
    const raw = itemId.slice('pin_menu:'.length);
    return LAYOUT_ITEM_LABELS[raw] || raw;
  }
  if (itemId.startsWith('pin_ov:')) {
    const raw = itemId.slice('pin_ov:'.length);
    return LAYOUT_ITEM_LABELS[raw] || raw;
  }
  if (itemId === 'tasks') return 'Tapşırıqlar / Tasks';
  return LAYOUT_ITEM_LABELS[itemId] || itemId;
}

export function getDefaultAdminLayout(): AdminCustomLayoutConfig {
  return {
    version: 1,
    locked: false,
    bottomNavOrder: [...DEFAULT_BOTTOM_NAV_ORDER],
    overviewBlockOrder: [...DEFAULT_OVERVIEW_BLOCK_ORDER],
    overviewCardOrder: [...DEFAULT_OVERVIEW_CARD_ORDER],
    menuGridOrder: [...DEFAULT_MENU_GRID_ORDER],
    hiddenItemIds: [],
    itemSizes: {},
    folders: [],
    pinnedToOverview: [],
    pinnedToMenu: [],
    updatedAtIso: new Date().toISOString(),
  };
}

function dedupe(arr: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of arr) {
    if (typeof item === 'string' && item && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export function normalizeAdminLayout(
  raw: Partial<AdminCustomLayoutConfig> | null | undefined
): AdminCustomLayoutConfig {
  const def = getDefaultAdminLayout();
  if (!raw || typeof raw !== 'object') return def;

  const folders: AdminLayoutFolder[] = Array.isArray(raw.folders)
    ? raw.folders
        .filter((f) => f && typeof f.id === 'string' && Array.isArray(f.itemIds))
        .map((f) => ({
          id: f.id,
          name: String(f.name || 'Yeni Qovluq').slice(0, 32),
          colorHex: String(f.colorHex || MATTE_FOLDER_COLORS[0]),
          surface:
            f.surface === 'overview_cards'
              ? ('overview_cards' as const)
              : ('menu_grid' as const),
          itemIds: dedupe(f.itemIds),
        }))
        .filter((f) => f.itemIds.length > 0)
    : [];

  const folderChildIds = new Set<string>(folders.flatMap((f) => f.itemIds));
  const menuFolderIds = folders.filter((f) => f.surface === 'menu_grid').map((f) => f.id);
  const overviewFolderIds = folders
    .filter((f) => f.surface === 'overview_cards')
    .map((f) => f.id);

  const pinnedToOverview = dedupe(
    Array.isArray(raw.pinnedToOverview) ? raw.pinnedToOverview : []
  );
  const pinnedToMenu = dedupe(Array.isArray(raw.pinnedToMenu) ? raw.pinnedToMenu : []);
  const pinnedToOverviewSet = new Set(pinnedToOverview);
  const pinnedToMenuSet = new Set(pinnedToMenu);
  const hiddenItemIds = dedupe(
    Array.isArray(raw.hiddenItemIds) ? raw.hiddenItemIds : []
  ).filter((id) => id !== 'overview');

  // Reconcile Bottom Nav
  const validBottomSet = new Set<string>(DEFAULT_BOTTOM_NAV_ORDER);
  const rawBottom = Array.isArray(raw.bottomNavOrder)
    ? raw.bottomNavOrder.filter((id) => validBottomSet.has(id))
    : [];
  const bottomNavOrder = dedupe([...rawBottom, ...DEFAULT_BOTTOM_NAV_ORDER]);

  // Reconcile Overview Blocks
  const validBlockSet = new Set<string>(DEFAULT_OVERVIEW_BLOCK_ORDER);
  const rawBlocks = Array.isArray(raw.overviewBlockOrder)
    ? raw.overviewBlockOrder.filter((id) => validBlockSet.has(id))
    : [];
  const overviewBlockOrder = dedupe([...rawBlocks, ...DEFAULT_OVERVIEW_BLOCK_ORDER]);

  // Reconcile Overview Cards (preserving cross-pins and folders)
  const validOverviewBase = new Set<string>(DEFAULT_OVERVIEW_CARD_ORDER);
  const validOverviewFolderSet = new Set<string>(overviewFolderIds);
  const rawCards = (Array.isArray(raw.overviewCardOrder) ? raw.overviewCardOrder : [])
    .filter((id) => {
      if (folderChildIds.has(id)) return false;
      if (validOverviewFolderSet.has(id)) return true;
      if (id.startsWith('pin_menu:')) {
        return pinnedToOverviewSet.has(id.slice('pin_menu:'.length));
      }
      return validOverviewBase.has(id) && !pinnedToMenuSet.has(id);
    });
  const missingOverviewDefaults = DEFAULT_OVERVIEW_CARD_ORDER.filter(
    (id) => !folderChildIds.has(id) && !pinnedToMenuSet.has(id) && !rawCards.includes(id)
  );
  const missingOverviewPins = pinnedToOverview
    .map((id) => `pin_menu:${id}`)
    .filter((pid) => !folderChildIds.has(pid) && !rawCards.includes(pid));
  const missingOverviewFolders = overviewFolderIds.filter((fid) => !rawCards.includes(fid));
  const overviewCardOrder = dedupe([
    ...rawCards,
    ...missingOverviewFolders,
    ...missingOverviewPins,
    ...missingOverviewDefaults,
  ]);

  // Reconcile Menu Grid (preserving cross-pins and folders)
  const validMenuBase = new Set<string>(DEFAULT_MENU_GRID_ORDER);
  const validMenuFolderSet = new Set<string>(menuFolderIds);
  const rawMenu = (Array.isArray(raw.menuGridOrder) ? raw.menuGridOrder : [])
    .filter((id) => {
      if (folderChildIds.has(id)) return false;
      if (validMenuFolderSet.has(id)) return true;
      if (id.startsWith('pin_ov:')) {
        return pinnedToMenuSet.has(id.slice('pin_ov:'.length));
      }
      return validMenuBase.has(id) && !pinnedToOverviewSet.has(id);
    });
  const missingMenuDefaults = DEFAULT_MENU_GRID_ORDER.filter(
    (id) => !folderChildIds.has(id) && !pinnedToOverviewSet.has(id) && !rawMenu.includes(id)
  );
  const missingMenuPins = pinnedToMenu
    .map((id) => `pin_ov:${id}`)
    .filter((pid) => !folderChildIds.has(pid) && !rawMenu.includes(pid));
  const missingMenuFolders = menuFolderIds.filter((fid) => !rawMenu.includes(fid));
  const menuGridOrder = dedupe([
    ...rawMenu,
    ...missingMenuFolders,
    ...missingMenuPins,
    ...missingMenuDefaults,
  ]);

  const itemSizes: Record<string, LayoutItemSize> = {};
  if (raw.itemSizes && typeof raw.itemSizes === 'object') {
    for (const [k, v] of Object.entries(raw.itemSizes)) {
      if (v === 'sm' || v === 'md' || v === 'lg') {
        itemSizes[k] = v;
      }
    }
  }

  return {
    version: 1,
    locked: Boolean(raw.locked),
    bottomNavOrder,
    overviewBlockOrder,
    overviewCardOrder,
    menuGridOrder,
    hiddenItemIds,
    itemSizes,
    folders,
    pinnedToOverview,
    pinnedToMenu,
    updatedAtIso:
      typeof raw.updatedAtIso === 'string' && raw.updatedAtIso
        ? raw.updatedAtIso
        : def.updatedAtIso,
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
  };
}

export function loadAdminLayout(accountUid: string): AdminCustomLayoutConfig {
  const userKey = getAdminLayoutStorageKey(accountUid);
  const userRaw = storageGet<Partial<AdminCustomLayoutConfig> | null>(userKey, null);
  if (userRaw) return normalizeAdminLayout(userRaw);

  const globalRaw = storageGet<Partial<AdminCustomLayoutConfig> | null>(
    ADMIN_LAYOUT_GLOBAL_KEY,
    null
  );
  if (globalRaw) return normalizeAdminLayout(globalRaw);

  return getDefaultAdminLayout();
}

export function saveAdminLayout(
  accountUid: string,
  layout: AdminCustomLayoutConfig
): AdminCustomLayoutConfig {
  const normalized = normalizeAdminLayout({
    ...layout,
    updatedAtIso: new Date().toISOString(),
    updatedBy: accountUid,
  });
  storageSet(getAdminLayoutStorageKey(accountUid), normalized);
  return normalized;
}

export function publishGlobalAdminLayout(
  layout: AdminCustomLayoutConfig,
  actorUid: string
): AdminCustomLayoutConfig {
  const normalized = normalizeAdminLayout({
    ...layout,
    updatedAtIso: new Date().toISOString(),
    updatedBy: actorUid,
  });
  storageSet(ADMIN_LAYOUT_GLOBAL_KEY, normalized);
  storageSet(getAdminLayoutStorageKey(actorUid), normalized);
  recordAuditEvent({
    action: 'ADMIN_ACTION',
    actorUid,
    targetId: ADMIN_LAYOUT_GLOBAL_KEY,
    summary: 'Super Admin qlobal panel düzülüşünü bütün adminlərə tətbiq etdi',
  });
  return normalized;
}

export function resetAdminLayout(accountUid: string): AdminCustomLayoutConfig {
  const def = getDefaultAdminLayout();
  return saveAdminLayout(accountUid, def);
}

// ---------- PURE MUTATION ENGINE ----------

export function reorderListWithShift(
  list: string[],
  fromId: string,
  toId: string
): string[] {
  if (fromId === toId) return list;
  const fromIdx = list.indexOf(fromId);
  const toIdx = list.indexOf(toId);
  if (fromIdx === -1 || toIdx === -1) return list;
  const next = [...list];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  return next;
}

export function stepItemInList(
  list: string[],
  itemId: string,
  direction: -1 | 1
): string[] {
  const idx = list.indexOf(itemId);
  if (idx === -1) return list;
  const targetIdx = idx + direction;
  if (targetIdx < 0 || targetIdx >= list.length) return list;
  return reorderListWithShift(list, itemId, list[targetIdx]);
}

export function moveItemInSurface(
  layout: AdminCustomLayoutConfig,
  surface: LayoutSurfaceId,
  fromId: string,
  toId: string
): AdminCustomLayoutConfig {
  if (fromId === toId) return layout;
  if (surface === 'bottom_nav') {
    return {
      ...layout,
      bottomNavOrder: reorderListWithShift(layout.bottomNavOrder, fromId, toId),
    };
  }
  if (surface === 'overview_blocks') {
    return {
      ...layout,
      overviewBlockOrder: reorderListWithShift(layout.overviewBlockOrder, fromId, toId),
    };
  }
  if (surface === 'overview_cards') {
    return {
      ...layout,
      overviewCardOrder: reorderListWithShift(layout.overviewCardOrder, fromId, toId),
    };
  }
  return {
    ...layout,
    menuGridOrder: reorderListWithShift(layout.menuGridOrder, fromId, toId),
  };
}

export function stepItemInSurface(
  layout: AdminCustomLayoutConfig,
  surface: LayoutSurfaceId,
  itemId: string,
  direction: -1 | 1
): AdminCustomLayoutConfig {
  if (surface === 'bottom_nav') {
    return {
      ...layout,
      bottomNavOrder: stepItemInList(layout.bottomNavOrder, itemId, direction),
    };
  }
  if (surface === 'overview_blocks') {
    return {
      ...layout,
      overviewBlockOrder: stepItemInList(layout.overviewBlockOrder, itemId, direction),
    };
  }
  if (surface === 'overview_cards') {
    return {
      ...layout,
      overviewCardOrder: stepItemInList(layout.overviewCardOrder, itemId, direction),
    };
  }
  return {
    ...layout,
    menuGridOrder: stepItemInList(layout.menuGridOrder, itemId, direction),
  };
}

export function mergeIntoFolder(
  layout: AdminCustomLayoutConfig,
  surface: 'menu_grid' | 'overview_cards',
  draggedId: string,
  targetId: string,
  folderName?: string
): AdminCustomLayoutConfig {
  if (!draggedId || !targetId || draggedId === targetId) return layout;
  // Never nest a folder inside a folder
  if (layout.folders.some((f) => f.id === draggedId)) return layout;

  const orderKey = surface === 'menu_grid' ? 'menuGridOrder' : 'overviewCardOrder';
  const currentOrder = [...layout[orderKey]];
  if (!currentOrder.includes(draggedId) || !currentOrder.includes(targetId)) {
    return layout;
  }

  const existingFolder = layout.folders.find(
    (f) => f.id === targetId && f.surface === surface
  );

  if (existingFolder) {
    const nextOrder = currentOrder.filter((id) => id !== draggedId);
    const nextFolders = layout.folders.map((f) =>
      f.id === existingFolder.id
        ? { ...f, itemIds: dedupe([...f.itemIds, draggedId]) }
        : f
    );
    return {
      ...layout,
      [orderKey]: nextOrder,
      folders: nextFolders,
    };
  }

  const folderId = `folder_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const targetLabel = getLayoutItemLabel(targetId, layout.folders).split(' ')[0];
  const colorIdx = layout.folders.length % MATTE_FOLDER_COLORS.length;
  const newFolder: AdminLayoutFolder = {
    id: folderId,
    name: folderName?.trim() || `${targetLabel} Qovluğu`,
    colorHex: MATTE_FOLDER_COLORS[colorIdx],
    surface,
    itemIds: dedupe([targetId, draggedId]),
  };

  const nextOrder = currentOrder
    .map((id) => (id === targetId ? folderId : id))
    .filter((id) => id !== draggedId);

  return {
    ...layout,
    [orderKey]: nextOrder,
    folders: [...layout.folders, newFolder],
  };
}

export function extractFromFolder(
  layout: AdminCustomLayoutConfig,
  folderId: string,
  itemId: string
): AdminCustomLayoutConfig {
  const folder = layout.folders.find((f) => f.id === folderId);
  if (!folder || !folder.itemIds.includes(itemId)) return layout;

  const orderKey = folder.surface === 'menu_grid' ? 'menuGridOrder' : 'overviewCardOrder';
  const currentOrder = [...layout[orderKey]];
  const folderIdx = currentOrder.indexOf(folderId);
  const remaining = folder.itemIds.filter((id) => id !== itemId);

  let nextOrder: string[];
  let nextFolders: AdminLayoutFolder[];

  if (remaining.length <= 1) {
    // Dissolve folder cleanly so the remaining icon stays in place alongside the extracted icon
    const insertItems = [...remaining, itemId];
    if (folderIdx >= 0) {
      nextOrder = [
        ...currentOrder.slice(0, folderIdx),
        ...insertItems,
        ...currentOrder.slice(folderIdx + 1),
      ];
    } else {
      nextOrder = [...currentOrder, ...insertItems];
    }
    nextFolders = layout.folders.filter((f) => f.id !== folderId);
  } else {
    if (folderIdx >= 0) {
      nextOrder = [
        ...currentOrder.slice(0, folderIdx + 1),
        itemId,
        ...currentOrder.slice(folderIdx + 1),
      ];
    } else {
      nextOrder = [...currentOrder, itemId];
    }
    nextFolders = layout.folders.map((f) =>
      f.id === folderId ? { ...f, itemIds: remaining } : f
    );
  }

  return {
    ...layout,
    [orderKey]: dedupe(nextOrder),
    folders: nextFolders,
  };
}

export function dissolveFolder(
  layout: AdminCustomLayoutConfig,
  folderId: string
): AdminCustomLayoutConfig {
  const folder = layout.folders.find((f) => f.id === folderId);
  if (!folder) return layout;
  const orderKey = folder.surface === 'menu_grid' ? 'menuGridOrder' : 'overviewCardOrder';
  const currentOrder = [...layout[orderKey]];
  const idx = currentOrder.indexOf(folderId);
  const nextOrder =
    idx >= 0
      ? [...currentOrder.slice(0, idx), ...folder.itemIds, ...currentOrder.slice(idx + 1)]
      : [...currentOrder, ...folder.itemIds];
  return {
    ...layout,
    [orderKey]: dedupe(nextOrder),
    folders: layout.folders.filter((f) => f.id !== folderId),
  };
}

export function updateFolderMeta(
  layout: AdminCustomLayoutConfig,
  folderId: string,
  patch: { name?: string; colorHex?: string }
): AdminCustomLayoutConfig {
  return {
    ...layout,
    folders: layout.folders.map((f) =>
      f.id === folderId
        ? {
            ...f,
            name: patch.name !== undefined ? patch.name.trim() || f.name : f.name,
            colorHex: patch.colorHex ?? f.colorHex,
          }
        : f
    ),
  };
}

export function toggleHiddenItem(
  layout: AdminCustomLayoutConfig,
  itemId: string
): AdminCustomLayoutConfig {
  if (itemId === 'overview') return layout; // keep root tab accessible
  const isHidden = layout.hiddenItemIds.includes(itemId);
  return {
    ...layout,
    hiddenItemIds: isHidden
      ? layout.hiddenItemIds.filter((id) => id !== itemId)
      : [...layout.hiddenItemIds, itemId],
  };
}

export function cycleItemSize(
  layout: AdminCustomLayoutConfig,
  itemId: string,
  explicitSize?: LayoutItemSize
): AdminCustomLayoutConfig {
  const current: LayoutItemSize = layout.itemSizes[itemId] || 'md';
  const nextSize: LayoutItemSize =
    explicitSize ?? (current === 'md' ? 'lg' : current === 'lg' ? 'sm' : 'md');
  return {
    ...layout,
    itemSizes: {
      ...layout.itemSizes,
      [itemId]: nextSize,
    },
  };
}

export function moveItemCrossPanel(
  layout: AdminCustomLayoutConfig,
  itemId: string,
  targetSurface: 'overview_cards' | 'menu_grid'
): AdminCustomLayoutConfig {
  // Do not cross-move folder containers directly
  if (layout.folders.some((f) => f.id === itemId)) return layout;

  if (targetSurface === 'overview_cards') {
    if (itemId.startsWith('pin_ov:')) {
      const rawId = itemId.slice('pin_ov:'.length);
      return {
        ...layout,
        menuGridOrder: layout.menuGridOrder.filter((id) => id !== itemId),
        pinnedToMenu: layout.pinnedToMenu.filter((id) => id !== rawId),
        overviewCardOrder: dedupe([rawId, ...layout.overviewCardOrder]),
        hiddenItemIds: layout.hiddenItemIds.filter((id) => id !== itemId && id !== rawId),
      };
    }
    const pinId = `pin_menu:${itemId}`;
    return {
      ...layout,
      menuGridOrder: layout.menuGridOrder.filter((id) => id !== itemId),
      pinnedToOverview: dedupe([...layout.pinnedToOverview, itemId]),
      overviewCardOrder: dedupe([pinId, ...layout.overviewCardOrder]),
      hiddenItemIds: layout.hiddenItemIds.filter((id) => id !== itemId && id !== pinId),
    };
  }

  // Target is menu_grid
  if (itemId.startsWith('pin_menu:')) {
    const rawId = itemId.slice('pin_menu:'.length);
    return {
      ...layout,
      overviewCardOrder: layout.overviewCardOrder.filter((id) => id !== itemId),
      pinnedToOverview: layout.pinnedToOverview.filter((id) => id !== rawId),
      menuGridOrder: dedupe([...layout.menuGridOrder, rawId]),
      hiddenItemIds: layout.hiddenItemIds.filter((id) => id !== itemId && id !== rawId),
    };
  }

  const pinId = `pin_ov:${itemId}`;
  return {
    ...layout,
    overviewCardOrder: layout.overviewCardOrder.filter((id) => id !== itemId),
    pinnedToMenu: dedupe([...layout.pinnedToMenu, itemId]),
    menuGridOrder: dedupe([...layout.menuGridOrder, pinId]),
    hiddenItemIds: layout.hiddenItemIds.filter((id) => id !== itemId && id !== pinId),
  };
}

// ---------- BUILT-IN & CUSTOM LAYOUT PRESETS ----------

export function getBuiltInPresetLayout(
  presetId: 'default' | 'finance_focus' | 'ops_focus' | 'compact'
): AdminCustomLayoutConfig {
  const base = getDefaultAdminLayout();
  if (presetId === 'default') return base;
  if (presetId === 'finance_focus') {
    return {
      ...base,
      bottomNavOrder: ['finance', 'overview', 'jobs', 'users', 'menu', 'system', 'profile', 'roles', 'themes'],
      overviewBlockOrder: ['speedometer', 'system_cards', 'live_metrics', 'topology', 'event_logs', 'office_card'],
      overviewCardOrder: [
        'admin-kpi-finance',
        'admin-card-receipts',
        'admin-card-material-orders',
        'admin-card-completed-jobs',
        ...DEFAULT_OVERVIEW_CARD_ORDER.filter(
          (id) =>
            ![
              'admin-kpi-finance',
              'admin-card-receipts',
              'admin-card-material-orders',
              'admin-card-completed-jobs',
            ].includes(id)
        ),
      ],
      pinnedToOverview: ['reports'],
      menuGridOrder: base.menuGridOrder.filter((id) => id !== 'reports'),
      itemSizes: {
        'admin-kpi-finance': 'lg',
        'admin-card-receipts': 'lg',
        'pin_menu:reports': 'lg',
      },
    };
  }
  if (presetId === 'ops_focus') {
    return {
      ...base,
      bottomNavOrder: ['overview', 'users', 'menu', 'jobs', 'finance', 'system', 'profile', 'roles', 'themes'],
      overviewBlockOrder: ['speedometer', 'topology', 'system_cards', 'live_metrics', 'event_logs', 'office_card'],
      pinnedToOverview: ['operators', 'alerts'],
      menuGridOrder: base.menuGridOrder.filter((id) => id !== 'operators' && id !== 'alerts'),
      itemSizes: {
        'admin-card-executing-workers': 'lg',
        'admin-card-online-workers': 'lg',
      },
    };
  }
  // compact
  return {
    ...base,
    hiddenItemIds: ['event_logs', 'office_card'],
    itemSizes: {
      'admin-card-registered-employers': 'sm',
      'admin-card-active-employers': 'sm',
      'admin-card-registered-workers': 'sm',
      'admin-card-online-workers': 'sm',
    },
  };
}

export function loadLayoutPresets(accountUid: string): AdminLayoutPreset[] {
  const custom = storageGet<AdminLayoutPreset[]>(getAdminLayoutPresetsKey(accountUid), []);
  const builtIns: AdminLayoutPreset[] = [
    {
      id: 'preset_default',
      name: 'Standart Düzülüş',
      builtIn: true,
      layout: getBuiltInPresetLayout('default'),
      createdAtIso: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'preset_finance',
      name: 'Maliyyə Fokuslu',
      builtIn: true,
      layout: getBuiltInPresetLayout('finance_focus'),
      createdAtIso: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'preset_ops',
      name: 'Əməliyyat Fokuslu',
      builtIn: true,
      layout: getBuiltInPresetLayout('ops_focus'),
      createdAtIso: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'preset_compact',
      name: 'Kompakt Görünüş',
      builtIn: true,
      layout: getBuiltInPresetLayout('compact'),
      createdAtIso: '2026-01-01T00:00:00.000Z',
    },
  ];
  return [...builtIns, ...(Array.isArray(custom) ? custom : [])];
}

export function saveCustomLayoutPreset(
  accountUid: string,
  name: string,
  layout: AdminCustomLayoutConfig
): AdminLayoutPreset[] {
  const cleanName = name.trim() || `Şablon ${new Date().toLocaleTimeString('az-AZ')}`;
  const custom = storageGet<AdminLayoutPreset[]>(getAdminLayoutPresetsKey(accountUid), []);
  const nextCustom: AdminLayoutPreset[] = [
    {
      id: `preset_${Date.now().toString(36)}`,
      name: cleanName.slice(0, 32),
      builtIn: false,
      layout: normalizeAdminLayout(layout),
      createdAtIso: new Date().toISOString(),
    },
    ...(Array.isArray(custom) ? custom : []),
  ].slice(0, 8);
  storageSet(getAdminLayoutPresetsKey(accountUid), nextCustom);
  return loadLayoutPresets(accountUid);
}

export function deleteCustomLayoutPreset(
  accountUid: string,
  presetId: string
): AdminLayoutPreset[] {
  const custom = storageGet<AdminLayoutPreset[]>(getAdminLayoutPresetsKey(accountUid), []);
  const next = (Array.isArray(custom) ? custom : []).filter((p) => p.id !== presetId);
  storageSet(getAdminLayoutPresetsKey(accountUid), next);
  return loadLayoutPresets(accountUid);
}
