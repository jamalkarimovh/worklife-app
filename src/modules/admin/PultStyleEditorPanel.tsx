import { useEffect, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ClipboardCopy,
  ClipboardPaste,
  Pipette,
  Palette,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { PultHelpBadge } from './pultHelpCatalog.tsx';
import {
  rgbToHex,
  type UniversalBadgeTone,
  type UniversalBorderStyle,
  type UniversalDepth3dPreset,
  type UniversalHoverAnim,
  type UniversalIconPosition,
  type UniversalItemStyle,
  type UniversalShadowPreset,
  type UniversalShapePreset,
  type UniversalTextAlign,
} from './universalLayoutStore.ts';

interface PultStyleEditorPanelProps {
  targetLabel: string;
  targetKind: 'element' | 'blueprint';
  style: UniversalItemStyle;
  hasCopiedStyle: boolean;
  onChange: (patch: Partial<UniversalItemStyle>) => void;
  onCopyStyle: () => void;
  onPasteStyle: () => void;
  onResetStyle: () => void;
  onClose: () => void;
}

const SHAPE_PRESETS: Array<{ id: UniversalShapePreset; label: string }> = [
  { id: 'sharp', label: 'Kəskin' },
  { id: 'soft', label: 'Yumşaq' },
  { id: 'card', label: 'Kart' },
  { id: 'pill', label: 'Pill' },
  { id: 'circle', label: 'Dairəvi' },
  { id: 'glass', label: 'Şüşə' },
];

const BORDER_STYLES: Array<{ id: UniversalBorderStyle; label: string }> = [
  { id: 'solid', label: 'Düz' },
  { id: 'dashed', label: 'Kəsik' },
  { id: 'dotted', label: 'Nöqtəli' },
];

const SHADOW_PRESETS: Array<{ id: UniversalShadowPreset; label: string }> = [
  { id: 'none', label: 'Yoxdur' },
  { id: 'soft', label: 'Yumşaq' },
  { id: 'gold_glow', label: 'Qızılı' },
  { id: 'emerald_glow', label: 'Zümrüd' },
  { id: 'glass_blur', label: 'Blur' },
];

const DEPTH_3D_PRESETS: Array<{ id: UniversalDepth3dPreset; label: string }> = [
  { id: 'none', label: 'Düz 2D' },
  { id: 'titan_3d', label: 'Titan 3D' },
  { id: 'crystal_bevel', label: 'Kristal' },
  { id: 'deep_press', label: 'Dərin' },
];

const HOVER_ANIM_PRESETS: Array<{ id: UniversalHoverAnim; label: string }> = [
  { id: 'none', label: 'Sabit' },
  { id: 'lift', label: 'Yüksəl' },
  { id: 'pulse', label: 'Nəbz' },
  { id: 'shimmer', label: 'Parıltı' },
  { id: 'press', label: 'Sıxılma' },
];

const BADGE_TONES: Array<{ id: UniversalBadgeTone; label: string; hex: string }> = [
  { id: 'rose', label: 'Qırmızı', hex: '#E11D48' },
  { id: 'emerald', label: 'Yaşıl', hex: '#10B981' },
  { id: 'amber', label: 'Qızılı', hex: '#F59E0B' },
  { id: 'sky', label: 'Mavi', hex: '#0284C7' },
];

const ICON_POSITIONS: Array<{ id: UniversalIconPosition; label: string }> = [
  { id: 'left', label: 'Sol' },
  { id: 'right', label: 'Sağ' },
  { id: 'top', label: 'Üst' },
  { id: 'only', label: 'Tək İkon' },
];

const BG_SWATCHES = ['#0B4F3F', '#D4A017', '#FFFFFF', '#0E1729', '#DC2626', '#0284C7'];
const TEXT_SWATCHES = ['#FFFFFF', '#1F2428', '#D4A017', '#10B981'];
const BORDER_SWATCHES = ['#D4AF37', '#10B981', '#38BDF8', '#EF4444', '#FFFFFF'];

export function PultStyleEditorPanel({
  targetLabel,
  targetKind,
  style,
  hasCopiedStyle,
  onChange,
  onCopyStyle,
  onPasteStyle,
  onResetStyle,
  onClose,
}: PultStyleEditorPanelProps) {
  const [eyedropperArmed, setEyedropperArmed] = useState<'bg' | 'text' | null>(null);

  const safeHex = (v: string | undefined, fallback: string) =>
    v && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback;

  // Interactive DOM Eyedropper fallback when user clicks any element on screen
  useEffect(() => {
    if (!eyedropperArmed || typeof document === 'undefined') return;
    const onSampleClick = (e: MouseEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (!tgt) return;
      if (tgt.closest('[data-testid="pult-style-editor-panel"]')) return;
      e.preventDefault();
      e.stopPropagation();
      const cs = window.getComputedStyle(tgt);
      const picked =
        eyedropperArmed === 'text'
          ? rgbToHex(cs.color) || '#FFFFFF'
          : rgbToHex(cs.backgroundColor) || rgbToHex(cs.borderTopColor) || '#0B4F3F';
      if (eyedropperArmed === 'text') {
        onChange({ textColor: picked });
      } else {
        onChange({ bgColor: picked });
      }
      setEyedropperArmed(null);
    };
    document.addEventListener('click', onSampleClick, true);
    return () => document.removeEventListener('click', onSampleClick, true);
  }, [eyedropperArmed, onChange]);

  const triggerEyedropper = async (mode: 'bg' | 'text') => {
    const win = window as unknown as {
      EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
    };
    if (typeof win.EyeDropper === 'function') {
      try {
        const dropper = new win.EyeDropper();
        const res = await dropper.open();
        if (res?.sRGBHex) {
          onChange(
            mode === 'text'
              ? { textColor: res.sRGBHex.toUpperCase() }
              : { bgColor: res.sRGBHex.toUpperCase() }
          );
          return;
        }
      } catch {
        // Fall through to DOM sampler
      }
    }
    setEyedropperArmed((cur) => (cur === mode ? null : mode));
  };

  return (
    <div
      data-wl-design-chrome="true"
      data-testid="pult-style-editor-panel"
      className="fixed right-3 top-14 z-[96] w-[304px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-76px)] overflow-y-auto rounded-2xl bg-[#0A1322]/96 border-2 border-[#D4AF37] px-3 pb-3 pt-0 space-y-2.5 text-slate-100 shadow-2xl backdrop-blur-md"
    >
      {/* Sticky Header & Quick Style Clipboard Actions */}
      <div className="sticky top-0 z-10 -mx-3 px-3 pt-3 pb-2 bg-[#0A1322] border-b border-slate-700/80 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="text-[11px] font-black text-amber-300 uppercase tracking-wide">
                Redaktə Et · Super Stil
              </span>
            </div>
            <p className="text-[10.5px] font-bold text-white truncate mt-0.5">{targetLabel}</p>
          </div>
          <button
            type="button"
            data-testid="pult-style-editor-close-btn"
            aria-label="Bağla"
            onClick={onClose}
            className="!min-w-0 w-6 h-6 rounded-lg bg-[#162033] border border-slate-600 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          <div className="relative flex items-center">
            <button
              type="button"
              data-testid="style-editor-copy-btn"
              onClick={onCopyStyle}
              className="w-full !min-w-0 h-7 pl-4 pr-1 rounded-lg bg-[#10233D] border border-sky-400/70 text-sky-200 text-[8.5px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer"
            >
              <ClipboardCopy className="w-2.5 h-2.5" />
              <span>Kopyala</span>
            </button>
            <span className="absolute left-1 top-1">
              <PultHelpBadge helpKey="style_copy" />
            </span>
          </div>
          <div className="relative flex items-center">
            <button
              type="button"
              data-testid="style-editor-paste-btn"
              disabled={!hasCopiedStyle}
              onClick={onPasteStyle}
              className="w-full !min-w-0 h-7 pl-4 pr-1 rounded-lg bg-[#0E2A2F] border border-emerald-400/70 text-emerald-200 text-[8.5px] font-bold inline-flex items-center justify-center gap-0.5 disabled:opacity-40 cursor-pointer"
            >
              <ClipboardPaste className="w-2.5 h-2.5" />
              <span>Yapışdır</span>
            </button>
            <span className="absolute left-1 top-1">
              <PultHelpBadge helpKey="style_paste" />
            </span>
          </div>
          <div className="relative flex items-center">
            <button
              type="button"
              data-testid="style-editor-reset-btn"
              onClick={onResetStyle}
              className="w-full !min-w-0 h-7 pl-4 pr-1 rounded-lg bg-[#2A121B] border border-rose-500/70 text-rose-200 text-[8.5px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Standart</span>
            </button>
            <span className="absolute left-1 top-1">
              <PultHelpBadge helpKey="style_reset" />
            </span>
          </div>
        </div>
      </div>

      {/* NEW SUPER MODULE A: 3D Relief & Hover/Click Micro-Animations */}
      <div className="rounded-xl bg-[#0E1729] border border-amber-500/45 p-2 space-y-1.5">
        <p className="text-[9.5px] font-black text-amber-200 inline-flex items-center gap-1.5">
          <PultHelpBadge helpKey="style_3d_anim" />
          <Sparkles className="w-3 h-3 text-amber-300" />
          <span>3D Relyef &amp; Hərəkət Animasiyası</span>
        </p>
        <div className="grid grid-cols-4 gap-1">
          {DEPTH_3D_PRESETS.map((dp) => (
            <button
              key={dp.id}
              type="button"
              data-testid={`style-depth3d-${dp.id}`}
              onClick={() => onChange({ depth3dPreset: dp.id })}
              className={`!min-w-0 h-6 rounded border text-[8.5px] font-bold cursor-pointer ${
                (style.depth3dPreset || 'none') === dp.id
                  ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                  : 'bg-[#081121] border-slate-600 text-slate-300'
              }`}
            >
              {dp.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-1">
          {HOVER_ANIM_PRESETS.map((an) => (
            <button
              key={an.id}
              type="button"
              data-testid={`style-anim-${an.id}`}
              onClick={() => onChange({ hoverAnim: an.id })}
              className={`!min-w-0 h-6 rounded border text-[8px] font-bold cursor-pointer ${
                (style.hoverAnim || 'none') === an.id
                  ? 'bg-[#2A220B] border-[#FACC15] text-yellow-200'
                  : 'bg-[#081121] border-slate-600 text-slate-300'
              }`}
            >
              {an.label}
            </button>
          ))}
        </div>
      </div>

      {/* NEW SUPER MODULE B: Live Corner Notification Badge */}
      {targetKind === 'blueprint' && (
        <div className="rounded-xl bg-[#0E1729] border border-rose-500/40 p-2 space-y-1.5">
          <p className="text-[9.5px] font-black text-rose-200 inline-flex items-center gap-1.5">
            <PultHelpBadge helpKey="style_live_badge" />
            <span>Canlı Künc Nişanı (Badge / Sayğac)</span>
          </p>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              data-testid="style-badge-text-input"
              value={style.badgeText ?? ''}
              onChange={(e) => onChange({ badgeText: e.target.value || undefined })}
              placeholder="Məs: CANLI, 4, YENİ..."
              className="flex-1 min-w-0 h-6 px-2 rounded bg-[#081121] border border-slate-600 text-[10px] text-white"
            />
            <label className="inline-flex items-center gap-1 text-[8.5px] text-slate-300 shrink-0 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(style.badgePulse)}
                onChange={(e) => onChange({ badgePulse: e.target.checked })}
                className="accent-rose-500"
              />
              <span>Nəbz</span>
            </label>
          </div>
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1">
              {BADGE_TONES.map((bt) => (
                <button
                  key={bt.id}
                  type="button"
                  title={bt.label}
                  onClick={() => onChange({ badgeTone: bt.id })}
                  className={`!min-w-0 w-5 h-5 rounded-full border cursor-pointer ${
                    (style.badgeTone || 'rose') === bt.id ? 'border-white scale-110' : 'border-white/30'
                  }`}
                  style={{ backgroundColor: bt.hex }}
                />
              ))}
            </div>
            <div className="flex items-center gap-0.5">
              {ICON_POSITIONS.map((ip) => (
                <button
                  key={ip.id}
                  type="button"
                  onClick={() => onChange({ iconPosition: ip.id })}
                  className={`!min-w-0 px-1.5 h-5 rounded border text-[8px] font-bold cursor-pointer ${
                    (style.iconPosition || 'left') === ip.id
                      ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                      : 'bg-[#081121] border-slate-600 text-slate-300'
                  }`}
                >
                  {ip.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 1. Shape Preset & Corner Radius */}
      <div className="rounded-xl bg-[#0E1729] border border-slate-700/70 p-2 space-y-1.5">
        <p className="text-[9.5px] font-black text-amber-200 inline-flex items-center gap-1.5">
          <PultHelpBadge helpKey="style_shape" />
          <span>Görünüş Forması</span>
        </p>
        <div className="grid grid-cols-3 gap-1">
          {SHAPE_PRESETS.map((sh) => (
            <button
              key={sh.id}
              type="button"
              data-testid={`style-shape-${sh.id}`}
              onClick={() =>
                onChange({
                  shapePreset: sh.id,
                  borderRadiusPx:
                    sh.id === 'sharp'
                      ? 0
                      : sh.id === 'soft'
                        ? 10
                        : sh.id === 'card'
                          ? 18
                          : sh.id === 'pill'
                            ? 999
                            : sh.id === 'circle'
                              ? 999
                              : 16,
                })
              }
              className={`!min-w-0 h-6 rounded-md border text-[9px] font-bold cursor-pointer ${
                style.shapePreset === sh.id
                  ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                  : 'bg-[#081121] border-slate-600 text-slate-300'
              }`}
            >
              {sh.label}
            </button>
          ))}
        </div>
        <label className="flex items-center justify-between gap-2 text-[9px] text-slate-300">
          <span>
            Künc Radiusu:{' '}
            <strong className="text-white font-mono">{style.borderRadiusPx ?? 10}px</strong>
          </span>
          <input
            type="range"
            min={0}
            max={48}
            value={Math.min(48, style.borderRadiusPx ?? 10)}
            onChange={(e) =>
              onChange({ borderRadiusPx: Number(e.target.value), shapePreset: 'default' })
            }
            className="w-28 accent-amber-400"
          />
        </label>
      </div>

      {/* 2. Size, Scale & Padding */}
      <div className="rounded-xl bg-[#0E1729] border border-slate-700/70 p-2 space-y-1.5">
        <p className="text-[9.5px] font-black text-amber-200 inline-flex items-center gap-1.5">
          <PultHelpBadge helpKey="style_dimensions" />
          <span>Ölçü &amp; Daxili Boşluq</span>
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="space-y-0.5 text-[9px] text-slate-300">
            <span>En (px)</span>
            <input
              type="number"
              min={24}
              max={1400}
              step={4}
              value={style.widthPx ?? ''}
              placeholder="Avto"
              onChange={(e) => {
                const v = Number(e.target.value);
                onChange({ widthPx: Number.isFinite(v) && v >= 24 ? v : undefined });
              }}
              className="w-full h-6 px-1.5 rounded bg-[#081121] border border-slate-600 text-[10px] font-mono text-white"
            />
          </label>
          <label className="space-y-0.5 text-[9px] text-slate-300">
            <span>Hündürlük (px)</span>
            <input
              type="number"
              min={20}
              max={900}
              step={4}
              value={style.heightPx ?? ''}
              placeholder="Avto"
              onChange={(e) => {
                const v = Number(e.target.value);
                onChange({ heightPx: Number.isFinite(v) && v >= 20 ? v : undefined });
              }}
              className="w-full h-6 px-1.5 rounded bg-[#081121] border border-slate-600 text-[10px] font-mono text-white"
            />
          </label>
        </div>
        <label className="flex items-center justify-between gap-2 text-[9px] text-slate-300">
          <span>
            Miqyas: <strong className="text-white font-mono">{style.scalePct ?? 100}%</strong>
          </span>
          <input
            type="range"
            min={75}
            max={150}
            value={style.scalePct ?? 100}
            onChange={(e) => onChange({ scalePct: Number(e.target.value) })}
            className="w-28 accent-emerald-400"
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-[9px] text-slate-300">
          <span>
            Padding: <strong className="text-white font-mono">{style.paddingPx ?? 8}px</strong>
          </span>
          <input
            type="range"
            min={0}
            max={28}
            value={style.paddingPx ?? 8}
            onChange={(e) => onChange({ paddingPx: Number(e.target.value) })}
            className="w-28 accent-sky-400"
          />
        </label>
      </div>

      {/* 3. Colors, Gradient & Live Eyedropper */}
      <div className="rounded-xl bg-[#0E1729] border border-slate-700/70 p-2 space-y-1.5">
        <div className="flex items-center justify-between gap-1">
          <p className="text-[9.5px] font-black text-amber-200 inline-flex items-center gap-1.5">
            <PultHelpBadge helpKey="style_colors_eyedropper" />
            <span>Rənglər &amp; Pipet</span>
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="style-eyedropper-btn"
              onClick={() => void triggerEyedropper('bg')}
              className={`!min-w-0 h-5 px-1.5 rounded border text-[8px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${
                eyedropperArmed === 'bg'
                  ? 'bg-amber-500 border-white text-slate-950'
                  : 'bg-[#162033] border-amber-400/60 text-amber-200'
              }`}
            >
              <Pipette className="w-2.5 h-2.5" />
              <span>{eyedropperArmed === 'bg' ? 'Seçin...' : 'Pipet'}</span>
            </button>
            <label className="inline-flex items-center gap-1 text-[8.5px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(style.gradientEnabled)}
                onChange={(e) =>
                  onChange({
                    gradientEnabled: e.target.checked,
                    bgColor: style.bgColor || '#0B4F3F',
                    bgColor2: style.bgColor2 || '#D4A017',
                    gradientAngleDeg: style.gradientAngleDeg ?? 135,
                  })
                }
                className="accent-amber-400"
              />
              <span>Gradient</span>
            </label>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[9px] text-slate-300 w-10">Fon:</span>
          <input
            type="color"
            data-testid="style-bg-color-input"
            value={safeHex(style.bgColor, '#0B4F3F')}
            onChange={(e) => onChange({ bgColor: e.target.value.toUpperCase() })}
            className="w-7 h-6 rounded border border-slate-500 bg-transparent cursor-pointer"
          />
          <div className="flex flex-wrap gap-1 flex-1">
            {BG_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                title={hex}
                onClick={() => onChange({ bgColor: hex })}
                className={`!min-w-0 w-4 h-4 rounded-full border cursor-pointer ${
                  style.bgColor?.toUpperCase() === hex
                    ? 'border-amber-300 scale-110'
                    : 'border-white/40'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        {style.gradientEnabled && (
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] text-slate-300 w-10">Rəng 2:</span>
            <input
              type="color"
              value={safeHex(style.bgColor2, '#D4A017')}
              onChange={(e) => onChange({ bgColor2: e.target.value.toUpperCase() })}
              className="w-7 h-6 rounded border border-slate-500 bg-transparent cursor-pointer"
            />
            {[90, 135, 180].map((deg) => (
              <button
                key={deg}
                type="button"
                onClick={() => onChange({ gradientAngleDeg: deg })}
                className={`!min-w-0 px-1.5 h-5 rounded border text-[8px] font-mono cursor-pointer ${
                  (style.gradientAngleDeg ?? 135) === deg
                    ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                    : 'bg-[#081121] border-slate-600 text-slate-300'
                }`}
              >
                {deg}°
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <span className="text-[9px] text-slate-300 w-10">Mətn:</span>
          <input
            type="color"
            data-testid="style-text-color-input"
            value={safeHex(style.textColor, '#FFFFFF')}
            onChange={(e) => onChange({ textColor: e.target.value.toUpperCase() })}
            className="w-7 h-6 rounded border border-slate-500 bg-transparent cursor-pointer"
          />
          <div className="flex gap-1">
            {TEXT_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                title={hex}
                onClick={() => onChange({ textColor: hex })}
                className={`!min-w-0 w-4 h-4 rounded-full border cursor-pointer ${
                  style.textColor?.toUpperCase() === hex
                    ? 'border-amber-300 scale-110'
                    : 'border-white/40'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 4. Border */}
      <div className="rounded-xl bg-[#0E1729] border border-slate-700/70 p-2 space-y-1.5">
        <p className="text-[9.5px] font-black text-amber-200 inline-flex items-center gap-1.5">
          <PultHelpBadge helpKey="style_border" />
          <span>Çərçivə (Border)</span>
        </p>
        <label className="flex items-center justify-between gap-2 text-[9px] text-slate-300">
          <span>
            Qalınlıq:{' '}
            <strong className="text-white font-mono">{style.borderWidthPx ?? 1}px</strong>
          </span>
          <input
            type="range"
            data-testid="style-border-width-input"
            min={0}
            max={6}
            value={style.borderWidthPx ?? 1}
            onChange={(e) => onChange({ borderWidthPx: Number(e.target.value) })}
            className="w-28 accent-amber-400"
          />
        </label>
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] text-slate-300 w-10">Rəng:</span>
          <input
            type="color"
            data-testid="style-border-color-input"
            value={safeHex(style.borderColor, '#D4AF37')}
            onChange={(e) => onChange({ borderColor: e.target.value.toUpperCase() })}
            className="w-7 h-6 rounded border border-slate-500 bg-transparent cursor-pointer"
          />
          <div className="flex gap-1">
            {BORDER_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                title={hex}
                onClick={() => onChange({ borderColor: hex })}
                className={`!min-w-0 w-4 h-4 rounded-full border cursor-pointer ${
                  style.borderColor?.toUpperCase() === hex
                    ? 'border-amber-300 scale-110'
                    : 'border-white/40'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {BORDER_STYLES.map((bs) => (
            <button
              key={bs.id}
              type="button"
              onClick={() => onChange({ borderStyle: bs.id })}
              className={`!min-w-0 h-6 rounded border text-[9px] font-bold cursor-pointer ${
                (style.borderStyle ?? 'solid') === bs.id
                  ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                  : 'bg-[#081121] border-slate-600 text-slate-300'
              }`}
            >
              {bs.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Typography */}
      <div className="rounded-xl bg-[#0E1729] border border-slate-700/70 p-2 space-y-1.5">
        <p className="text-[9.5px] font-black text-amber-200 inline-flex items-center gap-1.5">
          <PultHelpBadge helpKey="style_typography" />
          <span>Yazı &amp; Tipoqrafiya</span>
        </p>
        <label className="flex items-center justify-between gap-2 text-[9px] text-slate-300">
          <span>
            Şrift: <strong className="text-white font-mono">{style.fontSizePx ?? 12}px</strong>
          </span>
          <input
            type="range"
            min={9}
            max={24}
            value={style.fontSizePx ?? 12}
            onChange={(e) => onChange({ fontSizePx: Number(e.target.value) })}
            className="w-28 accent-sky-400"
          />
        </label>
        <div className="flex items-center justify-between gap-1">
          <div className="flex gap-1">
            {([500, 700, 900] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onChange({ fontWeight: w })}
                className={`!min-w-0 px-1.5 h-6 rounded border text-[8.5px] font-bold cursor-pointer ${
                  style.fontWeight === w
                    ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                    : 'bg-[#081121] border-slate-600 text-slate-300'
                }`}
              >
                {w === 500 ? 'Normal' : w === 700 ? 'Qalın' : 'Ekstra'}
              </button>
            ))}
          </div>
          <div className="flex gap-0.5">
            {(
              [
                { id: 'left', icon: AlignLeft },
                { id: 'center', icon: AlignCenter },
                { id: 'right', icon: AlignRight },
              ] as Array<{ id: UniversalTextAlign; icon: typeof AlignLeft }>
            ).map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onChange({ textAlign: id })}
                className={`!min-w-0 w-6 h-6 rounded border flex items-center justify-center cursor-pointer ${
                  style.textAlign === id
                    ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                    : 'bg-[#081121] border-slate-600 text-slate-300'
                }`}
              >
                <Icon className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>
        {targetKind === 'blueprint' && (
          <input
            type="text"
            value={style.customLabel ?? ''}
            onChange={(e) => onChange({ customLabel: e.target.value })}
            placeholder="Düymə/bölmə yazısını yenilə..."
            className="w-full h-6 px-2 rounded bg-[#081121] border border-slate-600 text-[10px] text-white"
          />
        )}
      </div>

      {/* 6. Opacity, Shadow & Glass Blur */}
      <div className="rounded-xl bg-[#0E1729] border border-slate-700/70 p-2 space-y-1.5">
        <p className="text-[9.5px] font-black text-amber-200 inline-flex items-center gap-1.5">
          <PultHelpBadge helpKey="style_opacity_shadow" />
          <span>Şəffaflıq, Kölgə &amp; Blur</span>
        </p>
        <label className="flex items-center justify-between gap-2 text-[9px] text-slate-300">
          <span>
            Şəffaflıq:{' '}
            <strong className="text-white font-mono">{style.opacityPct ?? 100}%</strong>
          </span>
          <input
            type="range"
            min={30}
            max={100}
            value={style.opacityPct ?? 100}
            onChange={(e) => onChange({ opacityPct: Number(e.target.value) })}
            className="w-28 accent-emerald-400"
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-[9px] text-slate-300">
          <span>
            Şüşə Blur:{' '}
            <strong className="text-white font-mono">{style.glassBlurPx ?? 0}px</strong>
          </span>
          <input
            type="range"
            min={0}
            max={24}
            value={style.glassBlurPx ?? 0}
            onChange={(e) => onChange({ glassBlurPx: Number(e.target.value) })}
            className="w-28 accent-sky-400"
          />
        </label>
        <div className="flex flex-wrap gap-1">
          {SHADOW_PRESETS.map((sp) => (
            <button
              key={sp.id}
              type="button"
              data-testid={`style-shadow-${sp.id}`}
              onClick={() => onChange({ shadowPreset: sp.id, rawBoxShadow: undefined })}
              className={`!min-w-0 px-2 h-6 rounded border text-[8.5px] font-bold cursor-pointer ${
                style.shadowPreset === sp.id
                  ? 'bg-[#0B4F3F] border-[#D4AF37] text-white'
                  : 'bg-[#081121] border-slate-600 text-slate-300'
              }`}
            >
              {sp.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
