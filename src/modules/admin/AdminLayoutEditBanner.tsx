import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FolderPlus,
  Globe,
  Layers,
  Lock,
  Maximize2,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  Unlock,
  X,
} from 'lucide-react';
import {
  getLayoutItemLabel,
  loadLayoutPresets,
  type AdminCustomLayoutConfig,
  type AdminLayoutPreset,
  type LayoutSurfaceId,
} from './adminLayoutStore.ts';
import type { DragHoverTarget } from './useLongPressDrag.ts';

export interface SelectedEditItem {
  itemId: string;
  surface: LayoutSurfaceId;
  label: string;
}

interface AdminLayoutEditBannerProps {
  accountUid: string;
  isSuperAdmin: boolean;
  draftLayout: AdminCustomLayoutConfig;
  activeScreen: 'overview' | 'menu' | 'other';
  canUndo: boolean;
  isDragging: boolean;
  hoverTarget: DragHoverTarget | null;
  selectedItem: SelectedEditItem | null;
  onSelectSurfaceScreen: (screen: 'overview' | 'menu') => void;
  onToggleLock: () => void;
  onUndo: () => void;
  onResetDefault: () => void;
  onCancel: () => void;
  onConfirm: () => void;
  onApplyPreset: (preset: AdminLayoutPreset) => void;
  onSavePreset: (name: string) => void;
  onDeletePreset: (presetId: string) => void;
  onRestoreHidden: (itemId: string) => void;
  onPublishGlobal: () => void;
  onStepSelected: (direction: -1 | 1) => void;
  onCycleSelectedSize: () => void;
  onHideSelected: () => void;
  onCrossMoveSelected: () => void;
  onMergeSelectedWith: (targetId: string) => void;
  onClearSelection: () => void;
}

