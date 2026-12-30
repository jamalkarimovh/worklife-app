import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  Award,
  BarChart3,
  Bell,
  BookmarkPlus,
  Bot,
  Briefcase,
  Camera,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Compass,
  Copy,
  Cpu,
  Download,
  Eye,
  FileText,
  Filter,
  Globe,
  Layers,
  Link2,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Play,
  Printer,
  Radar,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Table2,
  Trash2,
  Truck,
  Unlock,
  Upload,
  Users,
  Wallet,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  BLUEPRINT_BUTTON_VARIANTS,
  BLUEPRINT_COLOR_TONES,
  BLUEPRINT_ICON_LIST,
  BLUEPRINT_LIVE_METRIC_META,
  BLUEPRINT_STATUS_META,
  BLUEPRINT_WIDGET_KINDS,
  computeAnchoredBlueprintBounds,
  computeSmartSnapResult,
  deleteBlueprintElement,
  duplicateBlueprintElement,
  formatBlueprintPlanMarkdown,
  getBlueprintsForContext,
  isBlueprintVisibleToViewer,
  snapToBlueprintGrid,
  updateBlueprintElement,
  type BlueprintAnchorMode,
  type BlueprintButtonVariant,
  type BlueprintColorTone,
  type BlueprintIconName,
  type BlueprintLiveAction,
  type BlueprintLiveActionKind,
  type BlueprintLiveMetricKey,
  type BlueprintVisibilityScope,
  type CustomBlueprintElement,
  type SmartDistanceIndicator,
  type SmartSnapGuideLine,
} from './customBlueprintStore.ts';
import { PultHelpBadge } from './pultHelpCatalog.tsx';
import {
  executeBlueprintLiveAction,
  PULT_ADMIN_TAB_TARGETS,
  PULT_STAFF_PANEL_TARGETS,
  readLivePultMetric,
  saveElementAsPultTemplate,
} from './pultSuperStore.ts';
import {
  resolveStyleToCssProperties,
  type UniversalActionSpec,
  type UniversalBadgeTone,
  type UniversalIconPosition,
} from './universalLayoutStore.ts';

export function BlueprintIcon({
  name,
  className = 'w-4 h-4',
}: {
  name: BlueprintIconName;
  className?: string;
}) {
  switch (name) {
    case 'phone':
      return <Phone className={className} />;
    case 'map':
      return <MapPin className={className} />;
    case 'file':
      return <FileText className={className} />;
    case 'check':
      return <CheckCircle2 className={className} />;
    case 'filter':
      return <Filter className={className} />;
    case 'search':
      return <Search className={className} />;
    case 'alert':
      return <AlertTriangle className={className} />;
    case 'table':
      return <Table2 className={className} />;
    case 'send':
      return <Send className={className} />;
    case 'settings':
      return <Settings className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'wallet':
      return <Wallet className={className} />;
    case 'chart':
      return <BarChart3 className={className} />;
    case 'bell':
      return <Bell className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'download':
      return <Download className={className} />;
    case 'upload':
      return <Upload className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'truck':
      return <Truck className={className} />;
    case 'store':
      return <Store className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'lock':
      return <Lock className={className} />;
    case 'eye':
      return <Eye className={className} />;
    case 'archive':
      return <Archive className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'bot':
      return <Bot className={className} />;
    case 'radar':
      return <Radar className={className} />;
    case 'link':
      return <Link2 className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'message':
      return <MessageSquare className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'printer':
      return <Printer className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'sparkles':
    default:
      return <Sparkles className={className} />;
  }
}

const BADGE_TONE_CLASSES: Record<UniversalBadgeTone, string> = {
  rose: 'bg-rose-600 border-rose-300 text-white',
  emerald: 'bg-emerald-600 border-emerald-200 text-white',
  amber: 'bg-amber-500 border-amber-100 text-slate-950',
  sky: 'bg-sky-600 border-sky-200 text-white',
};

export interface CustomBlueprintCanvasProps {
  items: CustomBlueprintElement[];
  activeContextKey: string;
  activeContextLabel: string;
  canEdit: boolean;
  isDesignActive: boolean;
  isBrowseMode?: boolean;
  selectedId?: string | null;
  editingId?: string | null;
  actorUid: string;
  viewerRole?: string;
  showGridRuler?: boolean;
  enableMagneticSnap?: boolean;
  simulatedViewport?: 'desktop' | 'tablet' | 'mobile';
  compareOriginalMode?: boolean;
  onSelectId?: (id: string | null) => void;
  onEditingIdChange?: (id: string | null) => void;
  onCommitItems?: (next: CustomBlueprintElement[], auditSummary?: string) => void;
  onExecuteUniversalAction?: (spec: UniversalActionSpec) => void;
  onTemplateSaved?: () => void;
  onShowToast: (msg: string) => void;
}

type InteractionState =
  | {
      kind: 'drag';
      id: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      width: number;
      height: number;
      moved: boolean;
    }
  | {
      kind: 'resize';
      id: string;
      edge: 'e' | 's' | 'se';
      startX: number;
      startY: number;
      origW: number;
      origH: number;
    };

