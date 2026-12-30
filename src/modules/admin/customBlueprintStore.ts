import { recordAuditEvent, sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { notifyStateChange } from '../../services/store/eventBus.ts';
import type { UniversalItemStyle } from './universalLayoutStore.ts';

export const CUSTOM_BLUEPRINT_STORAGE_KEY = 'worklife_custom_blueprint_v1';

export type BlueprintElementKind =
  | 'button'
  | 'section'
  | 'kpi_card'
  | 'mini_gauge'
  | 'input_box'
  | 'mini_table'
  | 'media_banner'
  | 'live_clock';

export type BlueprintButtonVariant =
  | 'primary'
  | 'pill'
  | 'icon_circle'
  | 'warning'
  | 'toggle'
  | 'quick_action';

export type BlueprintColorTone = 'emerald' | 'gold' | 'sky' | 'rose' | 'slate';

export type BlueprintIconName =
  | 'sparkles'
  | 'phone'
  | 'map'
  | 'file'
  | 'check'
  | 'filter'
  | 'search'
  | 'alert'
  | 'table'
  | 'send'
  | 'settings'
  | 'layers'
  | 'shield'
  | 'users'
  | 'wallet'
  | 'chart'
  | 'bell'
  | 'clock'
  | 'download'
  | 'upload'
  | 'star'
  | 'zap'
  | 'globe'
  | 'briefcase'
  | 'truck'
  | 'store'
  | 'wrench'
  | 'lock'
  | 'eye'
  | 'archive'
  | 'cpu'
  | 'bot'
  | 'radar'
  | 'link'
  | 'mail'
  | 'message'
  | 'camera'
  | 'printer'
  | 'award'
  | 'compass';

export type BlueprintStatus = 'waiting_spec' | 'spec_ready' | 'active';

export type BlueprintLiveActionKind =
  | 'none'
  | 'open_admin_tab'
  | 'open_staff_panel'
  | 'open_user_tab'
  | 'open_custom_modal'
  | 'send_staff_exchange'
  | 'export_report'
  | 'open_external_url'
  | 'trigger_selector';

export interface BlueprintLiveAction {
  kind: BlueprintLiveActionKind;
  target: string;
  modalTitle?: string;
  modalBody?: string;
  exchangeRole?: string;
  exchangeSubject?: string;
}

export type BlueprintLiveMetricKey =
  | 'online_users'
  | 'active_jobs'
  | 'market_orders'
  | 'open_tickets'
  | 'soc_threats'
  | 'staff_exchanges'
  | 'archive_records'
  | 'revenue_turnover';

export type BlueprintVisibilityScope = 'all' | 'draft_me' | 'admin_only' | 'selected_roles';

export type BlueprintAnchorMode =
  | 'top_left'
  | 'top_right'
  | 'bottom_left'
  | 'bottom_right'
  | 'center'
  | 'stretch_x';

export interface CustomBlueprintElement {
  id: string;
  code: string;
  kind: BlueprintElementKind;
  buttonVariant: BlueprintButtonVariant;
  contextKey: string;
  contextLabel: string;
  label: string;
  bodyText: string;
  functionalSpec: string;
  icon: BlueprintIconName;
  tone: BlueprintColorTone;
  x: number;
  y: number;
  width: number;
  height: number;
  locked: boolean;
  status: BlueprintStatus;
  createdAtIso: string;
  updatedAtIso: string;
  createdByUid: string;
  customStyle?: UniversalItemStyle;
  liveAction?: BlueprintLiveAction;
  liveMetricKey?: BlueprintLiveMetricKey;
  visibilityScope?: BlueprintVisibilityScope;
  allowedRoles?: string[];
  anchorMode?: BlueprintAnchorMode;
  hideOnMobile?: boolean;
  zIndexOffset?: number;
  hidden?: boolean;
  groupTag?: string;
}

export const BLUEPRINT_WIDGET_KINDS: Array<{
  id: BlueprintElementKind;
  label: string;
  shortDesc: string;
  defaultW: number;
  defaultH: number;
  defaultIcon: BlueprintIconName;
  defaultTone: BlueprintColorTone;
}> = [
  {
    id: 'kpi_card',
    label: 'Canlı KPI / Sayğac',
    shortDesc: 'Sistem bazasına qoşulan canlı rəqəm kartı',
    defaultW: 216,
    defaultH: 96,
    defaultIcon: 'chart',
    defaultTone: 'emerald',
  },
  {
    id: 'mini_gauge',
    label: 'Mini Spidometr',
    shortDesc: 'Canlı yarımçevrə və doluluq indikatoru',
    defaultW: 208,
    defaultH: 112,
    defaultIcon: 'radar',
    defaultTone: 'gold',
  },
  {
    id: 'input_box',
    label: 'Axtarış / Daxiletmə',
    shortDesc: 'İnteraktiv axtarış və sürətli sorğu xanası',
    defaultW: 248,
    defaultH: 56,
    defaultIcon: 'search',
    defaultTone: 'sky',
  },
  {
    id: 'mini_table',
    label: 'Canlı Mini Cədvəl',
    shortDesc: 'Son əməliyyat və qeydlərin canlı siyahısı',
    defaultW: 304,
    defaultH: 168,
    defaultIcon: 'table',
    defaultTone: 'slate',
  },
  {
    id: 'media_banner',
    label: 'Elan & Məlumat Banneri',
    shortDesc: 'Vurğulu elan, bildiriş və çağırış bloku',
    defaultW: 312,
    defaultH: 104,
    defaultIcon: 'award',
    defaultTone: 'gold',
  },
  {
    id: 'live_clock',
    label: 'Növbə Saatı & SLA',
    shortDesc: 'Canlı rəqəmsal saat və növbə taymeri',
    defaultW: 192,
    defaultH: 80,
    defaultIcon: 'clock',
    defaultTone: 'sky',
  },
];

export const BLUEPRINT_BUTTON_VARIANTS: Array<{
  id: BlueprintButtonVariant;
  label: string;
  shortDesc: string;
  defaultW: number;
  defaultH: number;
}> = [
  { id: 'primary', label: 'Əsas Düymə', shortDesc: 'Tam vurğulu əməliyyat', defaultW: 168, defaultH: 40 },
  { id: 'pill', label: 'Etiket / Pill', shortDesc: 'Yumru filtr və ya keçid', defaultW: 144, defaultH: 32 },
  { id: 'icon_circle', label: 'İkonlu Dairəvi', shortDesc: 'Yığcam sürətli ikon', defaultW: 48, defaultH: 48 },
  { id: 'warning', label: 'Xəbərdarlıq / Təcili', shortDesc: 'Kritik tədbir və ya xəbərdarlıq', defaultW: 176, defaultH: 40 },
  { id: 'toggle', label: 'Açar (Toggle)', shortDesc: 'Açıq / Bağlı rejim seçici', defaultW: 152, defaultH: 36 },
  { id: 'quick_action', label: 'Sürətli Əməliyyat', shortDesc: 'Kart tipli böyük düymə', defaultW: 192, defaultH: 64 },
];

export const BLUEPRINT_COLOR_TONES: Array<{
  id: BlueprintColorTone;
  label: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  swatchHex: string;
}> = [
  { id: 'emerald', label: 'Zümrüd', bgClass: 'bg-[#0B4F3F]', borderClass: 'border-[#10B981]', textClass: 'text-emerald-100', swatchHex: '#10B981' },
  { id: 'gold', label: 'Qızılı', bgClass: 'bg-[#2A220B]', borderClass: 'border-[#D4AF37]', textClass: 'text-amber-200', swatchHex: '#D4AF37' },
  { id: 'sky', label: 'Mavi', bgClass: 'bg-[#10233D]', borderClass: 'border-[#38BDF8]', textClass: 'text-sky-100', swatchHex: '#38BDF8' },
  { id: 'rose', label: 'Qırmızı', bgClass: 'bg-[#2A121B]', borderClass: 'border-[#EF4444]', textClass: 'text-rose-100', swatchHex: '#EF4444' },
  { id: 'slate', label: 'Şəffaf Kart', bgClass: 'bg-[#0E1729]/90', borderClass: 'border-slate-500', textClass: 'text-slate-100', swatchHex: '#94A3B8' },
];

export const BLUEPRINT_ICON_LIST: Array<{
  id: BlueprintIconName;
  label: string;
  keywords: string;
}> = [
  { id: 'sparkles', label: 'Ulduz', keywords: 'ulduz parlaq yeni ai' },
  { id: 'phone', label: 'Zəng', keywords: 'zeng telefon sip operator' },
  { id: 'map', label: 'Xəritə', keywords: 'xerite unvan gps rayon' },
  { id: 'file', label: 'Sənəd', keywords: 'sened qaime muqavile pdf' },
  { id: 'check', label: 'Təsdiq', keywords: 'tesdiq tamam ok' },
  { id: 'filter', label: 'Filtr', keywords: 'filtr suzgec secim' },
  { id: 'search', label: 'Axtarış', keywords: 'axtaris tap sorqu' },
  { id: 'alert', label: 'Xəbərdarlıq', keywords: 'xeberdarliq tecili xeta' },
  { id: 'table', label: 'Cədvəl', keywords: 'cedvel siyahi hesabat' },
  { id: 'send', label: 'Göndər', keywords: 'gonder mesaj yonlendir' },
  { id: 'settings', label: 'Ayar', keywords: 'ayar tenzimleme parametr' },
  { id: 'layers', label: 'Bölmə', keywords: 'bolme qat blok' },
  { id: 'shield', label: 'Qalxan (SOC)', keywords: 'qalxan tehlukesizlik soc mudafie' },
  { id: 'users', label: 'İstifadəçilər', keywords: 'istifadeci heyet hr komanda' },
  { id: 'wallet', label: 'Maliyyə / Pul', keywords: 'maliyye pul kassa odenis maas' },
  { id: 'chart', label: 'Analitika', keywords: 'analitika qrafik statistika kpi' },
  { id: 'bell', label: 'Bildiriş', keywords: 'bildiris siqnal zeng' },
  { id: 'clock', label: 'Saat / Növbə', keywords: 'saat vaxt novbe sla' },
  { id: 'download', label: 'İxrac / Yüklə', keywords: 'ixrac yukle csv json' },
  { id: 'upload', label: 'İdxal / Göndər', keywords: 'idxal bulud fayl' },
  { id: 'star', label: 'Reytinq', keywords: 'reytinq keyfiyyet vip' },
  { id: 'zap', label: 'Sürətli / Enerji', keywords: 'suretli ildirim avtomatik' },
  { id: 'globe', label: 'Şəbəkə / Veb', keywords: 'sebeke internet sayt qlobal' },
  { id: 'briefcase', label: 'İş / Biznes', keywords: 'is elan sirket vezife' },
  { id: 'truck', label: 'Kuryer / Karqo', keywords: 'kuryer catdirilma neqliyyat yuk' },
  { id: 'store', label: 'Market', keywords: 'market magaza vitrin material' },
  { id: 'wrench', label: 'Usta / Təmir', keywords: 'usta temir texniki xidmet' },
  { id: 'lock', label: 'Kilid', keywords: 'kilid parol icaze mexfi' },
  { id: 'eye', label: 'Nəzarət / Baxış', keywords: 'nezaret baxis audit monitor' },
  { id: 'archive', label: 'Arxiv', keywords: 'arxiv tarixce ehtiyat' },
  { id: 'cpu', label: 'Sistem / Server', keywords: 'sistem server topologiya cpu' },
  { id: 'bot', label: 'AI Mühərrik', keywords: 'ai robot agent dedektiv' },
  { id: 'radar', label: 'Radar / Skayner', keywords: 'radar spidometr skan izleme' },
  { id: 'link', label: 'Keçid / Link', keywords: 'kecid link url elaqe' },
  { id: 'mail', label: 'Məktub', keywords: 'mektub e-poct bildiris' },
  { id: 'message', label: 'Canlı Çat', keywords: 'cat yazisma destek' },
  { id: 'camera', label: 'Foto / Sübut', keywords: 'foto sekil kamera qr' },
  { id: 'printer', label: 'Çap / Qaimə', keywords: 'cap printer resmi cek' },
  { id: 'award', label: 'Mükafat / Bonus', keywords: 'mukafat bonus kampaniya' },
  { id: 'compass', label: 'Naviqasiya', keywords: 'naviqasiya marşrut istiqamet' },
];

export const BLUEPRINT_LIVE_METRIC_META: Array<{
  id: BlueprintLiveMetricKey;
  label: string;
  unit: string;
}> = [
  { id: 'online_users', label: 'Qeydiyyatlı & Onlayn Üzvlər', unit: 'istifadəçi' },
  { id: 'active_jobs', label: 'Aktiv İş Elanları', unit: 'elan' },
  { id: 'market_orders', label: 'Material Sifarişləri', unit: 'sifariş' },
  { id: 'open_tickets', label: 'Operator Müraciətləri', unit: 'bilet' },
  { id: 'soc_threats', label: 'SOC Təhlükə & İnsidentlər', unit: 'qeyd' },
  { id: 'staff_exchanges', label: 'İdarə Heyəti Mübadiləsi (EX-)', unit: 'sənəd' },
  { id: 'archive_records', label: 'Arxiv Qeydləri', unit: 'arxiv' },
  { id: 'revenue_turnover', label: 'Ümumi Rəsmi Dövriyyə', unit: 'AZN' },
];

export const BLUEPRINT_STATUS_META: Record<
  BlueprintStatus,
  { label: string; badgeClass: string }
> = {
  waiting_spec: {
    label: 'Təlimat gözləyir',
    badgeClass: 'bg-amber-950/90 border-amber-500/70 text-amber-200',
  },
  spec_ready: {
    label: 'Təlimat yazılıb',
    badgeClass: 'bg-sky-950/90 border-sky-400/70 text-sky-200',
  },
  active: {
    label: 'Aktiv ✓',
    badgeClass: 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200',
  },
};

export function normalizeBlueprintContextKey(key: string): string {
  const trimmed = (key || 'global').trim();
  if (trimmed.startsWith('admin:staff_')) {
    return `staff:${trimmed.slice('admin:staff_'.length)}`;
  }
  return trimmed;
}

export function snapToBlueprintGrid(value: number, grid = 8): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value / grid) * grid;
}

