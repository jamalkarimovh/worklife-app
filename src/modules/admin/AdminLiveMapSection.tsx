import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  MapPin,
  Minus,
  Moon,
  Plus,
  Smartphone,
  Store,
  Sun,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import {
  DEFAULT_CLOUD_API_BASE,
} from '../../services/cloudSync.ts';
import {
  pollLiveTelemetryFromServer,
  requestLocalClientGeoOnce,
  type ConnectedDeviceInfo,
} from '../../services/liveTelemetry.ts';
import type {
  CourierCallout,
  JobListing,
  MarketStoreItem,
} from '../../services/worklifeStore.ts';
import type { PublicUserDirectoryEntry } from '../auth/AuthContext.tsx';
import { useLeafletMap } from '../map/hooks/useLeafletMap.ts';
import { AdminCornerHelp } from './adminCornerHelp.tsx';

interface AdminLiveMapSectionProps {
  devices: ConnectedDeviceInfo[];
  focusedDeviceId: string | null;
  onFocusDevice: (deviceId: string | null) => void;
  users: PublicUserDirectoryEntry[];
  onlineUidSet: Set<string>;
  jobs: JobListing[];
  callouts: CourierCallout[];
  stores: MarketStoreItem[];
  onShowToast: (msg: string) => void;
}

const CITY_PRESETS = [
  { id: 'baku', label: 'Bakı', lat: 40.4093, lng: 49.8671, zoom: 12 },
  { id: 'sumqayit', label: 'Sumqayıt', lat: 40.5897, lng: 49.6686, zoom: 13 },
  { id: 'ganja', label: 'Gəncə', lat: 40.6828, lng: 46.3606, zoom: 13 },
  { id: 'shusha', label: 'Şuşa', lat: 39.7581, lng: 46.7506, zoom: 13.5 },
  { id: 'nakhchivan', label: 'Naxçıvan', lat: 39.2089, lng: 45.4122, zoom: 13 },
] as const;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function platformShort(p: ConnectedDeviceInfo['platform']): string {
  if (p === 'android') return 'AND';
  if (p === 'apple') return 'IOS';
  return 'PC';
}

function platformTitle(p: ConnectedDeviceInfo['platform']): string {
  if (p === 'android') return 'Android Mobil';
  if (p === 'apple') return 'Apple iOS / Mac';
  return 'PC / Web Browser';
}

