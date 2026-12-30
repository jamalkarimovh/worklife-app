import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import {
  AlignCenter,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookmarkPlus,
  Bot,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCopy,
  ClipboardPaste,
  Droplets,
  Eye,
  Grid3X3,
  GripHorizontal,
  Hand,
  History,
  Layers,
  LayoutGrid,
  Magnet,
  Maximize2,
  Minus,
  MonitorSmartphone,
  Move,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  SplitSquareHorizontal,
  SquarePlus,
  Undo2,
  X,
} from 'lucide-react';
import {
  loadAdminConfig,
  saveAdminConfig,
  subscribeWorkLifeState,
} from '../../services/worklifeStore.ts';
import { CustomBlueprintCanvas } from './CustomBlueprintCanvas.tsx';
import {
  BLUEPRINT_BUTTON_VARIANTS,
  BLUEPRINT_COLOR_TONES,
  BLUEPRINT_ICON_LIST,
  BLUEPRINT_WIDGET_KINDS,
  createBlueprintElement,
  deleteBlueprintElement,
  duplicateBlueprintElement,
  formatBlueprintPlanMarkdown,
  getBlueprintsForContext,
  loadCustomBlueprints,
  saveCustomBlueprints,
  updateBlueprintElement,
  type BlueprintButtonVariant,
  type BlueprintColorTone,
  type BlueprintElementKind,
  type BlueprintIconName,
  type CustomBlueprintElement,
} from './customBlueprintStore.ts';
import { PultHelpBadge, type PultHelpKey } from './pultHelpCatalog.tsx';
import { PultStyleEditorPanel } from './PultStyleEditorPanel.tsx';
import { PultSuperDrawers, type PultSuperTab } from './PultSuperDrawers.tsx';
import { saveElementAsPultTemplate } from './pultSuperStore.ts';
import {
  addCustomButtonToContext,
  alignUniversalZoneOffsets,
  captureComputedStyleFromElement,
  cyclePastedItemSize,
  cycleUniversalItemOpacity,
  cycleUniversalItemSize,
  getDefaultUniversalUiLayout,
  inferActionSpecForElement,
  listUniversalHiddenItems,
  loadDpadPos,
  loadFloatingDesignPos,
  loadUniversalUiLayout,
  nudgePastedItemOffset,
  nudgeUniversalGroupOffsets,
  nudgeUniversalItemOffset,
  pasteUniversalItem,
  publishUniversalLayoutForManagement,
  removePastedItem,
  reorderUniversalZoneItem,
  resetUniversalItemOffset,
  resetUniversalItemStyle,
  resetUniversalZone,
  resolveStyleToCssProperties,
  saveDpadPos,
  saveFloatingDesignPos,
  saveUniversalUiLayout,
  setUniversalItemStyle,
  stepUniversalZoneItem,
  subscribeUniversalLayout,
  toggleUniversalHiddenItem,
  UNIVERSAL_QUICK_ADD_PRESETS,
  type UniversalActionSpec,
  type UniversalItemStyle,
  type UniversalSize,
  type UniversalUiLayoutMap,
} from './universalLayoutStore.ts';

interface ResolvedZone {
  zoneId: string;
  container: HTMLElement;
  items: Array<{
    itemKey: string;
    label: string;
    testId?: string;
    el: HTMLElement;
  }>;
}

interface SelectedUniversalItem {
  zoneId: string;
  itemKey: string;
  testId?: string;
  label: string;
  siblingKeys: string[];
}

interface HeldUniversalItem {
  sourceZoneId: string;
  sourceItemKey: string;
  sourceTestId?: string;
  label: string;
  actionSpec: UniversalActionSpec;
}

function deriveLabelForElement(el: HTMLElement, fallbackKey: string): string {
  const explicit = el.dataset.wlLabel || el.getAttribute('aria-label');
  if (explicit && explicit.trim()) return explicit.trim().slice(0, 40);
  const heading = el.querySelector<HTMLElement>('h1, h2, h3, strong, p');
  const headingText = heading?.textContent?.replace(/\s+/g, ' ').trim();
  if (headingText && headingText.length >= 2) return headingText.slice(0, 38);
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
  if (text) return text.slice(0, 38);
  return fallbackKey;
}

function isInteractiveOrCardChild(el: HTMLElement): boolean {
  const tag = el.tagName;
  if (
    tag === 'BUTTON' ||
    tag === 'A' ||
    tag === 'INPUT' ||
    tag === 'SELECT' ||
    tag === 'SECTION' ||
    tag === 'ARTICLE' ||
    tag === 'ASIDE' ||
    tag === 'HEADER' ||
    tag === 'FORM'
  ) {
    return true;
  }
  if (el.dataset.wlItem) return true;
  const tid = el.dataset.testid || '';
  if (tid) return true;
  if (el.closest('[data-testid="auth-screen-root"]') && el.querySelector('input, button, select')) {
    return true;
  }
  const cls = typeof el.className === 'string' ? el.className : '';
  return (
    cls.includes('cursor-pointer') ||
    cls.includes('wl-cockpit-card') ||
    cls.includes('wl-cockpit-subcard') ||
    (cls.includes('rounded-') && (cls.includes('border') || cls.includes('bg-') || cls.includes('p-')))
  );
}

function isProtectedZoneContainer(el: HTMLElement): boolean {
  if (el.closest('[data-wl-design-chrome="true"]')) return true;
  if (el.closest('[data-testid="universal-pasted-dock"]')) return true;
  if (el.closest('[data-testid="admin-layout-edit-toolbar"]')) return true;
  if (el.closest('[data-testid="admin-folder-modal"]')) return true;
  const tid = el.dataset.testid || '';
  if (tid === 'admin-menu-app-grid') return true;
  if (el.closest('[data-testid="admin-menu-app-grid"]')) return true;
  return false;
}

function discoverEditableZones(rootEl: HTMLElement, contextKey: string): ResolvedZone[] {
  const zones: ResolvedZone[] = [];
  const seenContainers = new Set<HTMLElement>();

  const registerZone = (container: HTMLElement, zoneId: string) => {
    if (seenContainers.has(container) || isProtectedZoneContainer(container)) return;
    const directChildren = Array.from(container.children).filter(
      (c): c is HTMLElement => c instanceof HTMLElement && !c.closest('[data-wl-design-chrome="true"]')
    );
    if (directChildren.length < 1 || directChildren.length > 40) return;
    seenContainers.add(container);

    const usedKeys = new Set<string>();
    const items = directChildren.map((child, idx) => {
      const baseKey = child.dataset.wlItem || child.dataset.testid || `item_${idx}`;
      let itemKey = baseKey;
      if (usedKeys.has(itemKey)) {
        itemKey = `${baseKey}_${idx}`;
      }
      usedKeys.add(itemKey);
      return {
        itemKey,
        testId: child.dataset.testid || undefined,
        label: deriveLabelForElement(child, itemKey),
        el: child,
      };
    });

    zones.push({ zoneId, container, items });
  };

  const explicitZones = rootEl.querySelectorAll<HTMLElement>('[data-wl-zone]');
  explicitZones.forEach((el, idx) => {
    const zoneId = el.dataset.wlZone || `${contextKey}::explicit_${idx}`;
    registerZone(el, zoneId);
  });

  const candidates = rootEl.querySelectorAll<HTMLElement>(
    'nav[aria-label="Main navigation"], header, section, aside, article, main, main div, [data-testid="admin-dashboard-modal"] div, [data-testid="admin-main-content"] div, [data-testid="admin-left-sidebar"] div, [data-testid="admin-bottom-nav"] div, [data-testid="auth-screen-root"] div, [data-testid="auth-screen-root"] form'
  );
  let autoIdx = 0;
  candidates.forEach((el) => {
    if (seenContainers.has(el) || isProtectedZoneContainer(el)) return;
    const direct = Array.from(el.children).filter(
      (c): c is HTMLElement => c instanceof HTMLElement
    );
    if (direct.length < 1 || direct.length > 40) return;
    const interactiveCount = direct.filter(isInteractiveOrCardChild).length;
    if (interactiveCount < 1) return;
    const cls = typeof el.className === 'string' ? el.className : '';
    const hasZoneHint = Boolean(el.dataset.testid);
    const isLayoutGroup =
      el.tagName === 'NAV' ||
      el.tagName === 'HEADER' ||
      el.tagName === 'SECTION' ||
      el.tagName === 'ASIDE' ||
      el.tagName === 'MAIN' ||
      cls.includes('grid') ||
      cls.includes('flex') ||
      cls.includes('space-y-') ||
      hasZoneHint;
    if (!isLayoutGroup) return;
    if (direct.length === 1 && !hasZoneHint) return;

    const tid = el.dataset.testid;
    const zoneId = tid ? `zone:${tid}` : `${contextKey}::auto_${autoIdx++}`;
    registerZone(el, zoneId);
  });

  return zones;
}

function applyUniversalLayoutToDom(
  rootEl: HTMLElement,
  layout: UniversalUiLayoutMap,
  contextKey: string,
  isEditMode: boolean,
  selected: SelectedUniversalItem | null,
  shiftTargetKey: { zoneId: string; itemKey: string } | null,
  heldRef?: { sourceZoneId: string; sourceItemKey: string } | null,
  groupItems?: Array<{ zoneId: string; itemKey: string }>
): ResolvedZone[] {
  const zones = discoverEditableZones(rootEl, contextKey);

  rootEl
    .querySelectorAll<HTMLElement>('[data-wl-offset-parent="1"]')
    .forEach((anc) => anc.removeAttribute('data-wl-offset-parent'));

  if (!isEditMode) {
    rootEl
      .querySelectorAll<HTMLElement>(
        '[data-wl-editable-item="true"], [data-wl-universal-selected="true"], [data-wl-universal-shift-target="true"], [data-wl-lifted="true"]'
      )
      .forEach((el) => {
        el.removeAttribute('data-wl-editable-item');
        el.removeAttribute('data-wl-universal-selected');
        el.removeAttribute('data-wl-universal-shift-target');
        el.removeAttribute('data-wl-lifted');
      });
  }

  for (const zone of zones) {
    const override = layout.zones[zone.zoneId];
    const orderList = override?.order ?? [];
    const hiddenSet = new Set(override?.hidden ?? []);
    const sizes = override?.sizes ?? {};
    const offsets = override?.offsets ?? {};
    const opacities = override?.opacities ?? {};
    const cls = typeof zone.container.className === 'string' ? zone.container.className : '';
    const needsStackFlex =
      Boolean(override && override.order.length > 0) &&
      !cls.includes('grid') &&
      !cls.includes('flex') &&
      !cls.includes('inline-flex');

    if (needsStackFlex) {
      zone.container.setAttribute('data-wl-stack-flex', '1');
    } else if (zone.container.hasAttribute('data-wl-stack-flex')) {
      zone.container.removeAttribute('data-wl-stack-flex');
    }

    zone.items.forEach((item, defaultIdx) => {
      item.el.dataset.wlResolvedZone = zone.zoneId;
      item.el.dataset.wlResolvedKey = item.itemKey;
      item.el.dataset.wlResolvedLabel = item.label;
      if (item.testId) {
        item.el.dataset.wlResolvedTestid = item.testId;
      }

      if (isEditMode) {
        item.el.setAttribute('data-wl-editable-item', 'true');
        const isGroupSelected = Boolean(
          groupItems?.some((g) => g.zoneId === zone.zoneId && g.itemKey === item.itemKey)
        );
        if (
          (selected &&
            selected.zoneId === zone.zoneId &&
            selected.itemKey === item.itemKey) ||
          isGroupSelected
        ) {
          item.el.setAttribute('data-wl-universal-selected', 'true');
        } else {
          item.el.removeAttribute('data-wl-universal-selected');
        }
        if (
          heldRef &&
          heldRef.sourceZoneId === zone.zoneId &&
          heldRef.sourceItemKey === item.itemKey
        ) {
          item.el.setAttribute('data-wl-lifted', 'true');
        } else {
          item.el.removeAttribute('data-wl-lifted');
        }
        if (
          shiftTargetKey &&
          shiftTargetKey.zoneId === zone.zoneId &&
          shiftTargetKey.itemKey === item.itemKey
        ) {
          item.el.setAttribute('data-wl-universal-shift-target', 'true');
        } else {
          item.el.removeAttribute('data-wl-universal-shift-target');
        }
      }

      if (override && orderList.length > 0) {
        const pos = orderList.indexOf(item.itemKey);
        item.el.style.order = String(pos === -1 ? 100 + defaultIdx : pos);
      } else if (item.el.style.order) {
        item.el.style.order = '';
      }

      if (hiddenSet.has(item.itemKey)) {
        item.el.style.display = 'none';
        item.el.dataset.wlHiddenByDesign = '1';
      } else if (item.el.dataset.wlHiddenByDesign === '1') {
        item.el.style.display = '';
        delete item.el.dataset.wlHiddenByDesign;
      }

      const sz = sizes[item.itemKey];
      if (sz === 'sm' || sz === 'lg') {
        item.el.setAttribute('data-wl-size', sz);
      } else if (item.el.hasAttribute('data-wl-size')) {
        item.el.removeAttribute('data-wl-size');
      }

      const stylesMap = override?.styles ?? {};
      const customStyle = stylesMap[item.itemKey];
      const MANAGED_CSS_KEYS: Array<keyof CSSStyleDeclaration> = [
        'width',
        'height',
        'background',
        'backgroundColor',
        'color',
        'borderWidth',
        'borderStyle',
        'borderColor',
        'borderRadius',
        'fontSize',
        'fontWeight',
        'textAlign',
        'padding',
        'boxShadow',
        'backdropFilter',
      ];
      if (customStyle && Object.keys(customStyle).length > 0) {
        const cssMap = resolveStyleToCssProperties(customStyle);
        for (const k of MANAGED_CSS_KEYS) {
          const v = cssMap[k as string];
          item.el.style.setProperty(
            String(k).replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`),
            v ?? ''
          );
        }
        for (const clsName of ['wl-pult-anim-lift', 'wl-pult-anim-pulse', 'wl-pult-anim-shimmer', 'wl-pult-anim-press']) {
          item.el.classList.remove(clsName);
        }
        if (customStyle.hoverAnim && customStyle.hoverAnim !== 'none') {
          item.el.classList.add(`wl-pult-anim-${customStyle.hoverAnim}`);
        }
        item.el.dataset.wlCustomStyleApplied = '1';
      } else if (item.el.dataset.wlCustomStyleApplied === '1') {
        for (const k of MANAGED_CSS_KEYS) {
          item.el.style.removeProperty(
            String(k).replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`)
          );
        }
        for (const clsName of ['wl-pult-anim-lift', 'wl-pult-anim-pulse', 'wl-pult-anim-shimmer', 'wl-pult-anim-press']) {
          item.el.classList.remove(clsName);
        }
        delete item.el.dataset.wlCustomStyleApplied;
      }

      const opacityVal =
        customStyle?.opacityPct !== undefined && customStyle.opacityPct < 100
          ? Number((customStyle.opacityPct / 100).toFixed(2))
          : opacities[item.itemKey];
      if (typeof opacityVal === 'number' && opacityVal < 1) {
        item.el.style.opacity = String(opacityVal);
        item.el.dataset.wlOpacityApplied = '1';
      } else if (item.el.dataset.wlOpacityApplied === '1') {
        item.el.style.opacity = '';
        delete item.el.dataset.wlOpacityApplied;
      }

      const off = offsets[item.itemKey];
      const scaleVal =
        customStyle?.scalePct !== undefined && customStyle.scalePct !== 100
          ? Number((customStyle.scalePct / 100).toFixed(2))
          : 1;
      const transformParts: string[] = [];
      if (off && (off.x !== 0 || off.y !== 0)) {
        transformParts.push(`translate(${off.x}px, ${off.y}px)`);
      }
      if (scaleVal !== 1) {
        transformParts.push(`scale(${scaleVal})`);
      }
      if (transformParts.length > 0) {
        item.el.style.transform = transformParts.join(' ');
        if (off && (off.x !== 0 || off.y !== 0)) {
          item.el.style.position = 'relative';
          item.el.style.zIndex = '45';
        }
        item.el.dataset.wlOffsetApplied = '1';
        let cur: HTMLElement | null = item.el.parentElement;
        let depth = 0;
        while (
          cur &&
          depth < 5 &&
          cur.tagName !== 'BODY' &&
          cur.tagName !== 'HTML' &&
          cur.id !== 'root'
        ) {
          cur.setAttribute('data-wl-offset-parent', '1');
          cur = cur.parentElement;
          depth += 1;
        }
      } else if (item.el.dataset.wlOffsetApplied === '1') {
        item.el.style.transform = '';
        item.el.style.position = '';
        item.el.style.zIndex = '';
        delete item.el.dataset.wlOffsetApplied;
      }
    });
  }

  return zones;
}