export function loadCustomBlueprints(): CustomBlueprintElement[] {
  const list = storageGet<CustomBlueprintElement[]>(CUSTOM_BLUEPRINT_STORAGE_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveCustomBlueprints(
  items: CustomBlueprintElement[],
  actorUid?: string,
  auditSummary?: string
): void {
  storageSet(CUSTOM_BLUEPRINT_STORAGE_KEY, items);
  notifyStateChange();
  if (actorUid && auditSummary) {
    recordAuditEvent({
      actorUid,
      action: 'ADMIN_ACTION',
      targetId: CUSTOM_BLUEPRINT_STORAGE_KEY,
      summary: sanitizeText(auditSummary, 220),
    });
  }
}

export function getBlueprintsForContext(
  items: CustomBlueprintElement[],
  contextKey: string
): CustomBlueprintElement[] {
  const normTarget = normalizeBlueprintContextKey(contextKey);
  return items.filter((item) => normalizeBlueprintContextKey(item.contextKey) === normTarget);
}

export function isBlueprintVisibleToViewer(
  item: CustomBlueprintElement,
  viewer: {
    actorUid?: string;
    canEdit: boolean;
    isDesignActive: boolean;
    viewerRole?: string;
    isMobileViewport?: boolean;
  }
): boolean {
  if (viewer.isDesignActive && viewer.canEdit) {
    return !item.hidden;
  }
  if (item.hidden) return false;
  if (item.hideOnMobile && viewer.isMobileViewport) return false;

  const scope = item.visibilityScope || 'all';
  if (scope === 'all') return true;
  if (scope === 'draft_me') {
    return Boolean(viewer.actorUid && item.createdByUid === viewer.actorUid);
  }
  if (scope === 'admin_only') {
    return viewer.canEdit || viewer.viewerRole === 'admin' || viewer.viewerRole === 'super_admin';
  }
  if (scope === 'selected_roles') {
    if (viewer.canEdit) return true;
    const allowed = item.allowedRoles || [];
    return Boolean(viewer.viewerRole && allowed.includes(viewer.viewerRole));
  }
  return true;
}

export function computeAnchoredBlueprintBounds(
  item: CustomBlueprintElement,
  viewportW: number,
  viewportH: number
): { x: number; y: number; width: number; height: number } {
  const anchor = item.anchorMode || 'top_left';
  const w =
    anchor === 'stretch_x'
      ? Math.max(120, viewportW - 48)
      : Math.min(item.width, Math.max(48, viewportW - 16));
  const h = item.height;
  let x: number;
  let y = item.y;

  if (anchor === 'top_right') {
    x = Math.max(8, viewportW - w - 24);
  } else if (anchor === 'bottom_left') {
    x = 24;
    y = Math.max(56, viewportH - h - 24);
  } else if (anchor === 'bottom_right') {
    x = Math.max(8, viewportW - w - 24);
    y = Math.max(56, viewportH - h - 24);
  } else if (anchor === 'center') {
    x = Math.max(8, Math.round((viewportW - w) / 2));
    y = Math.max(56, Math.round((viewportH - h) / 2));
  } else if (anchor === 'stretch_x') {
    x = 24;
  } else {
    x = Math.max(4, Math.min(Math.max(4, viewportW - w - 4), item.x));
    y = Math.max(4, Math.min(Math.max(4, viewportH - h - 4), item.y));
  }

  return { x, y, width: w, height: h };
}

export interface SmartSnapGuideLine {
  orientation: 'vertical' | 'horizontal';
  posPx: number;
  label: string;
}

export interface SmartDistanceIndicator {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  distancePx: number;
}

export function computeSmartSnapResult(
  moving: { id: string; x: number; y: number; width: number; height: number },
  siblings: CustomBlueprintElement[],
  viewportW: number,
  viewportH: number,
  enableSnap: boolean,
  threshold = 7
): {
  snappedX: number;
  snappedY: number;
  guides: SmartSnapGuideLine[];
  distances: SmartDistanceIndicator[];
} {
  let snappedX = snapToBlueprintGrid(moving.x);
  let snappedY = snapToBlueprintGrid(moving.y);
  const guides: SmartSnapGuideLine[] = [];
  const distances: SmartDistanceIndicator[] = [];

  if (!enableSnap) {
    return { snappedX, snappedY, guides, distances };
  }

  const vpCenterX = Math.round(viewportW / 2);
  const vpCenterY = Math.round(viewportH / 2);
  const movingCenterX = moving.x + moving.width / 2;
  const movingCenterY = moving.y + moving.height / 2;

  if (Math.abs(movingCenterX - vpCenterX) <= threshold) {
    snappedX = Math.round(vpCenterX - moving.width / 2);
    guides.push({ orientation: 'vertical', posPx: vpCenterX, label: 'Ekran Mərkəzi X' });
  }
  if (Math.abs(movingCenterY - vpCenterY) <= threshold) {
    snappedY = Math.round(vpCenterY - moving.height / 2);
    guides.push({ orientation: 'horizontal', posPx: vpCenterY, label: 'Ekran Mərkəzi Y' });
  }

  for (const sib of siblings) {
    if (sib.id === moving.id || sib.hidden) continue;
    const sibRight = sib.x + sib.width;
    const sibBottom = sib.y + sib.height;
    const sibCx = sib.x + sib.width / 2;
    const sibCy = sib.y + sib.height / 2;

    if (Math.abs(moving.x - sib.x) <= threshold) {
      snappedX = sib.x;
      guides.push({ orientation: 'vertical', posPx: sib.x, label: `${sib.code} Sol` });
    } else if (Math.abs(moving.x + moving.width - sibRight) <= threshold) {
      snappedX = sibRight - moving.width;
      guides.push({ orientation: 'vertical', posPx: sibRight, label: `${sib.code} Sağ` });
    } else if (Math.abs(movingCenterX - sibCx) <= threshold) {
      snappedX = Math.round(sibCx - moving.width / 2);
      guides.push({ orientation: 'vertical', posPx: Math.round(sibCx), label: `${sib.code} Mərkəz` });
    }

    if (Math.abs(moving.y - sib.y) <= threshold) {
      snappedY = sib.y;
      guides.push({ orientation: 'horizontal', posPx: sib.y, label: `${sib.code} Üst` });
    } else if (Math.abs(moving.y + moving.height - sibBottom) <= threshold) {
      snappedY = sibBottom - moving.height;
      guides.push({ orientation: 'horizontal', posPx: sibBottom, label: `${sib.code} Alt` });
    } else if (Math.abs(movingCenterY - sibCy) <= threshold) {
      snappedY = Math.round(sibCy - moving.height / 2);
      guides.push({ orientation: 'horizontal', posPx: Math.round(sibCy), label: `${sib.code} Mərkəz` });
    }

    // Horizontal edge-to-edge distance when vertically overlapping/near
    const vertOverlap =
      Math.min(snappedY + moving.height, sibBottom) - Math.max(snappedY, sib.y) > -48;
    if (vertOverlap) {
      if (snappedX >= sibRight && snappedX - sibRight <= 180) {
        const midY = Math.round((snappedY + moving.height / 2 + sibCy) / 2);
        distances.push({
          x1: sibRight,
          y1: midY,
          x2: snappedX,
          y2: midY,
          distancePx: Math.round(snappedX - sibRight),
        });
      } else if (sib.x >= snappedX + moving.width && sib.x - (snappedX + moving.width) <= 180) {
        const midY = Math.round((snappedY + moving.height / 2 + sibCy) / 2);
        distances.push({
          x1: snappedX + moving.width,
          y1: midY,
          x2: sib.x,
          y2: midY,
          distancePx: Math.round(sib.x - (snappedX + moving.width)),
        });
      }
    }
  }

  return {
    snappedX: Math.max(0, snappedX),
    snappedY: Math.max(0, snappedY),
    guides: guides.slice(0, 4),
    distances: distances.slice(0, 2),
  };
}

export function alignBlueprintElements(
  items: CustomBlueprintElement[],
  contextKey: string,
  mode: 'left' | 'center_x' | 'right' | 'top' | 'center_y' | 'bottom'
): CustomBlueprintElement[] {
  const scoped = getBlueprintsForContext(items, contextKey).filter((i) => !i.locked && !i.hidden);
  if (scoped.length < 2) return items;

  const minX = Math.min(...scoped.map((i) => i.x));
  const maxRight = Math.max(...scoped.map((i) => i.x + i.width));
  const midX = Math.round((minX + maxRight) / 2);
  const minY = Math.min(...scoped.map((i) => i.y));
  const maxBottom = Math.max(...scoped.map((i) => i.y + i.height));
  const midY = Math.round((minY + maxBottom) / 2);
  const targetIds = new Set(scoped.map((i) => i.id));

  return items.map((item) => {
    if (!targetIds.has(item.id)) return item;
    let nextX = item.x;
    let nextY = item.y;
    if (mode === 'left') nextX = minX;
    if (mode === 'center_x') nextX = snapToBlueprintGrid(midX - item.width / 2);
    if (mode === 'right') nextX = snapToBlueprintGrid(maxRight - item.width);
    if (mode === 'top') nextY = minY;
    if (mode === 'center_y') nextY = snapToBlueprintGrid(midY - item.height / 2);
    if (mode === 'bottom') nextY = snapToBlueprintGrid(maxBottom - item.height);
    return { ...item, x: Math.max(0, nextX), y: Math.max(0, nextY), updatedAtIso: new Date().toISOString() };
  });
}

export function distributeBlueprintElements(
  items: CustomBlueprintElement[],
  contextKey: string,
  axis: 'horizontal' | 'vertical'
): CustomBlueprintElement[] {
  const scoped = getBlueprintsForContext(items, contextKey)
    .filter((i) => !i.locked && !i.hidden)
    .sort((a, b) => (axis === 'horizontal' ? a.x - b.x : a.y - b.y));
  if (scoped.length < 3) return items;

  if (axis === 'horizontal') {
    const startX = scoped[0].x;
    const endRight = scoped[scoped.length - 1].x + scoped[scoped.length - 1].width;
    const totalW = scoped.reduce((s, it) => s + it.width, 0);
    const gap = Math.max(8, Math.round((endRight - startX - totalW) / (scoped.length - 1)));
    let cursor = startX;
    const posMap = new Map<string, number>();
    for (const it of scoped) {
      posMap.set(it.id, snapToBlueprintGrid(cursor));
      cursor += it.width + gap;
    }
    return items.map((it) =>
      posMap.has(it.id) ? { ...it, x: posMap.get(it.id)!, updatedAtIso: new Date().toISOString() } : it
    );
  }

  const startY = scoped[0].y;
  const endBottom = scoped[scoped.length - 1].y + scoped[scoped.length - 1].height;
  const totalH = scoped.reduce((s, it) => s + it.height, 0);
  const gap = Math.max(8, Math.round((endBottom - startY - totalH) / (scoped.length - 1)));
  let cursor = startY;
  const posMap = new Map<string, number>();
  for (const it of scoped) {
    posMap.set(it.id, snapToBlueprintGrid(cursor));
    cursor += it.height + gap;
  }
  return items.map((it) =>
    posMap.has(it.id) ? { ...it, y: posMap.get(it.id)!, updatedAtIso: new Date().toISOString() } : it
  );
}

const CODE_PREFIX_BY_KIND: Record<BlueprintElementKind, string> = {
  button: 'WL-BTN-',
  section: 'WL-SEC-',
  kpi_card: 'WL-KPI-',
  mini_gauge: 'WL-GAU-',
  input_box: 'WL-INP-',
  mini_table: 'WL-TBL-',
  media_banner: 'WL-BNR-',
  live_clock: 'WL-CLK-',
};

function getNextCode(items: CustomBlueprintElement[], kind: BlueprintElementKind): string {
  const prefix = CODE_PREFIX_BY_KIND[kind] || 'WL-ELM-';
  let maxNum = 0;
  for (const item of items) {
    if (item.code.startsWith(prefix)) {
      const parsed = Number.parseInt(item.code.slice(prefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxNum) maxNum = parsed;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(2, '0')}`;
}

export function createBlueprintElement(
  items: CustomBlueprintElement[],
  params: {
    kind: BlueprintElementKind;
    buttonVariant?: BlueprintButtonVariant;
    contextKey: string;
    contextLabel: string;
    label?: string;
    bodyText?: string;
    functionalSpec?: string;
    icon?: BlueprintIconName;
    tone?: BlueprintColorTone;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    customStyle?: UniversalItemStyle;
    liveAction?: BlueprintLiveAction;
    liveMetricKey?: BlueprintLiveMetricKey;
    visibilityScope?: BlueprintVisibilityScope;
    allowedRoles?: string[];
    anchorMode?: BlueprintAnchorMode;
    hideOnMobile?: boolean;
    zIndexOffset?: number;
    groupTag?: string;
    createdByUid: string;
  }
): { nextItems: CustomBlueprintElement[]; created: CustomBlueprintElement } {
  const normKey = normalizeBlueprintContextKey(params.contextKey);
  const existingInScreen = getBlueprintsForContext(items, normKey).length;
  const variant = params.buttonVariant || 'primary';
  const variantMeta =
    BLUEPRINT_BUTTON_VARIANTS.find((v) => v.id === variant) || BLUEPRINT_BUTTON_VARIANTS[0];
  const widgetMeta = BLUEPRINT_WIDGET_KINDS.find((w) => w.id === params.kind);

  const defaultW =
    params.width ??
    (widgetMeta ? widgetMeta.defaultW : params.kind === 'section' ? 320 : variantMeta.defaultW);
  const defaultH =
    params.height ??
    (widgetMeta ? widgetMeta.defaultH : params.kind === 'section' ? 160 : variantMeta.defaultH);
  const stagger = (existingInScreen % 6) * 24;
  const vpW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vpH = typeof window !== 'undefined' ? window.innerHeight : 720;
  const baseX = snapToBlueprintGrid(
    Math.max(24, Math.min(vpW - defaultW - 24, params.x ?? Math.round(vpW * 0.34) + stagger))
  );
  const baseY = snapToBlueprintGrid(
    Math.max(72, Math.min(vpH - defaultH - 24, params.y ?? Math.round(vpH * 0.24) + stagger))
  );

  const code = getNextCode(items, params.kind);
  const nowIso = new Date().toISOString();
  const cleanSpec = sanitizeText(params.functionalSpec || '', 1200);
  const defaultLabel = widgetMeta
    ? widgetMeta.label
    : params.kind === 'section'
      ? `Yeni Bölmə (${code})`
      : `${variantMeta.label}`;

  const hasLiveAction = Boolean(params.liveAction && params.liveAction.kind !== 'none');
  const computedStatus: BlueprintStatus =
    hasLiveAction || Boolean(widgetMeta)
      ? 'active'
      : cleanSpec.trim().length > 0
        ? 'spec_ready'
        : 'waiting_spec';

  const created: CustomBlueprintElement = {
    id: `bp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    code,
    kind: params.kind,
    buttonVariant: variant,
    contextKey: normKey,
    contextLabel: sanitizeText(params.contextLabel || normKey, 80),
    label: sanitizeText(params.label || defaultLabel, 80) || defaultLabel,
    bodyText: sanitizeText(params.bodyText || '', 800),
    functionalSpec: cleanSpec,
    icon:
      params.icon ||
      (widgetMeta ? widgetMeta.defaultIcon : params.kind === 'section' ? 'layers' : 'sparkles'),
    tone:
      params.tone ||
      (widgetMeta
        ? widgetMeta.defaultTone
        : variant === 'warning'
          ? 'gold'
          : params.kind === 'section'
            ? 'slate'
            : 'emerald'),
    x: baseX,
    y: baseY,
    width: snapToBlueprintGrid(defaultW),
    height: snapToBlueprintGrid(defaultH),
    locked: false,
    status: computedStatus,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    createdByUid: params.createdByUid,
    customStyle: params.customStyle,
    liveAction: params.liveAction,
    liveMetricKey: params.liveMetricKey || (widgetMeta ? 'online_users' : undefined),
    visibilityScope: params.visibilityScope || 'all',
    allowedRoles: params.allowedRoles,
    anchorMode: params.anchorMode || 'top_left',
    hideOnMobile: params.hideOnMobile ?? false,
    zIndexOffset: params.zIndexOffset ?? 0,
    hidden: false,
    groupTag: params.groupTag,
  };

  return {
    nextItems: [...items, created],
    created,
  };
}

export function duplicateBlueprintElement(
  items: CustomBlueprintElement[],
  id: string,
  actorUid: string
): { nextItems: CustomBlueprintElement[]; created: CustomBlueprintElement | null } {
  const source = items.find((item) => item.id === id);
  if (!source) return { nextItems: items, created: null };
  const code = getNextCode(items, source.kind);
  const nowIso = new Date().toISOString();
  const clone: CustomBlueprintElement = {
    ...source,
    id: `bp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    code,
    x: snapToBlueprintGrid(source.x + 24),
    y: snapToBlueprintGrid(source.y + 24),
    locked: false,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    createdByUid: actorUid,
  };
  return {
    nextItems: [...items, clone],
    created: clone,
  };
}

export function updateBlueprintElement(
  items: CustomBlueprintElement[],
  id: string,
  patch: Partial<
    Pick<
      CustomBlueprintElement,
      | 'label'
      | 'bodyText'
      | 'functionalSpec'
      | 'buttonVariant'
      | 'icon'
      | 'tone'
      | 'x'
      | 'y'
      | 'width'
      | 'height'
      | 'locked'
      | 'status'
      | 'liveAction'
      | 'liveMetricKey'
      | 'visibilityScope'
      | 'allowedRoles'
      | 'anchorMode'
      | 'hideOnMobile'
      | 'zIndexOffset'
      | 'hidden'
      | 'groupTag'
    >
  > & { customStyle?: UniversalItemStyle | null }
): CustomBlueprintElement[] {
  return items.map((item) => {
    if (item.id !== id) return item;
    const isBoxKind = item.kind !== 'button';
    const minW = isBoxKind ? 120 : 48;
    const minH = isBoxKind ? 48 : 32;
    const nextSpec =
      patch.functionalSpec !== undefined
        ? sanitizeText(patch.functionalSpec, 1200)
        : item.functionalSpec;
    const nextLiveAction =
      patch.liveAction !== undefined ? patch.liveAction : item.liveAction;
    const hasLiveAction = Boolean(nextLiveAction && nextLiveAction.kind !== 'none');
    const nextStatus: BlueprintStatus =
      patch.status !== undefined
        ? patch.status
        : hasLiveAction || item.status === 'active'
          ? 'active'
          : nextSpec.trim().length > 0
            ? 'spec_ready'
            : 'waiting_spec';
    const nextCustomStyle =
      patch.customStyle === null
        ? undefined
        : patch.customStyle !== undefined
          ? patch.customStyle
          : item.customStyle;
    const nextZ =
      patch.zIndexOffset !== undefined
        ? Math.max(-10, Math.min(50, Math.round(patch.zIndexOffset)))
        : item.zIndexOffset ?? 0;

    return {
      ...item,
      label: patch.label !== undefined ? sanitizeText(patch.label, 80) || item.label : item.label,
      bodyText: patch.bodyText !== undefined ? sanitizeText(patch.bodyText, 800) : item.bodyText,
      functionalSpec: nextSpec,
      buttonVariant: patch.buttonVariant ?? item.buttonVariant,
      icon: patch.icon ?? item.icon,
      tone: patch.tone ?? item.tone,
      x: patch.x !== undefined ? Math.max(0, snapToBlueprintGrid(patch.x)) : item.x,
      y: patch.y !== undefined ? Math.max(0, snapToBlueprintGrid(patch.y)) : item.y,
      width: patch.width !== undefined ? Math.max(minW, snapToBlueprintGrid(patch.width)) : item.width,
      height:
        patch.height !== undefined ? Math.max(minH, snapToBlueprintGrid(patch.height)) : item.height,
      locked: patch.locked ?? item.locked,
      status: nextStatus,
      customStyle: nextCustomStyle,
      liveAction: nextLiveAction,
      liveMetricKey: patch.liveMetricKey ?? item.liveMetricKey,
      visibilityScope: patch.visibilityScope ?? item.visibilityScope,
      allowedRoles: patch.allowedRoles ?? item.allowedRoles,
      anchorMode: patch.anchorMode ?? item.anchorMode,
      hideOnMobile: patch.hideOnMobile ?? item.hideOnMobile,
      zIndexOffset: nextZ,
      hidden: patch.hidden ?? item.hidden,
      groupTag: patch.groupTag !== undefined ? sanitizeText(patch.groupTag, 32) : item.groupTag,
      updatedAtIso: new Date().toISOString(),
    };
  });
}

export function deleteBlueprintElement(
  items: CustomBlueprintElement[],
  id: string
): CustomBlueprintElement[] {
  return items.filter((item) => item.id !== id);
}

export function formatBlueprintPlanMarkdown(
  items: CustomBlueprintElement[],
  contextKey: string,
  contextLabel: string
): string {
  const scoped = getBlueprintsForContext(items, contextKey);
  if (scoped.length === 0) {
    return `## ${contextLabel} (${normalizeBlueprintContextKey(contextKey)})\nHeç bir əlavə düymə və ya bölmə yaradılmayıb.`;
  }
  const lines = [
    `## ${contextLabel} (\`${normalizeBlueprintContextKey(contextKey)}\`) — Pult Planı (${scoped.length} element)`,
    '',
  ];
  for (const el of scoped) {
    const widgetMeta = BLUEPRINT_WIDGET_KINDS.find((w) => w.id === el.kind);
    const kindLabel = widgetMeta
      ? `Vidjet (${widgetMeta.label})`
      : el.kind === 'button'
        ? `Düymə (${el.buttonVariant})`
        : 'Bölmə';
    const statusLabel = BLUEPRINT_STATUS_META[el.status].label;
    lines.push(
      `### ${el.code} · ${el.label} [${kindLabel} · ${statusLabel}]`,
      `- **Yer:** x=${el.x}px, y=${el.y}px · **Ölçü:** ${el.width}×${el.height}px · **Rəng:** ${el.tone} · **İkon:** ${el.icon}`
    );
    if (el.liveAction && el.liveAction.kind !== 'none') {
      lines.push(`- **Canlı Funksiya:** ${el.liveAction.kind} → ${el.liveAction.target}`);
    }
    if (el.bodyText.trim()) {
      lines.push(`- **Bölmə daxili yazı:** ${el.bodyText.trim()}`);
    }
    lines.push(
      `- **Funksiya təlimatı:** ${el.functionalSpec.trim() || '(Hələ təlimat yazılmayıb)'}`,
      ''
    );
  }
  return lines.join('\n');
}
