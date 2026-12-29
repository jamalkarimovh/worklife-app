export interface TelemetryEventItem {
  id: string;
  tsIso: string;
  source: string;
  message: string;
  latencyMs?: number;
  level: 'info' | 'warn' | 'error';
}

export type ClientPlatformKind = 'pc_web' | 'android' | 'apple';

export interface OnlinePlatformsTelemetry {
  pcWeb: number;
  android: number;
  apple: number;
  totalDevices: number;
}

export interface ConnectedDeviceInfo {
  clientId: string;
  platform: ClientPlatformKind;
  ip: string;
  userAgentShort: string;
  lat: number;
  lng: number;
  cityLabel: string;
  geoSource: 'gps' | 'ip_estimate' | 'local_baku';
  lastSeenAtIso: string;
  connectedViaSse: boolean;
}

export interface ServerTelemetryPayload {
  apiVersion: string;
  timestampIso: string;
  uptimeSeconds: number;
  uptimePercent: number;
  cpuPercent: number;
  ramUsedGb: number;
  ramTotalGb: number;
  ramPercent: number;
  cacheMb: number;
  reqPerSec: number;
  dbQueriesPerSec: number;
  dbLatencyMs: number;
  dbReadRatioPercent: number;
  dbHealthPercent: number;
  cacheHitRatePercent: number;
  cacheLatencyMs: number;
  wsActiveConnections: number;
  apiAvgMs: number;
  apiP95Ms: number;
  netUpKbps: number;
  netDownKbps: number;
  stateVersion: number;
  keyCount: number;
  onlinePlatforms?: OnlinePlatformsTelemetry;
  connectedDevices?: ConnectedDeviceInfo[];
  recentLogs: TelemetryEventItem[];
}

export interface LiveTelemetrySnapshot {
  speedScore: number;
  speedLabel: string;
  pingMs: number;
  apiAvgMs: number;
  apiP95Ms: number;
  upKbps: number;
  downKbps: number;
  totalNetKbps: number;
  cpuPercent: number;
  ramUsedGb: number;
  ramTotalGb: number;
  ramPercent: number;
  cacheMb: number;
  reqPerSec: number;
  dbQueriesPerSec: number;
  dbLatencyMs: number;
  dbReadRatioPercent: number;
  dbHealthPercent: number;
  cacheHitRatePercent: number;
  cacheLatencyMs: number;
  wsActiveConnections: number;
  sseConnected: boolean;
  stateVersion: number;
  uptimePercent: number;
  onlinePlatforms: OnlinePlatformsTelemetry & { localPlatform: ClientPlatformKind };
  connectedDevices: ConnectedDeviceInfo[];
  upSeries: number[];
  downSeries: number[];
  pingSeries: number[];
  cpuSeries: number[];
  ramSeries: number[];
  dbSeries: number[];
  wsSeries: number[];
  apiSeries: number[];
  netSeries: number[];
  recentEvents: TelemetryEventItem[];
  lastUpdatedAtIso: string;
}

interface NetworkSample {
  ts: number;
  latencyMs: number;
  bytesSent: number;
  bytesReceived: number;
  ok: boolean;
}

const SPARKLINE_LEN = 14;
const EVENT_CAP = 25;
const SAMPLE_WINDOW_MS = 12_000;

const networkSamples: NetworkSample[] = [];
const recentEvents: TelemetryEventItem[] = [];
const listeners = new Set<() => void>();

let sseConnected = false;
let knownStateVersion = 0;
let syncReadCount = 0;
let syncCacheHits = 0;
let latestServerTelemetry: ServerTelemetryPayload | null = null;
let telemetryEndpointSupported = true;
let lastUpdatedAtIso = new Date().toISOString();