export function AdminLayoutEditBanner({
  accountUid,
  isSuperAdmin,
  draftLayout,
  activeScreen,
  canUndo,
  isDragging,
  hoverTarget,
  selectedItem,
  onSelectSurfaceScreen,
  onToggleLock,
  onUndo,
  onResetDefault,
  onCancel,
  onConfirm,
  onApplyPreset,
  onSavePreset,
  onDeletePreset,
  onRestoreHidden,
  onPublishGlobal,
  onStepSelected,
  onCycleSelectedSize,
  onHideSelected,
  onCrossMoveSelected,
  onMergeSelectedWith,
  onClearSelection,
}: AdminLayoutEditBannerProps) {
  const [drawer, setDrawer] = useState<'none' | 'presets' | 'hidden' | 'folder_pick'>('none');
  const [presetNameDraft, setPresetNameDraft] = useState('');
  const [presets, setPresets] = useState<AdminLayoutPreset[]>(() =>
    loadLayoutPresets(accountUid)
  );

  const selectedFolderCandidates: Array<{ id: string; label: string }> = (() => {
    if (
      !selectedItem ||
      (selectedItem.surface !== 'menu_grid' && selectedItem.surface !== 'overview_cards')
    ) {
      return [];
    }
    const isFolder = draftLayout.folders.some((f) => f.id === selectedItem.itemId);
    if (isFolder) return [];
    const list =
      selectedItem.surface === 'menu_grid'
        ? draftLayout.menuGridOrder
        : draftLayout.overviewCardOrder;
    return list
      .filter((id) => id !== selectedItem.itemId && !draftLayout.hiddenItemIds.includes(id))
      .map((id) => ({
        id,
        label: getLayoutItemLabel(id, draftLayout.folders),
      }));
  })();

  const selectedSize = selectedItem ? draftLayout.itemSizes[selectedItem.itemId] || 'md' : 'md';
  const selectedSizeLabel =
    selectedSize === 'lg' ? 'Geniş' : selectedSize === 'sm' ? 'Kiçik' : 'Orta';
  const canCrossMoveSelected =
    selectedItem &&
    (selectedItem.surface === 'menu_grid' || selectedItem.surface === 'overview_cards') &&
    !draftLayout.folders.some((f) => f.id === selectedItem.itemId);

  return (
    <div
      data-testid="admin-layout-edit-toolbar"
      className="bg-[#0B1220] border-b-2 border-[#FACC15] px-2 py-2 space-y-1.5"
    >
      {/* Row 1: Mode Title, Lock, Undo, Cancel, Confirm */}
      <div className="flex items-center justify-between gap-1 flex-wrap">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="px-2 py-0.5 rounded-lg bg-[#2A220B] border border-[#FACC15] text-yellow-300 text-[9px] font-black uppercase tracking-wide shrink-0">
            Düzülüş Redaktəsi
          </span>
          <button
            type="button"
            data-testid="admin-layout-lock-btn"
            onClick={onToggleLock}
            className={`!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg border text-[9px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
              draftLayout.locked
                ? 'bg-[#2A121B] border-[#EF4444] text-rose-200'
                : 'bg-[#10233D] border-[#38BDF8] text-sky-200'
            }`}
          >
            {draftLayout.locked ? (
              <>
                <Lock className="w-2.5 h-2.5" />
                <span>Kilidli</span>
              </>
            ) : (
              <>
                <Unlock className="w-2.5 h-2.5" />
                <span>Açıq</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-testid="admin-layout-undo-btn"
            disabled={!canUndo}
            onClick={onUndo}
            className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#162033] border border-[#475569] text-slate-200 text-[9.5px] font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3 h-3" />
            <span>Geri Al</span>
          </button>
          <button
            type="button"
            data-testid="admin-layout-cancel-btn"
            onClick={onCancel}
            className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[9.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>Ləğv et</span>
          </button>
          <button
            type="button"
            data-testid="admin-layout-confirm-btn"
            onClick={onConfirm}
            className="!min-w-0 !min-h-7 px-2.5 py-0.5 rounded-lg bg-[#0E2A2F] border-2 border-[#10B981] text-emerald-200 text-[9.5px] font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3 h-3" />
            <span>Təsdiqlə</span>
          </button>
        </div>
      </div>

      {/* Row 2: Screen Jump + Tools (Presets, Hidden Drawer, Reset, Team Sync) */}
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          data-testid="admin-layout-surface-overview"
          onClick={() => onSelectSurfaceScreen('overview')}
          className={`!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg border text-[9px] font-extrabold cursor-pointer ${
            activeScreen === 'overview'
              ? 'bg-[#2A220B] border-[#FACC15] text-yellow-200'
              : 'bg-[#162033] border-[#334155] text-slate-300'
          }`}
        >
          Əsas Ekran
        </button>
        <button
          type="button"
          data-testid="admin-layout-surface-menu"
          onClick={() => onSelectSurfaceScreen('menu')}
          className={`!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg border text-[9px] font-extrabold cursor-pointer ${
            activeScreen === 'menu'
              ? 'bg-[#2A220B] border-[#FACC15] text-yellow-200'
              : 'bg-[#162033] border-[#334155] text-slate-300'
          }`}
        >
          Menyu Gridi
        </button>

        <span className="text-slate-600 text-[9px]">|</span>

        <button
          type="button"
          data-testid="admin-layout-presets-btn"
          onClick={() => {
            setPresets(loadLayoutPresets(accountUid));
            setDrawer((d) => (d === 'presets' ? 'none' : 'presets'));
          }}
          className={`!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg border text-[9px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
            drawer === 'presets'
              ? 'bg-[#24143A] border-[#A855F7] text-purple-200'
              : 'bg-[#111B2E] border-[#A855F7] text-purple-300'
          }`}
        >
          <Layers className="w-2.5 h-2.5" />
          <span>Şablonlar</span>
        </button>

        <button
          type="button"
          data-testid="admin-layout-hidden-btn"
          onClick={() => setDrawer((d) => (d === 'hidden' ? 'none' : 'hidden'))}
          className={`!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg border text-[9px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
            drawer === 'hidden'
              ? 'bg-[#10233D] border-[#38BDF8] text-sky-200'
              : 'bg-[#111B2E] border-[#38BDF8] text-sky-300'
          }`}
        >
          <Eye className="w-2.5 h-2.5" />
          <span>Gizli ({draftLayout.hiddenItemIds.length})</span>
        </button>

        <button
          type="button"
          data-testid="admin-layout-reset-btn"
          onClick={onResetDefault}
          className="!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg bg-[#162033] border border-[#F97316] text-orange-300 text-[9px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-2.5 h-2.5" />
          <span>Sıfırla</span>
        </button>

        {isSuperAdmin && (
          <button
            type="button"
            data-testid="admin-layout-sync-team-btn"
            onClick={onPublishGlobal}
            className="!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-300 text-[9px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            <Globe className="w-2.5 h-2.5" />
            <span>Komandaya Yay</span>
          </button>
        )}
      </div>

      {/* Live Cross-Panel Drag Dock when dragging */}
      {isDragging && !draftLayout.locked && (
        <div
          data-testid="admin-layout-drag-dock"
          className="grid grid-cols-3 gap-1.5 pt-1"
        >
          <div
            data-layout-dock="overview"
            className={`p-1.5 rounded-xl border-2 border-dashed text-center text-[9px] font-extrabold transition-colors ${
              hoverTarget?.mode === 'dock_overview'
                ? 'border-[#10B981] bg-[#0E2A2F] text-emerald-200'
                : 'border-[#334155] bg-[#111B2E] text-slate-300'
            }`}
          >
            ↪ Əsas-a Daşı
          </div>
          <div
            data-layout-dock="menu"
            className={`p-1.5 rounded-xl border-2 border-dashed text-center text-[9px] font-extrabold transition-colors ${
              hoverTarget?.mode === 'dock_menu'
                ? 'border-[#38BDF8] bg-[#10233D] text-sky-200'
                : 'border-[#334155] bg-[#111B2E] text-slate-300'
            }`}
          >
            ↪ Menyu-ya Daşı
          </div>
          <div
            data-layout-dock="hide"
            className={`p-1.5 rounded-xl border-2 border-dashed text-center text-[9px] font-extrabold transition-colors ${
              hoverTarget?.mode === 'dock_hide'
                ? 'border-[#EF4444] bg-[#2A121B] text-rose-200'
                : 'border-[#334155] bg-[#111B2E] text-slate-300'
            }`}
          >
            👁 Gizli Bölməyə At
          </div>
        </div>
      )}

      {/* Selected Item Controls */}
      {selectedItem && !isDragging && (
        <div
          data-testid="admin-layout-selected-controls"
          className="rounded-xl bg-[#111B2E] border border-[#FACC15] p-2 space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-black text-yellow-300 truncate">
              Seçili: <span className="text-white">{selectedItem.label}</span>
            </p>
            <button
              type="button"
              onClick={onClearSelection}
              className="!min-w-0 !min-h-5 px-1.5 rounded bg-[#162033] text-slate-300 text-[9px] font-bold cursor-pointer"
            >
              Bağla
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              data-testid="admin-layout-move-prev-btn"
              disabled={draftLayout.locked}
              onClick={() => onStepSelected(-1)}
              className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 text-[9px] font-extrabold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              {selectedItem.surface === 'overview_blocks' ? (
                <ArrowUp className="w-3 h-3" />
              ) : (
                <ArrowLeft className="w-3 h-3" />
              )}
              <span>Önə</span>
            </button>
            <button
              type="button"
              data-testid="admin-layout-move-next-btn"
              disabled={draftLayout.locked}
              onClick={() => onStepSelected(1)}
              className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 text-[9px] font-extrabold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <span>Sonraya</span>
              {selectedItem.surface === 'overview_blocks' ? (
                <ArrowDown className="w-3 h-3" />
              ) : (
                <ArrowRight className="w-3 h-3" />
              )}
            </button>

            {(selectedItem.surface === 'menu_grid' || selectedItem.surface === 'overview_cards') && (
              <button
                type="button"
                data-testid="admin-layout-size-btn"
                disabled={draftLayout.locked}
                onClick={onCycleSelectedSize}
                className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#24143A] border border-[#A855F7] text-purple-200 text-[9px] font-extrabold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Ölçü: {selectedSizeLabel}</span>
              </button>
            )}

            {selectedFolderCandidates.length > 0 && (
              <button
                type="button"
                data-testid="admin-layout-folder-btn"
                disabled={draftLayout.locked}
                onClick={() =>
                  setDrawer((d) => (d === 'folder_pick' ? 'none' : 'folder_pick'))
                }
                className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#2A220B] border border-[#FACC15] text-yellow-200 text-[9px] font-extrabold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <FolderPlus className="w-3 h-3" />
                <span>Qovluğa at</span>
              </button>
            )}

            {canCrossMoveSelected && (
              <button
                type="button"
                data-testid="admin-layout-cross-move-btn"
                disabled={draftLayout.locked}
                onClick={onCrossMoveSelected}
                className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[9px] font-extrabold disabled:opacity-40 cursor-pointer"
              >
                {selectedItem.surface === 'menu_grid'
                  ? 'Əsas-a Daşı →'
                  : 'Menyu-ya Daşı →'}
              </button>
            )}

            {selectedItem.itemId !== 'overview' && (
              <button
                type="button"
                data-testid="admin-layout-hide-btn"
                disabled={draftLayout.locked}
                onClick={onHideSelected}
                className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[9px] font-extrabold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <EyeOff className="w-3 h-3" />
                <span>Gizlət</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Drawer: Merge into Folder target picker */}
      {drawer === 'folder_pick' && selectedItem && selectedFolderCandidates.length > 0 && (
        <div
          data-testid="admin-layout-folder-picker"
          className="rounded-xl bg-[#0E1729] border border-[#FACC15] p-2 space-y-1.5"
        >
          <p className="text-[9.5px] font-black text-yellow-300">
            &ldquo;{selectedItem.label}&rdquo; hansı elementin üzərinə qovluq kimi atılsın?
          </p>
          <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto">
            {selectedFolderCandidates.map((cand) => (
              <button
                key={cand.id}
                type="button"
                data-testid={`admin-layout-merge-target-${cand.id}`}
                onClick={() => {
                  onMergeSelectedWith(cand.id);
                  setDrawer('none');
                }}
                className="!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg bg-[#162033] border border-[#FACC15]/70 text-slate-100 text-[9px] font-bold cursor-pointer"
              >
                {cand.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Drawer: Presets (Şablonlar) */}
      {drawer === 'presets' && (
        <div
          data-testid="admin-layout-presets-drawer"
          className="rounded-xl bg-[#0E1729] border border-[#A855F7] p-2 space-y-2"
        >
          <div className="flex gap-1.5">
            <input
              type="text"
              data-testid="admin-layout-preset-name-input"
              value={presetNameDraft}
              onChange={(e) => setPresetNameDraft(e.target.value)}
              placeholder="Yeni şablon adı (məs: Gecə Növbəsi)..."
              className="flex-1 min-w-0 h-7 px-2 rounded-lg border border-[#334155] bg-[#081121] text-slate-100 text-[10px]"
            />
            <button
              type="button"
              data-testid="admin-layout-save-preset-btn"
              onClick={() => {
                onSavePreset(presetNameDraft);
                setPresetNameDraft('');
                setPresets(loadLayoutPresets(accountUid));
              }}
              className="!min-w-0 !min-h-7 px-2.5 rounded-lg bg-[#24143A] border border-[#A855F7] text-purple-200 text-[9.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Save className="w-3 h-3" />
              <span>Saxla</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
            {presets.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-[#111B2E] border border-[#334155]"
              >
                <button
                  type="button"
                  data-testid={`admin-layout-apply-${p.id}`}
                  onClick={() => {
                    onApplyPreset(p);
                    setDrawer('none');
                  }}
                  className="!min-w-0 !min-h-6 flex-1 text-left text-[9.5px] font-bold text-slate-100 truncate cursor-pointer"
                >
                  {p.name}
                </button>
                {!p.builtIn && (
                  <button
                    type="button"
                    aria-label="Şablonu sil"
                    onClick={() => {
                      onDeletePreset(p.id);
                      setPresets(loadLayoutPresets(accountUid));
                    }}
                    className="!min-w-0 !min-h-6 px-1 text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Drawer: Hidden Items (Gizli Düymələr Çəkməcəsi) */}
      {drawer === 'hidden' && (
        <div
          data-testid="admin-layout-hidden-drawer"
          className="rounded-xl bg-[#0E1729] border border-[#38BDF8] p-2 space-y-1.5"
        >
          <p className="text-[9.5px] font-black text-sky-300">
            Gizlədilmiş Düymələr &amp; Bölmələr ({draftLayout.hiddenItemIds.length})
          </p>
          {draftLayout.hiddenItemIds.length === 0 ? (
            <p className="text-[9.5px] text-slate-400">
              Hazırda gizlədilmiş element yoxdur. İstənilən düyməni seçib &ldquo;Gizlət&rdquo;
              ilə bura göndərə bilərsiniz.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              {draftLayout.hiddenItemIds.map((hid) => (
                <button
                  key={hid}
                  type="button"
                  data-testid={`admin-layout-restore-${hid}`}
                  onClick={() => onRestoreHidden(hid)}
                  className="!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg bg-[#10233D] border border-[#38BDF8] text-sky-200 text-[9px] font-extrabold cursor-pointer"
                >
                  + {getLayoutItemLabel(hid, draftLayout.folders)} (Geri qaytar)
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <p className="text-[8.5px] text-slate-400 leading-tight">
        İpucu: İkonu basıb saxlayaraq sürüşdürün (altdakılar yer açacaq). Başqa ikonun{' '}
        <strong className="text-yellow-300">mərkəzinə</strong> buraxdıqda qovluq açılır.
      </p>
    </div>
  );
}
