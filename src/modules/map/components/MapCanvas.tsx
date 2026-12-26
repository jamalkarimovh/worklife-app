import { useEffect, useState, type CSSProperties, type RefObject } from 'react';
import {
  Check,
  Compass,
  Crosshair,
  Info,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Navigation,
  Palette,
  Plus,
  RefreshCw,
  Search,
  Sun,
} from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { ThemeMode } from '../../../core/theme.tsx';
import { MAP_THEMES, type MapThemeId } from '../mapThemeStore.ts';

export interface MapSearchResultItem {
  id: string;
  label: string;
  sublabel: string;
  kind: 'job' | 'market' | 'region';
  coords: { lat: number; lng: number };
  zoom?: number;
}

interface MapCanvasProps {
  viewportElRef?: RefObject<HTMLDivElement | null>;
  mapElRef: RefObject<HTMLDivElement | null>;
  theme: ThemeMode;
  mapStyle?: 'obsidian' | 'daylight';
  mapTheme?: MapThemeId;
  tallMode?: boolean;
  splitMode?: boolean;
  mapViewMode?: 'google' | 'waze';
  onChangeMapViewMode?: (mode: 'google' | 'waze') => void;
  externalNavTarget?: { lat: number; lng: number; label?: string } | null;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  pickingBoltLocation: boolean;
  onToggleMapStyle?: () => void;
  onSelectMapTheme?: (themeId: MapThemeId) => void;
  onRefreshRoute?: () => void;
  mapBearingDeg?: number;
  wazeHeadingUp?: boolean;
  isFollowingUser?: boolean;
  onToggleHeadingMode?: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
  statusSummary?: string;
  mapSearchQuery?: string;
  onChangeMapSearchQuery?: (q: string) => void;
  mapSearchResults?: MapSearchResultItem[];
  onSelectMapSearchResult?: (item: MapSearchResultItem) => void;
}

