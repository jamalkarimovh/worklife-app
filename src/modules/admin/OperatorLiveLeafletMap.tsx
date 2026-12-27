import { useEffect, useState } from 'react';
import L from 'leaflet';
import { Crosshair, MapPin, Minus, Moon, Plus, Store, Sun, Truck, Wrench } from 'lucide-react';
import type { CourierCallout, JobListing, MarketStoreItem } from '../../services/worklifeStore.ts';
import { useLeafletMap } from '../map/hooks/useLeafletMap.ts';
import { formatCalloutStatusAz, formatJobStatusAz } from './adminLabels.ts';
import { AdminInfoHelpButton } from './AdminInfoHelpButton.tsx';
import { OPERATOR_HELP_CATALOG, type OperatorHelpKey } from './operatorHelpCatalog.ts';

interface OperatorLiveLeafletMapProps {
  jobs: JobListing[];
  callouts: CourierCallout[];
  stores: MarketStoreItem[];
  defaultDaylight?: boolean;
  onShowToast: (msg: string) => void;
}

interface MapSelectedDetail {
  id: string;
  kind: 'job' | 'courier' | 'store';
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  accent: string;
}

const CITY_PRESETS = [
  { id: 'baku', label: 'Bakı', lat: 40.4093, lng: 49.8671, zoom: 12.5 },
  { id: 'sumqayit', label: 'Sumqayıt', lat: 40.5897, lng: 49.6686, zoom: 13 },
  { id: 'ganja', label: 'Gəncə', lat: 40.6828, lng: 46.3606, zoom: 13 },
  { id: 'shusha', label: 'Şuşa', lat: 39.7581, lng: 46.7506, zoom: 13.5 },
  { id: 'nakhchivan', label: 'Naxçıvan', lat: 39.2089, lng: 45.4122, zoom: 13 },
] as const;