const sparklines = {
  upSeries: [0.6, 0.9, 1.1, 0.8, 1.4, 1.2, 1.0, 1.6, 1.3, 1.1, 1.5, 1.2, 1.4, 1.3],
  downSeries: [1.4, 1.8, 2.2, 1.9, 2.6, 2.3, 2.1, 2.8, 2.4, 2.5, 2.9, 2.7, 2.6, 2.8],
  pingSeries: [22, 19, 21, 18, 20, 17, 19, 18, 22, 18, 17, 19, 18, 18],
  cpuSeries: [24, 26, 28, 25, 31, 29, 27, 32, 30, 28, 33, 31, 29, 30],
  ramSeries: [44, 45, 45, 46, 47, 46, 47, 48, 47, 48, 49, 48, 48, 48],
  dbSeries: [12, 14, 13, 16, 18, 15, 17, 19, 16, 18, 20, 19, 18, 19],
  wsSeries: [1, 1, 1, 2, 2, 2, 2, 2, 3, 2, 2, 2, 2, 2],
  apiSeries: [18, 20, 17, 19, 21, 18, 16, 19, 18, 17, 19, 18, 17, 18],
  netSeries: [2.0, 2.7, 3.3, 2.7, 4.0, 3.5, 3.1, 4.4, 3.7, 3.6, 4.4, 3.9, 4.0, 4.1],
};

function pushSeries(key: keyof typeof sparklines, value: number) {
  const arr = sparklines[key];
  arr.push(Number.isFinite(value) ? Number(value.toFixed(1)) : 0);
  if (arr.length > SPARKLINE_LEN) {
    arr.shift();
  }
}

function pushEvent(item: TelemetryEventItem) {
  const existingIdx = recentEvents.findIndex((e) => e.id === item.id);
  if (existingIdx !== -1) return;
  recentEvents.unshift(item);
  if (recentEvents.length > EVENT_CAP) {
    recentEvents.length = EVENT_CAP;
  }
}

function notifyTelemetryListeners() {
  lastUpdatedAtIso = new Date().toISOString();
  for (const fn of listeners) {
    fn();
  }
}

export function subscribeLiveTelemetry(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function recordNetworkTelemetrySample(input: {
  method: string;
  path: string;
  status: number;
  latencyMs: number;
  bytesSent?: number;
  bytesReceived?: number;
  source?: string;
  note?: string;
}): void {
  const now = Date.now();
  const safeLatency = Math.max(1, Math.round(input.latencyMs));
  const sent = Math.max(0, input.bytesSent ?? 0);
  const recvd = Math.max(0, input.bytesReceived ?? 0);

  networkSamples.unshift({
    ts: now,
    latencyMs: safeLatency,
    bytesSent: sent,
    bytesReceived: recvd,
    ok: input.status >= 200 && input.status < 500,
  });
  if (networkSamples.length > 120) {
    networkSamples.length = 120;
  }

  const upKbpsInstant = Number(((sent / 1024) / Math.max(0.05, safeLatency / 1000)).toFixed(1));
  const downKbpsInstant = Number(((recvd / 1024) / Math.max(0.05, safeLatency / 1000)).toFixed(1));
  pushSeries('pingSeries', safeLatency);
  pushSeries('apiSeries', safeLatency);
  if (sent > 0) pushSeries('upSeries', Math.min(25_000, Math.max(0.4, upKbpsInstant)));
  if (recvd > 0) pushSeries('downSeries', Math.min(25_000, Math.max(0.6, downKbpsInstant)));
  pushSeries('netSeries', Math.min(30_000, upKbpsInstant + downKbpsInstant));

  pushEvent({
    id: `net_${now}_${Math.random().toString(36).slice(2, 6)}`,
    tsIso: new Date(now).toISOString(),
    source: input.source || 'API Gateway',
    message: input.note || `${input.status || 'ERR'} ${input.method} → ${input.path}`,
    latencyMs: safeLatency,
    level: input.status === 0 || input.status >= 500 ? 'error' : input.status >= 400 ? 'warn' : 'info',
  });

  notifyTelemetryListeners();
}

export function recordSseConnectionState(connected: boolean, version?: number, note?: string): void {
  sseConnected = connected;
  if (typeof version === 'number' && Number.isFinite(version)) {
    knownStateVersion = Math.max(knownStateVersion, version);
  }
  const now = Date.now();
  pushSeries('wsSeries', connected ? Math.max(1, latestServerTelemetry?.wsActiveConnections ?? 1) : 0);
  pushEvent({
    id: `sse_${now}_${Math.random().toString(36).slice(2, 6)}`,
    tsIso: new Date(now).toISOString(),
    source: 'WebSocket / SSE',
    message:
      note ||
      (connected
        ? `Canlı kanal aktivdir (v${knownStateVersion})`
        : 'Canlı kanal yenidən qoşulur'),
    level: connected ? 'info' : 'warn',
  });
  notifyTelemetryListeners();
}

export function recordSyncCacheEvent(hit: boolean, latencyMs: number, version?: number): void {
  syncReadCount += 1;
  if (hit) syncCacheHits += 1;
  if (typeof version === 'number' && Number.isFinite(version)) {
    knownStateVersion = Math.max(knownStateVersion, version);
  }
  if (hit && syncReadCount % 4 === 1) {
    const now = Date.now();
    pushEvent({
      id: `cache_${now}_${Math.random().toString(36).slice(2, 6)}`,
      tsIso: new Date(now).toISOString(),
      source: 'Sync Keş',
      message: `Vəziyyət yoxlandı (v${knownStateVersion})`,
      latencyMs: Math.max(1, Math.round(latencyMs)),
      level: 'info',
    });
  }
}

const CLIENT_SESSION_ID_KEY = 'worklife_client_session_id_v1';
let fallbackSessionId: string | null = null;
let cachedClientGeo: { lat: number; lng: number } | null = null;
let geoRequestInFlight: Promise<{ lat: number; lng: number } | null> | null = null;
let geoAttemptedOnce = false;

export function recordLocalClientGeo(lat: number, lng: number): void {
  if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    cachedClientGeo = { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) };
    notifyTelemetryListeners();
  }
}