export function MapCanvas({
  viewportElRef,
  mapElRef,
  theme,
  mapStyle = 'obsidian',
  mapTheme = 'obsidian-gold',
  tallMode = false,
  splitMode = false,
  mapViewMode = 'google',
  onChangeMapViewMode,
  externalNavTarget: _externalNavTarget,
  isFullscreen = false,
  onToggleFullscreen,
  pickingBoltLocation,
  onToggleMapStyle,
  onSelectMapTheme,
  onRefreshRoute,
  mapBearingDeg = 0,
  wazeHeadingUp = true,
  isFollowingUser = true,
  onToggleHeadingMode,
  onZoomIn,
  onZoomOut,
  onRecenter,
  statusSummary,
  mapSearchQuery = '',
  onChangeMapSearchQuery,
  mapSearchResults = [],
  onSelectMapSearchResult,
}: MapCanvasProps) {
  const { t, locale } = useI18n();
  void _externalNavTarget;
  const [stageSize, setStageSize] = useState<number | null>(null);
  const [showThemePopover, setShowThemePopover] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    const el = viewportElRef?.current;
    if (!el) return;

    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        // Full coverage around the (50%, 66%) Waze navigation pivot at any 360° rotation angle
        setStageSize(Math.ceil(Math.hypot(w, h * 1.42) + 64));
      }
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [viewportElRef, isFullscreen]);

  const fullscreenLabel =
    locale === 'en'
      ? isFullscreen
        ? 'Exit Fullscreen'
        : 'Fullscreen'
      : locale === 'ru'
        ? isFullscreen
          ? 'Выйти'
          : 'Полный экран'
        : locale === 'tr'
          ? isFullscreen
            ? 'Geri dön'
            : 'Tam ekran'
          : isFullscreen
            ? 'Geri qayıt'
            : 'Tam ekran';

  const recenterLabel =
    locale === 'en'
      ? 'Center'
      : locale === 'ru'
        ? 'Центр'
        : 'Ortala';

  const headingModeLabel = wazeHeadingUp
    ? locale === 'en'
      ? 'Navigation mode (Heading-up)'
      : locale === 'ru'
        ? 'Режим навигации (по курсу)'
        : locale === 'tr'
          ? 'Navigasyon modu (Yöne göre)'
          : 'Naviqasiya rejimi (Yönə görə)'
    : locale === 'en'
      ? 'North-up map'
      : locale === 'ru'
        ? 'Север сверху'
        : locale === 'tr'
          ? 'Kuzey yukarı'
          : 'Şimal yuxarı';

  const safeBearing = Number.isFinite(mapBearingDeg) ? mapBearingDeg : 0;
  const pivotTop = pickingBoltLocation ? '50%' : '66%';
  const stageStyle: CSSProperties & { '--wl-map-counter-rot': string } = stageSize
    ? {
        position: 'absolute',
        left: '50%',
        top: pivotTop,
        width: `${stageSize}px`,
        height: `${stageSize}px`,
        transform: `translate(-50%, -50%) rotate(${-safeBearing}deg)`,
        transformOrigin: 'center center',
        transition:
          safeBearing !== 0 ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
        willChange: 'transform',
        touchAction: 'none',
        '--wl-map-counter-rot': `${safeBearing}deg`,
      }
    : {
        position: 'relative',
        width: '100%',
        height: '100%',
        transform: safeBearing !== 0 ? `rotate(${-safeBearing}deg)` : undefined,
        transformOrigin: 'center center',
        transition:
          safeBearing !== 0 ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
        touchAction: 'none',
        '--wl-map-counter-rot': `${safeBearing}deg`,
      };

  const activeThemeDef =
    MAP_THEMES.find((item) => item.id === mapTheme) ?? MAP_THEMES[0];
  const activeThemeLabel = activeThemeDef.names[locale] ?? activeThemeDef.names.az;
  const effectiveStyle: 'obsidian' | 'daylight' =
    mapTheme === 'warm-sand' || mapStyle === 'daylight' ? 'daylight' : 'obsidian';

  return (
    <div
      ref={viewportElRef}
      data-testid="map-canvas-container"
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      data-map-palette="obsidian-gold-pro"
      data-map-style={effectiveStyle}
      data-map-theme={mapTheme}
      data-map-view-mode={mapViewMode}
      data-waze-heading-up={wazeHeadingUp ? 'true' : 'false'}
      data-following-user={isFollowingUser ? 'true' : 'false'}
      data-map-bearing={Math.round(safeBearing)}
      style={{ backgroundColor: activeThemeDef.bgHex }}
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-[950] h-[100dvh] w-full rounded-none border-0'
          : splitMode
            ? 'relative isolate z-0 mx-0 h-full min-h-[520px] w-full rounded-none lg:rounded-none border-0'
            : tallMode
              ? 'relative isolate z-0 mx-3 h-[clamp(360px,calc(100dvh-15rem),640px)] rounded-2xl border border-[#27272A]'
              : 'relative isolate z-0 mx-3 h-[clamp(240px,36dvh,360px)] rounded-2xl border border-[#27272A]'
      } overflow-hidden shadow-sm touch-none overscroll-none select-none ${
        theme === 'dark' ? 'wl-map-dark' : 'wl-map-light'
      } ${effectiveStyle === 'daylight' ? 'wl-map-daylight' : 'wl-map-obsidian'} wl-map-theme-${mapTheme} ${
        mapViewMode === 'waze' ? 'wl-map-waze-mode' : ''
      }`}
    >
      {/* Rotatable square stage ensures full-bleed tiles at any Waze heading angle */}
      <div className="wl-map-stage" style={stageStyle}>
        {/* Keep ref element's className static so React re-renders never strip Leaflet's .leaflet-container classes */}
        <div
          ref={mapElRef}
          className="relative z-0 h-full w-full touch-none"
          style={{ touchAction: 'none' }}
        />
      </div>

      {onToggleFullscreen && (
        <div data-map-control="true" className="absolute left-2.5 top-2.5 z-[800]">
          <button
            type="button"
            data-testid="map-fullscreen-toggle"
            onClick={onToggleFullscreen}
            aria-label={fullscreenLabel}
            className={`min-h-9 px-3 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1.5 backdrop-blur-md cursor-pointer transition-colors ${
              isFullscreen
                ? 'bg-rose-600 hover:bg-rose-700 border-rose-500 text-white'
                : 'bg-[#0E1624]/90 border-slate-700/80 text-slate-100 hover:border-teal-400/70'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            )}
            <span>{fullscreenLabel}</span>
          </button>
        </div>
      )}

      {/* Floating Desktop Map Search Pill */}
      {splitMode && onChangeMapSearchQuery && !pickingBoltLocation && (
        <div
          data-map-control="true"
          className="hidden md:flex items-center absolute left-1/2 -translate-x-1/2 top-14 lg:top-14 z-[800] w-[min(360px,calc(100%-9rem))]"
        >
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              data-testid="map-floating-search-input"
              value={mapSearchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && mapSearchResults.length > 0 && onSelectMapSearchResult) {
                  e.preventDefault();
                  onSelectMapSearchResult(mapSearchResults[0]);
                  setSearchFocused(false);
                } else if (e.key === 'Escape') {
                  setSearchFocused(false);
                }
              }}
              onChange={(e) => {
                onChangeMapSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={
                locale === 'en'
                  ? 'Search address or worker...'
                  : locale === 'ru'
                    ? 'Поиск адреса или мастера...'
                    : locale === 'tr'
                      ? 'Adres veya usta ara...'
                      : 'Ünvan və ya usta axtar...'
              }
              className="w-full h-9 pl-8 pr-10 rounded-xl bg-[#0E1624]/88 backdrop-blur-md border border-slate-700/80 text-xs font-semibold text-slate-100 placeholder:text-slate-400 focus:border-teal-400/80"
            />
            <span className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-[9.5px] font-mono text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
              ⌘K
            </span>
            {searchFocused && mapSearchQuery.trim().length > 0 && (
              <div
                data-testid="map-floating-search-results"
                className="mt-1.5 w-full rounded-xl bg-[#0E1624]/95 backdrop-blur-md border border-slate-700/80 p-1 space-y-0.5 max-h-60 overflow-y-auto"
              >
                {mapSearchResults.length === 0 ? (
                  <p className="px-3 py-2 text-[11px] text-slate-400">Nəticə tapılmadı</p>
                ) : (
                  mapSearchResults.map((item) => (
                    <button
                      key={`${item.kind}-${item.id}`}
                      type="button"
                      data-testid={`map-search-hit-${item.kind}-${item.id}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onSelectMapSearchResult?.(item);
                        setSearchFocused(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800/90 text-slate-100 cursor-pointer transition-colors"
                    >
                      <p className="text-[11.5px] font-bold truncate">{item.label}</p>
                      <p className="text-[10px] text-slate-400 truncate">{item.sublabel}</p>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* In-App Google / Waze Sliding Pill at the Very Top */}
      {onChangeMapViewMode && (
        <div
          data-map-control="true"
          data-testid="map-engine-switcher"
          className="absolute right-2.5 top-2.5 z-[800] inline-flex items-center rounded-full bg-[#0E1624]/90 backdrop-blur-md border border-slate-700/80 p-0.5"
        >
          <button
            type="button"
            data-testid="map-view-google-btn"
            aria-pressed={mapViewMode === 'google'}
            onClick={() => onChangeMapViewMode('google')}
            className={`min-h-7 px-3 rounded-full text-[10.5px] font-extrabold transition-all cursor-pointer ${
              mapViewMode === 'google'
                ? 'bg-emerald-500 text-slate-950 shadow-xs'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Google
          </button>
          <button
            type="button"
            data-testid="map-view-waze-btn"
            aria-pressed={mapViewMode === 'waze'}
            onClick={() => onChangeMapViewMode('waze')}
            className={`min-h-7 px-3 rounded-full text-[10.5px] font-extrabold transition-all cursor-pointer ${
              mapViewMode === 'waze'
                ? 'bg-cyan-400 text-slate-950 shadow-xs'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Waze
          </button>
        </div>
      )}

      <div
        data-map-control="true"
        className={`absolute left-2.5 ${splitMode && statusSummary && !pickingBoltLocation ? 'bottom-12' : 'bottom-2.5'} z-[800] flex flex-col items-start gap-1.5`}
      >
        {showLegend && (
          <div
            data-testid="map-legend-panel"
            className="p-2.5 rounded-xl bg-[#18181B]/95 border border-[#27272A] text-[10px] text-slate-100 shadow-lg space-y-1.5 min-w-[140px]"
          >
            <p className="font-extrabold text-[#F59E0B] uppercase tracking-wider text-[9px]">
              Xəritə İkonları
            </p>
            <div className="flex items-center gap-1.5 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
              <span>Qeydiyyatlı Market</span>
            </div>
            <div className="flex items-center gap-1.5 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0" />
              <span>Sifariş / Elan</span>
            </div>
            <div className="flex items-center gap-1.5 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500 shrink-0" />
              <span>Usta (Canlı GPS)</span>
            </div>
            <div className="flex items-center gap-1.5 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shrink-0" />
              <span>Kuryer (Canlı GPS)</span>
            </div>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          {!pickingBoltLocation && (
            <button
              type="button"
              data-testid="map-recenter-pill"
              aria-pressed={isFollowingUser}
              onClick={onRecenter}
              className={`min-h-9 px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-md cursor-pointer transition-colors ${
                isFollowingUser
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border border-amber-300/80'
                  : 'bg-sky-500 hover:bg-sky-400 text-slate-950 border border-white/80'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
              <span>{recenterLabel}</span>
            </button>
          )}
          <button
            type="button"
            data-testid="map-legend-toggle"
            aria-label="Xəritə ikonları izahı"
            aria-expanded={showLegend}
            onClick={() => setShowLegend((v) => !v)}
            className={`min-h-9 px-2.5 rounded-xl border text-[10.5px] font-extrabold inline-flex items-center gap-1 shadow-sm cursor-pointer ${
              showLegend
                ? 'bg-[#F59E0B] border-[#F59E0B] text-slate-950'
                : 'bg-[#18181B]/95 border-[#27272A] text-slate-200 hover:border-[#F59E0B]'
            }`}
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>İkonlar</span>
          </button>
        </div>
      </div>

      {pickingBoltLocation && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-[800]">
          <div className="px-2 py-0.5 rounded-full bg-[#18181B] border border-[#27272A] text-[#F59E0B] text-[10px] font-bold mb-1 shadow-md">
            {t('map.selectedLocation')}
          </div>
          <MapPin className="w-8 h-8 text-[#F59E0B] drop-shadow-md -mt-1" />
          <span className="w-2 h-2 rounded-full bg-[#F59E0B]/40 mt-0.5" />
        </div>
      )}

      <div
        data-map-control="true"
        className={`absolute right-2.5 ${splitMode && statusSummary && !pickingBoltLocation ? 'bottom-12' : 'bottom-2.5'} z-[800] flex flex-col items-end gap-1.5`}
      >
        {showThemePopover && onSelectMapTheme && (
          <div
            data-testid="map-theme-popover"
            className="p-2 rounded-2xl bg-[#18181B]/95 border border-[#27272A] shadow-xl space-y-1 min-w-[156px]"
          >
            <p className="px-1.5 text-[9px] font-extrabold uppercase tracking-wider text-slate-400">
              Xəritə Teması
            </p>
            {MAP_THEMES.map((item) => {
              const selected = item.id === mapTheme;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`map-popover-theme-${item.id}`}
                  aria-pressed={selected}
                  onClick={() => {
                    onSelectMapTheme(item.id);
                    setShowThemePopover(false);
                  }}
                  className={`w-full px-2 py-1.5 rounded-xl text-left text-[10.5px] font-extrabold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    selected
                      ? 'bg-slate-800 text-white border border-[#F59E0B]'
                      : 'text-slate-200 hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full border border-white/60 shrink-0"
                      style={{ backgroundColor: item.accentHex }}
                    />
                    <span className="truncate">{item.names[locale] ?? item.names.az}</span>
                  </span>
                  {selected && <Check className="w-3 h-3 text-[#F59E0B] shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
        {onRefreshRoute && (
          <button
            type="button"
            data-testid="map-refresh-route-btn"
            onClick={onRefreshRoute}
            aria-label="Marşrut yenilə"
            title="Marşrut yenilə"
            className="w-9 h-9 rounded-xl bg-[#18181B]/95 border border-[#27272A] text-sky-400 hover:border-sky-400 flex items-center justify-center shadow-sm cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}
        {onSelectMapTheme && (
          <button
            type="button"
            data-testid="map-theme-popover-toggle"
            onClick={() => setShowThemePopover((v) => !v)}
            aria-label="Xəritə temalarını seç"
            title="4 Xəritə Teması"
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shadow-sm cursor-pointer transition-colors ${
              showThemePopover
                ? 'bg-[#F59E0B] border-[#F59E0B] text-slate-950'
                : 'bg-[#18181B]/95 border-[#27272A] text-[#F59E0B] hover:border-[#F59E0B]'
            }`}
          >
            <Palette className="w-4 h-4" />
          </button>
        )}
        {onToggleHeadingMode && (
          <button
            type="button"
            data-testid="map-heading-mode-toggle"
            onClick={onToggleHeadingMode}
            aria-label={headingModeLabel}
            title={headingModeLabel}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shadow-sm cursor-pointer transition-colors ${
              wazeHeadingUp
                ? 'bg-sky-500 border-sky-400 text-slate-950'
                : 'bg-[#18181B]/95 border-[#27272A] text-[#F8FAFC] hover:border-[#F59E0B]'
            }`}
          >
            {wazeHeadingUp ? (
              <Navigation className="w-4 h-4 fill-slate-950" />
            ) : (
              <Compass className="w-4 h-4 text-[#F59E0B]" />
            )}
          </button>
        )}
        {onToggleMapStyle && (
          <button
            type="button"
            data-testid="map-style-toggle"
            onClick={onToggleMapStyle}
            aria-label={`Xəritə teması: ${activeThemeLabel}`}
            title={`Xəritə teması: ${activeThemeLabel} (növbəti temaya keç)`}
            className="w-9 h-9 rounded-xl bg-[#18181B]/95 border border-[#27272A] hover:border-[#F59E0B] flex items-center justify-center shadow-sm cursor-pointer"
            style={{ color: activeThemeDef.accentHex }}
          >
            {activeThemeDef.isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={onZoomIn}
          aria-label={t('map.zoomIn')}
          className="w-9 h-9 rounded-xl bg-[#18181B]/95 border border-[#27272A] text-[#F8FAFC] hover:border-[#F59E0B] flex items-center justify-center shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          aria-label={t('map.zoomOut')}
          className="w-9 h-9 rounded-xl bg-[#18181B]/95 border border-[#27272A] text-[#F8FAFC] hover:border-[#F59E0B] flex items-center justify-center shadow-sm cursor-pointer"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          data-testid="map-recenter-btn"
          onClick={onRecenter}
          aria-label={t('map.recenterGps')}
          className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm cursor-pointer transition-colors ${
            isFollowingUser
              ? 'bg-[#F59E0B] text-[#111113]'
              : 'bg-sky-500 text-slate-950 ring-2 ring-white/70'
          }`}
        >
          <Crosshair className="w-4 h-4" />
        </button>
      </div>

      {splitMode && statusSummary && !pickingBoltLocation && (
        <div
          data-map-control="true"
          data-testid="map-status-strip"
          className="hidden md:flex items-center justify-center gap-2 absolute left-2.5 right-2.5 bottom-2.5 z-[790] h-8 px-3 rounded-xl bg-[#0E1624]/88 backdrop-blur-md border border-slate-700/75 text-[11px] font-semibold text-slate-200 pointer-events-none"
        >
          <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span className="truncate">{statusSummary}</span>
        </div>
      )}
    </div>
  );
}
