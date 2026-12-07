import type { RefObject } from 'react';
import { Crosshair, MapPin, Minus, Plus } from 'lucide-react';
import type { ThemeMode } from '../../../core/theme.tsx';

interface MapCanvasProps {
  mapElRef: RefObject<HTMLDivElement | null>;
  theme: ThemeMode;
  pickingBoltLocation: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
}

export function MapCanvas({
  mapElRef,
  theme,
  pickingBoltLocation,
  onZoomIn,
  onZoomOut,
  onRecenter,
}: MapCanvasProps) {
  return (
    <div className="relative isolate z-0 mx-3 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xs">
      <div
        ref={mapElRef}
        className={`h-[clamp(240px,36dvh,360px)] w-full ${
          theme === 'dark' ? 'wl-map-dark' : 'wl-map-light'
        }`}
      />

      {pickingBoltLocation && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-20">
          <div className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold mb-1 shadow-md">
            Seçilən konum
          </div>
          <MapPin className="w-8 h-8 text-indigo-600 drop-shadow-md -mt-1" />
          <span className="w-2 h-2 rounded-full bg-indigo-600/40 mt-0.5" />
        </div>
      )}

      <div className="absolute right-2.5 bottom-2.5 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Yaxınlaşdır"
          className="w-9 h-9 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Uzaqlaşdır"
          className="w-9 h-9 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shadow-sm cursor-pointer"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onRecenter}
          aria-label="Mərkəzlə (GPS)"
          className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm cursor-pointer"
        >
          <Crosshair className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