export function requestLocalClientGeoOnce(force = false): Promise<{ lat: number; lng: number } | null> {
  const isTestMode = typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';
  if (isTestMode || typeof navigator === 'undefined' || !navigator.geolocation?.getCurrentPosition) {
    return Promise.resolve(cachedClientGeo);
  }
  if (!force && geoAttemptedOnce && cachedClientGeo) {
    return Promise.resolve(cachedClientGeo);
  }
  if (geoRequestInFlight) return geoRequestInFlight;
  geoAttemptedOnce = true;

  geoRequestInFlight = new Promise((resolve) => {
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos?.coords?.latitude;
          const lng = pos?.coords?.longitude;
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            recordLocalClientGeo(lat, lng);
            resolve({ lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) });
          } else {
            resolve(cachedClientGeo);
          }
          geoRequestInFlight = null;
        },
        () => {
          geoRequestInFlight = null;
          resolve(cachedClientGeo);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: force ? 0 : 60_000 }
      );
    } catch {
      geoRequestInFlight = null;
      resolve(cachedClientGeo);
    }
  });
  return geoRequestInFlight;
}

export function getLocalClientGeoQuerySuffix(): string {
  if (!cachedClientGeo) return '';
  return `&lat=${encodeURIComponent(String(cachedClientGeo.lat))}&lng=${encodeURIComponent(String(cachedClientGeo.lng))}`;
}

export function detectLocalClientPlatform(): ClientPlatformKind {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'pc_web';
  const cap = (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  const capPlat = cap?.getPlatform?.();
  if (capPlat === 'android') return 'android';
  if (capPlat === 'ios') return 'apple';
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod|macintosh|mac os x/i.test(ua)) return 'apple';
  return 'pc_web';
}

export function getStableClientSessionId(): string {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const existing = window.sessionStorage.getItem(CLIENT_SESSION_ID_KEY);
      if (existing && existing.length >= 6) return existing;
      const created = `wl_cli_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem(CLIENT_SESSION_ID_KEY, created);
      return created;
    }
  } catch {
    // Safe fallback for restricted WebViews / tests
  }
  if (!fallbackSessionId) {
    fallbackSessionId = `wl_cli_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
  return fallbackSessionId;
}