export function AdminLiveMapSection({
  devices,
  focusedDeviceId,
  onFocusDevice,
  users,
  onlineUidSet,
  jobs,
  callouts,
  stores,
  onShowToast,
}: AdminLiveMapSectionProps) {
  const [showDevices, setShowDevices] = useState(true);
  const [showJobs, setShowJobs] = useState(true);
  const [showCouriers, setShowCouriers] = useState(true);
  const [showMarkets, setShowMarkets] = useState(true);
  const [mapDaylight, setMapDaylight] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const lastFocusedKeyRef = useRef<string | null>(null);

  const focusedDevice = focusedDeviceId
    ? devices.find((d) => d.clientId === focusedDeviceId) ?? null
    : null;
  const onlineUsersCount = users.filter((u) => onlineUidSet.has(u.uid)).length;

  const { mapElRef, mapRef, layersRef, mapReadyVersion, zoomIn, zoomOut } = useLeafletMap({
    initialCenter: focusedDevice
      ? { lat: focusedDevice.lat, lng: focusedDevice.lng }
      : { lat: 40.4093, lng: 49.8671 },
    pickingBoltLocation: false,
    onPickedCenterChange: () => {},
    theme: mapDaylight ? 'light' : 'dark',
    persistenceKey: 'admin_live_devices_map',
    mountKey: 'admin_live_map',
  });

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

  // Focus map camera ONLY when focusedDeviceId or its real coords actually change (never interrupt manual wheel zoom)
  useEffect(() => {
    if (!focusedDevice || !mapRef.current) {
      lastFocusedKeyRef.current = null;
      return;
    }
    const nextKey = `${focusedDevice.clientId}:${focusedDevice.lat}:${focusedDevice.lng}`;
    if (lastFocusedKeyRef.current === nextKey) return;
    lastFocusedKeyRef.current = nextKey;
    try {
      mapRef.current.setView([focusedDevice.lat, focusedDevice.lng], 15, { animate: true });
    } catch {
      // Safe in jsdom
    }
  }, [focusedDevice, mapReadyVersion, mapRef]);

  const handleRequestPreciseGps = () => {
    setGpsLoading(true);
    void requestLocalClientGeoOnce(true).then((coords) => {
      void pollLiveTelemetryFromServer(DEFAULT_CLOUD_API_BASE);
      setGpsLoading(false);
      if (coords) {
        onShowToast(`Dəqiq GPS yeniləndi: ${coords.lat}, ${coords.lng}`);
      } else {
        onShowToast('GPS icazəsi verilmədi — IP mövqeyi istifadə edilir');
      }
    });
  };

  const geoAccuracyBadge = (geoSource: ConnectedDeviceInfo['geoSource']) => {
    if (geoSource === 'gps') {
      return (
        <span className="px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-[8.5px] font-bold">
          Dəqiq GPS
        </span>
      );
    }
    if (geoSource === 'ip_estimate') {
      return (
        <span className="px-1.5 py-0.5 rounded bg-sky-950/80 border border-sky-500/50 text-sky-300 text-[8.5px] font-bold">
          IP Mövqe
        </span>
      );
    }
    return (
      <span className="px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-500/50 text-amber-300 text-[8.5px] font-bold">
        Lokal
      </span>
    );
  };

  // Plot connected devices, jobs, couriers, markets
  useEffect(() => {
    const layers = layersRef.current;
    const map = mapRef.current;
    if (!layers || !map) return;

    const safeClear = (g: L.LayerGroup) => {
      try {
        g.clearLayers();
      } catch {
        // Safe in jsdom
      }
    };

    safeClear(layers.userLayer);
    safeClear(layers.jobsLayer);
    safeClear(layers.couriersLayer);
    safeClear(layers.marketsLayer);

    if (showDevices) {
      for (const dev of devices) {
        const isFocused = focusedDevice?.clientId === dev.clientId;
        const bg =
          dev.platform === 'android'
            ? '#10B981'
            : dev.platform === 'apple'
              ? '#A855F7'
              : '#0EA5E9';
        const ring = isFocused
          ? 'box-shadow:0 0 0 6px rgba(250,204,21,0.45),0 2px 12px rgba(0,0,0,0.65);border:3px solid #FACC15;'
          : 'box-shadow:0 2px 10px rgba(0,0,0,0.5);border:2px solid #fff;';
        const icon = L.divIcon({
          className: 'wl-admin-dev-pin',
          iconSize: isFocused ? [36, 36] : [30, 30],
          iconAnchor: isFocused ? [18, 18] : [15, 15],
          html: `<div style="width:${isFocused ? 36 : 30}px;height:${isFocused ? 36 : 30}px;border-radius:9999px;background:${bg};${ring}display:flex;align-items:center;justify-content:center;color:#04101B;font-size:9px;font-weight:900;">${escapeHtml(platformShort(dev.platform))}</div>`,
        });
        const marker = L.marker([dev.lat, dev.lng], { icon });
        marker.bindTooltip(`${platformTitle(dev.platform)} · IP: ${dev.ip}`, { direction: 'top' });
        marker.on('click', () => {
          onFocusDevice(dev.clientId);
        });
        marker.addTo(layers.userLayer);
      }
    }

    if (showJobs) {
      for (const job of jobs.filter((j) => j.status === 'open' || j.status === 'assigned')) {
        const color = job.urgent ? '#EF4444' : '#F59E0B';
        const icon = L.divIcon({
          className: 'wl-admin-job-pin',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
          html: `<div style="width:24px;height:24px;border-radius:9999px;background:${color};border:2px solid #fff;display:flex;align-items:center;justify-content:center;color:#0A131C;font-size:9px;font-weight:900;">#${escapeHtml(String(job.jobNumber).slice(-2))}</div>`,
        });
        L.marker([job.exactCoords.lat, job.exactCoords.lng], { icon })
          .bindTooltip(`Elan #${job.jobNumber} · ${job.title}`, { direction: 'top' })
          .addTo(layers.jobsLayer);
      }
    }

    if (showCouriers) {
      for (const c of callouts) {
        const icon = L.divIcon({
          className: 'wl-admin-courier-pin',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
          html: `<div style="width:24px;height:24px;border-radius:9999px;background:#14B8A6;border:2px solid #fff;display:flex;align-items:center;justify-content:center;color:#042024;font-size:9px;font-weight:900;">K</div>`,
        });
        L.marker([c.courierCoords.lat, c.courierCoords.lng], { icon })
          .bindTooltip(`Kuryer: ${c.courierName} (${c.courierPlate})`, { direction: 'top' })
          .addTo(layers.couriersLayer);
      }
    }

    if (showMarkets) {
      for (const s of stores) {
        if (!s.coords) continue;
        const icon = L.divIcon({
          className: 'wl-admin-market-pin',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
          html: `<div style="width:24px;height:24px;border-radius:8px;background:#F97316;border:2px solid #fff;display:flex;align-items:center;justify-content:center;color:#fff;font-size:9px;font-weight:900;">M</div>`,
        });
        L.marker([s.coords.lat, s.coords.lng], { icon })
          .bindTooltip(`Market: ${s.name}`, { direction: 'top' })
          .addTo(layers.marketsLayer);
      }
    }
  }, [
    devices,
    focusedDevice,
    jobs,
    callouts,
    stores,
    showDevices,
    showJobs,
    showCouriers,
    showMarkets,
    mapReadyVersion,
    layersRef,
    mapRef,
    onFocusDevice,
  ]);

  const jumpCity = (lat: number, lng: number, zoom: number, label: string) => {
    try {
      mapRef.current?.setView([lat, lng], zoom, { animate: true });
      onShowToast(`Xəritə mərkəzi: ${label}`);
    } catch {
      // Safe in jsdom
    }
  };

  return (
    <div
      data-testid="admin-live-map-section"
      className="relative rounded-2xl bg-[#0C1626] border border-[#243B5A] p-3 pl-5 space-y-2.5"
    >
      <AdminCornerHelp k="admin_map_section" className="top-1.5 left-1.5" />

      {/* Top Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1A2F49]">
        <div className="flex flex-wrap items-center gap-2">
          <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
          <h3 className="font-display text-xs font-black uppercase tracking-wider text-white">
            Canlı Cihaz &amp; Əməliyyat Xəritəsi
          </h3>
          <span className="px-2 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-[9.5px] font-bold">
            {devices.length} qoşulu cihaz · {onlineUsersCount} onlayn hesab
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'dev', label: `Cihaz (${devices.length})`, active: showDevices, toggle: () => setShowDevices((v) => !v), icon: Smartphone },
            { id: 'job', label: `Elan (${jobs.length})`, active: showJobs, toggle: () => setShowJobs((v) => !v), icon: Wrench },
            { id: 'cur', label: `Kuryer (${callouts.length})`, active: showCouriers, toggle: () => setShowCouriers((v) => !v), icon: Truck },
            { id: 'mkt', label: `Market (${stores.length})`, active: showMarkets, toggle: () => setShowMarkets((v) => !v), icon: Store },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={btn.toggle}
                className={`!min-w-0 h-7 px-2 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                  btn.active
                    ? 'bg-sky-600/30 border-sky-400/70 text-sky-100'
                    : 'bg-[#08121E] border-slate-700 text-slate-400'
                }`}
              >
                <Icon className="w-3 h-3" /> {btn.label}
              </button>
            );
          })}
          <button
            type="button"
            data-testid="admin-map-refresh-gps-btn"
            onClick={handleRequestPreciseGps}
            className="!min-w-0 h-7 px-2 rounded-lg bg-emerald-600/30 border border-emerald-400/70 text-emerald-200 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <Crosshair className="w-3 h-3" />
            {gpsLoading ? 'Axtarılır...' : 'Dəqiq GPS Yenilə'}
          </button>
          <button
            type="button"
            onClick={() => setMapDaylight((v) => !v)}
            className="!min-w-0 h-7 px-2 rounded-lg bg-[#08121E] border border-slate-700 text-amber-300 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            {mapDaylight ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
            {mapDaylight ? 'Gecə' : 'Gündüz'}
          </button>
        </div>
      </div>

      {/* City Preset Jump Row */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CITY_PRESETS.map((city) => (
          <button
            key={city.id}
            type="button"
            onClick={() => jumpCity(city.lat, city.lng, city.zoom, city.label)}
            className="!min-w-0 h-6 px-2.5 rounded-full bg-[#111B2E] border border-slate-700 hover:border-emerald-400/60 text-slate-200 text-[9.5px] font-bold cursor-pointer"
          >
            {city.label}
          </button>
        ))}
      </div>

      {/* Focused Device Banner */}
      {focusedDevice && (
        <div
          data-testid="admin-map-focused-device"
          className="rounded-xl bg-[#0B2420] border border-emerald-400/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Crosshair className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
              <span className="font-black text-white">
                {platformTitle(focusedDevice.platform)}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-900 border border-emerald-400/60 font-mono text-[10px] text-emerald-300">
                IP: {focusedDevice.ip}
              </span>
              <span className="text-[10px] text-slate-300">{focusedDevice.cityLabel}</span>
            </div>
            <p className="text-[10px] font-mono text-slate-400">
              {focusedDevice.userAgentShort} · ID: {focusedDevice.clientId} · ({focusedDevice.lat}, {focusedDevice.lng})
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => jumpCity(focusedDevice.lat, focusedDevice.lng, 14, focusedDevice.ip)}
              className="!min-w-0 h-7 px-2.5 rounded-lg bg-emerald-600/35 border border-emerald-400 text-emerald-100 text-[10px] font-black cursor-pointer"
            >
              Mərkəzə Al
            </button>
            <button
              type="button"
              onClick={() => onFocusDevice(null)}
              aria-label="Seçimi təmizlə"
              className="!min-w-0 h-7 w-7 rounded-lg bg-slate-800 border border-slate-600 text-slate-300 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Split: Leaflet Map + Connected Devices List */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.9fr_1fr] gap-2.5 items-stretch">
        <div className="relative rounded-xl overflow-hidden border border-[#1C304A] min-h-[420px] lg:min-h-[490px] bg-[#07101C]">
          <div
            ref={mapElRef}
            data-testid="admin-leaflet-map-container"
            className="w-full h-full min-h-[420px] lg:min-h-[490px]"
          />
          <div className="absolute right-2.5 bottom-3 z-[450] flex flex-col gap-1">
            <button
              type="button"
              onClick={zoomIn}
              aria-label="Yaxınlaşdır"
              className="!min-w-0 w-8 h-8 rounded-lg bg-[#0B1520]/90 border border-slate-600 text-white flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={zoomOut}
              aria-label="Uzaqlaşdır"
              className="!min-w-0 w-8 h-8 rounded-lg bg-[#0B1520]/90 border border-slate-600 text-white flex items-center justify-center cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Connected Devices & IP Panel */}
        <div
          data-testid="admin-map-devices-list"
          className="rounded-xl bg-[#07101C] border border-[#1C304A] p-2.5 flex flex-col gap-2 max-h-[490px] overflow-y-auto wl-desktop-scroll"
        >
          <p className="text-[10.5px] font-black uppercase tracking-wide text-sky-300 inline-flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5" />
            Qoşulu Cihazlar &amp; IP ({devices.length})
          </p>
          {devices.length === 0 ? (
            <p className="text-[11px] text-slate-400">Hazırda aktiv cihaz yoxdur.</p>
          ) : (
            devices.map((dev) => {
              const isSelected = focusedDevice?.clientId === dev.clientId;
              return (
                <div
                  key={dev.clientId}
                  className={`p-2.5 rounded-xl border space-y-1.5 text-[10.5px] ${
                    isSelected
                      ? 'bg-[#0B2420] border-emerald-400/80'
                      : 'bg-[#0E1729] border-slate-700/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-white truncate">
                      {platformTitle(dev.platform)}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {geoAccuracyBadge(dev.geoSource)}
                      <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-600 font-mono text-[9.5px] text-emerald-300">
                        {dev.ip}
                      </span>
                    </div>
                  </div>
                  <p className="text-[9.5px] text-slate-400 truncate">
                    {dev.userAgentShort} · {dev.cityLabel}
                  </p>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-mono text-[9px] text-slate-500">
                      {dev.lat}, {dev.lng}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onFocusDevice(dev.clientId);
                        onShowToast(`Xəritədə fokuslandı: ${dev.ip}`);
                      }}
                      className="!min-w-0 h-6 px-2 rounded-lg bg-sky-600/30 border border-sky-400/60 text-sky-100 text-[9.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MapPin className="w-2.5 h-2.5" /> Xəritədə Göstər
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
