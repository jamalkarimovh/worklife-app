import { useState } from 'react';
import { ArrowUpRight, FolderOpen, Palette, Trash2, X } from 'lucide-react';
import { MATTE_FOLDER_COLORS, type AdminLayoutFolder } from './adminLayoutStore.ts';

export interface ResolvedFolderChild {
  itemId: string;
  label: string;
  badge?: string | number;
  borderHex?: string;
  onTrigger: () => void;
}

interface AdminFolderModalProps {
  folder: AdminLayoutFolder;
  childrenItems: ResolvedFolderChild[];
  isEditMode: boolean;
  locked: boolean;
  onClose: () => void;
  onUpdateMeta: (patch: { name?: string; colorHex?: string }) => void;
  onExtractItem: (itemId: string) => void;
  onDissolveFolder: () => void;
}

export function AdminFolderModal({
  folder,
  childrenItems,
  isEditMode,
  locked,
  onClose,
  onUpdateMeta,
  onExtractItem,
  onDissolveFolder,
}: AdminFolderModalProps) {
  const [nameDraft, setNameDraft] = useState(folder.name);

  return (
    <div
      data-testid="admin-folder-modal"
      role="dialog"
      aria-modal="true"
      aria-label={folder.name}
      className="fixed inset-0 z-[75] bg-slate-950/80 p-4 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-[#0B1220] border-2 p-3.5 space-y-3 text-slate-100"
        style={{ borderColor: folder.colorHex }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#26354F]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-7 h-7 rounded-xl border flex items-center justify-center shrink-0"
              style={{ borderColor: folder.colorHex, backgroundColor: '#111B2E' }}
            >
              <FolderOpen className="w-4 h-4" style={{ color: folder.colorHex }} />
            </span>
            <p className="text-xs font-black text-white truncate">{folder.name}</p>
          </div>
          <button
            type="button"
            data-testid="admin-folder-close-btn"
            onClick={onClose}
            className="!min-w-0 !min-h-7 px-2 py-0.5 rounded-lg bg-[#162033] border border-[#334155] text-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Bağla</span>
          </button>
        </div>

        {/* Edit Folder Name & Matte Border Color */}
        {isEditMode && !locked && (
          <div className="rounded-2xl bg-[#111B2E] border border-[#293A57] p-2.5 space-y-2">
            <div className="flex gap-1.5">
              <input
                type="text"
                data-testid="admin-folder-name-input"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Qovluq adı..."
                className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[#334155] bg-[#081121] text-slate-100 text-xs"
              />
              <button
                type="button"
                data-testid="admin-folder-save-meta-btn"
                onClick={() => onUpdateMeta({ name: nameDraft })}
                className="!min-w-0 !min-h-8 px-2.5 rounded-lg bg-[#0E2A2F] border border-[#10B981] text-emerald-200 text-[10px] font-extrabold cursor-pointer"
              >
                Saxla
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[9.5px] font-bold text-slate-400 inline-flex items-center gap-1">
                <Palette className="w-3 h-3" /> Mat Rəng:
              </span>
              <div className="flex items-center gap-1.5">
                {MATTE_FOLDER_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    data-testid={`admin-folder-color-${hex}`}
                    onClick={() => onUpdateMeta({ colorHex: hex })}
                    aria-label={`Rəng ${hex}`}
                    className={`!min-w-0 !min-h-6 w-6 h-6 rounded-full border-2 cursor-pointer ${
                      folder.colorHex === hex ? 'scale-110 border-white' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Child Items Grid */}
        <div className="grid grid-cols-2 gap-2">
          {childrenItems.map((child) => (
            <div
              key={child.itemId}
              className="rounded-2xl bg-[#111B2E] border-2 p-2.5 flex flex-col justify-between gap-2"
              style={{ borderColor: child.borderHex || folder.colorHex }}
            >
              <button
                type="button"
                data-testid={`admin-folder-child-${child.itemId}`}
                onClick={() => {
                  if (!isEditMode) {
                    onClose();
                    child.onTrigger();
                  }
                }}
                className="!min-w-0 !min-h-9 w-full text-left flex items-center justify-between gap-1.5 cursor-pointer"
              >
                <span className="text-[11px] font-extrabold text-white leading-tight line-clamp-2">
                  {child.label}
                </span>
                {child.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded bg-[#081121] border border-[#334155] font-mono text-[9.5px] font-black text-amber-300 shrink-0">
                    {child.badge}
                  </span>
                )}
              </button>
              {isEditMode && !locked && (
                <button
                  type="button"
                  data-testid={`admin-folder-extract-${child.itemId}`}
                  onClick={() => onExtractItem(child.itemId)}
                  className="!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg bg-[#162033] border border-[#38BDF8] text-sky-200 text-[9px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ArrowUpRight className="w-3 h-3" />
                  <span>Çıxar</span>
                </button>
              )}
            </div>
          ))}
        </div>

        {isEditMode && !locked && (
          <button
            type="button"
            data-testid="admin-folder-dissolve-btn"
            onClick={() => {
              onDissolveFolder();
              onClose();
            }}
            className="w-full !min-h-8 rounded-xl bg-[#2A121B] border border-[#EF4444] text-rose-200 text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Qovluğu Dağıt (İkonları Səthə Çıxar)</span>
          </button>
        )}
      </div>
    </div>
  );
}