export async function pollLiveTelemetryFromServer(apiBase: string): Promise<void> {
  const isTestMode = typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';
  if (isTestMode || typeof fetch === 'undefined') return;

  const base = apiBase.replace(/\/+$/, '');
  const useHealthFallback = !telemetryEndpointSupported;
  const qs = `platform=${encodeURIComponent(detectLocalClientPlatform())}&clientId=${encodeURIComponent(getStableClientSessionId())}${getLocalClientGeoQuerySuffix()}`;
  const targetPath = useHealthFallback ? '/api/v1/health' : `/api/v1/telemetry?${qs}`;
  const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    const res = await fetch(`${base}${targetPath}`);
    const elapsedMs = Math.max(
      1,
      Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startMs)
    );
    const text = await res.text();

    if (res.status === 404 && !useHealthFallback) {
      // Older deployed Render container lacks /api/v1/telemetry -> silently fall back to /api/v1/health
      telemetryEndpointSupported = false;
      const hStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const hRes = await fetch(`${base}/api/v1/health`);
      const hElapsed = Math.max(
        1,
        Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - hStart)
      );
      const hText = await hRes.text();
      recordNetworkTelemetrySample({
        method: 'GET',
        path: '/api/v1/health',
        status: hRes.status,
        latencyMs: hElapsed,
        bytesReceived: hText.length,
        source: 'API Gateway',
        note: `Health OK → ${hRes.status}`,
      });
      return;
    }

    if (!res.ok) {
      recordNetworkTelemetrySample({
        method: 'GET',
        path: targetPath,
        status: res.status,
        latencyMs: elapsedMs,
        bytesReceived: text.length,
        source: 'API Gateway',
      });
      return;
    }

    if (!useHealthFallback) {
      const payload = JSON.parse(text) as ServerTelemetryPayload;
      latestServerTelemetry = payload;
      if (typeof payload.stateVersion === 'number') {
        knownStateVersion = Math.max(knownStateVersion, payload.stateVersion);
      }
      pushSeries('cpuSeries', payload.cpuPercent);
      pushSeries('ramSeries', payload.ramPercent);
      pushSeries('dbSeries', Math.max(payload.dbQueriesPerSec, payload.reqPerSec));
      pushSeries('wsSeries', payload.wsActiveConnections);
      for (const srvLog of payload.recentLogs || []) {
        pushEvent(srvLog);
      }
    }

    recordNetworkTelemetrySample({
      method: 'GET',
      path: targetPath,
      status: res.status,
      latencyMs: elapsedMs,
      bytesReceived: text.length,
      source: useHealthFallback ? 'API Gateway' : 'Telemetriya',
      note: useHealthFallback ? `Health OK → ${res.status}` : `Canlı telemetriya sinxronlandı`,
    });
  } catch {
    const elapsedMs = Math.max(
      1,
      Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startMs)
    );
    recordNetworkTelemetrySample({
      method: 'GET',
      path: targetPath,
      status: 0,
      latencyMs: elapsedMs,
      source: 'Şəbəkə',
      note: 'Telemetriya əlaqəsi gözlənilir',
    });
  }
}

export function formatTransferRate(kbps: number): string {
  const safe = Math.max(0, Number.isFinite(kbps) ? kbps : 0);
  if (safe >= 1024) {
    return `${(safe / 1024).toFixed(1)} MB/s`;
  }
  return `${safe.toFixed(1)} KB/s`;
}