export function CustomBlueprintCanvas({
  items,
  activeContextKey,
  activeContextLabel,
  canEdit,
  isDesignActive,
  isBrowseMode = false,
  selectedId,
  editingId,
  actorUid,
  viewerRole,
  showGridRuler = false,
  enableMagneticSnap = true,
  simulatedViewport = 'desktop',
  compareOriginalMode = false,
  onSelectId,
  onEditingIdChange,
  onCommitItems,
  onExecuteUniversalAction,
  onTemplateSaved,
  onShowToast,
}: CustomBlueprintCanvasProps) {
  const [vpSize, setVpSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [clockTick, setClockTick] = useState(() => new Date());
  const [widgetInputValues, setWidgetInputValues] = useState<Record<string, string>>({});
  const [liveModalPayload, setLiveModalPayload] = useState<{
    code: string;
    title: string;
    body: string;
  } | null>(null);
  const [snapGuides, setSnapGuides] = useState<SmartSnapGuideLine[]>([]);
  const [snapDistances, setSnapDistances] = useState<SmartDistanceIndicator[]>([]);
  const [altHeld, setAltHeld] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setVpSize({ w: window.innerWidth, h: window.innerHeight });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAltHeld(true);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAltHeld(false);
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const effectiveVpW =
    simulatedViewport === 'mobile'
      ? Math.min(vpSize.w, 390)
      : simulatedViewport === 'tablet'
        ? Math.min(vpSize.w, 768)
        : vpSize.w;
  const isMobileVp = effectiveVpW <= 520 || simulatedViewport === 'mobile';

  const scopedItems = useMemo(
    () =>
      getBlueprintsForContext(items, activeContextKey).filter((it) =>
        isBlueprintVisibleToViewer(it, {
          actorUid,
          canEdit,
          isDesignActive,
          viewerRole,
          isMobileViewport: isMobileVp,
        })
      ),
    [activeContextKey, actorUid, canEdit, isDesignActive, isMobileVp, items, viewerRole]
  );

  const hasLiveClock = scopedItems.some((i) => i.kind === 'live_clock');
  useEffect(() => {
    if (!hasLiveClock) return;
    const timer = window.setInterval(() => setClockTick(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [hasLiveClock]);

  const [livePreview, setLivePreview] = useState<Record<string, Partial<CustomBlueprintElement>>>({});
  const interactionRef = useRef<InteractionState | null>(null);
  const itemsRef = useRef(items);
  const scopedRef = useRef(scopedItems);
  const snapFlagRef = useRef(enableMagneticSnap);
  useEffect(() => {
    itemsRef.current = items;
    scopedRef.current = scopedItems;
    snapFlagRef.current = enableMagneticSnap;
  }, [enableMagneticSnap, items, scopedItems]);

  const editingItem = editingId ? items.find((i) => i.id === editingId) ?? null : null;
  const [toggleStates, setToggleStates] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleMove = (e: PointerEvent) => {
      const act = interactionRef.current;
      if (!act) return;
      const dx = e.clientX - act.startX;
      const dy = e.clientY - act.startY;
      if (act.kind === 'drag') {
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) act.moved = true;
        if (!act.moved) return;
        const rawX = Math.max(0, act.origX + dx);
        const rawY = Math.max(0, act.origY + dy);
        const snapRes = computeSmartSnapResult(
          { id: act.id, x: rawX, y: rawY, width: act.width, height: act.height },
          scopedRef.current,
          window.innerWidth || 1280,
          window.innerHeight || 720,
          snapFlagRef.current
        );
        setSnapGuides(snapRes.guides);
        setSnapDistances(snapRes.distances);
        setLivePreview((prev) => ({
          ...prev,
          [act.id]: {
            x: snapRes.snappedX,
            y: snapRes.snappedY,
          },
        }));
      } else {
        const target = itemsRef.current.find((it) => it.id === act.id);
        const minW = target && target.kind !== 'button' ? 120 : 48;
        const minH = target && target.kind !== 'button' ? 48 : 32;
        const nextW =
          act.edge === 'e' || act.edge === 'se'
            ? Math.max(minW, snapToBlueprintGrid(act.origW + dx))
            : act.origW;
        const nextH =
          act.edge === 's' || act.edge === 'se'
            ? Math.max(minH, snapToBlueprintGrid(act.origH + dy))
            : act.origH;
        setLivePreview((prev) => ({
          ...prev,
          [act.id]: { width: nextW, height: nextH },
        }));
      }
    };

    const handleUp = () => {
      const act = interactionRef.current;
      if (!act) return;
      interactionRef.current = null;
      setSnapGuides([]);
      setSnapDistances([]);
      setLivePreview((prev) => {
        const patch = prev[act.id];
        if (patch && onCommitItems) {
          const next = updateBlueprintElement(itemsRef.current, act.id, patch);
          onCommitItems(next);
        }
        const copy = { ...prev };
        delete copy[act.id];
        return copy;
      });
      if (act.kind === 'drag' && !act.moved) {
        onSelectId?.(act.id);
        onEditingIdChange?.(act.id);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [onCommitItems, onEditingIdChange, onSelectId]);

  const startDrag = (e: ReactPointerEvent, item: CustomBlueprintElement) => {
    if ((e.target as HTMLElement)?.closest('input, select, textarea, [data-bp-interactive="1"]')) {
      return;
    }
    e.stopPropagation();
    onSelectId?.(item.id);
    if (!canEdit || !isDesignActive || isBrowseMode || item.locked) {
      return;
    }
    interactionRef.current = {
      kind: 'drag',
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: item.x,
      origY: item.y,
      width: item.width,
      height: item.height,
      moved: false,
    };
  };

  const startResize = (
    e: ReactPointerEvent,
    item: CustomBlueprintElement,
    edge: 'e' | 's' | 'se'
  ) => {
    e.stopPropagation();
    if (!canEdit || !isDesignActive || item.locked) return;
    onSelectId?.(item.id);
    interactionRef.current = {
      kind: 'resize',
      id: item.id,
      edge,
      startX: e.clientX,
      startY: e.clientY,
      origW: item.width,
      origH: item.height,
    };
  };

  const handleDuplicateEditing = () => {
    if (!editingItem || !onCommitItems) return;
    const { nextItems, created } = duplicateBlueprintElement(items, editingItem.id, actorUid);
    if (!created) return;
    onCommitItems(nextItems, `Konstruktor elementi dublikat edildi: ${created.code}`);
    onSelectId?.(created.id);
    onEditingIdChange?.(created.id);
    onShowToast(`Dublikat yaradıldı: ${created.code}`);
  };

  const handleToggleLockEditing = () => {
    if (!editingItem || !onCommitItems) return;
    const nextLocked = !editingItem.locked;
    const next = updateBlueprintElement(items, editingItem.id, { locked: nextLocked });
    onCommitItems(next);
    onShowToast(nextLocked ? `${editingItem.code} kilidləndi` : `${editingItem.code} kilidi açıldı`);
  };

  const handleDeleteEditing = () => {
    if (!editingItem || !onCommitItems) return;
    const next = deleteBlueprintElement(items, editingItem.id);
    onCommitItems(next, `Konstruktor elementi silindi: ${editingItem.code}`);
    onSelectId?.(null);
    onEditingIdChange?.(null);
    onShowToast(`${editingItem.code} silindi`);
  };

  const handleSaveAsTemplateEditing = () => {
    if (!editingItem) return;
    const saved = saveElementAsPultTemplate(editingItem);
    onTemplateSaved?.();
    onShowToast(`"${saved.name}" şablon kitabxanasına əlavə edildi`);
  };

  const handleCopySinglePlan = async () => {
    const md = formatBlueprintPlanMarkdown(items, activeContextKey, activeContextLabel);
    try {
      await navigator.clipboard.writeText(md);
      onShowToast('Ekran konstruktor planı kopyalandı');
    } catch {
      onShowToast('Plan hazırlandı (kopyalama icazəsi yoxdur)');
    }
  };

  const runElementClick = (item: CustomBlueprintElement) => {
    if (item.buttonVariant === 'toggle') {
      setToggleStates((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
    }
    const executed = executeBlueprintLiveAction({
      element: item,
      onExecuteUniversalAction,
      onOpenCustomModal: (payload) => setLiveModalPayload(payload),
      onShowToast,
    });
    if (!executed) {
      onShowToast(
        item.functionalSpec
          ? `${item.code}: ${item.functionalSpec.slice(0, 80)}`
          : `${item.code}: Təlimat gözlənilir`
      );
    }
  };

  if (compareOriginalMode) {
    return null;
  }

  const showAnyOverlay =
    scopedItems.length > 0 ||
    Boolean(editingItem) ||
    Boolean(liveModalPayload) ||
    (isDesignActive && (showGridRuler || simulatedViewport !== 'desktop'));

  if (!showAnyOverlay) return null;

  const rulerTicksX = [0, 160, 320, 480, 640, 800, 960, 1120, 1280, 1440];
  const rulerTicksY = [0, 120, 240, 360, 480, 600, 720, 840];

  return (
    <>
      {/* 16px Blueprint Grid & Pixel Ruler Overlay */}
      {isDesignActive && showGridRuler && (
        <div
          data-testid="pult-grid-ruler-overlay"
          data-wl-design-chrome="true"
          className="fixed inset-0 z-[74] pointer-events-none wl-pult-grid-overlay"
        >
          <div className="absolute top-0 left-0 right-0 h-4 bg-[#060B15]/85 border-b border-sky-400/40 flex items-center text-[8px] font-mono text-sky-300">
            {rulerTicksX.map((px) => (
              <span
                key={px}
                style={{ left: `${px}px` }}
                className="absolute top-0.5 pl-1 border-l border-sky-400/50"
              >
                {px}px
              </span>
            ))}
          </div>
          <div className="absolute top-4 bottom-0 left-0 w-7 bg-[#060B15]/85 border-r border-sky-400/40 text-[7.5px] font-mono text-sky-300">
            {rulerTicksY.map((py) => (
              <span
                key={py}
                style={{ top: `${py}px` }}
                className="absolute left-0.5 pt-0.5 border-t border-sky-400/50"
              >
                {py}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Responsive Viewport Simulation Frame */}
      {isDesignActive && simulatedViewport !== 'desktop' && (
        <div
          data-testid="pult-viewport-sim-frame"
          data-wl-design-chrome="true"
          className="fixed inset-y-4 left-1/2 -translate-x-1/2 z-[75] pointer-events-none border-2 border-dashed border-purple-400/85 rounded-3xl shadow-[0_0_0_9999px_rgba(2,6,23,0.48)]"
          style={{ width: `${effectiveVpW}px` }}
        >
          <span className="absolute -top-3 left-4 px-2 py-0.5 rounded-full bg-purple-950 border border-purple-400 text-[9px] font-black text-purple-200">
            {simulatedViewport === 'mobile' ? 'Mobil Önizləmə · 390px' : 'Planşet Önizləmə · 768px'}
          </span>
        </div>
      )}

      {/* Smart Magnetic Laser Snap Guides & Distance Indicators */}
      {isDesignActive && (snapGuides.length > 0 || snapDistances.length > 0) && (
        <div
          data-testid="pult-smart-snap-guides"
          data-wl-design-chrome="true"
          className="fixed inset-0 z-[82] pointer-events-none"
        >
          {snapGuides.map((g, idx) =>
            g.orientation === 'vertical' ? (
              <div
                key={`vg_${idx}`}
                style={{ left: `${g.posPx}px` }}
                className="absolute top-0 bottom-0 w-[1.5px] bg-cyan-400 shadow-[0_0_8px_#22D3EE]"
              >
                <span className="absolute top-6 left-1.5 px-1.5 py-0.5 rounded bg-cyan-950/95 border border-cyan-400 text-[8px] font-mono font-bold text-cyan-200 whitespace-nowrap">
                  {g.label} ({g.posPx}px)
                </span>
              </div>
            ) : (
              <div
                key={`hg_${idx}`}
                style={{ top: `${g.posPx}px` }}
                className="absolute left-0 right-0 h-[1.5px] bg-amber-400 shadow-[0_0_8px_#FBBF24]"
              >
                <span className="absolute left-8 -top-4 px-1.5 py-0.5 rounded bg-amber-950/95 border border-amber-400 text-[8px] font-mono font-bold text-amber-200 whitespace-nowrap">
                  {g.label} ({g.posPx}px)
                </span>
              </div>
            )
          )}
          {snapDistances.map((d, idx) => (
            <div
              key={`dist_${idx}`}
              style={{
                left: `${Math.min(d.x1, d.x2)}px`,
                top: `${d.y1}px`,
                width: `${Math.max(8, Math.abs(d.x2 - d.x1))}px`,
              }}
              className="absolute h-[1.5px] bg-rose-400 flex items-center justify-center"
            >
              <span className="px-1 py-0 rounded bg-rose-950 border border-rose-400 text-[7.5px] font-mono font-black text-rose-200">
                {d.distancePx}px
              </span>
            </div>
          ))}
        </div>
      )}

      <div
        data-testid="custom-blueprint-canvas"
        data-wl-design-chrome="true"
        className="fixed inset-0 z-[76] pointer-events-none"
      >
        {scopedItems.map((item) => {
          const preview = livePreview[item.id];
          const anchored =
            !preview && item.anchorMode && item.anchorMode !== 'top_left'
              ? computeAnchoredBlueprintBounds(item, effectiveVpW, vpSize.h)
              : { x: item.x, y: item.y, width: item.width, height: item.height };
          const x = preview?.x ?? anchored.x;
          const y = preview?.y ?? anchored.y;
          const width = preview?.width ?? anchored.width;
          const height = preview?.height ?? anchored.height;
          const tone =
            BLUEPRINT_COLOR_TONES.find((t) => t.id === item.tone) || BLUEPRINT_COLOR_TONES[0];
          const statusMeta = BLUEPRINT_STATUS_META[item.status];
          const isSelected = selectedId === item.id;
          const showHandles = canEdit && isDesignActive && !isBrowseMode && !item.locked;
          const isToggled = Boolean(toggleStates[item.id]);
          const animCls =
            item.customStyle?.hoverAnim && item.customStyle.hoverAnim !== 'none'
              ? `wl-pult-anim-${item.customStyle.hoverAnim}`
              : '';
          const iconPos: UniversalIconPosition = item.customStyle?.iconPosition || 'left';
          const badgeText = item.customStyle?.badgeText;
          const badgeTone: UniversalBadgeTone = item.customStyle?.badgeTone || 'rose';
          const zVal = 76 + (item.zIndexOffset ?? 0);

          const shapeClass =
            item.kind !== 'button'
              ? 'rounded-2xl'
              : item.buttonVariant === 'pill' || item.buttonVariant === 'toggle'
                ? 'rounded-full'
                : item.buttonVariant === 'icon_circle'
                  ? 'rounded-full'
                  : 'rounded-xl';

          const liveMetric =
            item.kind === 'kpi_card' || item.kind === 'mini_gauge' || item.kind === 'mini_table'
              ? readLivePultMetric(item.liveMetricKey || 'online_users')
              : null;

          return (
            <div
              key={item.id}
              data-testid={`blueprint-item-${item.id}`}
              data-blueprint-code={item.code}
              role="button"
              tabIndex={0}
              onPointerDown={(e) => startDrag(e, item)}
              onClick={(e) => {
                if ((e.target as HTMLElement)?.closest('input, select, textarea, [data-bp-interactive="1"]')) {
                  return;
                }
                e.stopPropagation();
                if (!canEdit || isBrowseMode) {
                  runElementClick(item);
                  return;
                }
                if (!isDesignActive) {
                  if (item.liveAction && item.liveAction.kind !== 'none') {
                    runElementClick(item);
                    return;
                  }
                  if (item.buttonVariant === 'toggle') {
                    setToggleStates((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                  }
                  onSelectId?.(item.id);
                  onEditingIdChange?.(item.id);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (canEdit && isDesignActive && !isBrowseMode) {
                    onSelectId?.(item.id);
                    onEditingIdChange?.(item.id);
                  } else {
                    runElementClick(item);
                  }
                }
              }}
              style={{
                ...(item.customStyle ? resolveStyleToCssProperties(item.customStyle) : {}),
                ...(item.customStyle?.scalePct && item.customStyle.scalePct !== 100
                  ? { transform: `scale(${Number((item.customStyle.scalePct / 100).toFixed(2))})` }
                  : {}),
                left: `${x}px`,
                top: `${y}px`,
                width: `${width}px`,
                height: `${height}px`,
                zIndex: zVal,
              }}
              className={`pointer-events-auto absolute select-none transition-shadow ${animCls} ${
                item.customStyle
                  ? 'border'
                  : `shadow-xl border-2 ${shapeClass} ${tone.bgClass} ${tone.borderClass} ${tone.textClass}`
              } ${
                isSelected && isDesignActive
                  ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-transparent'
                  : ''
              } ${showHandles ? 'cursor-move' : 'cursor-pointer'}`}
            >
              {/* Compact code / coordinates / lock / visibility corner strip */}
              {(isDesignActive || canEdit) && (
                <div className="absolute -top-3 left-1.5 flex items-center gap-1 pointer-events-none">
                  <span className="px-1 py-0 rounded bg-[#060B15] border border-slate-600 text-[7px] font-mono font-bold text-slate-200 leading-tight whitespace-nowrap">
                    {item.code}
                    {altHeld ? ` · ${x},${y} (${width}×${height})` : ''}
                  </span>
                  {item.liveAction && item.liveAction.kind !== 'none' && (
                    <span className="px-1 py-0 rounded bg-emerald-950 border border-emerald-400 text-emerald-200 text-[6.5px] font-black">
                      ⚡CANLI
                    </span>
                  )}
                  {item.visibilityScope && item.visibilityScope !== 'all' && (
                    <span className="px-1 py-0 rounded bg-purple-950 border border-purple-400 text-purple-200 text-[6.5px] font-bold">
                      {item.visibilityScope === 'draft_me' ? 'Qaralama' : 'Məhdud'}
                    </span>
                  )}
                  {item.locked && (
                    <span className="px-1 py-0 rounded bg-[#2A220B] border border-[#FACC15] text-yellow-200 text-[7px] inline-flex items-center">
                      <Lock className="w-2 h-2" />
                    </span>
                  )}
                </div>
              )}

              {/* Optional Live Corner Notification Badge */}
              {badgeText && (
                <span
                  data-testid={`blueprint-badge-${item.id}`}
                  className={`absolute -top-2.5 -right-2 px-1.5 py-0.5 rounded-full border text-[8px] font-black leading-none shadow-md inline-flex items-center gap-1 pointer-events-none ${
                    BADGE_TONE_CLASSES[badgeTone]
                  }`}
                >
                  {item.customStyle?.badgePulse && (
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  )}
                  <span>{badgeText}</span>
                </span>
              )}

              {/* RENDER BY ELEMENT KIND */}
              {item.kind === 'button' && (
                <div
                  className={`w-full h-full px-2 flex items-center justify-center gap-1.5 overflow-hidden ${
                    iconPos === 'top' ? 'flex-col py-1' : iconPos === 'right' ? 'flex-row-reverse' : ''
                  }`}
                >
                  {(item.buttonVariant === 'icon_circle' ||
                    iconPos === 'only' ||
                    !item.customStyle ||
                    width >= 112) && (
                    <BlueprintIcon name={item.icon} className="w-3.5 h-3.5 shrink-0" />
                  )}
                  {item.buttonVariant !== 'icon_circle' && iconPos !== 'only' && (
                    <span
                      className={`truncate font-black ${
                        item.buttonVariant === 'quick_action' ? 'text-xs' : 'text-[11px]'
                      }`}
                    >
                      {item.label}
                    </span>
                  )}
                  {item.buttonVariant === 'toggle' && (
                    <span
                      className={`ml-1 w-6 h-3.5 rounded-full border p-0.5 flex items-center transition-colors shrink-0 ${
                        isToggled
                          ? 'bg-emerald-500 border-emerald-200 justify-end'
                          : 'bg-slate-800 border-slate-500 justify-start'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-white" />
                    </span>
                  )}
                </div>
              )}

              {item.kind === 'section' && (
                <div className="w-full h-full p-3 flex flex-col gap-1.5 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <BlueprintIcon name={item.icon} className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-black truncate">{item.label}</span>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded-full border text-[8px] font-bold shrink-0 ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                  <p className="text-[11px] opacity-90 leading-snug overflow-hidden flex-1 whitespace-pre-wrap">
                    {item.bodyText ||
                      (item.functionalSpec
                        ? `Təlimat: ${item.functionalSpec}`
                        : 'Yazı və funksiya təlimatı əlavə etmək üçün bu bölməyə toxunun.')}
                  </p>
                </div>
              )}

              {item.kind === 'kpi_card' && liveMetric && (
                <div className="w-full h-full p-2.5 flex flex-col justify-between overflow-hidden">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-black truncate opacity-95 inline-flex items-center gap-1">
                      <BlueprintIcon name={item.icon} className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-400/60 text-[7.5px] font-black text-emerald-300 shrink-0">
                      <Activity className="w-2.5 h-2.5" />
                      CANLI
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xl font-black tracking-tight leading-none">
                      {liveMetric.valueText}
                    </span>
                    <span className="text-[9px] font-mono opacity-80">{liveMetric.pct}%</span>
                  </div>
                  <div className="space-y-1">
                    <div className="w-full h-1.5 rounded-full bg-black/40 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-400"
                        style={{ width: `${liveMetric.pct}%` }}
                      />
                    </div>
                    <p className="text-[8.5px] opacity-80 truncate">{liveMetric.subLabel}</p>
                  </div>
                </div>
              )}

              {item.kind === 'mini_gauge' && liveMetric && (
                <div className="w-full h-full p-2 flex flex-col items-center justify-between overflow-hidden">
                  <div className="w-full flex items-center justify-between gap-1">
                    <span className="text-[9.5px] font-black truncate">{item.label}</span>
                    <span className="text-[8px] font-mono px-1 rounded bg-black/35">
                      {liveMetric.valueText}
                    </span>
                  </div>
                  <svg viewBox="0 0 120 66" className="w-28 h-14 overflow-visible">
                    <path
                      d="M 12 58 A 48 48 0 0 1 108 58"
                      fill="none"
                      stroke="rgba(148,163,184,0.28)"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 12 58 A 48 48 0 0 1 108 58"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${Math.round((liveMetric.pct / 100) * 151)} 160`}
                    />
                    <text
                      x="60"
                      y="54"
                      textAnchor="middle"
                      className="fill-current text-[15px] font-black"
                    >
                      {liveMetric.pct}%
                    </text>
                  </svg>
                  <p className="text-[8px] opacity-80 truncate w-full text-center">
                    {liveMetric.subLabel}
                  </p>
                </div>
              )}

              {item.kind === 'input_box' && (
                <div className="w-full h-full px-2.5 py-1.5 flex items-center gap-2 overflow-hidden">
                  <BlueprintIcon name={item.icon} className="w-4 h-4 shrink-0 opacity-85" />
                  <input
                    type="text"
                    data-bp-interactive="1"
                    value={widgetInputValues[item.id] ?? ''}
                    onChange={(e) =>
                      setWidgetInputValues((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.stopPropagation();
                        runElementClick(item);
                      }
                    }}
                    placeholder={item.bodyText || `${item.label}...`}
                    className="flex-1 min-w-0 bg-black/30 border border-white/20 rounded-lg px-2 py-1 text-[11px] text-white placeholder:text-slate-300/70 outline-none"
                  />
                  <button
                    type="button"
                    data-bp-interactive="1"
                    onClick={(e) => {
                      e.stopPropagation();
                      runElementClick(item);
                    }}
                    className="!min-w-0 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[9.5px] font-black cursor-pointer shrink-0"
                  >
                    Tap
                  </button>
                </div>
              )}

              {item.kind === 'mini_table' && liveMetric && (
                <div className="w-full h-full p-2.5 flex flex-col gap-1.5 overflow-hidden">
                  <div className="flex items-center justify-between gap-1 border-b border-white/15 pb-1">
                    <span className="text-[10px] font-black truncate inline-flex items-center gap-1">
                      <BlueprintIcon name={item.icon} className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    <span className="text-[8.5px] font-mono opacity-85">{liveMetric.valueText}</span>
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-1">
                    {liveMetric.rows.length === 0 ? (
                      <p className="text-[9.5px] opacity-75">Aktiv qeyd yoxdur.</p>
                    ) : (
                      liveMetric.rows.map((r, idx) => (
                        <div
                          key={`${r.code}_${idx}`}
                          className="flex items-center justify-between gap-1.5 px-1.5 py-1 rounded bg-black/25 text-[9.5px]"
                        >
                          <span className="font-mono font-bold text-amber-300 shrink-0">
                            {r.code}
                          </span>
                          <span className="truncate flex-1 opacity-90">{r.title}</span>
                          <span className="px-1.5 py-0.2 rounded bg-white/10 font-bold text-[8.5px] shrink-0">
                            {r.badge}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {item.kind === 'media_banner' && (
                <div className="w-full h-full p-3 flex items-center justify-between gap-3 overflow-hidden">
                  <div className="w-10 h-10 rounded-xl bg-black/30 border border-white/20 flex items-center justify-center shrink-0">
                    <BlueprintIcon name={item.icon} className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black truncate">{item.label}</p>
                    <p className="text-[10px] opacity-85 line-clamp-2 leading-tight mt-0.5">
                      {item.bodyText ||
                        item.functionalSpec ||
                        'WorkLife rəsmi bildiriş və sürətli keçid banneri'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/30 text-[9.5px] font-black shrink-0">
                    Aç →
                  </span>
                </div>
              )}

              {item.kind === 'live_clock' && (
                <div className="w-full h-full p-2.5 flex flex-col justify-between overflow-hidden">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9.5px] font-black truncate inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    <span className="px-1.5 py-0.2 rounded-full bg-emerald-950 border border-emerald-400 text-[7.5px] font-bold text-emerald-300">
                      NÖVBƏ
                    </span>
                  </div>
                  <p className="text-lg font-mono font-black tracking-wider leading-none">
                    {clockTick.toLocaleTimeString('az-AZ', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </p>
                  <p className="text-[8.5px] opacity-80 truncate">
                    {item.bodyText || 'Bakı · GMT+4 Canlı Sinxron'}
                  </p>
                </div>
              )}

              {/* Edge & Corner Resize Handles (active in Design Mode when unlocked) */}
              {showHandles && (
                <>
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResize(e, item, 'e')}
                    className="absolute top-2 -right-1.5 w-3 bottom-2 cursor-ew-resize"
                  />
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResize(e, item, 's')}
                    className="absolute left-2 -bottom-1.5 h-3 right-2 cursor-ns-resize"
                  />
                  <div
                    role="presentation"
                    data-testid={`blueprint-resize-se-${item.id}`}
                    title="Ölçünü dəyiş (8px tor)"
                    onPointerDown={(e) => startResize(e, item, 'se')}
                    className="absolute -right-1.5 -bottom-1.5 w-4 h-4 rounded-full bg-amber-400 border-2 border-[#060B15] cursor-nwse-resize shadow"
                  />
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Live Action Custom Popup Modal */}
      {liveModalPayload && (
        <div
          data-wl-design-chrome="true"
          data-testid="blueprint-live-custom-modal"
          className="fixed inset-0 z-[115] bg-black/70 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setLiveModalPayload(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#0B1220] border-2 border-[#10B981] p-4 space-y-3 text-slate-100 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div>
                <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-400 text-[9.5px] font-mono font-black text-emerald-300">
                  {liveModalPayload.code} · CANLI PƏNCƏRƏ
                </span>
                <h3 className="text-sm font-black text-white mt-1">{liveModalPayload.title}</h3>
              </div>
              <button
                type="button"
                aria-label="Bağla"
                onClick={() => setLiveModalPayload(null)}
                className="!min-w-0 w-7 h-7 rounded-lg bg-[#162033] border border-slate-600 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
              {liveModalPayload.body}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setLiveModalPayload(null)}
                className="!min-w-0 h-8 px-4 rounded-lg bg-[#0B4F3F] border border-[#10B981] text-white text-xs font-black cursor-pointer"
              >
                Bağla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Yazı, Canlı Funksiya, Görünürlük, Lövbər & İkon Editor Modal */}
      {editingItem && canEdit && (
        <BlueprintSpecEditorModal
          key={editingItem.id}
          editingItem={editingItem}
          onClose={() => onEditingIdChange?.(null)}
          onSave={(patch) => {
            if (!onCommitItems) return;
            const next = updateBlueprintElement(items, editingItem.id, patch);
            onCommitItems(
              next,
              `Konstruktor elementi yeniləndi: ${editingItem.code} (${patch.label || editingItem.label})`
            );
            onEditingIdChange?.(null);
            onShowToast(`${editingItem.code} yadda saxlanıldı`);
          }}
          onTestLiveAction={(draftAction, draftMetric) => {
            const tempEl: CustomBlueprintElement = {
              ...editingItem,
              liveAction: draftAction,
              liveMetricKey: draftMetric,
            };
            executeBlueprintLiveAction({
              element: tempEl,
              onExecuteUniversalAction,
              onOpenCustomModal: (payload) => setLiveModalPayload(payload),
              onShowToast,
            });
          }}
          onToggleLock={handleToggleLockEditing}
          onDuplicate={handleDuplicateEditing}
          onSaveAsTemplate={handleSaveAsTemplateEditing}
          onCopyPlan={handleCopySinglePlan}
          onDelete={handleDeleteEditing}
        />
      )}
    </>
  );
}

interface BlueprintSpecEditorModalProps {
  editingItem: CustomBlueprintElement;
  onClose: () => void;
  onSave: (patch: {
    label: string;
    bodyText: string;
    functionalSpec: string;
    buttonVariant: BlueprintButtonVariant;
    tone: BlueprintColorTone;
    icon: BlueprintIconName;
    width: number;
    height: number;
    liveAction: BlueprintLiveAction;
    liveMetricKey?: BlueprintLiveMetricKey;
    visibilityScope: BlueprintVisibilityScope;
    allowedRoles?: string[];
    anchorMode: BlueprintAnchorMode;
    hideOnMobile: boolean;
  }) => void;
  onTestLiveAction: (action: BlueprintLiveAction, metric?: BlueprintLiveMetricKey) => void;
  onToggleLock: () => void;
  onDuplicate: () => void;
  onSaveAsTemplate: () => void;
  onCopyPlan: () => void;
  onDelete: () => void;
}

function BlueprintSpecEditorModal({
  editingItem,
  onClose,
  onSave,
  onTestLiveAction,
  onToggleLock,
  onDuplicate,
  onSaveAsTemplate,
  onCopyPlan,
  onDelete,
}: BlueprintSpecEditorModalProps) {
  const [draftLabel, setDraftLabel] = useState(editingItem.label);
  const [draftBody, setDraftBody] = useState(editingItem.bodyText);
  const [draftSpec, setDraftSpec] = useState(editingItem.functionalSpec);
  const [draftVariant, setDraftVariant] = useState<BlueprintButtonVariant>(
    editingItem.buttonVariant
  );
  const [draftTone, setDraftTone] = useState<BlueprintColorTone>(editingItem.tone);
  const [draftIcon, setDraftIcon] = useState<BlueprintIconName>(editingItem.icon);
  const [iconQuery, setIconQuery] = useState('');
  const [draftWidth, setDraftWidth] = useState(editingItem.width);
  const [draftHeight, setDraftHeight] = useState(editingItem.height);

  // Super Feature States
  const [actionKind, setActionKind] = useState<BlueprintLiveActionKind>(
    editingItem.liveAction?.kind || 'none'
  );
  const [actionTarget, setActionTarget] = useState(editingItem.liveAction?.target || 'overview');
  const [modalTitle, setModalTitle] = useState(editingItem.liveAction?.modalTitle || '');
  const [modalBody, setModalBody] = useState(editingItem.liveAction?.modalBody || '');
  const [exchangeSubject, setExchangeSubject] = useState(
    editingItem.liveAction?.exchangeSubject || ''
  );
  const [draftMetric, setDraftMetric] = useState<BlueprintLiveMetricKey>(
    editingItem.liveMetricKey || 'online_users'
  );
  const [visibilityScope, setVisibilityScope] = useState<BlueprintVisibilityScope>(
    editingItem.visibilityScope || 'all'
  );
  const [allowedRoles, setAllowedRoles] = useState<string[]>(editingItem.allowedRoles || []);
  const [anchorMode, setAnchorMode] = useState<BlueprintAnchorMode>(
    editingItem.anchorMode || 'top_left'
  );
  const [hideOnMobile, setHideOnMobile] = useState(Boolean(editingItem.hideOnMobile));

  const widgetMeta = BLUEPRINT_WIDGET_KINDS.find((w) => w.id === editingItem.kind);
  const filteredIcons = BLUEPRINT_ICON_LIST.filter((ic) => {
    if (!iconQuery.trim()) return true;
    const q = iconQuery.toLocaleLowerCase('az');
    return (
      ic.label.toLocaleLowerCase('az').includes(q) ||
      ic.keywords.toLocaleLowerCase('az').includes(q) ||
      ic.id.includes(q)
    );
  });

  const buildDraftAction = (): BlueprintLiveAction => ({
    kind: actionKind,
    target: actionTarget,
    modalTitle: modalTitle.trim() || undefined,
    modalBody: modalBody.trim() || undefined,
    exchangeRole: actionKind === 'send_staff_exchange' ? actionTarget : undefined,
    exchangeSubject: exchangeSubject.trim() || undefined,
  });

  const needsMetricSelector =
    editingItem.kind === 'kpi_card' ||
    editingItem.kind === 'mini_gauge' ||
    editingItem.kind === 'mini_table' ||
    actionKind === 'export_report';

  return (
    <div
      data-wl-design-chrome="true"
      data-testid="blueprint-spec-editor-modal"
      className="fixed inset-0 z-[98] bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0B1220] border-2 border-[#D4AF37] p-4 space-y-3 text-slate-100 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded bg-[#2A220B] border border-[#D4AF37] text-amber-200 font-mono text-[10px] font-black">
                {editingItem.code}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${BLUEPRINT_STATUS_META[editingItem.status].badgeClass}`}
              >
                {BLUEPRINT_STATUS_META[editingItem.status].label}
              </span>
              <span className="text-[10px] text-slate-400 truncate">
                {editingItem.contextLabel}
              </span>
            </div>
            <h3 className="text-sm font-black text-white mt-1">
              {widgetMeta
                ? `${widgetMeta.label} — Canlı Vidjet & Funksiya Redaktoru`
                : editingItem.kind === 'section'
                  ? 'Bölmə Yazısı & Funksiya Təlimatı'
                  : 'Düymə Adı, Canlı Funksiya & Təlimat'}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Bağla"
            onClick={onClose}
            className="!min-w-0 w-7 h-7 rounded-lg bg-[#162033] border border-slate-600 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-300">Görünən Başlıq / Ad</span>
            <input
              type="text"
              data-testid="blueprint-editor-label-input"
              value={draftLabel}
              onChange={(e) => setDraftLabel(e.target.value)}
              className="w-full h-9 px-3 rounded-xl bg-[#081121] border border-[#334155] text-xs text-white focus:border-[#D4AF37] outline-none"
            />
          </label>

          {editingItem.kind !== 'button' && (
            <label className="block space-y-1">
              <span className="text-[10px] font-bold text-slate-300">
                Bölmənin İçində Görünən Yazı / Alt-Mətn
              </span>
              <textarea
                rows={2}
                data-testid="blueprint-editor-body-input"
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                placeholder="Bölmənin içərisində göstəriləcək qısa məlumat və ya məzmun..."
                className="w-full p-2.5 rounded-xl bg-[#081121] border border-[#334155] text-xs text-white focus:border-[#D4AF37] outline-none resize-y"
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-amber-300">
              Funksiya Təlimatı (Gələcəkdə hansı işi görməlidir?)
            </span>
            <textarea
              rows={2}
              data-testid="blueprint-editor-spec-input"
              value={draftSpec}
              onChange={(e) => setDraftSpec(e.target.value)}
              placeholder="Məsələn: Bu düyməyə basdıqda son 24 saatın ödənilməmiş qaimələrini süzüb CSV kimi yükləsin..."
              className="w-full p-2.5 rounded-xl bg-[#081121] border border-[#D4AF37]/60 text-xs text-white focus:border-[#D4AF37] outline-none resize-y"
            />
          </label>

          {/* 1. NO-CODE LIVE ACTION WIRING ENGINE */}
          <div className="rounded-xl bg-[#0E1729] border border-emerald-500/50 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-black text-emerald-300 inline-flex items-center gap-1.5">
                <PultHelpBadge helpKey="bp_live_action" />
                <span>⚡ Canlı Funksiya Bağla (Kodsuz İşlək Əməliyyat)</span>
              </span>
              {actionKind !== 'none' && (
                <button
                  type="button"
                  data-testid="blueprint-test-live-action-btn"
                  onClick={() => onTestLiveAction(buildDraftAction(), draftMetric)}
                  className="!min-w-0 h-6 px-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 border border-emerald-300 text-white text-[9px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-2.5 h-2.5" />
                  Canlı Test Et
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                data-testid="blueprint-live-action-kind-select"
                value={actionKind}
                onChange={(e) => {
                  const nextK = e.target.value as BlueprintLiveActionKind;
                  setActionKind(nextK);
                  if (nextK === 'open_admin_tab') setActionTarget('overview');
                  if (nextK === 'open_staff_panel') setActionTarget('security_cyber');
                  if (nextK === 'open_user_tab') setActionTarget('home');
                  if (nextK === 'send_staff_exchange') setActionTarget('operator_dispatch_tech');
                  if (nextK === 'export_report') setActionTarget('csv');
                  if (nextK === 'open_external_url') setActionTarget('https://');
                }}
                className="h-8 px-2 rounded-lg bg-[#081121] border border-slate-600 text-[11px] text-white"
              >
                <option value="none">Yalnız Təlimat (Gözləmədə)</option>
                <option value="open_admin_tab">Admin Bölməsinə Keçid Et</option>
                <option value="open_staff_panel">Vəzifə Panelinə Keçid Et (9 Rol)</option>
                <option value="open_user_tab">İstifadəçi Ekranına Keçid Et</option>
                <option value="open_custom_modal">Xüsusi Məlumat Pəncərəsi (Modal) Aç</option>
                <option value="send_staff_exchange">İdarə Heyətinə EX- Tapşırıq Göndər</option>
                <option value="export_report">Canlı Hesabat İxrac Et (CSV / JSON / Çap)</option>
                <option value="open_external_url">Xarici Link / Telefon / WhatsApp Aç</option>
                <option value="trigger_selector">Mövcud Düyməni Tətiklə (TestID)</option>
              </select>

              {actionKind === 'open_admin_tab' && (
                <select
                  data-testid="blueprint-live-action-target-select"
                  value={actionTarget}
                  onChange={(e) => setActionTarget(e.target.value)}
                  className="h-8 px-2 rounded-lg bg-[#081121] border border-emerald-500/60 text-[11px] text-white"
                >
                  {PULT_ADMIN_TAB_TARGETS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              )}

              {actionKind === 'open_staff_panel' && (
                <select
                  data-testid="blueprint-live-action-target-select"
                  value={actionTarget}
                  onChange={(e) => setActionTarget(e.target.value)}
                  className="h-8 px-2 rounded-lg bg-[#081121] border border-emerald-500/60 text-[11px] text-white"
                >
                  {PULT_STAFF_PANEL_TARGETS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              )}

              {actionKind === 'open_user_tab' && (
                <select
                  value={actionTarget}
                  onChange={(e) => setActionTarget(e.target.value)}
                  className="h-8 px-2 rounded-lg bg-[#081121] border border-emerald-500/60 text-[11px] text-white"
                >
                  <option value="home">Əsas Səhifə</option>
                  <option value="map">Xəritə</option>
                  <option value="notifications">Bildirişlər</option>
                  <option value="messages">Mesajlar</option>
                  <option value="menu">Menyu</option>
                  <option value="profile">Profil</option>
                </select>
              )}

              {actionKind === 'send_staff_exchange' && (
                <select
                  value={actionTarget}
                  onChange={(e) => setActionTarget(e.target.value)}
                  className="h-8 px-2 rounded-lg bg-[#081121] border border-emerald-500/60 text-[11px] text-white"
                >
                  {PULT_STAFF_PANEL_TARGETS.map((t) => (
                    <option key={t.value} value={t.value}>
                      Hədəf: {t.label}
                    </option>
                  ))}
                </select>
              )}

              {actionKind === 'export_report' && (
                <select
                  value={actionTarget}
                  onChange={(e) => setActionTarget(e.target.value)}
                  className="h-8 px-2 rounded-lg bg-[#081121] border border-emerald-500/60 text-[11px] text-white"
                >
                  <option value="csv">CSV (Excel Cədvəli)</option>
                  <option value="json">JSON (Tam Paket)</option>
                  <option value="print">Rəsmi Çap / PDF</option>
                </select>
              )}

              {(actionKind === 'open_external_url' || actionKind === 'trigger_selector') && (
                <input
                  type="text"
                  value={actionTarget}
                  onChange={(e) => setActionTarget(e.target.value)}
                  placeholder={
                    actionKind === 'open_external_url'
                      ? 'https://... və ya tel:+994...'
                      : 'Məs: admin-top-sync-btn'
                  }
                  className="h-8 px-2.5 rounded-lg bg-[#081121] border border-emerald-500/60 text-[11px] text-white"
                />
              )}
            </div>

            {actionKind === 'open_custom_modal' && (
              <div className="grid grid-cols-1 gap-1.5">
                <input
                  type="text"
                  value={modalTitle}
                  onChange={(e) => setModalTitle(e.target.value)}
                  placeholder="Açılacaq pəncərənin başlığı..."
                  className="h-8 px-2.5 rounded-lg bg-[#081121] border border-slate-600 text-[11px] text-white"
                />
                <textarea
                  rows={2}
                  value={modalBody}
                  onChange={(e) => setModalBody(e.target.value)}
                  placeholder="Açılacaq pəncərənin içində göstəriləcək ətraflı məlumat..."
                  className="p-2 rounded-lg bg-[#081121] border border-slate-600 text-[11px] text-white"
                />
              </div>
            )}

            {actionKind === 'send_staff_exchange' && (
              <input
                type="text"
                value={exchangeSubject}
                onChange={(e) => setExchangeSubject(e.target.value)}
                placeholder="Göndəriləcək EX- tapşırığın mövzusu..."
                className="w-full h-8 px-2.5 rounded-lg bg-[#081121] border border-slate-600 text-[11px] text-white"
              />
            )}
          </div>

          {/* 2. LIVE WIDGET DATA SOURCE */}
          {needsMetricSelector && (
            <div className="rounded-xl bg-[#0E1729] border border-sky-500/45 p-2.5 space-y-1.5">
              <span className="text-[10px] font-black text-sky-300 inline-flex items-center gap-1.5">
                <PultHelpBadge helpKey="bp_widget_datasource" />
                <span>Canlı Məlumat Mənbəyi (Baza Sinxronu)</span>
              </span>
              <select
                data-testid="blueprint-live-metric-select"
                value={draftMetric}
                onChange={(e) => setDraftMetric(e.target.value as BlueprintLiveMetricKey)}
                className="w-full h-8 px-2 rounded-lg bg-[#081121] border border-sky-500/50 text-[11px] text-white"
              >
                {BLUEPRINT_LIVE_METRIC_META.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} ({m.unit})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 3. VISIBILITY GATE & RESPONSIVE ANCHOR */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="rounded-xl bg-[#0E1729] border border-slate-700 p-2 space-y-1.5">
              <span className="text-[10px] font-black text-amber-200 inline-flex items-center gap-1.5">
                <PultHelpBadge helpKey="bp_visibility_roles" />
                <span>Kimlər Görə Bilər?</span>
              </span>
              <select
                data-testid="blueprint-visibility-select"
                value={visibilityScope}
                onChange={(e) => setVisibilityScope(e.target.value as BlueprintVisibilityScope)}
                className="w-full h-8 px-2 rounded-lg bg-[#081121] border border-slate-600 text-[10.5px] text-white"
              >
                <option value="all">Bütün İstifadəçilər &amp; Heyət</option>
                <option value="draft_me">Yalnız Mən (Qaralama / Test)</option>
                <option value="admin_only">Yalnız Super Admin &amp; Admin</option>
                <option value="selected_roles">Seçilmiş Vəzifələr</option>
              </select>
              {visibilityScope === 'selected_roles' && (
                <div className="flex flex-wrap gap-1 pt-0.5 max-h-20 overflow-y-auto">
                  {PULT_STAFF_PANEL_TARGETS.map((r) => {
                    const active = allowedRoles.includes(r.value);
                    return (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() =>
                          setAllowedRoles((prev) =>
                            active ? prev.filter((x) => x !== r.value) : [...prev, r.value]
                          )
                        }
                        className={`!min-w-0 px-1.5 py-0.5 rounded border text-[8.5px] font-bold cursor-pointer ${
                          active
                            ? 'bg-[#0B4F3F] border-[#10B981] text-white'
                            : 'bg-[#081121] border-slate-700 text-slate-400'
                        }`}
                      >
                        {r.label.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-xl bg-[#0E1729] border border-slate-700 p-2 space-y-1.5">
              <span className="text-[10px] font-black text-sky-200 inline-flex items-center gap-1.5">
                <PultHelpBadge helpKey="bp_anchor_responsive" />
                <span>Ekran Lövbəri &amp; Mobil</span>
              </span>
              <select
                data-testid="blueprint-anchor-select"
                value={anchorMode}
                onChange={(e) => setAnchorMode(e.target.value as BlueprintAnchorMode)}
                className="w-full h-8 px-2 rounded-lg bg-[#081121] border border-slate-600 text-[10.5px] text-white"
              >
                <option value="top_left">Sərbəst / Sol-Üst (Standart)</option>
                <option value="top_right">Sağ-Üst Küncə Yapışdır</option>
                <option value="bottom_right">Sağ-Alt Küncə Yapışdır</option>
                <option value="bottom_left">Sol-Alt Küncə Yapışdır</option>
                <option value="center">Ekran Mərkəzində Saxla</option>
                <option value="stretch_x">Tam Eninə Uzat (100%)</option>
              </select>
              <label className="inline-flex items-center gap-1.5 text-[9.5px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hideOnMobile}
                  onChange={(e) => setHideOnMobile(e.target.checked)}
                  className="accent-amber-400"
                />
                <span>Kiçik mobil ekranda gizlət</span>
              </label>
            </div>
          </div>

          {editingItem.kind === 'button' && (
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-300">Düymə Növü</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {BLUEPRINT_BUTTON_VARIANTS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setDraftVariant(v.id)}
                    className={`!min-w-0 p-1.5 rounded-lg border text-left text-[10px] cursor-pointer ${
                      draftVariant === v.id
                        ? 'bg-[#0B4F3F] border-[#D4AF37] text-white font-black'
                        : 'bg-[#081121] border-[#334155] text-slate-300 font-semibold'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-300">Rəng Üslubu</span>
              <div className="flex flex-wrap gap-1.5">
                {BLUEPRINT_COLOR_TONES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    onClick={() => setDraftTone(t.id)}
                    className={`!min-w-0 w-7 h-7 rounded-lg border-2 cursor-pointer flex items-center justify-center ${
                      draftTone === t.id ? 'border-white scale-105' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: t.swatchHex }}
                  />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <label className="block space-y-1">
                <span className="text-[10px] font-bold text-slate-300">En (px)</span>
                <input
                  type="number"
                  step={8}
                  value={draftWidth}
                  onChange={(e) => setDraftWidth(Number(e.target.value) || 48)}
                  className="w-full h-7 px-2 rounded-lg bg-[#081121] border border-[#334155] text-xs font-mono text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[10px] font-bold text-slate-300">Hünd. (px)</span>
                <input
                  type="number"
                  step={8}
                  value={draftHeight}
                  onChange={(e) => setDraftHeight(Number(e.target.value) || 32)}
                  className="w-full h-7 px-2 rounded-lg bg-[#081121] border border-[#334155] text-xs font-mono text-white"
                />
              </label>
            </div>
          </div>

          {/* 4. EXPANDED SEARCHABLE 40+ ICON CATALOG */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-300 inline-flex items-center gap-1.5">
                <PultHelpBadge helpKey="bp_icon_catalog" />
                <span>İkon Kataloqu ({BLUEPRINT_ICON_LIST.length} ikon)</span>
              </span>
              <input
                type="text"
                data-testid="blueprint-icon-search-input"
                value={iconQuery}
                onChange={(e) => setIconQuery(e.target.value)}
                placeholder="İkon axtar (məs: qalxan, pul, ai)..."
                className="w-48 h-6 px-2 rounded-lg bg-[#081121] border border-slate-600 text-[10px] text-white"
              />
            </div>
            <div className="grid grid-cols-8 gap-1 max-h-28 overflow-y-auto p-1 rounded-xl bg-[#081121] border border-slate-800">
              {filteredIcons.map((ic) => (
                <button
                  key={ic.id}
                  type="button"
                  title={ic.label}
                  onClick={() => setDraftIcon(ic.id)}
                  className={`!min-w-0 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                    draftIcon === ic.id
                      ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                      : 'bg-[#0E1729] border-[#334155] text-slate-300'
                  }`}
                >
                  <BlueprintIcon name={ic.id} className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-700 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="blueprint-editor-lock-btn"
              onClick={onToggleLock}
              className="!min-w-0 h-8 px-2 rounded-lg bg-[#162033] border border-[#D4AF37]/60 text-amber-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              {editingItem.locked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              {editingItem.locked ? 'Kilidi Aç' : 'Kilidlə'}
            </button>
            <button
              type="button"
              data-testid="blueprint-editor-duplicate-btn"
              onClick={onDuplicate}
              className="!min-w-0 h-8 px-2 rounded-lg bg-[#10233D] border border-sky-400/70 text-sky-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              Dublikat
            </button>
            <button
              type="button"
              data-testid="blueprint-editor-save-template-btn"
              onClick={onSaveAsTemplate}
              className="!min-w-0 h-8 px-2 rounded-lg bg-[#24143A] border border-purple-400/70 text-purple-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <BookmarkPlus className="w-3 h-3" />
              Şablon Saxla
            </button>
            <button
              type="button"
              onClick={onCopyPlan}
              className="!min-w-0 h-8 px-2 rounded-lg bg-[#162033] border border-slate-500 text-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ClipboardCopy className="w-3 h-3" />
              Planı Kopyala
            </button>
            <button
              type="button"
              data-testid="blueprint-editor-delete-btn"
              onClick={onDelete}
              className="!min-w-0 h-8 px-2 rounded-lg bg-[#2A121B] border border-rose-500 text-rose-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              Sil
            </button>
          </div>
          <button
            type="button"
            data-testid="blueprint-editor-save-btn"
            onClick={() =>
              onSave({
                label: draftLabel,
                bodyText: draftBody,
                functionalSpec: draftSpec,
                buttonVariant: draftVariant,
                tone: draftTone,
                icon: draftIcon,
                width: draftWidth,
                height: draftHeight,
                liveAction: buildDraftAction(),
                liveMetricKey: draftMetric,
                visibilityScope,
                allowedRoles,
                anchorMode,
                hideOnMobile,
              })
            }
            className="!min-w-0 h-8 px-4 rounded-lg bg-[#0B4F3F] border border-[#D4AF37] text-white text-xs font-black cursor-pointer"
          >
            Yadda Saxla
          </button>
        </div>
      </div>
    </div>
  );
}
