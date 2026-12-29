import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Copy,
  FileText,
  Filter,
  Layers,
  Lock,
  MapPin,
  Phone,
  Search,
  Send,
  Settings,
  Sparkles,
  Table2,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_BUTTON_VARIANTS,
  BLUEPRINT_COLOR_TONES,
  BLUEPRINT_ICON_LIST,
  BLUEPRINT_STATUS_META,
  deleteBlueprintElement,
  duplicateBlueprintElement,
  formatBlueprintPlanMarkdown,
  getBlueprintsForContext,
  snapToBlueprintGrid,
  updateBlueprintElement,
  type BlueprintButtonVariant,
  type BlueprintColorTone,
  type BlueprintIconName,
  type CustomBlueprintElement,
} from './customBlueprintStore.ts';
import { resolveStyleToCssProperties } from './universalLayoutStore.ts';

function BlueprintIcon({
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
    case 'sparkles':
    default:
      return <Sparkles className={className} />;
  }
}

interface CustomBlueprintCanvasProps {
  items: CustomBlueprintElement[];
  activeContextKey: string;
  activeContextLabel: string;
  canEdit: boolean;
  isDesignActive: boolean;
  selectedId?: string | null;
  editingId?: string | null;
  actorUid: string;
  onSelectId?: (id: string | null) => void;
  onEditingIdChange?: (id: string | null) => void;
  onCommitItems?: (next: CustomBlueprintElement[], auditSummary?: string) => void;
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
  selectedId,
  editingId,
  actorUid,
  onSelectId,
  onEditingIdChange,
  onCommitItems,
  onShowToast,
}: CustomBlueprintCanvasProps) {
  const scopedItems = getBlueprintsForContext(items, activeContextKey);
  const [livePreview, setLivePreview] = useState<Record<string, Partial<CustomBlueprintElement>>>({});
  const interactionRef = useRef<InteractionState | null>(null);
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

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
        setLivePreview((prev) => ({
          ...prev,
          [act.id]: {
            x: Math.max(0, snapToBlueprintGrid(act.origX + dx)),
            y: Math.max(0, snapToBlueprintGrid(act.origY + dy)),
          },
        }));
      } else {
        const target = itemsRef.current.find((it) => it.id === act.id);
        const minW = target?.kind === 'section' ? 140 : 48;
        const minH = target?.kind === 'section' ? 88 : 32;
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
    e.stopPropagation();
    onSelectId?.(item.id);
    if (!canEdit || !isDesignActive || item.locked) {
      return;
    }
    interactionRef.current = {
      kind: 'drag',
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: item.x,
      origY: item.y,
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

  const handleCopySinglePlan = async () => {
    const md = formatBlueprintPlanMarkdown(items, activeContextKey, activeContextLabel);
    try {
      await navigator.clipboard.writeText(md);
      onShowToast('Ekran konstruktor planı kopyalandı');
    } catch {
      onShowToast('Plan hazırlandı (kopyalama icazəsi yoxdur)');
    }
  };

  if (scopedItems.length === 0 && !editingItem) return null;

  return (
    <>
      <div
        data-testid="custom-blueprint-canvas"
        data-wl-design-chrome="true"
        className="fixed inset-0 z-[76] pointer-events-none"
      >
        {scopedItems.map((item) => {
          const preview = livePreview[item.id];
          const x = preview?.x ?? item.x;
          const y = preview?.y ?? item.y;
          const width = preview?.width ?? item.width;
          const height = preview?.height ?? item.height;
          const tone =
            BLUEPRINT_COLOR_TONES.find((t) => t.id === item.tone) || BLUEPRINT_COLOR_TONES[0];
          const statusMeta = BLUEPRINT_STATUS_META[item.status];
          const isSelected = selectedId === item.id;
          const showHandles = canEdit && isDesignActive && !item.locked;
          const isToggled = Boolean(toggleStates[item.id]);

          const shapeClass =
            item.kind === 'section'
              ? 'rounded-2xl'
              : item.buttonVariant === 'pill' || item.buttonVariant === 'toggle'
                ? 'rounded-full'
                : item.buttonVariant === 'icon_circle'
                  ? 'rounded-full'
                  : 'rounded-xl';

          return (
            <div
              key={item.id}
              data-testid={`blueprint-item-${item.id}`}
              data-blueprint-code={item.code}
              role="button"
              tabIndex={0}
              onPointerDown={(e) => startDrag(e, item)}
              onClick={(e) => {
                e.stopPropagation();
                if (!canEdit) {
                  if (item.buttonVariant === 'toggle') {
                    setToggleStates((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                  }
                  onShowToast(
                    item.functionalSpec
                      ? `${item.code}: ${item.functionalSpec.slice(0, 80)}`
                      : `${item.code}: Təlimat gözlənilir`
                  );
                  return;
                }
                if (!isDesignActive) {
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
                  if (canEdit) {
                    onSelectId?.(item.id);
                    onEditingIdChange?.(item.id);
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
              }}
              className={`pointer-events-auto absolute select-none transition-shadow ${
                item.customStyle ? '' : `shadow-xl border-2 ${shapeClass} ${tone.bgClass} ${tone.borderClass} ${tone.textClass}`
              } ${
                isSelected && isDesignActive
                  ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-transparent'
                  : ''
              } ${showHandles ? 'cursor-move' : 'cursor-pointer'}`}
            >
              {/* Compact code / status / lock corner badge */}
              <div className="absolute -top-3 left-1.5 flex items-center gap-1 pointer-events-none">
                <span className="px-1 py-0 rounded bg-[#060B15] border border-slate-600 text-[7px] font-mono font-bold text-slate-200 leading-tight whitespace-nowrap">
                  {item.code}
                </span>
                {item.locked && (
                  <span className="px-1 py-0 rounded bg-[#2A220B] border border-[#FACC15] text-yellow-200 text-[7px] inline-flex items-center">
                    <Lock className="w-2 h-2" />
                  </span>
                )}
              </div>

              {item.kind === 'button' ? (
                <div className="w-full h-full px-2 flex items-center justify-center gap-1 overflow-hidden">
                  {(item.buttonVariant === 'icon_circle' || !item.customStyle || width >= 136) && (
                    <BlueprintIcon name={item.icon} className="w-3.5 h-3.5 shrink-0" />
                  )}
                  {item.buttonVariant !== 'icon_circle' && (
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
              ) : (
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

      {/* Yazı & Funksiya Təlimatı Editor Modal */}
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
          onToggleLock={handleToggleLockEditing}
          onDuplicate={handleDuplicateEditing}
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
  }) => void;
  onToggleLock: () => void;
  onDuplicate: () => void;
  onCopyPlan: () => void;
  onDelete: () => void;
}

function BlueprintSpecEditorModal({
  editingItem,
  onClose,
  onSave,
  onToggleLock,
  onDuplicate,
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
  const [draftWidth, setDraftWidth] = useState(editingItem.width);
  const [draftHeight, setDraftHeight] = useState(editingItem.height);

  return (
    <div
      data-wl-design-chrome="true"
      data-testid="blueprint-spec-editor-modal"
      className="fixed inset-0 z-[98] bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0B1220] border-2 border-[#D4AF37] p-4 space-y-3 text-slate-100 shadow-2xl"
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
              {editingItem.kind === 'section'
                ? 'Bölmə Yazısı & Funksiya Təlimatı'
                : 'Düymə Adı & Funksiya Təlimatı'}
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

        <div className="space-y-2">
          <label className="block space-y-1">
            <span className="text-[10px] font-bold text-slate-300">
              Görünən Başlıq / Ad
            </span>
            <input
              type="text"
              data-testid="blueprint-editor-label-input"
              value={draftLabel}
              onChange={(e) => setDraftLabel(e.target.value)}
              className="w-full h-9 px-3 rounded-xl bg-[#081121] border border-[#334155] text-xs text-white focus:border-[#D4AF37] outline-none"
            />
          </label>

          {editingItem.kind === 'section' && (
            <label className="block space-y-1">
              <span className="text-[10px] font-bold text-slate-300">
                Bölmənin İçində Görünən Yazı
              </span>
              <textarea
                rows={3}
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
              rows={3}
              data-testid="blueprint-editor-spec-input"
              value={draftSpec}
              onChange={(e) => setDraftSpec(e.target.value)}
              placeholder="Məsələn: Bu düyməyə basdıqda son 24 saatın ödənilməmiş qaimələrini süzüb CSV kimi yükləsin..."
              className="w-full p-2.5 rounded-xl bg-[#081121] border border-[#D4AF37]/60 text-xs text-white focus:border-[#D4AF37] outline-none resize-y"
            />
          </label>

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

          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-300">İkon Seçimi</span>
            <div className="grid grid-cols-6 gap-1">
              {BLUEPRINT_ICON_LIST.map((ic) => (
                <button
                  key={ic.id}
                  type="button"
                  title={ic.label}
                  onClick={() => setDraftIcon(ic.id)}
                  className={`!min-w-0 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                    draftIcon === ic.id
                      ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                      : 'bg-[#081121] border-[#334155] text-slate-300'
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