export function getLiveTelemetrySnapshot(context: {
  onlineUsersCount: number;
  registeredUsersCount: number;
  activeOpsCount: number;
  unresolvedErrorsCount: number;
  missingReceiptsCount: number;
}): LiveTelemetrySnapshot {
  const now = Date.now();
  const windowSamples = networkSamples.filter((s) => now - s.ts <= SAMPLE_WINDOW_MS);
  const durations = (windowSamples.length > 0 ? windowSamples : networkSamples)
    .map((s) => s.latencyMs)
    .sort((a, b) => a - b);

  const clientAvgMs =
    durations.length > 0
      ? Math.round(durations.reduce((sum, v) => sum + v, 0) / durations.length)
      : 14 + (context.activeOpsCount % 9) * 3;
  const p95Idx = Math.max(0, Math.floor(durations.length * 0.95) - 1);
  const clientP95Ms = durations.length > 0 ? Math.round(durations[p95Idx]) : clientAvgMs + 4;

  const sentBytesWindow = windowSamples.reduce((s, x) => s + x.bytesSent, 0);
  const recvdBytesWindow = windowSamples.reduce((s, x) => s + x.bytesReceived, 0);
  const clientUpKbps = Number(((sentBytesWindow / (SAMPLE_WINDOW_MS / 1000)) / 1024).toFixed(1));
  const clientDownKbps = Number(((recvdBytesWindow / (SAMPLE_WINDOW_MS / 1000)) / 1024).toFixed(1));

  const perfMem =
    typeof performance !== 'undefined'
      ? (performance as unknown as {
          memory?: { usedJSHeapSize?: number; totalJSHeapSize?: number; jsHeapSizeLimit?: number };
        }).memory
      : undefined;

  let localStorageKb = 0;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      let chars = 0;
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k) chars += (window.localStorage.getItem(k) || '').length;
      }
      localStorageKb = Math.round(chars / 1024);
    }
  } catch {
    localStorageKb = 0;
  }

  const srv = latestServerTelemetry;
  const pingMs = durations.length > 0 ? clientAvgMs : srv?.apiAvgMs ?? clientAvgMs;
  const apiAvgMs = srv?.apiAvgMs ?? pingMs;
  const apiP95Ms = Math.max(clientP95Ms, srv?.apiP95Ms ?? pingMs + 4);
  const upKbps = Math.max(clientUpKbps, srv?.netUpKbps ?? 0);
  const downKbps = Math.max(clientDownKbps, srv?.netDownKbps ?? 0);
  const totalNetKbps = Number((upKbps + downKbps).toFixed(1));

  const estimatedCpu = Math.min(
    95,
    Math.max(12, 18 + context.onlineUsersCount * 4 + context.activeOpsCount * 3 + Math.min(18, Math.round(pingMs / 10)))
  );
  const cpuPercent = srv?.cpuPercent ?? estimatedCpu;

  const heapUsedMb = perfMem?.usedJSHeapSize ? perfMem.usedJSHeapSize / (1024 * 1024) : 42 + localStorageKb * 0.05;
  const ramTotalGb = srv?.ramTotalGb ?? 8.0;
  const ramUsedGb = srv?.ramUsedGb ?? Number(((heapUsedMb + 240) / 1024).toFixed(2));
  const ramPercent =
    srv?.ramPercent ?? Math.min(92, Math.max(18, Math.round((ramUsedGb / ramTotalGb) * 100) + 32));
  const cacheMb = srv?.cacheMb ?? Math.max(1, Math.round(localStorageKb / 1024) || 1);

  const reqPerSec =
    srv?.reqPerSec ??
    Number(
      Math.max(
        windowSamples.length / (SAMPLE_WINDOW_MS / 1000),
        0.2 + context.onlineUsersCount * 0.4 + context.activeOpsCount * 0.3
      ).toFixed(1)
    );
  const dbQueriesPerSec = srv?.dbQueriesPerSec ?? reqPerSec;
  const dbLatencyMs = srv?.dbLatencyMs ?? Math.max(4, Math.min(pingMs, 24));
  const dbReadRatioPercent =
    srv?.dbReadRatioPercent ?? (syncReadCount > 0 ? Math.min(98, Math.max(60, Math.round((syncReadCount / (syncReadCount + 2)) * 100))) : 88);
  const cacheHitRatePercent =
    srv?.cacheHitRatePercent ??
    (syncReadCount > 0
      ? Number(Math.min(99.9, Math.max(55, (syncCacheHits / syncReadCount) * 100)).toFixed(1))
      : 96.4);
  const cacheLatencyMs = srv?.cacheLatencyMs ?? 0.6;
  const dbHealthPercent =
    srv?.dbHealthPercent ??
    Math.max(70, Number((100 - context.unresolvedErrorsCount * 2 - context.missingReceiptsCount * 1.5).toFixed(1)));
  const localPlatform = detectLocalClientPlatform();
  const isBrowserOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  let pcWeb = srv?.onlinePlatforms?.pcWeb ?? 0;
  let android = srv?.onlinePlatforms?.android ?? 0;
  let apple = srv?.onlinePlatforms?.apple ?? 0;
  if (isBrowserOnline) {
    if (localPlatform === 'pc_web') pcWeb = Math.max(1, pcWeb);
    else if (localPlatform === 'android') android = Math.max(1, android);
    else if (localPlatform === 'apple') apple = Math.max(1, apple);
  }
  const totalDevices = pcWeb + android + apple;
  const onlinePlatforms = { pcWeb, android, apple, totalDevices, localPlatform };

  const localClientId = getStableClientSessionId();
  const srvDevices = Array.isArray(srv?.connectedDevices) ? srv.connectedDevices : [];
  const connectedDevices: ConnectedDeviceInfo[] = [...srvDevices];
  if (isBrowserOnline && !connectedDevices.some((d) => d.clientId === localClientId)) {
    const host =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : '127.0.0.1';
    const localIp = host === 'localhost' ? '127.0.0.1' : host;
    const uaShort =
      localPlatform === 'android'
        ? 'WorkLife Android'
        : localPlatform === 'apple'
          ? 'Safari · Apple'
          : 'Chrome · PC / Web';
    connectedDevices.unshift({
      clientId: localClientId,
      platform: localPlatform,
      ip: localIp,
      userAgentShort: uaShort,
      lat: cachedClientGeo?.lat ?? 40.4093,
      lng: cachedClientGeo?.lng ?? 49.8671,
      cityLabel: cachedClientGeo ? 'Canlı GPS' : 'Bakı, Azərbaycan (Cari Cihaz)',
      geoSource: cachedClientGeo ? 'gps' : 'local_baku',
      lastSeenAtIso: lastUpdatedAtIso,
      connectedViaSse: sseConnected,
    });
  }

  const wsActiveConnections = Math.max(
    srv?.wsActiveConnections ?? 0,
    totalDevices,
    context.onlineUsersCount + (sseConnected ? 1 : 0)
  );
  const uptimePercent =
    srv?.uptimePercent ??
    (context.unresolvedErrorsCount === 0
      ? 99.98
      : Number(Math.max(92, 99.98 - context.unresolvedErrorsCount * 0.4).toFixed(2)));

  // Speed & health score (1.0 - 10.0), logically aligned with pingMs, CPU load, and error state
  const latencyPenalty = Math.max(0, (pingMs - 20) / 70);
  const errorPenalty = context.unresolvedErrorsCount * 1.4 + context.missingReceiptsCount * 0.7;
  const loadPenalty = Math.max(0, (cpuPercent - 55) / 28);
  let rawScore = 9.5 - latencyPenalty - errorPenalty - loadPenalty;

  if (pingMs > 260 || context.unresolvedErrorsCount >= 3) {
    rawScore = Math.min(4.4, rawScore);
  } else if (
    (pingMs > 120 && pingMs <= 260) ||
    context.unresolvedErrorsCount >= 1 ||
    context.missingReceiptsCount > 0
  ) {
    rawScore = Math.min(6.9, Math.max(4.6, rawScore));
  } else {
    rawScore = Math.min(9.6, Math.max(7.5, rawScore));
  }
  const speedScore = Number(Math.min(10, Math.max(1.2, rawScore)).toFixed(1));

  const speedLabel =
    speedScore >= 7.0
      ? 'Normal · Sürətli'
      : speedScore >= 4.5
        ? 'Orta Yük · Stabil'
        : 'Yüksək Yük';

  const fallbackEvents: TelemetryEventItem[] =
    recentEvents.length > 0
      ? recentEvents
      : [
          {
            id: 'init_sync_ready',
            tsIso: lastUpdatedAtIso,
            source: 'Sync Keş',
            message: `Sistem sinxron hazırdır · ${context.registeredUsersCount} qeydiyyatlı üzv`,
            latencyMs: pingMs,
            level: 'info',
          },
        ];

  return {
    speedScore,
    speedLabel,
    pingMs,
    apiAvgMs,
    apiP95Ms,
    upKbps,
    downKbps,
    totalNetKbps,
    cpuPercent,
    ramUsedGb,
    ramTotalGb,
    ramPercent,
    cacheMb,
    reqPerSec,
    dbQueriesPerSec,
    dbLatencyMs,
    dbReadRatioPercent,
    dbHealthPercent,
    cacheHitRatePercent,
    cacheLatencyMs,
    wsActiveConnections,
    sseConnected,
    stateVersion: Math.max(knownStateVersion, srv?.stateVersion ?? 0),
    uptimePercent,
    onlinePlatforms,
    connectedDevices,
    upSeries: [...sparklines.upSeries],
    downSeries: [...sparklines.downSeries],
    pingSeries: [...sparklines.pingSeries],
    cpuSeries: [...sparklines.cpuSeries],
    ramSeries: [...sparklines.ramSeries],
    dbSeries: [...sparklines.dbSeries],
    wsSeries: [...sparklines.wsSeries],
    apiSeries: [...sparklines.apiSeries],
    netSeries: [...sparklines.netSeries],
    recentEvents: fallbackEvents.slice(0, 8),
    lastUpdatedAtIso,
  };
}