function MapHelp({ k, className = 'top-0 left-0.5' }: { k: OperatorHelpKey; className?: string }) {
  return (
    <AdminInfoHelpButton
      content={OPERATOR_HELP_CATALOG[k]}
      testId={`operator-help-${k}`}
      size="micro"
      tone="white"
      className={`absolute z-10 ${className}`}
    />
  );
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function OperatorLiveLeafletMap({
  jobs,
  callouts,
  stores,
  defaultDaylight = false,
  onShowToast,
}: OperatorLiveLeafletMapProps) {
  const [showJobs, setShowJobs] = useState(true);
  const [showCouriers, setShowCouriers] = useState(true);
  const [showMarkets, setShowMarkets] = useState(true);
  const [mapDaylight, setMapDaylight] = useState(defaultDaylight);
  const [selectedDetail, setSelectedDetail] = useState<MapSelectedDetail | null>(null);

  const openJobs = jobs.filter((j) => j.status === 'open' || j.status === 'assigned');

  const { mapElRef, mapRef, layersRef, mapReadyVersion, zoomIn, zoomOut } = useLeafletMap({
    initialCenter: { lat: 40.4093, lng: 49.8671 },
    pickingBoltLocation: false,
    onPickedCenterChange: () => {},
    theme: mapDaylight ? 'light' : 'dark',
    persistenceKey: 'operator_dispatch_map',
    mountKey: 'operator_live_map',
  });

  // Always invalidate Leaflet container size on mount & resize so tiles paint cleanly
  useEffect(() => {
    const map = mapRef.current;
    const container = mapElRef.current;
    if (!map) return;

    const refreshSize = () => {
      try {
        map.invalidateSize({ animate: false });
      } catch {
        // Safe in jsdom
      }
    };

    refreshSize();
    const t1 = window.setTimeout(refreshSize, 80);
    const t2 = window.setTimeout(refreshSize, 320);

    let ro: ResizeObserver | null = null;
    if (container && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(refreshSize);
      ro.observe(container);
    }
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro?.disconnect();
    };
  }, [mapReadyVersion, mapRef, mapElRef]);

  // Plot live markers on Leaflet LayerGroups whenever data or filters change
  useEffect(() => {
    const layers = layersRef.current;
    const map = mapRef.current;
    if (!layers || !map) return;

    layers.jobsLayer.clearLayers();
    layers.couriersLayer.clearLayers();
    layers.marketsLayer.clearLayers();

    if (showJobs) {
      for (const job of openJobs) {
        const isUrgent = Boolean(job.urgent);
        const color = isUrgent ? '#EF4444' : '#F59E0B';
        const icon = L.divIcon({
          className: 'wl-op-map-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          html: `<div style="width:26px;height:26px;border-radius:9999px;background:${color};border:2px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;color:#0A131C;font-size:10px;font-weight:900;">#${escapeHtml(
            String(job.jobNumber).slice(-2)
          )}</div>`,
        });
        const marker = L.marker([job.exactCoords.lat, job.exactCoords.lng], { icon });
        marker.on('click', () => {
          setSelectedDetail({
            id: job.id,
            kind: 'job',
            title: `#${job.jobNumber} · ${job.title}`,
            subtitle: `${job.employerName} · ${formatJobStatusAz(job.status)}${
              isUrgent ? ' · TƏCİLİ' : ''
            }`,
            lat: job.exactCoords.lat,
            lng: job.exactCoords.lng,
            accent: color,
          });
        });
        marker.addTo(layers.jobsLayer);
      }
    }

    if (showCouriers) {
      for (const c of callouts) {
        const icon = L.divIcon({
          className: 'wl-op-map-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          html: `<div style="width:26px;height:26px;border-radius:9999px;background:#14B8A6;border:2px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;color:#062328;font-size:10px;font-weight:900;">K</div>`,
        });
        const marker = L.marker([c.courierCoords.lat, c.courierCoords.lng], { icon });
        marker.on('click', () => {
          setSelectedDetail({
            id: c.id,
            kind: 'courier',
            title: `Kuryer: ${c.courierName} (${c.courierPlate})`,
            subtitle: `${c.storeName} · ${formatCalloutStatusAz(c.status)}`,
            lat: c.courierCoords.lat,
            lng: c.courierCoords.lng,
            accent: '#14B8A6',
          });
        });
        marker.addTo(layers.couriersLayer);
      }
    }

    if (showMarkets) {
      for (const s of stores) {
        const icon = L.divIcon({
          className: 'wl-op-map-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          html: `<div style="width:26px;height:26px;border-radius:8px;background:#10B981;border:2px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;color:#052E16;font-size:10px;font-weight:900;">M</div>`,
        });
        const marker = L.marker([s.coords.lat, s.coords.lng], { icon });
        marker.on('click', () => {
          setSelectedDetail({
            id: s.id,
            kind: 'store',
            title: s.name,
            subtitle: s.address || 'Bakı, Azərbaycan',
            lat: s.coords.lat,
            lng: s.coords.lng,
            accent: '#10B981',
          });
        });
        marker.addTo(layers.marketsLayer);
      }
    }
  }, [mapReadyVersion, layersRef, mapRef, openJobs, callouts, stores, showJobs, showCouriers, showMarkets]);

  const handleCityJump = (lat: number, lng: number, zoom: number, label: string) => {
    const map = mapRef.current;
    if (map) {
      try {
        map.setView([lat, lng], zoom, { animate: true });
      } catch {
        // Safe in jsdom
      }
    }
    onShowToast(`Xəritə ${label} üzərinə yönəldildi`);
  };

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    const pts: Array<[number, number]> = [];
    if (showJobs) openJobs.forEach((j) => pts.push([j.exactCoords.lat, j.exactCoords.lng]));
    if (showCouriers) callouts.forEach((c) => pts.push([c.courierCoords.lat, c.courierCoords.lng]));
    if (showMarkets) stores.forEach((s) => pts.push([s.coords.lat, s.coords.lng]));
    try {
      if (pts.length >= 2) {
        map.fitBounds(pts, { padding: [44, 44], maxZoom: 14 });
      } else if (pts.length === 1) {
        map.setView(pts[0], 14, { animate: true });
      } else {
        map.setView([40.4093, 49.8671], 12.5, { animate: true });
      }
    } catch {
      // Safe in jsdom
    }
  };

  const totalVisiblePins =
    (showJobs ? openJobs.length : 0) +
    (showCouriers ? callouts.length : 0) +
    (showMarkets ? stores.length : 0);

  return (
    <div
      data-testid="operator-live-radar-map"
      className="flex flex-col gap-2.5 w-full flex-1 min-h-[460px]"
    >
      {/* Toolbar: Layer Filters + City Jumps + Style + Zoom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0D1A26] border border-[#1B3548] p-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative">
            <button
              type="button"
              data-testid="operator-map-filter-jobs"
              onClick={() => setShowJobs((v) => !v)}
              className={`!min-w-0 h-7 pl-3.5 pr-2.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                showJobs
                  ? 'bg-[#2A200E] border-[#F59E0B] text-[#FCD34D]'
                  : 'bg-[#08121B] border-[#1E3A4E] text-slate-400'
              }`}
            >
              <Wrench className="w-3 h-3" /> Elanlar ({openJobs.length})
            </button>
            <MapHelp k="btn_map_filter_jobs" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="operator-map-filter-couriers"
              onClick={() => setShowCouriers((v) => !v)}
              className={`!min-w-0 h-7 pl-3.5 pr-2.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                showCouriers
                  ? 'bg-[#0E2B33] border-[#14B8A6] text-[#5EEAD4]'
                  : 'bg-[#08121B] border-[#1E3A4E] text-slate-400'
              }`}
            >
              <Truck className="w-3 h-3" /> Kuryerlər ({callouts.length})
            </button>
            <MapHelp k="btn_map_filter_couriers" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="operator-map-filter-markets"
              onClick={() => setShowMarkets((v) => !v)}
              className={`!min-w-0 h-7 pl-3.5 pr-2.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                showMarkets
                  ? 'bg-[#0B2E26] border-[#10B981] text-[#34D399]'
                  : 'bg-[#08121B] border-[#1E3A4E] text-slate-400'
              }`}
            >
              <Store className="w-3 h-3" /> Marketlər ({stores.length})
            </button>
            <MapHelp k="btn_map_filter_markets" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {CITY_PRESETS.map((city) => (
            <div key={city.id} className="relative">
              <button
                type="button"
                data-testid={`operator-map-city-${city.id}`}
                onClick={() => handleCityJump(city.lat, city.lng, city.zoom, city.label)}
                className="!min-w-0 h-6 pl-3 pr-2 rounded-md bg-[#101E2B] hover:bg-[#1A3548] border border-[#1E3A4E] text-[9.5px] font-semibold text-slate-200 cursor-pointer"
              >
                {city.label}
              </button>
              <MapHelp k="btn_map_city_jump" className="-top-0.5 left-0.5" />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <div className="relative">
            <button
              type="button"
              data-testid="operator-map-style-toggle"
              onClick={() => setMapDaylight((v) => !v)}
              className="!min-w-0 h-7 pl-3.5 pr-2 rounded-lg bg-[#101E2B] hover:bg-[#1A3548] border border-[#1E3A4E] text-[10px] font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              {mapDaylight ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3 text-amber-300" />}
              <span>{mapDaylight ? 'Tünd' : 'Gündüz'}</span>
            </button>
            <MapHelp k="btn_map_style" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="operator-map-zoom-in"
              onClick={zoomIn}
              aria-label="Yaxınlaşdır"
              className="!min-w-0 w-7 h-7 pl-1 rounded-lg bg-[#101E2B] hover:bg-[#1A3548] border border-[#1E3A4E] text-slate-100 inline-flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <MapHelp k="btn_map_zoom_in" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="operator-map-zoom-out"
              onClick={zoomOut}
              aria-label="Uzaqlaşdır"
              className="!min-w-0 w-7 h-7 pl-1 rounded-lg bg-[#101E2B] hover:bg-[#1A3548] border border-[#1E3A4E] text-slate-100 inline-flex items-center justify-center cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <MapHelp k="btn_map_zoom_out" />
          </div>

          <div className="relative">
            <button
              type="button"
              data-testid="operator-map-recenter"
              onClick={handleRecenter}
              className="!min-w-0 h-7 pl-3.5 pr-2 rounded-lg bg-[#0E2B33] hover:bg-[#14404C] border border-[#14B8A6]/60 text-[#2DD4BF] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Crosshair className="w-3 h-3" /> Mərkəz
            </button>
            <MapHelp k="btn_map_recenter" />
          </div>
        </div>
      </div>

      {/* Real Interactive Leaflet Map Viewport */}
      <div className="relative w-full h-[460px] lg:h-[520px] rounded-2xl overflow-hidden border border-[#14B8A6]/45 bg-[#08121B]">
        <div
          ref={mapElRef}
          data-testid="operator-leaflet-canvas"
          className="w-full h-full z-0"
          style={{ minHeight: '460px' }}
        />
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[400] px-2.5 py-1 rounded-full bg-[#0A131C]/90 border border-[#1B3548] text-[10px] font-bold text-slate-200 inline-flex items-center gap-1.5 backdrop-blur-xs">
          <MapPin className="w-3 h-3 text-[#14B8A6]" />
          <span>Görünən nöqtələr: {totalVisiblePins} · Real küçə xəritəsi (Zoom/Sürüşmə aktiv)</span>
        </div>
      </div>

      {/* Selected Marker Detail Card */}
      {selectedDetail && (
        <div
          data-testid="operator-map-detail-card"
          className="p-3 rounded-xl bg-[#0D1A26] border text-xs flex flex-wrap items-center justify-between gap-2"
          style={{ borderColor: selectedDetail.accent }}
        >
          <div className="min-w-0">
            <p className="font-extrabold text-white truncate">{selectedDetail.title}</p>
            <p className="text-[10.5px] text-slate-300 truncate">
              {selectedDetail.subtitle} · {selectedDetail.lat.toFixed(5)},{' '}
              {selectedDetail.lng.toFixed(5)}
            </p>
          </div>
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setSelectedDetail(null)}
              className="!min-w-0 h-7 pl-3.5 pr-2.5 rounded-lg bg-[#162939] text-slate-200 text-[10px] font-bold cursor-pointer"
            >
              Bağla
            </button>
            <MapHelp k="btn_map_pin_close" />
          </div>
        </div>
      )}
    </div>
  );
}
