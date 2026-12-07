import type { RefObject } from 'react';
import { Crosshair, MapPin, Minus, Moon, Plus, Sun } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import type { ThemeMode } from '../../../core/theme.tsx';

interface MapCanvasProps {
  mapElRef: RefObject<HTMLDivElement | null>;
  theme: ThemeMode;
  mapStyle?: 'obsidian' | 'daylight';
  pickingBoltLocation: boolean;
  onToggleMapStyle?: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
}

export function MapCanvas({
  mapElRef,
  theme,
  mapStyle = 'obsidian',
  pickingBoltLocation,
  onToggleMapStyle,
  onZoomIn,
  onZoomOut,
  onRecenter,
}: MapCanvasProps) {
  const { t } = useI18n();

  return (
    <div
      data-map-palette="obsidian-gold-pro"
      data-map-style={mapStyle}
      className={`relative isolate z-0 mx-3 rounded-2xl overflow-hidden border border-[#27272A] bg-[#111113] shadow-sm ${
        theme === 'dark' ? 'wl-map-dark' : 'wl-map-light'
      } ${mapStyle === 'daylight' ? 'wl-map-daylight' : 'wl-map-obsidian'}`}
    >
      {/* Keep ref element's className static so React re-renders never strip Leaflet's .leaflet-container classes */}
      <div ref={mapElRef} className="relative z-0 h-[clamp(240px,36dvh,360px)] w-full" />

      {pickingBoltLocation && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-[800]">
          <div className="px-2 py-0.5 rounded-full bg-[#18181B] border border-[#27272A] text-[#F59E0B] text-[10px] font-bold mb-1 shadow-md">
            {t('map.selectedLocation')}
          </div>
          <MapPin className="w-8 h-8 text-[#F59E0B] drop-shadow-md -mt-1" />
          <span className="w-2 h-2 rounded-full bg-[#F59E0B]/40 mt-0.5" />
        </div>
      )}

      <div className="absolute right-2.5 bottom-2.5 z-[800] flex flex-col gap-1.5">
        {onToggleMapStyle && (
          <button
            type="button"
            data-testid="map-style-toggle"
            onClick={onToggleMapStyle}
            aria-label={mapStyle === 'daylight' ? 'Obsidian Pro Xəritə' : 'Gündüz Xəritə'}
            title={mapStyle === 'daylight' ? 'Obsidian Gold Pro' : 'Gündüz küçə xəritəsi'}
            className="w-9 h-9 rounded-xl bg-[#18181B]/95 border border-[#27272A] text-[#F59E0B] hover:border-[#F59E0B] flex items-center justify-center shadow-sm cursor-pointer"
          >
            {mapStyle === 'daylight' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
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
          onClick={onRecenter}
          aria-label={t('map.recenterGps')}
          className="w-9 h-9 rounded-xl bg-[#F59E0B] text-[#111113] flex items-center justify-center shadow-sm cursor-pointer"
        >
          <Crosshair className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
