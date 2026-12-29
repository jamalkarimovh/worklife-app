import { recordAuditEvent, sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { notifyStateChange } from '../../services/store/eventBus.ts';
import type { UniversalItemStyle } from './universalLayoutStore.ts';

export const CUSTOM_BLUEPRINT_STORAGE_KEY = 'worklife_custom_blueprint_v1';

export type BlueprintElementKind = 'button' | 'section';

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
  | 'layers';

export type BlueprintStatus = 'waiting_spec' | 'spec_ready' | 'active';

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
}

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

export const BLUEPRINT_ICON_LIST: Array<{ id: BlueprintIconName; label: string }> = [
  { id: 'sparkles', label: 'Ulduz' },
  { id: 'phone', label: 'Zəng' },
  { id: 'map', label: 'Xəritə' },
  { id: 'file', label: 'Sənəd' },
  { id: 'check', label: 'Təsdiq' },
  { id: 'filter', label: 'Filtr' },
  { id: 'search', label: 'Axtarış' },
  { id: 'alert', label: 'Xəbərdarlıq' },
  { id: 'table', label: 'Cədvəl' },
  { id: 'send', label: 'Göndər' },
  { id: 'settings', label: 'Ayar' },
  { id: 'layers', label: 'Bölmə' },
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

function getNextCode(items: CustomBlueprintElement[], kind: BlueprintElementKind): string {
  const prefix = kind === 'button' ? 'WL-BTN-' : 'WL-SEC-';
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
    createdByUid: string;
  }
): { nextItems: CustomBlueprintElement[]; created: CustomBlueprintElement } {
  const normKey = normalizeBlueprintContextKey(params.contextKey);
  const existingInScreen = getBlueprintsForContext(items, normKey).length;
  const variant = params.buttonVariant || 'primary';
  const variantMeta =
    BLUEPRINT_BUTTON_VARIANTS.find((v) => v.id === variant) || BLUEPRINT_BUTTON_VARIANTS[0];

  const defaultW = params.width ?? (params.kind === 'section' ? 320 : variantMeta.defaultW);
  const defaultH = params.height ?? (params.kind === 'section' ? 160 : variantMeta.defaultH);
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
  const defaultLabel =
    params.kind === 'section' ? `Yeni Bölmə (${code})` : `${variantMeta.label}`;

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
    icon: params.icon || (params.kind === 'section' ? 'layers' : 'sparkles'),
    tone: params.tone || (variant === 'warning' ? 'gold' : params.kind === 'section' ? 'slate' : 'emerald'),
    x: baseX,
    y: baseY,
    width: snapToBlueprintGrid(defaultW),
    height: snapToBlueprintGrid(defaultH),
    locked: false,
    status: cleanSpec.trim().length > 0 ? 'spec_ready' : 'waiting_spec',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    createdByUid: params.createdByUid,
    customStyle: params.customStyle,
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
    >
  > & { customStyle?: UniversalItemStyle | null }
): CustomBlueprintElement[] {
  return items.map((item) => {
    if (item.id !== id) return item;
    const minW = item.kind === 'section' ? 140 : 48;
    const minH = item.kind === 'section' ? 88 : 32;
    const nextSpec =
      patch.functionalSpec !== undefined
        ? sanitizeText(patch.functionalSpec, 1200)
        : item.functionalSpec;
    const nextStatus: BlueprintStatus =
      patch.status !== undefined
        ? patch.status
        : item.status === 'active'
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
    const kindLabel = el.kind === 'button' ? `Düymə (${el.buttonVariant})` : 'Bölmə';
    const statusLabel = BLUEPRINT_STATUS_META[el.status].label;
    lines.push(
      `### ${el.code} · ${el.label} [${kindLabel} · ${statusLabel}]`,
      `- **Yer:** x=${el.x}px, y=${el.y}px · **Ölçü:** ${el.width}×${el.height}px · **Rəng:** ${el.tone} · **İkon:** ${el.icon}`
    );
    if (el.kind === 'section' && el.bodyText.trim()) {
      lines.push(`- **Bölmə daxili yazı:** ${el.bodyText.trim()}`);
    }
    lines.push(
      `- **Funksiya təlimatı:** ${el.functionalSpec.trim() || '(Hələ təlimat yazılmayıb)'}`,
      ''
    );
  }
  return lines.join('\n');
}