function PultBtnHelpWrap({
  helpKey,
  className = '',
  badgePos = 'top-0.5 left-0.5',
  children,
}: {
  helpKey: PultHelpKey;
  className?: string;
  badgePos?: string;
  children: ReactNode;
}) {
  return (
    <div className={`relative ${className}`}>
      {children}
      <span className={`absolute ${badgePos} z-10 leading-none`}>
        <PultHelpBadge helpKey={helpKey} />
      </span>
    </div>
  );
}

interface GlobalDesignStudioOverlayProps {
  isManagementAccount: boolean;
  accountUid: string;
  inAdminPanel: boolean;
  inAuthPreview?: boolean;
  activeContextLabel: string;
  activeContextKey: string;
  scopeRef?: React.RefObject<HTMLElement | null>;
  onToggleAdminUserView?: () => void;
  onToggleAuthPreview?: () => void;
  onExecuteAction?: (spec: UniversalActionSpec) => void;
  onShowToast: (msg: string) => void;
}

export function GlobalDesignStudioOverlay({
  isManagementAccount,
  accountUid,
  inAdminPanel,
  inAuthPreview = false,
  activeContextLabel,
  activeContextKey,
  scopeRef,
  onToggleAdminUserView,
  onToggleAuthPreview,
  onExecuteAction,
  onShowToast,
}: GlobalDesignStudioOverlayProps) {
  const [savedMap, setSavedMap] = useState<UniversalUiLayoutMap>(() =>
    loadUniversalUiLayout()
  );
  const [isDesignActive, setIsDesignActive] = useState(false);
  const [draftMap, setDraftMap] = useState<UniversalUiLayoutMap>(() =>
    loadUniversalUiLayout()
  );
  const [undoStack, setUndoStack] = useState<UniversalUiLayoutMap[]>([]);
  const [redoStack, setRedoStack] = useState<UniversalUiLayoutMap[]>([]);
  const [selected, setSelected] = useState<SelectedUniversalItem | null>(null);
  const [selectedPastedId, setSelectedPastedId] = useState<string | null>(null);
  const [heldItem, setHeldItem] = useState<HeldUniversalItem | null>(null);
  const [isGrabArming, setIsGrabArming] = useState(false);
  const [groupMode, setGroupMode] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<SelectedUniversalItem[]>([]);
  const [copiedItem, setCopiedItem] = useState<HeldUniversalItem | null>(null);
  const [moveMode, setMoveMode] = useState<'order' | 'pixel'>('pixel');
  const [pixelStep, setPixelStep] = useState<8 | 24 | 48>(8);
  const [isBrowseMode, setIsBrowseMode] = useState(false);
  const [showHiddenDrawer, setShowHiddenDrawer] = useState(false);
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [customAddLabel, setCustomAddLabel] = useState('');
  const [customAddPresetId, setCustomAddPresetId] = useState(UNIVERSAL_QUICK_ADD_PRESETS[0].id);
  const [pultMinimized, setPultMinimized] = useState(false);

  // Screen-scoped Blueprint Constructor state ("Düymə Yarat" / "Bölmə Yarat")
  const [blueprints, setBlueprints] = useState<CustomBlueprintElement[]>(() => loadCustomBlueprints());
  const [bpUndoStack, setBpUndoStack] = useState<CustomBlueprintElement[][]>([]);
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<string | null>(null);
  const [editingBlueprintId, setEditingBlueprintId] = useState<string | null>(null);
  const [showCreateBtnPicker, setShowCreateBtnPicker] = useState(false);
  const [showCreateWidgetPicker, setShowCreateWidgetPicker] = useState(false);
  const [createBtnTone, setCreateBtnTone] = useState<BlueprintColorTone>('emerald');
  const [createBtnIcon, setCreateBtnIcon] = useState<BlueprintIconName>('sparkles');
  const [styleEditorOpen, setStyleEditorOpen] = useState(false);
  const [copiedStyleClipboard, setCopiedStyleClipboard] = useState<UniversalItemStyle | null>(null);
  const [activeSuperTab, setActiveSuperTab] = useState<PultSuperTab | null>(null);
  const [showGridRuler, setShowGridRuler] = useState(false);
  const [enableMagneticSnap, setEnableMagneticSnap] = useState(true);
  const [simulatedViewport, setSimulatedViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [compareOriginalMode, setCompareOriginalMode] = useState(false);
  const [templatesRevision, setTemplatesRevision] = useState(0);

  useEffect(() => {
    return subscribeWorkLifeState(() => {
      setBlueprints(loadCustomBlueprints());
    });
  }, []);

  const commitBlueprints = useCallback(
    (next: CustomBlueprintElement[], auditSummary?: string) => {
      setBpUndoStack((prev) => [...prev.slice(-19), blueprints]);
      setBlueprints(next);
      saveCustomBlueprints(next, accountUid || 'admin', auditSummary);
    },
    [accountUid, blueprints]
  );

  const handleUndoBlueprint = () => {
    if (bpUndoStack.length === 0) return;
    const prev = bpUndoStack[bpUndoStack.length - 1];
    setBpUndoStack((stk) => stk.slice(0, -1));
    setBlueprints(prev);
    saveCustomBlueprints(prev, accountUid || 'admin');
    onShowToast('Son konstruktor dəyişikliyi geri qaytarıldı');
  };

  const handleCreateBlueprintButton = (variant: BlueprintButtonVariant) => {
    const { nextItems, created } = createBlueprintElement(blueprints, {
      kind: 'button',
      buttonVariant: variant,
      contextKey: activeContextKey,
      contextLabel: activeContextLabel,
      tone: createBtnTone,
      icon: createBtnIcon,
      createdByUid: accountUid || 'admin',
    });
    commitBlueprints(nextItems, `Konstruktor düyməsi yaradıldı: ${created.code} (${activeContextLabel})`);
    setShowCreateBtnPicker(false);
    setSelectedBlueprintId(created.id);
    setEditingBlueprintId(created.id);
    onShowToast(`${created.code} yaradıldı — təlimatını yazın`);
  };

  const handleCreateBlueprintSection = () => {
    const { nextItems, created } = createBlueprintElement(blueprints, {
      kind: 'section',
      contextKey: activeContextKey,
      contextLabel: activeContextLabel,
      tone: 'slate',
      icon: 'layers',
      createdByUid: accountUid || 'admin',
    });
    commitBlueprints(nextItems, `Konstruktor bölməsi yaradıldı: ${created.code} (${activeContextLabel})`);
    setShowCreateBtnPicker(false);
    setShowCreateWidgetPicker(false);
    setSelectedBlueprintId(created.id);
    setEditingBlueprintId(created.id);
    onShowToast(`${created.code} bölməsi yaradıldı — yazı və təlimatını daxil edin`);
  };

  const handleCreateBlueprintWidget = (widgetKind: BlueprintElementKind) => {
    const { nextItems, created } = createBlueprintElement(blueprints, {
      kind: widgetKind,
      contextKey: activeContextKey,
      contextLabel: activeContextLabel,
      createdByUid: accountUid || 'admin',
    });
    commitBlueprints(nextItems, `Canlı vidjet yaradıldı: ${created.code} (${activeContextLabel})`);
    setShowCreateWidgetPicker(false);
    setShowCreateBtnPicker(false);
    setSelectedBlueprintId(created.id);
    setEditingBlueprintId(created.id);
    onShowToast(`${created.code} canlı vidjeti yaradıldı — məlumat mənbəyini seçin`);
  };

  const handleCopyBlueprintPlan = async () => {
    const md = formatBlueprintPlanMarkdown(blueprints, activeContextKey, activeContextLabel);
    try {
      await navigator.clipboard.writeText(md);
      onShowToast('Ekran planı buferə kopyalandı');
    } catch {
      onShowToast('Plan hazırlandı (bufer icazəsi məhduddur)');
    }
  };

  const screenBlueprintCount = getBlueprintsForContext(blueprints, activeContextKey).length;
  const activeBlueprint = selectedBlueprintId
    ? blueprints.find((b) => b.id === selectedBlueprintId) ?? null
    : null;

  const findSelectedDomElement = (): HTMLElement | null => {
    if (!selected) return null;
    for (const z of zonesRef.current) {
      if (z.zoneId !== selected.zoneId) continue;
      const found = z.items.find((it) => it.itemKey === selected.itemKey);
      if (found) return found.el;
    }
    if (selected.testId && typeof document !== 'undefined') {
      return document.querySelector<HTMLElement>(`[data-testid="${selected.testId}"]`);
    }
    return null;
  };

  const handleExactCloneSelected = () => {
    if (activeBlueprint) {
      const { nextItems, created } = duplicateBlueprintElement(
        blueprints,
        activeBlueprint.id,
        accountUid || 'admin'
      );
      if (!created) return;
      commitBlueprints(nextItems, `Birebir klon yaradıldı: ${created.code}`);
      setSelectedBlueprintId(created.id);
      onShowToast(`"${created.label}" birebir hazır düymə kimi yaradıldı (${created.code})`);
      return;
    }
    const targetEl = findSelectedDomElement();
    if (!targetEl) {
      onShowToast('Əvvəl birebir kopyalamaq istədiyiniz düymə və ya bölməni seçin');
      return;
    }
    const captured = captureComputedStyleFromElement(targetEl);
    const explicitStyle =
      selected ? draftMap.zones[selected.zoneId]?.styles?.[selected.itemKey] || {} : {};
    const mergedStyle: UniversalItemStyle = {
      ...captured.style,
      ...explicitStyle,
    };
    const { nextItems, created } = createBlueprintElement(blueprints, {
      kind: captured.kind,
      buttonVariant:
        mergedStyle.shapePreset === 'pill'
          ? 'pill'
          : mergedStyle.shapePreset === 'circle'
            ? 'icon_circle'
            : 'primary',
      contextKey: activeContextKey,
      contextLabel: activeContextLabel,
      label: explicitStyle.customLabel || captured.label,
      width: explicitStyle.widthPx ?? captured.width,
      height: explicitStyle.heightPx ?? captured.height,
      x: captured.x,
      y: captured.y,
      customStyle: mergedStyle,
      createdByUid: accountUid || 'admin',
    });
    commitBlueprints(nextItems, `Birebir düymə/bölmə klonu yaradıldı: ${created.code}`);
    setSelected(null);
    setSelectedBlueprintId(created.id);
    onShowToast(`"${created.label}" birebir hazır düymə kimi yaradıldı (${created.code})`);
  };

  const [floatingPos, setFloatingPos] = useState(() => loadFloatingDesignPos());
  const [dpadPos, setDpadPos] = useState(() => loadDpadPos());
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));
  const [dragState, setDragState] = useState<{
    zoneId: string;
    itemKey: string;
    label: string;
    siblingKeys: string[];
    pointerX: number;
    pointerY: number;
  } | null>(null);
  const [shiftTarget, setShiftTarget] = useState<{
    zoneId: string;
    itemKey: string;
  } | null>(null);

  const zonesRef = useRef<ResolvedZone[]>([]);
  const isMutatingDomRef = useRef(false);
  const itemDragPendingRef = useRef<{
    zoneId: string;
    itemKey: string;
    testId?: string;
    label: string;
    siblingKeys: string[];
    startX: number;
    startY: number;
  } | null>(null);
  const dragStateRef = useRef(dragState);
  const suppressNextClickRef = useRef(false);
  const suppressFabClickRef = useRef(false);
  const floatingPosRef = useRef(floatingPos);
  const latestDpadPosRef = useRef(dpadPos);
  const fabDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const dpadDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    floatingPosRef.current = floatingPos;
  }, [floatingPos]);

  useEffect(() => {
    latestDpadPosRef.current = dpadPos;
  }, [dpadPos]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    dragStateRef.current = dragState;
  }, [dragState]);

  const activeLayout = compareOriginalMode
    ? getDefaultUniversalUiLayout()
    : isDesignActive
      ? draftMap
      : savedMap;

  useEffect(() => {
    return subscribeUniversalLayout(() => {
      setSavedMap(loadUniversalUiLayout());
    });
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isDesignActive && isManagementAccount) {
      document.documentElement.dataset.wlUniversalEdit = 'true';
    } else {
      delete document.documentElement.dataset.wlUniversalEdit;
    }
    return () => {
      delete document.documentElement.dataset.wlUniversalEdit;
    };
  }, [isDesignActive, isManagementAccount]);

  const runDomPass = useCallback(() => {
    if (typeof document === 'undefined') return;
    const rootEl = scopeRef?.current ?? document.body;
    if (!rootEl) return;
    isMutatingDomRef.current = true;
    try {
      zonesRef.current = applyUniversalLayoutToDom(
        rootEl,
        activeLayout,
        activeContextKey,
        isDesignActive && isManagementAccount,
        selected,
        shiftTarget,
        heldItem,
        selectedGroup
      );
    } finally {
      window.setTimeout(() => {
        isMutatingDomRef.current = false;
      }, 0);
    }
  }, [
    activeContextKey,
    activeLayout,
    heldItem,
    isDesignActive,
    isManagementAccount,
    scopeRef,
    selected,
    selectedGroup,
    shiftTarget,
  ]);

  useEffect(() => {
    runDomPass();
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
      return;
    }
    const rootEl = scopeRef?.current ?? document.body;
    if (!rootEl) return;
    let debounceTimer: number | null = null;
    const observer = new MutationObserver((mutations) => {
      if (isMutatingDomRef.current) return;
      const hasNonDesignMutation = mutations.some((m) => {
        const tgt = m.target;
        if (tgt instanceof HTMLElement && tgt.closest('[data-wl-design-chrome="true"]')) {
          return false;
        }
        return m.type === 'childList';
      });
      if (!hasNonDesignMutation) return;
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => runDomPass(), 35);
    });
    observer.observe(rootEl, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
    };
  }, [runDomPass, scopeRef]);

  const mutateDraft = useCallback(
    (updater: (prev: UniversalUiLayoutMap) => UniversalUiLayoutMap) => {
      setDraftMap((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        setUndoStack((stk) => [...stk.slice(-24), prev]);
        setRedoStack([]);
        return next;
      });
    },
    []
  );

  // Capture-phase click & drag selection across Admin and User screens when Design Mode active and not in Browse mode
  useEffect(() => {
    if (!isDesignActive || !isManagementAccount || isBrowseMode || typeof document === 'undefined') {
      return;
    }

    const findEditableMeta = (target: EventTarget | null): SelectedUniversalItem | null => {
      if (!(target instanceof HTMLElement)) return null;
      if (target.closest('[data-wl-design-chrome="true"]')) return null;
      if (target.closest('[data-testid="universal-pasted-dock"]')) return null;
      const editable = target.closest<HTMLElement>('[data-wl-editable-item="true"]');
      if (!editable) return null;
      const zoneId = editable.dataset.wlResolvedZone;
      const itemKey = editable.dataset.wlResolvedKey;
      const testId = editable.dataset.wlResolvedTestid || editable.dataset.testid || undefined;
      const label = editable.dataset.wlResolvedLabel || itemKey || 'Element';
      if (!zoneId || !itemKey) return null;
      const matchedZone = zonesRef.current.find((z) => z.zoneId === zoneId);
      const siblingKeys = matchedZone ? matchedZone.items.map((i) => i.itemKey) : [itemKey];
      return { zoneId, itemKey, testId, label, siblingKeys };
    };

    const onCaptureClick = (e: MouseEvent) => {
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;
        if (!(e.target instanceof HTMLElement && e.target.closest('[data-wl-design-chrome="true"]'))) {
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }
      const meta = findEditableMeta(e.target);
      if (!meta) return;
      e.preventDefault();
      e.stopPropagation();
      if (isGrabArming) {
        setHeldItem({
          sourceZoneId: meta.zoneId,
          sourceItemKey: meta.itemKey,
          sourceTestId: meta.testId,
          label: meta.label,
          actionSpec: inferActionSpecForElement(meta.itemKey, meta.testId),
        });
        setIsGrabArming(false);
        setSelected(null);
        setSelectedPastedId(null);
        setIsBrowseMode(true);
        onShowToast(`"${meta.label}" havaya qaldırıldı — hədəf bölməyə keçib Yapışdır basın`);
        return;
      }
      if (groupMode) {
        setSelectedPastedId(null);
        setSelected(meta);
        setSelectedGroup((prev) => {
          const exists = prev.some(
            (g) => g.zoneId === meta.zoneId && g.itemKey === meta.itemKey
          );
          if (exists) {
            return prev.filter(
              (g) => !(g.zoneId === meta.zoneId && g.itemKey === meta.itemKey)
            );
          }
          return [...prev, meta];
        });
        return;
      }
      setSelectedPastedId(null);
      setSelected(meta);
    };

    const onCapturePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const meta = findEditableMeta(e.target);
      if (!meta) return;
      itemDragPendingRef.current = {
        ...meta,
        startX: e.clientX,
        startY: e.clientY,
      };
    };

    const onCapturePointerMove = (e: PointerEvent) => {
      const pending = itemDragPendingRef.current;
      const activeDrag = dragStateRef.current;

      if (!activeDrag && pending) {
        const dist = Math.hypot(e.clientX - pending.startX, e.clientY - pending.startY);
        if (dist >= 8) {
          suppressNextClickRef.current = true;
          const started = {
            zoneId: pending.zoneId,
            itemKey: pending.itemKey,
            label: pending.label,
            siblingKeys: pending.siblingKeys,
            pointerX: e.clientX,
            pointerY: e.clientY,
          };
          dragStateRef.current = started;
          setDragState(started);
          setSelectedPastedId(null);
          setSelected(pending);
        }
        return;
      }

      if (!activeDrag) return;
      const updated = {
        ...activeDrag,
        pointerX: e.clientX,
        pointerY: e.clientY,
      };
      dragStateRef.current = updated;
      setDragState(updated);

      if (typeof document.elementsFromPoint === 'function') {
        const stack = document.elementsFromPoint(e.clientX, e.clientY);
        for (const el of stack) {
          if (!(el instanceof HTMLElement)) continue;
          const ed = el.closest<HTMLElement>('[data-wl-editable-item="true"]');
          if (!ed) continue;
          const tz = ed.dataset.wlResolvedZone;
          const tk = ed.dataset.wlResolvedKey;
          if (tz === activeDrag.zoneId && tk && tk !== activeDrag.itemKey) {
            setShiftTarget({ zoneId: tz, itemKey: tk });
            mutateDraft((prev) =>
              reorderUniversalZoneItem(
                prev,
                activeDrag.zoneId,
                activeDrag.siblingKeys,
                activeDrag.itemKey,
                tk
              )
            );
            return;
          }
        }
      }
      setShiftTarget(null);
    };

    const onCapturePointerUp = () => {
      itemDragPendingRef.current = null;
      if (dragStateRef.current) {
        dragStateRef.current = null;
        setDragState(null);
        setShiftTarget(null);
      }
    };

    document.addEventListener('click', onCaptureClick, true);
    document.addEventListener('pointerdown', onCapturePointerDown, true);
    window.addEventListener('pointermove', onCapturePointerMove, { passive: true });
    window.addEventListener('pointerup', onCapturePointerUp);
    window.addEventListener('pointercancel', onCapturePointerUp);
    return () => {
      document.removeEventListener('click', onCaptureClick, true);
      document.removeEventListener('pointerdown', onCapturePointerDown, true);
      window.removeEventListener('pointermove', onCapturePointerMove);
      window.removeEventListener('pointerup', onCapturePointerUp);
      window.removeEventListener('pointercancel', onCapturePointerUp);
    };
  }, [groupMode, isBrowseMode, isDesignActive, isGrabArming, isManagementAccount, mutateDraft, onShowToast]);

  const handleOpenDesignMode = () => {
    setDraftMap(loadUniversalUiLayout());
    setUndoStack([]);
    setRedoStack([]);
    setSelected(null);
    setSelectedPastedId(null);
    setHeldItem(null);
    setIsGrabArming(false);
    setGroupMode(false);
    setSelectedGroup([]);
    setCopiedItem(null);
    setIsBrowseMode(false);
    setShowHiddenDrawer(false);
    setShowAddDrawer(false);
    setPultMinimized(false);
    setIsDesignActive(true);
    onShowToast('Dizayn Pultu aktivdir — obyekt seçib oxlarla tənzimləyin');
  };

  const handleCancelDesignMode = () => {
    setIsDesignActive(false);
    setSelected(null);
    setSelectedPastedId(null);
    setHeldItem(null);
    setIsGrabArming(false);
    setGroupMode(false);
    setSelectedGroup([]);
    setCopiedItem(null);
    setIsBrowseMode(false);
    setShowHiddenDrawer(false);
    setShowAddDrawer(false);
    setPultMinimized(false);
    setDragState(null);
    setShiftTarget(null);
    onShowToast('Dəyişikliklər ləğv edildi');
  };

  const handleConfirmDesignMode = (applyForAllManagement = false) => {
    const saved = applyForAllManagement
      ? publishUniversalLayoutForManagement(draftMap, accountUid)
      : saveUniversalUiLayout(draftMap, accountUid);
    const navOverride = saved.zones['app:bottom_nav'];
    if (navOverride) {
      const cfg = loadAdminConfig();
      const mapTabKey = (k: string) => {
        const stripped = k.replace(/^bottom-nav-/, '');
        return stripped === 'profile' ? 'account' : stripped;
      };
      const mappedOrder = navOverride.order.map(mapTabKey);
      const mappedHidden = navOverride.hidden.map(mapTabKey);
      saveAdminConfig({
        ...cfg,
        sectionOrder: mappedOrder.length > 0 ? mappedOrder : cfg.sectionOrder,
        hiddenSections: mappedHidden,
      });
    }
    setSavedMap(saved);
    setIsDesignActive(false);
    setSelected(null);
    setSelectedPastedId(null);
    setHeldItem(null);
    setIsGrabArming(false);
    setGroupMode(false);
    setSelectedGroup([]);
    setCopiedItem(null);
    setIsBrowseMode(false);
    setShowHiddenDrawer(false);
    setShowAddDrawer(false);
    setPultMinimized(false);
    onShowToast(
      applyForAllManagement
        ? 'Dəyişikliklər bütün idarə heyəti üçün təsdiqləndi və tətbiq edildi'
        : 'Düzülüş dəyişiklikləri təsdiqləndi və tətbiq edildi'
    );
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prevSnap = undoStack[undoStack.length - 1];
    setUndoStack((stk) => stk.slice(0, -1));
    setRedoStack((rst) => [...rst.slice(-24), draftMap]);
    setDraftMap(prevSnap);
    onShowToast('1 addım geri alındı');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextSnap = redoStack[redoStack.length - 1];
    setRedoStack((rst) => rst.slice(0, -1));
    setUndoStack((stk) => [...stk.slice(-24), draftMap]);
    setDraftMap(nextSnap);
    onShowToast('1 addım irəli qaytarıldı');
  };

  const handleDirectionPress = (unitX: number, unitY: number, explicitStepPx?: number) => {
    const step = explicitStepPx ?? pixelStep;
    const dx = unitX * step;
    const dy = unitY * step;
    if (selectedBlueprintId) {
      const targetBp = blueprints.find((b) => b.id === selectedBlueprintId);
      if (targetBp && !targetBp.locked) {
        const bpStep = Math.max(8, step);
        const next = updateBlueprintElement(blueprints, targetBp.id, {
          x: targetBp.x + unitX * bpStep,
          y: targetBp.y + unitY * bpStep,
        });
        commitBlueprints(next);
        return;
      }
    }
    if (selectedPastedId) {
      mutateDraft((prev) =>
        nudgePastedItemOffset(prev, activeContextKey, selectedPastedId, dx, dy)
      );
      return;
    }
    if (groupMode && selectedGroup.length > 0) {
      mutateDraft((prev) => nudgeUniversalGroupOffsets(prev, selectedGroup, dx, dy));
      return;
    }
    if (!selected) {
      onShowToast('Əvvəl istənilən düyməyə və ya karta toxunub seçin');
      return;
    }
    if (moveMode === 'pixel') {
      mutateDraft((prev) =>
        nudgeUniversalItemOffset(prev, selected.zoneId, selected.itemKey, dx, dy)
      );
    } else {
      const dir: -1 | 1 = unitX < 0 || unitY < 0 ? -1 : 1;
      mutateDraft((prev) =>
        stepUniversalZoneItem(
          prev,
          selected.zoneId,
          selected.siblingKeys,
          selected.itemKey,
          dir
        )
      );
    }
  };

  const handleCopySelected = () => {
    if (activePasted) {
      setCopiedItem({
        sourceZoneId: '',
        sourceItemKey: '',
        sourceTestId: activePasted.sourceTestId,
        label: activePasted.label,
        actionSpec: activePasted.actionSpec,
      });
      onShowToast(`"${activePasted.label}" kopyalandı — istədiyiniz yerdə Yapışdır vurun`);
      return;
    }
    if (!selected) {
      onShowToast('Əvvəl kopyalamaq istədiyiniz düyməni seçin');
      return;
    }
    setCopiedItem({
      sourceZoneId: '',
      sourceItemKey: '',
      sourceTestId: selected.testId,
      label: selected.label,
      actionSpec: inferActionSpecForElement(selected.itemKey, selected.testId),
    });
    onShowToast(`"${selected.label}" kopyalandı — orijinal qorunur`);
  };

  const handlePasteCopied = () => {
    if (!copiedItem) {
      onShowToast('Əvvəl Kopyala ilə bir düymə kopyalayın');
      return;
    }
    const { nextMap, pastedItem } = pasteUniversalItem(
      draftMap,
      {
        sourceZoneId: '',
        sourceItemKey: '',
        sourceTestId: copiedItem.sourceTestId,
        label: copiedItem.label,
        targetContextKey: activeContextKey,
        offsetX: 0,
        offsetY: 0,
        size: 'md',
        actionSpec: copiedItem.actionSpec,
      },
      false
    );
    setUndoStack((stk) => [...stk.slice(-24), draftMap]);
    setRedoStack([]);
    setDraftMap(nextMap);
    setSelected(null);
    setSelectedPastedId(pastedItem.id);
    onShowToast(`"${copiedItem.label}" kopyası yapışdırıldı`);
  };

  const handleRemoveSelected = () => {
    if (selectedBlueprintId) {
      const targetBp = blueprints.find((b) => b.id === selectedBlueprintId);
      if (targetBp && !targetBp.locked) {
        commitBlueprints(
          deleteBlueprintElement(blueprints, targetBp.id),
          `Konstruktor elementi silindi: ${targetBp.code}`
        );
        setSelectedBlueprintId(null);
        onShowToast(`${targetBp.code} silindi`);
        return;
      }
    }
    if (selectedPastedId) {
      mutateDraft((prev) =>
        removePastedItem(prev, activeContextKey, selectedPastedId, true)
      );
      setSelectedPastedId(null);
      onShowToast('Düymə silindi');
      return;
    }
    if (selected) {
      mutateDraft((prev) =>
        toggleUniversalHiddenItem(prev, selected.zoneId, selected.itemKey)
      );
      setSelected(null);
      onShowToast('Element gizlədildi (Gizli/Geri ilə qaytarıla bilər)');
      return;
    }
    onShowToast('Azaltmaq üçün əvvəl düymə seçin');
  };

  const handleQuickSaveTemplate = () => {
    if (activeBlueprint) {
      const saved = saveElementAsPultTemplate(activeBlueprint);
      setTemplatesRevision((r) => r + 1);
      onShowToast(`"${saved.name}" şablon kitabxanasına əlavə edildi`);
      return;
    }
    const targetEl = findSelectedDomElement();
    if (!targetEl) {
      onShowToast('Şablon kimi saxlamaq üçün əvvəl obyekt seçin');
      return;
    }
    const captured = captureComputedStyleFromElement(targetEl);
    const { created } = createBlueprintElement([], {
      kind: captured.kind,
      contextKey: activeContextKey,
      contextLabel: activeContextLabel,
      label: captured.label,
      width: captured.width,
      height: captured.height,
      customStyle: captured.style,
      createdByUid: accountUid || 'admin',
    });
    const saved = saveElementAsPultTemplate(created);
    setTemplatesRevision((r) => r + 1);
    onShowToast(`"${saved.name}" şablon kimi yadda saxlanıldı`);
  };

  // Pro Keyboard Shortcuts while Pult is open (Arrows 1px, Shift+Arrows 8px, Ctrl+Z/Y, Ctrl+D, Delete)
  useEffect(() => {
    if (!isDesignActive || !isManagementAccount || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (
        tgt &&
        (tgt.tagName === 'INPUT' ||
          tgt.tagName === 'TEXTAREA' ||
          tgt.tagName === 'SELECT' ||
          tgt.isContentEditable)
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else if (bpUndoStack.length > 0 && selectedBlueprintId) handleUndoBlueprint();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        if (selectedBlueprintId) {
          e.preventDefault();
          const dup = duplicateBlueprintElement(
            blueprints,
            selectedBlueprintId,
            accountUid || 'admin'
          );
          if (dup.created) {
            commitBlueprints(dup.nextItems, `Klaviatura ilə dublikat: ${dup.created.code}`);
            setSelectedBlueprintId(dup.created.id);
            onShowToast(`Dublikat yaradıldı: ${dup.created.code}`);
          }
        }
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedBlueprintId || selectedPastedId || selected) {
          e.preventDefault();
          handleRemoveSelected();
        }
        return;
      }
      const step = e.shiftKey ? 8 : 1;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleDirectionPress(0, -1, step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleDirectionPress(0, 1, step);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleDirectionPress(-1, 0, step);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleDirectionPress(1, 0, step);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handlePickOrPaste = () => {
    if (!heldItem) {
      if (!selected) {
        const nextArm = !isGrabArming;
        setIsGrabArming(nextArm);
        setIsBrowseMode(false);
        onShowToast(
          nextArm
            ? 'Tut aktivdir — qaldırmaq istədiyiniz bölməyə və ya düyməyə toxunun'
            : 'Tut seçimi ləğv edildi'
        );
        return;
      }
      setHeldItem({
        sourceZoneId: selected.zoneId,
        sourceItemKey: selected.itemKey,
        sourceTestId: selected.testId,
        label: selected.label,
        actionSpec: inferActionSpecForElement(selected.itemKey, selected.testId),
      });
      setIsGrabArming(false);
      setSelected(null);
      setIsBrowseMode(true);
      onShowToast('Düymə havaya qaldırıldı — başqa bölməyə keçib "Yapışdır" vurun');
      return;
    }

    const { nextMap, pastedItem } = pasteUniversalItem(
      draftMap,
      {
        sourceZoneId: heldItem.sourceZoneId,
        sourceItemKey: heldItem.sourceItemKey,
        sourceTestId: heldItem.sourceTestId,
        label: heldItem.label,
        targetContextKey: activeContextKey,
        offsetX: 0,
        offsetY: 0,
        size: 'md',
        actionSpec: heldItem.actionSpec,
      },
      true
    );
    setUndoStack((stk) => [...stk.slice(-24), draftMap]);
    setRedoStack([]);
    setDraftMap(nextMap);
    setHeldItem(null);
    setIsBrowseMode(false);
    setSelected(null);
    setSelectedPastedId(pastedItem.id);
    onShowToast('Düymə yapışdırıldı — oxlarla yerləşdirib OK vurun');
  };

  const pastedForContext = activeLayout.pastedItems?.[activeContextKey] ?? [];
  const hiddenList = listUniversalHiddenItems(draftMap);
  const selectedZoneOverride = selected ? draftMap.zones[selected.zoneId] : undefined;
  const selectedOpacityPct = Math.round(
    ((selected && selectedZoneOverride?.opacities?.[selected.itemKey]) ?? 1) * 100
  );
  const selectedSize: UniversalSize =
    (selected && selectedZoneOverride?.sizes[selected.itemKey]) || 'md';
  const selectedSizeLabel =
    selectedSize === 'lg' ? 'Geniş' : selectedSize === 'sm' ? 'Kiçik' : 'Orta';
  const activePasted = selectedPastedId
    ? pastedForContext.find((p) => p.id === selectedPastedId) ?? null
    : null;

  // Viewport geometry for floating button & Mini D-Pad (flush edge-snap when collapsed + non-overlapping bottom corner)
  const FAB_COLLAPSED_W = 24;
  const FAB_EXPANDED_W = 92;
  const vpW = viewport.w;
  const vpH = viewport.h;
  const isFabLeftEdge = floatingPos.x >= 0 && floatingPos.x + FAB_EXPANDED_W / 2 < vpW / 2;
  const clampedX = floatingPos.collapsed
    ? isFabLeftEdge
      ? 0
      : Math.max(0, vpW - FAB_COLLAPSED_W)
    : floatingPos.x >= 0
      ? Math.max(4, Math.min(vpW - FAB_EXPANDED_W - 4, floatingPos.x))
      : Math.max(4, vpW - FAB_EXPANDED_W - 6);
  const clampedY =
    floatingPos.y >= 0
      ? Math.max(12, Math.min(vpH - 40, floatingPos.y))
      : Math.max(16, vpH - 36);

  const dpadW = Math.min(288, Math.max(232, vpW - 16));
  const clampedDpadX =
    dpadPos.x >= 0
      ? Math.max(4, Math.min(vpW - dpadW - 4, dpadPos.x))
      : Math.max(4, vpW - dpadW - 8);
  const clampedDpadY =
    dpadPos.y >= 0
      ? Math.max(8, Math.min(vpH - (pultMinimized ? 60 : 220), dpadPos.y))
      : Math.max(12, Math.min(56, vpH - 640));
  const dpadMaxH = Math.max(180, vpH - clampedDpadY - 12);

  // Window-level pointer + touch drag engine (reliable across Android WebView even when finger leaves small handles)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleGlobalMove = (clientX: number, clientY: number) => {
      const curW = window.innerWidth || vpW;
      const curH = window.innerHeight || vpH;

      const fd = fabDragRef.current;
      if (fd) {
        const dx = clientX - fd.startX;
        const dy = clientY - fd.startY;
        if (fd.moved || Math.hypot(dx, dy) > 5) {
          fd.moved = true;
          const activeW = floatingPosRef.current.collapsed ? FAB_COLLAPSED_W : FAB_EXPANDED_W;
          const nextPos = {
            ...floatingPosRef.current,
            x: Math.max(0, Math.min(curW - activeW, fd.origX + dx)),
            y: Math.max(12, Math.min(curH - 56, fd.origY + dy)),
          };
          floatingPosRef.current = nextPos;
          setFloatingPos(nextPos);
        }
      }

      const dd = dpadDragRef.current;
      if (dd) {
        const dx = clientX - dd.startX;
        const dy = clientY - dd.startY;
        const activeDpadW = Math.min(268, Math.max(220, curW - 16));
        const nextDpad = {
          x: Math.max(4, Math.min(curW - activeDpadW - 4, dd.origX + dx)),
          y: Math.max(8, Math.min(curH - 72, dd.origY + dy)),
        };
        latestDpadPosRef.current = nextDpad;
        setDpadPos(nextDpad);
      }
    };

    const handleGlobalEnd = () => {
      const curW = window.innerWidth || vpW;
      const fd = fabDragRef.current;
      if (fd) {
        fabDragRef.current = null;
        if (fd.moved) {
          suppressFabClickRef.current = true;
          window.setTimeout(() => {
            suppressFabClickRef.current = false;
          }, 180);
          const cur = floatingPosRef.current;
          const activeW = cur.collapsed ? FAB_COLLAPSED_W : FAB_EXPANDED_W;
          const snapLeft = cur.x + activeW / 2 < curW / 2;
          const snapped = {
            ...cur,
            x: cur.collapsed
              ? snapLeft
                ? 0
                : Math.max(0, curW - FAB_COLLAPSED_W)
              : snapLeft
                ? 6
                : Math.max(6, curW - FAB_EXPANDED_W - 6),
          };
          floatingPosRef.current = snapped;
          setFloatingPos(snapped);
          saveFloatingDesignPos(snapped);
        }
      }

      if (dpadDragRef.current) {
        dpadDragRef.current = null;
        saveDpadPos(latestDpadPosRef.current);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!fabDragRef.current && !dpadDragRef.current) return;
      handleGlobalMove(e.clientX, e.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!fabDragRef.current && !dpadDragRef.current) return;
      const touch = e.touches[0];
      if (!touch) return;
      if (e.cancelable) e.preventDefault();
      handleGlobalMove(touch.clientX, touch.clientY);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', handleGlobalEnd);
    window.addEventListener('pointercancel', handleGlobalEnd);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', handleGlobalEnd);
    window.addEventListener('touchcancel', handleGlobalEnd);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', handleGlobalEnd);
      window.removeEventListener('pointercancel', handleGlobalEnd);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', handleGlobalEnd);
      window.removeEventListener('touchcancel', handleGlobalEnd);
    };
  }, [vpH, vpW]);

  const beginFabDrag = (clientX: number, clientY: number) => {
    if (fabDragRef.current) return;
    fabDragRef.current = {
      startX: clientX,
      startY: clientY,
      origX: clampedX,
      origY: clampedY,
      moved: false,
    };
  };

  const handleFabPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    beginFabDrag(e.clientX, e.clientY);
  };

  const handleFabTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    beginFabDrag(t.clientX, t.clientY);
  };

  const beginDpadDrag = (clientX: number, clientY: number) => {
    if (dpadDragRef.current) return;
    dpadDragRef.current = {
      startX: clientX,
      startY: clientY,
      origX: clampedDpadX,
      origY: clampedDpadY,
    };
  };

  const handleDpadHeaderPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement)?.closest('button, input, select')) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore in test JSDOM
    }
    beginDpadDrag(e.clientX, e.clientY);
  };

  const handleDpadHeaderTouchStart = (e: ReactTouchEvent<HTMLElement>) => {
    if ((e.target as HTMLElement)?.closest('button, input, select')) return;
    const t = e.touches[0];
    if (!t) return;
    beginDpadDrag(t.clientX, t.clientY);
  };

  return (
    <>
      {/* LIVE PASTED CROSS-PAGE BUTTONS (VISIBLE TO ALL USERS ONCE CONFIRMED) */}
      {pastedForContext.length > 0 && (
        <div
          data-testid="universal-pasted-dock"
          className="fixed bottom-16 left-3 right-3 z-[65] pointer-events-none flex flex-wrap gap-1.5"
        >
          {pastedForContext.map((item) => {
            const isSelPasted = isDesignActive && selectedPastedId === item.id;
            const sizeCls =
              item.size === 'lg'
                ? 'px-3.5 py-2 text-xs'
                : item.size === 'sm'
                  ? 'px-2 py-1 text-[9.5px]'
                  : 'px-3 py-1.5 text-[11px]';
            return (
              <div
                key={item.id}
                data-wl-pasted-id={item.id}
                style={{ transform: `translate(${item.offsetX}px, ${item.offsetY}px)` }}
                className="pointer-events-auto inline-flex items-center gap-1"
              >
                <button
                  type="button"
                  data-testid={`universal-pasted-btn-${item.id}`}
                  onClick={() => {
                    if (isDesignActive && isManagementAccount) {
                      setSelected(null);
                      setSelectedPastedId(item.id);
                      setMoveMode('pixel');
                      return;
                    }
                    onExecuteAction?.(item.actionSpec);
                  }}
                  className={`!min-w-0 !min-h-8 ${sizeCls} rounded-xl bg-[#111B2E] border-2 font-extrabold text-slate-100 inline-flex items-center gap-1.5 cursor-pointer ${
                    isSelPasted ? 'border-[#FACC15] text-yellow-200' : 'border-[#38BDF8]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="text-[9px] text-sky-300">→</span>
                </button>
                {isDesignActive && isManagementAccount && (
                  <button
                    type="button"
                    data-testid={`pasted-remove-${item.id}`}
                    aria-label="Yapışdırılmış düyməni qaytar"
                    onClick={() => {
                      mutateDraft((prev) =>
                        removePastedItem(prev, activeContextKey, item.id, true)
                      );
                      if (selectedPastedId === item.id) setSelectedPastedId(null);
                      onShowToast('Düymə əvvəlki yerinə qaytarıldı');
                    }}
                    className="!min-w-0 !min-h-7 w-7 h-7 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-200 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <CustomBlueprintCanvas
        items={blueprints}
        activeContextKey={activeContextKey}
        activeContextLabel={activeContextLabel}
        canEdit={isManagementAccount}
        isDesignActive={isDesignActive}
        isBrowseMode={isBrowseMode}
        selectedId={selectedBlueprintId}
        editingId={editingBlueprintId}
        actorUid={accountUid || 'admin'}
        showGridRuler={showGridRuler}
        enableMagneticSnap={enableMagneticSnap}
        simulatedViewport={simulatedViewport}
        compareOriginalMode={compareOriginalMode}
        onSelectId={(id) => {
          setSelectedBlueprintId(id);
          if (id) {
            setSelected(null);
            setSelectedPastedId(null);
          }
        }}
        onEditingIdChange={setEditingBlueprintId}
        onCommitItems={commitBlueprints}
        onExecuteUniversalAction={onExecuteAction}
        onTemplateSaved={() => setTemplatesRevision((r) => r + 1)}
        onShowToast={onShowToast}
      />

      {/* Floating Style Editor Inspector ("Redaktə Et") */}
      {isManagementAccount && isDesignActive && styleEditorOpen && (selected || activeBlueprint) && (
        <PultStyleEditorPanel
          targetLabel={activeBlueprint ? `${activeBlueprint.code} · ${activeBlueprint.label}` : selected?.label || 'Element'}
          targetKind={activeBlueprint ? 'blueprint' : 'element'}
          style={
            activeBlueprint
              ? { ...(activeBlueprint.customStyle || {}), customLabel: activeBlueprint.label }
              : selected
                ? draftMap.zones[selected.zoneId]?.styles?.[selected.itemKey] || {}
                : {}
          }
          hasCopiedStyle={Boolean(copiedStyleClipboard)}
          onChange={(patch) => {
            if (activeBlueprint) {
              const { customLabel, ...stylePatch } = patch;
              const nextStyle: UniversalItemStyle = {
                ...(activeBlueprint.customStyle || {}),
                ...stylePatch,
              };
              const next = updateBlueprintElement(blueprints, activeBlueprint.id, {
                customStyle: nextStyle,
                ...(customLabel !== undefined && customLabel.trim()
                  ? { label: customLabel }
                  : {}),
                ...(stylePatch.widthPx !== undefined ? { width: stylePatch.widthPx } : {}),
                ...(stylePatch.heightPx !== undefined ? { height: stylePatch.heightPx } : {}),
              });
              commitBlueprints(next);
            } else if (selected) {
              mutateDraft((prev) =>
                setUniversalItemStyle(prev, selected.zoneId, selected.itemKey, patch)
              );
            }
          }}
          onCopyStyle={() => {
            const currentStyle = activeBlueprint
              ? activeBlueprint.customStyle || {}
              : selected
                ? draftMap.zones[selected.zoneId]?.styles?.[selected.itemKey] || {}
                : {};
            const fallbackCaptured =
              !activeBlueprint && Object.keys(currentStyle).length === 0
                ? (() => {
                    const el = findSelectedDomElement();
                    return el ? captureComputedStyleFromElement(el).style : {};
                  })()
                : currentStyle;
            setCopiedStyleClipboard(fallbackCaptured);
            onShowToast('Stil kopyalandı — başqa düyməyə Yapışdır vura bilərsiniz');
          }}
          onPasteStyle={() => {
            if (!copiedStyleClipboard) return;
            if (activeBlueprint) {
              const next = updateBlueprintElement(blueprints, activeBlueprint.id, {
                customStyle: { ...copiedStyleClipboard },
                ...(copiedStyleClipboard.widthPx ? { width: copiedStyleClipboard.widthPx } : {}),
                ...(copiedStyleClipboard.heightPx ? { height: copiedStyleClipboard.heightPx } : {}),
              });
              commitBlueprints(next);
            } else if (selected) {
              mutateDraft((prev) =>
                setUniversalItemStyle(prev, selected.zoneId, selected.itemKey, copiedStyleClipboard)
              );
            }
            onShowToast('Kopyalanmış stil tətbiq edildi');
          }}
          onResetStyle={() => {
            if (activeBlueprint) {
              const next = updateBlueprintElement(blueprints, activeBlueprint.id, {
                customStyle: null,
              });
              commitBlueprints(next);
            } else if (selected) {
              mutateDraft((prev) =>
                resetUniversalItemStyle(prev, selected.zoneId, selected.itemKey)
              );
            }
            onShowToast('Standart görünüşə qaytarıldı');
          }}
          onClose={() => setStyleEditorOpen(false)}
        />
      )}

      {/* MANAGEMENT-ONLY UNIFIED FLOATING DIZAYN PULTU & FLOATING FAB (NO TOP BAR!) */}
      {isManagementAccount && (
        <>
          {/* FLOATING DRAGGABLE DESIGN REMOTE CONTROLLER (ALL CONTROLS + CONFIRM/CANCEL INSIDE) */}
          {isDesignActive && (
            <div
              data-wl-design-chrome="true"
              data-testid="global-design-dpad-panel"
              onPointerDown={handleDpadHeaderPointerDown}
              onTouchStart={handleDpadHeaderTouchStart}
              style={{
                left: `${clampedDpadX}px`,
                top: `${clampedDpadY}px`,
                width: `${dpadW}px`,
                maxHeight: `${dpadMaxH}px`,
              }}
              className="fixed z-[89] rounded-2xl bg-[#0B1220] border-2 border-[#FACC15] p-2 space-y-1.5 text-slate-100 select-none overflow-y-auto"
            >
              {/* Full-Width Dedicated Drag Handle Strip (Touch & Pointer Safe) */}
              <div
                data-testid="dpad-drag-handle"
                onPointerDown={handleDpadHeaderPointerDown}
                onTouchStart={handleDpadHeaderTouchStart}
                className="w-full min-h-7 px-2 py-1 rounded-xl bg-[#162033] border border-[#334155] flex items-center justify-between gap-1 cursor-grab active:cursor-grabbing touch-none"
              >
                <span className="text-[9.5px] font-black text-yellow-300 inline-flex items-center gap-1 truncate">
                  <PultHelpBadge helpKey="pult_drag_header" />
                  <GripHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">SÜRÜŞDÜR · PULT ({activeContextLabel})</span>
                </span>
                <span className="inline-flex items-center gap-1 shrink-0">
                  <PultHelpBadge helpKey="pult_shortcuts_help" />
                  <span className="text-[8.5px] text-slate-400 font-bold">↕↔</span>
                </span>
              </div>

              {/* Pult Top Controls Strip */}
              <div className="flex items-center justify-between gap-1 pb-1 border-b border-[#26354F]">
                <div className="flex items-center gap-1 min-w-0 flex-wrap">
                  {onToggleAdminUserView && (
                    <PultBtnHelpWrap helpKey="pult_switch_admin_user">
                      <button
                        type="button"
                        data-testid="global-design-switch-mode-btn"
                        onClick={() => {
                          setSelected(null);
                          setSelectedPastedId(null);
                          onToggleAdminUserView();
                        }}
                        className="!min-w-0 !min-h-6 pl-3.5 pr-1.5 py-0.5 rounded bg-[#10233D] border border-[#38BDF8] text-sky-200 text-[8.5px] font-extrabold cursor-pointer"
                      >
                        {inAdminPanel ? 'Tətbiqə Bax →' : '← Admin'}
                      </button>
                    </PultBtnHelpWrap>
                  )}
                  {onToggleAuthPreview && (
                    <PultBtnHelpWrap helpKey="pult_auth_preview">
                      <button
                        type="button"
                        data-testid="global-design-preview-auth-btn"
                        onClick={() => {
                          setSelected(null);
                          setSelectedPastedId(null);
                          onToggleAuthPreview();
                        }}
                        className={`!min-w-0 !min-h-6 pl-3.5 pr-1.5 py-0.5 rounded border text-[8.5px] font-extrabold cursor-pointer ${
                          inAuthPreview
                            ? 'bg-[#2A220B] border-[#FACC15] text-yellow-200'
                            : 'bg-[#162033] border-[#6366F1] text-indigo-200'
                        }`}
                      >
                        {inAuthPreview ? '← Çıx' : 'Qeydiyyat'}
                      </button>
                    </PultBtnHelpWrap>
                  )}
                  <PultBtnHelpWrap helpKey="pult_compare_before_after">
                    <button
                      type="button"
                      data-testid="pult-compare-original-btn"
                      onClick={() => {
                        setCompareOriginalMode((v) => !v);
                        onShowToast(
                          !compareOriginalMode
                            ? 'Əvvəlki (Orijinal) görünüş göstərilir'
                            : 'Yeni Pult dizaynına qayıdıldı'
                        );
                      }}
                      className={`!min-w-0 !min-h-6 pl-3.5 pr-1.5 py-0.5 rounded border text-[8px] font-extrabold inline-flex items-center gap-0.5 cursor-pointer ${
                        compareOriginalMode
                          ? 'bg-amber-500 border-white text-slate-950'
                          : 'bg-[#162033] border-amber-400/60 text-amber-200'
                      }`}
                    >
                      <SplitSquareHorizontal className="w-2.5 h-2.5" />
                      <span>{compareOriginalMode ? 'Orijinal' : 'Müqayisə'}</span>
                    </button>
                  </PultBtnHelpWrap>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <PultBtnHelpWrap helpKey="pult_browse_select_mode">
                    <button
                      type="button"
                      data-testid="dpad-browse-toggle-btn"
                      onClick={() => setIsBrowseMode((v) => !v)}
                      className={`!min-w-0 !min-h-6 pl-3.5 pr-1.5 py-0.5 rounded text-[8.5px] font-extrabold border cursor-pointer ${
                        isBrowseMode
                          ? 'bg-[#0E2A2F] border-[#10B981] text-emerald-200'
                          : 'bg-[#162033] border-[#38BDF8] text-sky-200'
                      }`}
                    >
                      {isBrowseMode ? 'Gəz ✓' : 'Seç ✓'}
                    </button>
                  </PultBtnHelpWrap>
                  <PultBtnHelpWrap helpKey="pult_minimize">
                    <button
                      type="button"
                      data-testid="dpad-minimize-btn"
                      aria-label={pultMinimized ? 'Pultu aç' : 'Pultu yığ'}
                      onClick={() => setPultMinimized((v) => !v)}
                      className="!min-w-0 !min-h-6 w-6 h-6 rounded bg-[#162033] border border-[#475569] text-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      {pultMinimized ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </PultBtnHelpWrap>
                </div>
              </div>

              {!pultMinimized && (
                <>
                  {/* Target Indicator + Move Mode (Sıra/Piksel) + Pixel Step */}
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[8.5px] font-bold truncate text-slate-300 flex-1 min-w-0">
                      {heldItem
                        ? `📌 Tutuldu: ${heldItem.label}`
                        : copiedItem
                          ? `📋 Kopya: ${copiedItem.label}`
                          : activeBlueprint
                            ? `✨ ${activeBlueprint.code} · ${activeBlueprint.label}`
                            : activePasted
                              ? `📌 ${activePasted.label}`
                              : selected
                                ? `🎯 ${selected.label}`
                                : isBrowseMode
                                  ? 'Bölməyə keçib Yapışdır vurun'
                                  : 'Düymə/kart seçin'}
                    </span>
                    <PultBtnHelpWrap helpKey="pult_pixel_step" className="shrink-0">
                      <button
                        type="button"
                        data-testid="dpad-step-size-btn"
                        onClick={() =>
                          setPixelStep((s) => (s === 8 ? 24 : s === 24 ? 48 : 8))
                        }
                        className="!min-w-0 !min-h-5 pl-3.5 pr-1.5 py-0.5 rounded bg-[#162033] border border-[#38BDF8]/60 text-sky-200 text-[8.5px] font-mono font-bold cursor-pointer"
                      >
                        {pixelStep}px
                      </button>
                    </PultBtnHelpWrap>
                    <PultBtnHelpWrap helpKey="pult_move_mode" className="shrink-0">
                      <button
                        type="button"
                        data-testid="dpad-move-mode-btn"
                        onClick={() => setMoveMode((m) => (m === 'order' ? 'pixel' : 'order'))}
                        className="!min-w-0 !min-h-5 pl-3.5 pr-1.5 py-0.5 rounded bg-[#24143A] border border-[#A855F7] text-purple-200 text-[8.5px] font-black inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <Move className="w-2.5 h-2.5" />
                        <span>{moveMode === 'pixel' ? 'Piksel' : 'Sıra'}</span>
                      </button>
                    </PultBtnHelpWrap>
                  </div>

                  {/* Main Controller Body: Left D-Pad + Right Actions */}
                  <div className="flex items-start justify-between gap-2">
                    {/* 3x3 Unbounded D-Pad */}
                    <div className="grid grid-cols-3 gap-1 w-[112px] shrink-0">
                      <div className="flex items-center justify-center">
                        <PultHelpBadge helpKey="pult_dpad_arrows" />
                      </div>
                      <PultBtnHelpWrap helpKey="pult_dpad_arrows">
                        <button
                          type="button"
                          data-testid="dpad-up-btn"
                          aria-label="Yuxarı"
                          onClick={() => handleDirectionPress(0, -1)}
                          className="w-full !min-w-0 !min-h-8 h-8 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                      </PultBtnHelpWrap>
                      <div />
                      <PultBtnHelpWrap helpKey="pult_dpad_arrows">
                        <button
                          type="button"
                          data-testid="dpad-left-btn"
                          aria-label="Sola"
                          onClick={() => handleDirectionPress(-1, 0)}
                          className="w-full !min-w-0 !min-h-8 h-8 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                      </PultBtnHelpWrap>
                      <PultBtnHelpWrap helpKey="pult_dpad_ok">
                        <button
                          type="button"
                          data-testid="dpad-ok-btn"
                          aria-label="OK Təsdiqlə"
                          onClick={() => handleConfirmDesignMode(false)}
                          className="w-full !min-w-0 !min-h-8 h-8 rounded-lg bg-[#0E2A2F] border-2 border-[#10B981] text-emerald-200 text-[10px] font-black flex items-center justify-center cursor-pointer"
                        >
                          OK
                        </button>
                      </PultBtnHelpWrap>
                      <PultBtnHelpWrap helpKey="pult_dpad_arrows">
                        <button
                          type="button"
                          data-testid="dpad-right-btn"
                          aria-label="Sağa"
                          onClick={() => handleDirectionPress(1, 0)}
                          className="w-full !min-w-0 !min-h-8 h-8 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </PultBtnHelpWrap>
                      <div />
                      <PultBtnHelpWrap helpKey="pult_dpad_arrows">
                        <button
                          type="button"
                          data-testid="dpad-down-btn"
                          aria-label="Aşağı"
                          onClick={() => handleDirectionPress(0, 1)}
                          className="w-full !min-w-0 !min-h-8 h-8 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </PultBtnHelpWrap>
                      <div />
                    </div>

                    {/* Right Column: Undo/Redo, Kopyala/Yapışdır, Tut/Yapışdır, + / - */}
                    <div className="flex-1 flex flex-col gap-1 min-w-0">
                      <div className="grid grid-cols-2 gap-1">
                        <PultBtnHelpWrap helpKey="pult_undo">
                          <button
                            type="button"
                            data-testid="dpad-undo-btn"
                            disabled={undoStack.length === 0}
                            onClick={handleUndo}
                            className="w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg bg-[#162033] border border-[#475569] text-slate-200 text-[8.5px] font-extrabold inline-flex items-center justify-center gap-0.5 disabled:opacity-40 cursor-pointer"
                          >
                            <Undo2 className="w-3 h-3" />
                            <span>Geri</span>
                          </button>
                        </PultBtnHelpWrap>
                        <PultBtnHelpWrap helpKey="pult_redo">
                          <button
                            type="button"
                            data-testid="dpad-redo-btn"
                            disabled={redoStack.length === 0}
                            onClick={handleRedo}
                            className="w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg bg-[#162033] border border-[#475569] text-slate-200 text-[8.5px] font-extrabold inline-flex items-center justify-center gap-0.5 disabled:opacity-40 cursor-pointer"
                          >
                            <Redo2 className="w-3 h-3" />
                            <span>İrəli</span>
                          </button>
                        </PultBtnHelpWrap>
                      </div>

                      <div className="grid grid-cols-2 gap-1">
                        <PultBtnHelpWrap helpKey="pult_copy">
                          <button
                            type="button"
                            data-testid="dpad-copy-btn"
                            onClick={handleCopySelected}
                            className="w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg bg-[#10233D] border border-[#38BDF8] text-sky-200 text-[8.5px] font-extrabold inline-flex items-center justify-center gap-0.5 cursor-pointer"
                          >
                            <ClipboardCopy className="w-2.5 h-2.5 shrink-0" />
                            <span>Kopyala</span>
                          </button>
                        </PultBtnHelpWrap>
                        <PultBtnHelpWrap helpKey="pult_paste">
                          <button
                            type="button"
                            data-testid="dpad-paste-btn"
                            onClick={handlePasteCopied}
                            className={`w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg border text-[8.5px] font-extrabold inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                              copiedItem
                                ? 'bg-[#0E2A2F] border-[#10B981] text-emerald-200'
                                : 'bg-[#162033] border-[#475569] text-slate-400'
                            }`}
                          >
                            <ClipboardPaste className="w-2.5 h-2.5 shrink-0" />
                            <span>Yapışdır</span>
                          </button>
                        </PultBtnHelpWrap>
                      </div>

                      <PultBtnHelpWrap helpKey="pult_pick_hold">
                        <button
                          type="button"
                          data-testid="dpad-pick-paste-btn"
                          onClick={handlePickOrPaste}
                          className={`w-full !min-w-0 !min-h-8 h-8 pl-3.5 pr-2 rounded-lg border text-[9.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${
                            heldItem
                              ? 'bg-[#0E2A2F] border-[#10B981] text-emerald-200'
                              : isGrabArming
                                ? 'bg-[#10233D] border-[#38BDF8] text-sky-200'
                                : 'bg-[#2A220B] border-[#FACC15] text-yellow-200'
                          }`}
                        >
                          {heldItem ? (
                            <>
                              <ClipboardPaste className="w-3.5 h-3.5 shrink-0" />
                              <span>Yapışdır</span>
                            </>
                          ) : (
                            <>
                              <Hand className="w-3.5 h-3.5 shrink-0" />
                              <span>{isGrabArming ? 'Seçin...' : 'Tut'}</span>
                            </>
                          )}
                        </button>
                      </PultBtnHelpWrap>

                      <div className="grid grid-cols-2 gap-1">
                        <PultBtnHelpWrap helpKey="pult_add_quick">
                          <button
                            type="button"
                            data-testid="dpad-add-btn"
                            onClick={() => {
                              setShowHiddenDrawer(false);
                              setShowAddDrawer((v) => !v);
                            }}
                            className="w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[8.5px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer"
                          >
                            <Plus className="w-3 h-3 shrink-0" />
                            <span>Artır</span>
                          </button>
                        </PultBtnHelpWrap>
                        <PultBtnHelpWrap helpKey="pult_remove_hide">
                          <button
                            type="button"
                            data-testid="dpad-remove-btn"
                            onClick={handleRemoveSelected}
                            className="w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[8.5px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer"
                          >
                            <Minus className="w-3 h-3 shrink-0" />
                            <span>Azalt</span>
                          </button>
                        </PultBtnHelpWrap>
                      </div>
                    </div>
                  </div>

                  {/* Blueprint Constructor: "Düymə Yarat", "Bölmə Yarat" & "Vidjet +" */}
                  <div className="rounded-xl bg-[#0B1526] border border-[#D4AF37]/60 p-1.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[8.5px] font-black text-amber-300 inline-flex items-center gap-1">
                        <LayoutGrid className="w-2.5 h-2.5" />
                        <span>Konstruktor ({screenBlueprintCount})</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <PultBtnHelpWrap helpKey="pult_blueprint_undo">
                          <button
                            type="button"
                            data-testid="pult-blueprint-undo-btn"
                            disabled={bpUndoStack.length === 0}
                            onClick={handleUndoBlueprint}
                            title="Son konstruktor addımını geri al"
                            className="!min-w-0 !min-h-5 pl-3.5 pr-1.5 rounded bg-[#162033] border border-slate-600 text-slate-200 text-[8px] font-bold disabled:opacity-40 cursor-pointer inline-flex items-center gap-0.5"
                          >
                            <Undo2 className="w-2.5 h-2.5" />
                            <span>Geri Al</span>
                          </button>
                        </PultBtnHelpWrap>
                        <PultBtnHelpWrap helpKey="pult_copy_plan">
                          <button
                            type="button"
                            data-testid="pult-copy-blueprint-plan-btn"
                            onClick={handleCopyBlueprintPlan}
                            title="Bu ekranın konstruktor planını kopyala"
                            className="!min-w-0 !min-h-5 pl-3.5 pr-1.5 rounded bg-[#10233D] border border-sky-400/70 text-sky-200 text-[8px] font-bold cursor-pointer inline-flex items-center gap-0.5"
                          >
                            <ClipboardCopy className="w-2.5 h-2.5" />
                            <span>Planı Kopyala</span>
                          </button>
                        </PultBtnHelpWrap>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1">
                      <PultBtnHelpWrap helpKey="pult_create_button">
                        <button
                          type="button"
                          data-testid="pult-create-button-btn"
                          onClick={() => {
                            setShowAddDrawer(false);
                            setShowHiddenDrawer(false);
                            setShowCreateWidgetPicker(false);
                            setShowCreateBtnPicker((v) => !v);
                          }}
                          className={`w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg border text-[8px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                            showCreateBtnPicker
                              ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                              : 'bg-[#0E2A2F] border-[#10B981] text-emerald-200'
                          }`}
                        >
                          <SquarePlus className="w-2.5 h-2.5 shrink-0" />
                          <span>Düymə Yarat</span>
                        </button>
                      </PultBtnHelpWrap>
                      <PultBtnHelpWrap helpKey="pult_create_section">
                        <button
                          type="button"
                          data-testid="pult-create-section-btn"
                          onClick={handleCreateBlueprintSection}
                          className="w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg bg-[#2A220B] border border-[#D4AF37] text-amber-200 text-[8px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer"
                        >
                          <Layers className="w-2.5 h-2.5 shrink-0" />
                          <span>Bölmə Yarat</span>
                        </button>
                      </PultBtnHelpWrap>
                      <PultBtnHelpWrap helpKey="pult_create_widget">
                        <button
                          type="button"
                          data-testid="pult-create-widget-btn"
                          onClick={() => {
                            setShowAddDrawer(false);
                            setShowHiddenDrawer(false);
                            setShowCreateBtnPicker(false);
                            setShowCreateWidgetPicker((v) => !v);
                          }}
                          className={`w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg border text-[8px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                            showCreateWidgetPicker
                              ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                              : 'bg-[#10233D] border-[#38BDF8] text-sky-200'
                          }`}
                        >
                          <Sparkles className="w-2.5 h-2.5 shrink-0" />
                          <span>Vidjet +</span>
                        </button>
                      </PultBtnHelpWrap>
                    </div>

                    {showCreateBtnPicker && (
                      <div
                        data-testid="pult-button-variant-picker"
                        className="rounded-lg bg-[#081121] border border-[#10B981]/60 p-1.5 space-y-1.5"
                      >
                        <p className="text-[8.5px] font-black text-emerald-300">
                          Düymə növünü seçin (6 variant):
                        </p>
                        <div className="grid grid-cols-2 gap-1">
                          {BLUEPRINT_BUTTON_VARIANTS.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              data-testid={`pult-variant-${v.id}`}
                              onClick={() => handleCreateBlueprintButton(v.id)}
                              className="!min-w-0 p-1.5 rounded-lg bg-[#10233D] hover:bg-[#0B4F3F] border border-sky-500/50 hover:border-[#D4AF37] text-left cursor-pointer transition-colors"
                            >
                              <span className="block text-[8.5px] font-black text-white leading-tight">
                                {v.label}
                              </span>
                              <span className="block text-[7.5px] text-slate-300 truncate">
                                {v.shortDesc}
                              </span>
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center justify-between gap-1 pt-0.5">
                          <div className="flex items-center gap-1">
                            {BLUEPRINT_COLOR_TONES.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                title={t.label}
                                onClick={() => setCreateBtnTone(t.id)}
                                className={`!min-w-0 w-4 h-4 rounded-full border cursor-pointer ${
                                  createBtnTone === t.id
                                    ? 'border-white scale-110'
                                    : 'border-transparent'
                                }`}
                                style={{ backgroundColor: t.swatchHex }}
                              />
                            ))}
                          </div>
                          <select
                            aria-label="İkon"
                            value={createBtnIcon}
                            onChange={(e) => setCreateBtnIcon(e.target.value as BlueprintIconName)}
                            className="h-5 px-1 rounded bg-[#0E1729] border border-slate-600 text-[8px] text-slate-100"
                          >
                            {BLUEPRINT_ICON_LIST.map((ic) => (
                              <option key={ic.id} value={ic.id}>
                                {ic.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {showCreateWidgetPicker && (
                      <div
                        data-testid="pult-live-widget-picker"
                        className="rounded-lg bg-[#081121] border border-sky-400/70 p-1.5 space-y-1.5"
                      >
                        <p className="text-[8.5px] font-black text-sky-300">
                          Canlı Vidjet növünü seçin (6 super komponent):
                        </p>
                        <div className="grid grid-cols-2 gap-1">
                          {BLUEPRINT_WIDGET_KINDS.map((wk) => (
                            <button
                              key={wk.id}
                              type="button"
                              data-testid={`pult-widget-kind-${wk.id}`}
                              onClick={() => handleCreateBlueprintWidget(wk.id)}
                              className="!min-w-0 p-1.5 rounded-lg bg-[#10233D] hover:bg-[#0B4F3F] border border-sky-500/50 hover:border-[#D4AF37] text-left cursor-pointer transition-colors"
                            >
                              <span className="block text-[8.5px] font-black text-white leading-tight">
                                {wk.label}
                              </span>
                              <span className="block text-[7.5px] text-slate-300 truncate">
                                {wk.shortDesc}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SUPER STUDIO TOOLS: Tor, Maqnit, Cihaz + Qatlar, Şablonlar, Versiyalar, AI */}
                  <div className="rounded-xl bg-[#0B1526] border border-sky-500/45 p-1.5 space-y-1">
                    <div className="grid grid-cols-3 gap-1">
                      <PultBtnHelpWrap helpKey="pult_grid_toggle">
                        <button
                          type="button"
                          data-testid="pult-toggle-grid-btn"
                          onClick={() => setShowGridRuler((v) => !v)}
                          className={`w-full !min-w-0 !min-h-6 h-6 pl-3 pr-1 rounded-lg border text-[8px] font-extrabold inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                            showGridRuler
                              ? 'bg-[#0E2A2F] border-[#10B981] text-emerald-200'
                              : 'bg-[#111B2E] border-slate-600 text-slate-300'
                          }`}
                        >
                          <Grid3X3 className="w-2.5 h-2.5" />
                          <span>Tor</span>
                        </button>
                      </PultBtnHelpWrap>
                      <PultBtnHelpWrap helpKey="pult_snap_toggle">
                        <button
                          type="button"
                          data-testid="pult-toggle-snap-btn"
                          onClick={() => setEnableMagneticSnap((v) => !v)}
                          className={`w-full !min-w-0 !min-h-6 h-6 pl-3 pr-1 rounded-lg border text-[8px] font-extrabold inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                            enableMagneticSnap
                              ? 'bg-[#10233D] border-[#38BDF8] text-sky-200'
                              : 'bg-[#111B2E] border-slate-600 text-slate-400'
                          }`}
                        >
                          <Magnet className="w-2.5 h-2.5" />
                          <span>Maqnit</span>
                        </button>
                      </PultBtnHelpWrap>
                      <PultBtnHelpWrap helpKey="pult_viewport_sim">
                        <button
                          type="button"
                          data-testid="pult-viewport-sim-btn"
                          onClick={() =>
                            setSimulatedViewport((cur) =>
                              cur === 'desktop' ? 'tablet' : cur === 'tablet' ? 'mobile' : 'desktop'
                            )
                          }
                          className={`w-full !min-w-0 !min-h-6 h-6 pl-3 pr-1 rounded-lg border text-[8px] font-extrabold inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                            simulatedViewport !== 'desktop'
                              ? 'bg-[#24143A] border-purple-400 text-purple-200'
                              : 'bg-[#111B2E] border-slate-600 text-slate-300'
                          }`}
                        >
                          <MonitorSmartphone className="w-2.5 h-2.5" />
                          <span>
                            {simulatedViewport === 'mobile'
                              ? 'Mobil'
                              : simulatedViewport === 'tablet'
                                ? 'Planşet'
                                : 'PC'}
                          </span>
                        </button>
                      </PultBtnHelpWrap>
                    </div>

                    <div className="grid grid-cols-4 gap-1">
                      <PultBtnHelpWrap helpKey="pult_layers_panel">
                        <button
                          type="button"
                          data-testid="pult-tool-layers-btn"
                          onClick={() =>
                            setActiveSuperTab((cur) => (cur === 'layers' ? null : 'layers'))
                          }
                          className={`w-full !min-w-0 !min-h-6 h-6 pl-3 pr-0.5 rounded-lg border text-[7.8px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                            activeSuperTab === 'layers'
                              ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                              : 'bg-[#111B2E] border-sky-500/50 text-sky-200'
                          }`}
                        >
                          <Layers className="w-2.5 h-2.5 shrink-0" />
                          <span>Qatlar</span>
                        </button>
                      </PultBtnHelpWrap>
                      <PultBtnHelpWrap helpKey="pult_templates_panel">
                        <button
                          type="button"
                          data-testid="pult-tool-templates-btn"
                          onClick={() =>
                            setActiveSuperTab((cur) => (cur === 'templates' ? null : 'templates'))
                          }
                          className={`w-full !min-w-0 !min-h-6 h-6 pl-3 pr-0.5 rounded-lg border text-[7.8px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                            activeSuperTab === 'templates'
                              ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                              : 'bg-[#111B2E] border-purple-500/50 text-purple-200'
                          }`}
                        >
                          <BookmarkPlus className="w-2.5 h-2.5 shrink-0" />
                          <span>Şablon</span>
                        </button>
                      </PultBtnHelpWrap>
                      <PultBtnHelpWrap helpKey="pult_snapshots_panel">
                        <button
                          type="button"
                          data-testid="pult-tool-snapshots-btn"
                          onClick={() =>
                            setActiveSuperTab((cur) => (cur === 'snapshots' ? null : 'snapshots'))
                          }
                          className={`w-full !min-w-0 !min-h-6 h-6 pl-3 pr-0.5 rounded-lg border text-[7.8px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                            activeSuperTab === 'snapshots'
                              ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                              : 'bg-[#111B2E] border-emerald-500/50 text-emerald-200'
                          }`}
                        >
                          <History className="w-2.5 h-2.5 shrink-0" />
                          <span>Versiya</span>
                        </button>
                      </PultBtnHelpWrap>
                      <PultBtnHelpWrap helpKey="pult_ai_commander">
                        <button
                          type="button"
                          data-testid="pult-tool-ai-btn"
                          onClick={() => setActiveSuperTab((cur) => (cur === 'ai' ? null : 'ai'))}
                          className={`w-full !min-w-0 !min-h-6 h-6 pl-3 pr-0.5 rounded-lg border text-[7.8px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                            activeSuperTab === 'ai'
                              ? 'bg-[#2A220B] border-[#FACC15] text-yellow-200'
                              : 'bg-[#1A1508] border-amber-500/60 text-amber-200'
                          }`}
                        >
                          <Bot className="w-2.5 h-2.5 shrink-0" />
                          <span>AI</span>
                        </button>
                      </PultBtnHelpWrap>
                    </div>
                  </div>

                  {/* Active Super Drawer (Layers / Templates / Snapshots / AI) */}
                  {activeSuperTab && (
                    <PultSuperDrawers
                      activeTab={activeSuperTab}
                      activeContextKey={activeContextKey}
                      activeContextLabel={activeContextLabel}
                      actorUid={accountUid || 'super_admin'}
                      blueprints={blueprints}
                      selectedBlueprintId={selectedBlueprintId}
                      draftLayoutMap={draftMap}
                      templatesRevision={templatesRevision}
                      onSelectBlueprintId={(id) => {
                        setSelectedBlueprintId(id);
                        if (id) {
                          setSelected(null);
                          setSelectedPastedId(null);
                        }
                      }}
                      onEditBlueprintId={setEditingBlueprintId}
                      onCommitBlueprints={commitBlueprints}
                      onRestoreLayoutMap={(restored) => {
                        setDraftMap(restored);
                        setSavedMap(restored);
                      }}
                      onClose={() => setActiveSuperTab(null)}
                      onShowToast={onShowToast}
                    />
                  )}

                  {/* Quick Add Button Drawer (+) inside Pult */}
                  {showAddDrawer && (
                    <div
                      data-testid="dpad-add-drawer"
                      className="rounded-xl bg-[#0E1729] border border-[#10B981] p-1.5 space-y-1.5"
                    >
                      <p className="text-[9px] font-black text-emerald-300">
                        + Yeni Düymə Əlavə Et
                      </p>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          data-testid="dpad-custom-add-label"
                          value={customAddLabel}
                          onChange={(e) => setCustomAddLabel(e.target.value)}
                          placeholder="Düymə adı..."
                          className="flex-1 min-w-0 h-7 px-2 rounded-lg bg-[#081121] border border-[#334155] text-[10px] text-slate-100"
                        />
                        <select
                          value={customAddPresetId}
                          onChange={(e) => setCustomAddPresetId(e.target.value)}
                          className="w-24 h-7 px-1 rounded-lg bg-[#081121] border border-[#334155] text-[9.5px] text-slate-100"
                        >
                          {UNIVERSAL_QUICK_ADD_PRESETS.map((pr) => (
                            <option key={pr.id} value={pr.id}>
                              {pr.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                        {UNIVERSAL_QUICK_ADD_PRESETS.slice(0, 6).map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            data-testid={`dpad-quick-add-${preset.id}`}
                            onClick={() => {
                              const { nextMap, addedItem } = addCustomButtonToContext(draftMap, {
                                label: preset.label,
                                targetContextKey: activeContextKey,
                                actionSpec: preset.actionSpec,
                              });
                              setUndoStack((stk) => [...stk.slice(-24), draftMap]);
                              setRedoStack([]);
                              setDraftMap(nextMap);
                              setSelected(null);
                              setSelectedPastedId(addedItem.id);
                              setShowAddDrawer(false);
                              onShowToast(`"${preset.label}" düyməsi əlavə edildi`);
                            }}
                            className="!min-w-0 !min-h-6 px-1.5 py-0.5 rounded bg-[#10233D] border border-[#38BDF8] text-sky-200 text-[8.5px] font-bold cursor-pointer"
                          >
                            + {preset.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        data-testid="dpad-custom-add-submit"
                        onClick={() => {
                          const preset =
                            UNIVERSAL_QUICK_ADD_PRESETS.find((p) => p.id === customAddPresetId) ??
                            UNIVERSAL_QUICK_ADD_PRESETS[0];
                          const label = customAddLabel.trim() || preset.label;
                          const { nextMap, addedItem } = addCustomButtonToContext(draftMap, {
                            label,
                            targetContextKey: activeContextKey,
                            actionSpec: preset.actionSpec,
                          });
                          setUndoStack((stk) => [...stk.slice(-24), draftMap]);
                          setRedoStack([]);
                          setDraftMap(nextMap);
                          setSelected(null);
                          setSelectedPastedId(addedItem.id);
                          setCustomAddLabel('');
                          setShowAddDrawer(false);
                          onShowToast(`"${label}" düyməsi əlavə edildi`);
                        }}
                        className="w-full !min-h-6 py-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[9px] font-black cursor-pointer"
                      >
                        Xüsusi Düyməni Əlavə Et
                      </button>
                    </div>
                  )}

                  {/* Selected Item Quick Controls (Moved Inside Pult) */}
                  {(selected || activePasted || activeBlueprint) && (
                    <div
                      data-testid="global-design-selected-bar"
                      className="rounded-xl bg-[#111B2E] border border-[#FACC15] p-1.5 space-y-1"
                    >
                      <p className="text-[8.5px] font-black text-yellow-300 truncate">
                        Seçili:{' '}
                        <span className="text-white">
                          {activeBlueprint
                            ? `${activeBlueprint.code} · ${activeBlueprint.label}`
                            : activePasted
                              ? activePasted.label
                              : selected?.label}
                        </span>
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        <PultBtnHelpWrap helpKey="pult_edit_style">
                          <button
                            type="button"
                            data-testid="pult-edit-selected-btn"
                            onClick={() => setStyleEditorOpen((v) => !v)}
                            className={`w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg border text-[8px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                              styleEditorOpen
                                ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                                : 'bg-[#2A220B] border-[#D4AF37] text-amber-200'
                            }`}
                          >
                            <Palette className="w-2.5 h-2.5 shrink-0" />
                            <span>Redaktə Et</span>
                          </button>
                        </PultBtnHelpWrap>
                        <PultBtnHelpWrap helpKey="pult_exact_clone">
                          <button
                            type="button"
                            data-testid="pult-clone-exact-btn"
                            onClick={handleExactCloneSelected}
                            className="w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[8px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer"
                          >
                            <ClipboardCopy className="w-2.5 h-2.5 shrink-0" />
                            <span>Birebir Düzəlt</span>
                          </button>
                        </PultBtnHelpWrap>
                        <PultBtnHelpWrap helpKey="pult_save_as_template">
                          <button
                            type="button"
                            data-testid="pult-save-template-quick-btn"
                            onClick={handleQuickSaveTemplate}
                            className="w-full !min-w-0 !min-h-7 h-7 pl-3 pr-1 rounded-lg bg-[#24143A] border border-purple-400 text-purple-200 text-[8px] font-black inline-flex items-center justify-center gap-0.5 cursor-pointer"
                          >
                            <BookmarkPlus className="w-2.5 h-2.5 shrink-0" />
                            <span>Şablon +</span>
                          </button>
                        </PultBtnHelpWrap>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {selected && (
                          <>
                            <PultBtnHelpWrap helpKey="pult_order_prev_next">
                              <button
                                type="button"
                                data-testid="global-design-move-prev-btn"
                                onClick={() =>
                                  mutateDraft((prev) =>
                                    stepUniversalZoneItem(
                                      prev,
                                      selected.zoneId,
                                      selected.siblingKeys,
                                      selected.itemKey,
                                      -1
                                    )
                                  )
                                }
                                className="!min-w-0 !min-h-6 pl-3.5 pr-1.5 py-0.5 rounded bg-[#162033] border border-[#38BDF8] text-sky-200 text-[8.5px] font-extrabold inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <ArrowLeft className="w-2.5 h-2.5" />
                                <span>Önə</span>
                              </button>
                            </PultBtnHelpWrap>
                            <PultBtnHelpWrap helpKey="pult_order_prev_next">
                              <button
                                type="button"
                                data-testid="global-design-move-next-btn"
                                onClick={() =>
                                  mutateDraft((prev) =>
                                    stepUniversalZoneItem(
                                      prev,
                                      selected.zoneId,
                                      selected.siblingKeys,
                                      selected.itemKey,
                                      1
                                    )
                                  )
                                }
                                className="!min-w-0 !min-h-6 pl-3.5 pr-1.5 py-0.5 rounded bg-[#162033] border border-[#38BDF8] text-sky-200 text-[8.5px] font-extrabold inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <span>Sonra</span>
                                <ArrowRight className="w-2.5 h-2.5" />
                              </button>
                            </PultBtnHelpWrap>
                            <PultBtnHelpWrap helpKey="pult_cycle_size">
                              <button
                                type="button"
                                data-testid="global-design-size-btn"
                                onClick={() =>
                                  mutateDraft((prev) =>
                                    cycleUniversalItemSize(prev, selected.zoneId, selected.itemKey)
                                  )
                                }
                                className="!min-w-0 !min-h-6 pl-3.5 pr-1.5 py-0.5 rounded bg-[#24143A] border border-[#A855F7] text-purple-200 text-[8.5px] font-extrabold inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <Maximize2 className="w-2.5 h-2.5" />
                                <span>{selectedSizeLabel}</span>
                              </button>
                            </PultBtnHelpWrap>
                            <PultBtnHelpWrap helpKey="pult_reset_offset">
                              <button
                                type="button"
                                data-testid="dpad-reset-offset-btn"
                                onClick={() => {
                                  mutateDraft((prev) =>
                                    resetUniversalItemOffset(prev, selected.zoneId, selected.itemKey)
                                  );
                                  onShowToast('Yer sürüşməsi sıfırlandı');
                                }}
                                className="!min-w-0 !min-h-6 pl-3.5 pr-1.5 py-0.5 rounded bg-[#162033] border border-[#F97316] text-orange-300 text-[8.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <RotateCcw className="w-2.5 h-2.5" />
                                <span>Sıfırla</span>
                              </button>
                            </PultBtnHelpWrap>
                          </>
                        )}
                        {activePasted && (
                          <PultBtnHelpWrap helpKey="pult_cycle_size">
                            <button
                              type="button"
                              data-testid="global-design-size-btn"
                              onClick={() =>
                                mutateDraft((prev) =>
                                  cyclePastedItemSize(prev, activeContextKey, activePasted.id)
                                )
                              }
                              className="!min-w-0 !min-h-6 pl-3.5 pr-1.5 py-0.5 rounded bg-[#24143A] border border-[#A855F7] text-purple-200 text-[8.5px] font-extrabold inline-flex items-center gap-0.5 cursor-pointer"
                            >
                              <Maximize2 className="w-2.5 h-2.5" />
                              <span>Ölçü</span>
                            </button>
                          </PultBtnHelpWrap>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Hidden Drawer Inside Pult */}
                  {showHiddenDrawer && (
                    <div
                      data-testid="global-design-hidden-drawer"
                      className="rounded-xl bg-[#0E1729] border border-[#38BDF8] p-1.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-[9px] font-black text-sky-300">
                          Gizli ({hiddenList.length})
                        </p>
                        <button
                          type="button"
                          data-testid="global-design-reset-all-btn"
                          onClick={() => {
                            mutateDraft(() => getDefaultUniversalUiLayout());
                            setSelected(null);
                            onShowToast('Bütün ekran düzülüşləri sıfırlandı');
                          }}
                          className="!min-w-0 !min-h-6 px-1.5 py-0.5 rounded bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[8px] font-extrabold cursor-pointer"
                        >
                          Hamısını Sıfırla
                        </button>
                      </div>
                      {hiddenList.length === 0 ? (
                        <p className="text-[8.5px] text-slate-400">Gizlədilmiş element yoxdur.</p>
                      ) : (
                        <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                          {hiddenList.map((item) => (
                            <button
                              key={`${item.zoneId}::${item.itemKey}`}
                              type="button"
                              data-testid={`global-design-restore-${item.itemKey}`}
                              onClick={() =>
                                mutateDraft((prev) =>
                                  toggleUniversalHiddenItem(prev, item.zoneId, item.itemKey)
                                )
                              }
                              className="!min-w-0 !min-h-6 px-1.5 py-0.5 rounded bg-[#10233D] border border-[#38BDF8] text-sky-200 text-[8.5px] font-extrabold cursor-pointer"
                            >
                              + {item.itemKey}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Extra Design Features: Group Move, Opacity & Auto-Align */}
                  <div className="grid grid-cols-3 gap-1">
                    <PultBtnHelpWrap helpKey="pult_group_mode">
                      <button
                        type="button"
                        data-testid="dpad-group-mode-btn"
                        onClick={() => {
                          setGroupMode((v) => !v);
                          if (groupMode) setSelectedGroup([]);
                        }}
                        className={`w-full !min-w-0 !min-h-6 pl-3 pr-1 py-0.5 rounded-lg border text-[8px] font-extrabold inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                          groupMode
                            ? 'bg-[#2A220B] border-[#FACC15] text-yellow-200'
                            : 'bg-[#111B2E] border-[#334155] text-slate-300'
                        }`}
                      >
                        <Layers className="w-2.5 h-2.5 shrink-0" />
                        <span>Qrup ({selectedGroup.length})</span>
                      </button>
                    </PultBtnHelpWrap>
                    <PultBtnHelpWrap helpKey="pult_opacity">
                      <button
                        type="button"
                        data-testid="dpad-opacity-btn"
                        onClick={() => {
                          if (!selected) {
                            onShowToast('Şəffaflıq üçün əvvəl obyekt seçin');
                            return;
                          }
                          mutateDraft((prev) =>
                            cycleUniversalItemOpacity(prev, selected.zoneId, selected.itemKey)
                          );
                        }}
                        className="w-full !min-w-0 !min-h-6 pl-3 pr-1 py-0.5 rounded-lg bg-[#111B2E] border border-[#38BDF8]/60 text-sky-200 text-[8px] font-extrabold inline-flex items-center justify-center gap-0.5 cursor-pointer"
                      >
                        <Droplets className="w-2.5 h-2.5 shrink-0" />
                        <span>Şəffaf {selectedOpacityPct}%</span>
                      </button>
                    </PultBtnHelpWrap>
                    <PultBtnHelpWrap helpKey="pult_auto_align">
                      <button
                        type="button"
                        data-testid="dpad-auto-align-btn"
                        onClick={() => {
                          const targetZone = selected?.zoneId;
                          if (!targetZone) {
                            onShowToast('Nizamlamaq üçün əvvəl bölmədən obyekt seçin');
                            return;
                          }
                          mutateDraft((prev) => alignUniversalZoneOffsets(prev, targetZone, 16));
                          onShowToast('Bölmə elementləri nizamlandı');
                        }}
                        className="w-full !min-w-0 !min-h-6 pl-3 pr-1 py-0.5 rounded-lg bg-[#111B2E] border border-[#10B981]/60 text-emerald-200 text-[8px] font-extrabold inline-flex items-center justify-center gap-0.5 cursor-pointer"
                      >
                        <AlignCenter className="w-2.5 h-2.5 shrink-0" />
                        <span>Nizamla</span>
                      </button>
                    </PultBtnHelpWrap>
                  </div>

                  {/* Utility Strip: Gizli (N) + Reset Zone */}
                  <div className="flex items-center gap-1">
                    <PultBtnHelpWrap helpKey="pult_hidden_drawer" className="flex-1 min-w-0">
                      <button
                        type="button"
                        data-testid="global-design-hidden-btn"
                        onClick={() => {
                          setShowAddDrawer(false);
                          setShowHiddenDrawer((v) => !v);
                        }}
                        className="w-full !min-w-0 !min-h-7 pl-3.5 pr-2 py-0.5 rounded-lg bg-[#111B2E] border border-[#38BDF8] text-sky-200 text-[9px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Gizli ({hiddenList.length})</span>
                      </button>
                    </PultBtnHelpWrap>
                    {selected && (
                      <PultBtnHelpWrap helpKey="pult_reset_zone">
                        <button
                          type="button"
                          data-testid="global-design-reset-zone-btn"
                          onClick={() => {
                            mutateDraft((prev) => resetUniversalZone(prev, selected.zoneId));
                            setSelected(null);
                            onShowToast('Bölmə sıfırlandı');
                          }}
                          className="!min-w-0 !min-h-7 pl-3.5 pr-2 py-0.5 rounded-lg bg-[#162033] border border-[#F97316] text-orange-300 text-[9px] font-extrabold cursor-pointer"
                        >
                          Bölmə Sıfırla
                        </button>
                      </PultBtnHelpWrap>
                    )}
                    {heldItem && (
                      <button
                        type="button"
                        data-testid="dpad-clear-held-btn"
                        onClick={() => {
                          setHeldItem(null);
                          setIsBrowseMode(false);
                        }}
                        className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[9px] font-bold cursor-pointer"
                      >
                        Tut Ləğv
                      </button>
                    )}
                  </div>
                </>
              )}

              {/* LIFTED-OBJECT BOTTOM TRAY (VISIBLE WHENEVER AN ELEMENT IS PICKED/LIFTED) */}
              {heldItem && (
                <div
                  data-testid="dpad-lifted-tray"
                  className="rounded-xl bg-[#0B2239] border-2 border-[#38BDF8] px-2 py-1.5 flex items-center justify-between gap-1.5"
                >
                  <div className="min-w-0 flex items-center gap-1.5">
                    <Hand className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <div className="min-w-0 leading-tight">
                      <p className="text-[8px] font-black uppercase text-sky-300 tracking-wide">
                        Havada · Qaldırıldı
                      </p>
                      <p className="text-[9.5px] font-extrabold text-white truncate">
                        {heldItem.label}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      data-testid="dpad-tray-paste-btn"
                      onClick={handlePickOrPaste}
                      className="!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[8.5px] font-black cursor-pointer"
                    >
                      Yapışdır
                    </button>
                    <button
                      type="button"
                      data-testid="dpad-tray-drop-btn"
                      aria-label="Tutulanı burax"
                      onClick={() => {
                        setHeldItem(null);
                        setIsBrowseMode(false);
                      }}
                      className="!min-w-0 !min-h-6 w-6 h-6 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-200 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}

              {/* INTEGRATED PULT FOOTER: LƏĞV ET + TƏSDİQLƏ + HƏR KƏS ÜÇÜN TƏSDİQLƏ */}
              <div className="space-y-1 pt-1 border-t border-[#26354F]">
                <div className="grid grid-cols-2 gap-1.5">
                  <PultBtnHelpWrap helpKey="pult_cancel">
                    <button
                      type="button"
                      data-testid="global-design-cancel-btn"
                      onClick={handleCancelDesignMode}
                      className="w-full !min-w-0 !min-h-8 pl-3.5 pr-2 py-1 rounded-xl bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[10px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Ləğv et</span>
                    </button>
                  </PultBtnHelpWrap>
                  <PultBtnHelpWrap helpKey="pult_confirm_mine">
                    <button
                      type="button"
                      data-testid="global-design-confirm-btn"
                      onClick={() => handleConfirmDesignMode(false)}
                      className="w-full !min-w-0 !min-h-8 pl-3.5 pr-2 py-1 rounded-xl bg-[#0E2A2F] border-2 border-[#10B981] text-emerald-200 text-[10px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Təsdiqlə</span>
                    </button>
                  </PultBtnHelpWrap>
                </div>
                <PultBtnHelpWrap helpKey="pult_confirm_all">
                  <button
                    type="button"
                    data-testid="global-design-confirm-all-btn"
                    onClick={() => handleConfirmDesignMode(true)}
                    className="w-full !min-w-0 !min-h-8 pl-4 pr-2 py-1 rounded-xl bg-[#2A220B] border-2 border-[#FACC15] text-yellow-200 text-[9.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>Hər kəs üçün təsdiqlə</span>
                  </button>
                </PultBtnHelpWrap>
              </div>
            </div>
          )}

          {/* FLOATING DRAGGABLE ASSISTIVETOUCH DIZAYN BUTTON */}
          <div
            data-wl-design-chrome="true"
            data-testid="global-floating-design-wrapper"
            onPointerDown={handleFabPointerDown}
            onTouchStart={handleFabTouchStart}
            style={{ left: `${clampedX}px`, top: `${clampedY}px` }}
            className="fixed z-[85] select-none touch-none opacity-85 hover:opacity-100 transition-opacity"
          >
            {floatingPos.collapsed ? (
              <PultBtnHelpWrap helpKey="fab_collapse">
                <button
                  type="button"
                  data-testid="global-floating-design-expand-btn"
                  aria-label="Dizayn düyməsini aç"
                  onClick={() => {
                    if (suppressFabClickRef.current) {
                      suppressFabClickRef.current = false;
                      return;
                    }
                    const curW = typeof window !== 'undefined' ? window.innerWidth : vpW;
                    const onLeft = clampedX < curW / 2;
                    const next = {
                      x: onLeft ? 6 : Math.max(6, curW - FAB_EXPANDED_W - 6),
                      y: clampedY,
                      collapsed: false,
                    };
                    setFloatingPos(next);
                    saveFloatingDesignPos(next);
                  }}
                  className={`!min-w-0 !min-h-10 w-7 h-10 bg-[#2A220B] border-2 border-[#FACC15] text-yellow-300 flex items-center justify-center cursor-pointer touch-none ${
                    clampedX < vpW / 2
                      ? 'rounded-r-xl rounded-l-none border-l-0'
                      : 'rounded-l-xl rounded-r-none border-r-0'
                  }`}
                >
                  {clampedX < vpW / 2 ? (
                    <ChevronRight className="w-4 h-4" />
                  ) : (
                    <ChevronLeft className="w-4 h-4" />
                  )}
                </button>
              </PultBtnHelpWrap>
            ) : (
              <div className="flex items-center rounded-xl bg-[#111B2E] border border-[#FACC15]/90 overflow-hidden touch-none shadow-lg">
                <PultBtnHelpWrap helpKey="fab_design_toggle">
                  <button
                    type="button"
                    data-testid="global-floating-design-btn"
                    onClick={() => {
                      if (suppressFabClickRef.current) {
                        suppressFabClickRef.current = false;
                        return;
                      }
                      if (isDesignActive) {
                        handleCancelDesignMode();
                      } else {
                        handleOpenDesignMode();
                      }
                    }}
                    className={`!min-w-0 !min-h-7 h-7 pl-3.5 pr-2 inline-flex items-center gap-1 text-[9.5px] font-black cursor-pointer touch-none ${
                      isDesignActive
                        ? 'bg-[#0E2A2F] text-emerald-300'
                        : 'bg-[#2A220B] text-yellow-300'
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3 shrink-0" />
                    <span>{isDesignActive ? 'Açıq' : 'Dizayn'}</span>
                  </button>
                </PultBtnHelpWrap>
                <PultBtnHelpWrap helpKey="fab_collapse">
                  <button
                    type="button"
                    data-testid="global-floating-design-collapse-btn"
                    aria-label="Dizayn düyməsini yığ"
                    onClick={() => {
                      if (suppressFabClickRef.current) {
                        suppressFabClickRef.current = false;
                        return;
                      }
                      const curW = typeof window !== 'undefined' ? window.innerWidth : vpW;
                      const snapLeft = clampedX + FAB_EXPANDED_W / 2 < curW / 2;
                      const next = {
                        x: snapLeft ? 0 : Math.max(0, curW - FAB_COLLAPSED_W),
                        y: clampedY,
                        collapsed: true,
                      };
                      setFloatingPos(next);
                      saveFloatingDesignPos(next);
                    }}
                    className="!min-w-0 !min-h-7 w-5 h-7 bg-[#162033] border-l border-[#334155] text-slate-300 flex items-center justify-center cursor-pointer touch-none"
                  >
                    {clampedX < vpW / 2 ? (
                      <ChevronLeft className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                </PultBtnHelpWrap>
              </div>
            )}
          </div>

          {dragState && (
            <div
              data-wl-design-chrome="true"
              data-testid="global-design-drag-ghost"
              className="fixed z-[92] pointer-events-none px-3 py-1.5 rounded-xl bg-[#2A220B] border-2 border-[#FACC15] text-yellow-200 text-[10px] font-black flex items-center gap-1.5"
              style={{
                left: Math.max(8, dragState.pointerX - 55),
                top: Math.max(8, dragState.pointerY - 40),
              }}
            >
              <span>{dragState.label}</span>
              <span className="text-sky-300">· ↔ Yer açılır</span>
            </div>
          )}
        </>
      )}
    </>
  );
}
