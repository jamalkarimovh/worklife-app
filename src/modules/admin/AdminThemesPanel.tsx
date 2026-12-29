import { Box, Check, Eye, Layers, Palette, Sparkles, Sun, Moon } from 'lucide-react';
import { ADMIN_APP_THEMES, useTheme } from '../../core/theme.tsx';
import type { AdminAppThemeId } from '../../services/store/adminStore.ts';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

interface AdminThemesPanelProps {
  actorUid: string;
  onShowToast: (msg: string) => void;
}

export function AdminThemesPanel({ actorUid, onShowToast }: AdminThemesPanelProps) {
  const { adminAppTheme, applyAdminAppTheme } = useTheme();

  const handleSelectTheme = (id: AdminAppThemeId, label: string) => {
    applyAdminAppTheme(id, actorUid);
    onShowToast(`Qlobal tema dəyişdirildi: ${label}`);
  };

  return (
    <div data-testid="admin-themes-panel" className="space-y-3">
      <div className="relative p-3 pl-5 rounded-2xl wl-cockpit-card border border-amber-500/45 space-y-1">
        <AdminCornerHelp k="themes_header" className="top-1.5 left-1.5" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-300 flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-xs font-black text-white truncate">
                Qlobal Tema &amp; Dizayn Mərkəzi (6 Peşəkar Stil · 3D Daxil)
              </h3>
              <p className="text-[10.5px] text-slate-400">
                Yalnız Admin və Super Admin səlahiyyətindədir — seçilən tema rəng, arxa plan, struktur və ikonları bütün proqram üzrə yeniləyir.
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-200 text-[9.5px] font-black shrink-0 inline-flex items-center gap-1">
            <Eye className="w-3 h-3" />
            <span>Səlahiyyət: Admin</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {ADMIN_APP_THEMES.map((item) => {
          const isSelected = adminAppTheme === item.id;
          return (
            <div key={item.id} className="relative min-w-0">
              <button
                type="button"
                data-testid={`admin-theme-card-${item.id}`}
                aria-pressed={isSelected}
                onClick={() => handleSelectTheme(item.id, item.name)}
                style={{
                  backgroundColor: item.cardHex,
                  backgroundImage: item.is3d
                    ? 'linear-gradient(160deg, rgba(30, 58, 95, 0.92) 0%, rgba(11, 21, 38, 0.98) 100%)'
                    : undefined,
                  borderColor: isSelected ? '#FACC15' : item.borderHex,
                  borderRadius: `${item.cardRadiusPx}px`,
                  borderWidth: isSelected ? '2px' : `${item.borderWidthPx}px`,
                  boxShadow: item.is3d
                    ? 'inset 0 1px 0 rgba(186, 230, 253, 0.35), inset 0 -3px 0 rgba(2, 6, 23, 0.9), 0 12px 24px -6px rgba(2, 6, 23, 0.85)'
                    : undefined,
                }}
                className="w-full p-3 pl-5 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-w-0"
              >
              {/* Header: Title + Selected Indicator */}
              <div className="flex items-start justify-between gap-2 w-full">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-xs font-black leading-tight ${
                        item.baseMode === 'light' ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {item.name}
                    </span>
                    {item.is3d && (
                      <span
                        data-testid="theme-3d-premium-badge"
                        className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-gradient-to-r from-cyan-400 to-amber-400 text-slate-950 inline-flex items-center gap-0.5"
                      >
                        <Box className="w-2.5 h-2.5" />
                        <span>3D PREMİUM</span>
                      </span>
                    )}
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold inline-flex items-center gap-0.5 ${
                        item.baseMode === 'light'
                          ? 'bg-amber-900/15 text-amber-900'
                          : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {item.baseMode === 'light' ? (
                        <Sun className="w-2.5 h-2.5" />
                      ) : (
                        <Moon className="w-2.5 h-2.5" />
                      )}
                      <span>{item.eyeComfortBadge}</span>
                    </span>
                  </div>
                  <p
                    className={`text-[10.5px] mt-1 leading-snug ${
                      item.baseMode === 'light' ? 'text-slate-700' : 'text-slate-300'
                    }`}
                  >
                    {item.tagline}
                  </p>
                </div>
                {isSelected && (
                  <span className="w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>

              {/* Live Visual Mini-Mockup Showing Structure + Colors + Icons */}
              <div
                className="p-2 flex items-center justify-between gap-2 w-full"
                style={{
                  backgroundColor: item.appBgHex,
                  borderColor: item.borderHex,
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderRadius: `${Math.max(4, item.cardRadiusPx - 4)}px`,
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-4 h-4 rounded-full border border-white/40"
                    style={{ backgroundColor: item.appBgHex }}
                    title="Arxa plan"
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-white/40"
                    style={{ backgroundColor: item.primaryHex }}
                    title="Əsas rəng"
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-white/40"
                    style={{ backgroundColor: item.accentHex }}
                    title="Vurğu rəngi"
                  />
                </div>
                <div
                  className="flex items-center gap-1.5"
                  style={{ color: item.accentHex }}
                >
                  <Sparkles
                    className="w-3.5 h-3.5"
                    style={{ strokeWidth: item.iconStrokeWidth }}
                  />
                  <Layers
                    className="w-3.5 h-3.5"
                    style={{ strokeWidth: item.iconStrokeWidth }}
                  />
                </div>
              </div>

              {/* Footer Badges: Structure + Icon Thickness */}
              <div className="flex items-center justify-between gap-1.5 w-full flex-wrap text-[9.5px] font-bold">
                <span
                  className={
                    item.baseMode === 'light' ? 'text-slate-700' : 'text-slate-300'
                  }
                >
                  Struktur: {item.structureLabel}
                </span>
                <span
                  style={{ color: item.baseMode === 'light' ? item.strongHex : item.accentHex }}
                >
                  İkon: {item.iconStyleLabel}
                </span>
              </div>
              </button>
              <AdminCornerHelp k="themes_card" className="top-1.5 left-1.5" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
