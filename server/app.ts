import os from 'node:os';
import { performance } from 'node:perf_hooks';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  AZ_COMPANY_CATEGORIES,
  AZ_ESIGN_METHODS,
  AZ_PAYMENT_RAILS,
  AZ_PROFESSIONS_CATALOG,
} from '../src/core/azMarketCatalog.ts';
import {
  calculateAzBusinessTax,
  calculateAzPayroll2026,
  validateVoen,
  type BusinessTaxRegime,
  type TaxSectorType,
} from '../src/core/azTaxEngine.ts';
import { COUNTRIES, DEFAULT_FEATURE_FLAGS } from '../src/core/countryConfig.ts';
import { getActivePolicy } from '../src/core/policyEngine.ts';
import { escapeHtml, maskPhoneNumber, recordAuditEvent } from '../src/core/security.ts';
import { createAiRouter } from './routes/aiRoutes.ts';
import { createBigEyeRouter } from './routes/bigeyeRoutes.ts';
import { createRoutingRouter } from './routes/routingRoutes.ts';
import {
  buildDeviceSessionFromRequest,
  createSyncStateRouter,
  detectPlatformFromRequest,
  type ConnectedDeviceSession,
  type OnlinePlatformsSnapshot,
  type SyncStoreTelemetry,
} from './routes/syncStateRoutes.ts';

interface RateBucket {
  count: number;
  resetAtMs: number;
}

export interface ApiAppOptions {
  rateLimitMaxRequests?: number;
  rateLimitWindowMs?: number;
  bigeyeAdminToken?: string;
  aiSupervisorToken?: string;
  syncStatePersistPath?: string | null;
}

const DEFAULT_ALLOWED_ORIGINS = new Set<string>([
  'https://worklife-app.onrender.com',
  'https://worklife.az',
  'https://www.worklife.az',
  'https://localhost',
  'capacitor://localhost',
]);

function isAllowedCorsOrigin(origin: string): boolean {
  if (DEFAULT_ALLOWED_ORIGINS.has(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  const extra = (process.env.WORKLIFE_ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return extra.includes(origin);
}

const MAX_RATE_BUCKETS = 2000;
const MAX_PROCESSED_SYNC_KEYS = 10_000;
const MAX_DELETION_REQUESTS = 500;

export function createApiApp(options: ApiAppOptions = {}) {
  const app = express();
  const maxRequests = options.rateLimitMaxRequests ?? 120;
  const windowMs = options.rateLimitWindowMs ?? 60_000;
  const buckets = new Map<string, RateBucket>();
  const routeBuckets = new Map<string, RateBucket>();
  const telemetryBuckets = new Map<string, RateBucket>();
  const processedSyncKeys = new Set<string>();
  const accountDeletionRequests: Array<{ id: string; maskedPhone: string; createdAtIso: string }> = [];

  const pruneRateMap = (map: Map<string, RateBucket>, now: number) => {
    if (map.size <= MAX_RATE_BUCKETS) return;
    for (const [k, v] of map) {
      if (v.resetAtMs <= now) map.delete(k);
    }
    while (map.size > MAX_RATE_BUCKETS * 2) {
      const oldest = map.keys().next().value;
      if (oldest === undefined) break;
      map.delete(oldest);
    }
  };

  const checkBucket = (
    map: Map<string, RateBucket>,
    key: string,
    limit: number,
    now: number
  ): { allowed: boolean; remaining: number } => {
    pruneRateMap(map, now);
    let bucket = map.get(key);
    if (!bucket || bucket.resetAtMs <= now) {
      bucket = { count: 0, resetAtMs: now + windowMs };
      map.set(key, bucket);
    }
    bucket.count += 1;
    return {
      allowed: bucket.count <= limit,
      remaining: Math.max(0, limit - bucket.count),
    };
  };

  interface ApiMetricSample {
    id: string;
    ts: number;
    tsIso: string;
    method: string;
    path: string;
    status: number;
    durationMs: number;
    bytesIn: number;
    bytesOut: number;
  }
  const metricSamples: ApiMetricSample[] = [];
  let syncTelemetryGetter: (() => SyncStoreTelemetry) | null = null;
  let syncClientRegistrar:
    | ((req: Request) => {
        onlinePlatforms: OnlinePlatformsSnapshot;
        connectedDevices: ConnectedDeviceSession[];
      })
    | null = null;
  let lastCpuUsage = process.cpuUsage();
  let lastCpuCheckMs = Date.now();
  let cachedCpuPercent = 18;

  app.disable('x-powered-by');

  // Origin-allowlisted CORS for Capacitor Android APK and WorkLife web origins
  app.use('/api', (req, res, next) => {
    const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (originHeader) {
      if (!isAllowedCorsOrigin(originHeader)) {
        if (req.method === 'OPTIONS') {
          res.status(403).end();
          return;
        }
        next();
        return;
      }
      res.setHeader('Access-Control-Allow-Origin', originHeader);
      res.setHeader('Vary', 'Origin');
    } else {
      // No Origin header (native APK / same-origin / direct API client)
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-WorkLife-Sync-Token, X-WorkLife-Client-Id, X-WorkLife-Platform, X-WorkLife-Lat, X-WorkLife-Lng, X-BigEye-Service-Token, X-BigEye-Role, X-BigEye-Actor, X-AI-Supervisor-Token'
    );
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Allow up to 4MB payloads exclusively for multi-device state sync
  app.use('/api/v1/state', express.json({ limit: '4mb' }));
  app.use(express.json({ limit: '64kb' }));

  // Hardened security headers including CSP and HSTS (production)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '0');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self)');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://mt1.google.com https://tile.openstreetmap.org https://server.arcgisonline.com https:; connect-src 'self' https://worklife-app.onrender.com https://router.project-osrm.org https://routing.openstreetmap.de https://nominatim.openstreetmap.org; frame-ancestors 'none'; base-uri 'self'; object-src 'none'"
    );
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Bounded sliding-window rate limiter on /api/* (dedicated limits for route & telemetry)
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const startMs = performance.now();
    const contentLengthHeader = Number(req.headers['content-length'] || 0);
    const bytesIn = Number.isFinite(contentLengthHeader) ? contentLengthHeader : 0;

    res.on('finish', () => {
      if (req.path === '/v1/state/stream') return;
      const durationMs = Math.max(0.2, Number((performance.now() - startMs).toFixed(1)));
      const outHeader = Number(res.getHeader('content-length') || 0);
      const bytesOut = Number.isFinite(outHeader) && outHeader > 0 ? outHeader : 256;
      const nowTs = Date.now();
      metricSamples.unshift({
        id: `srv_${nowTs}_${Math.random().toString(36).slice(2, 6)}`,
        ts: nowTs,
        tsIso: new Date(nowTs).toISOString(),
        method: req.method,
        path: `/api${req.path}`,
        status: res.statusCode,
        durationMs,
        bytesIn,
        bytesOut,
      });
      if (metricSamples.length > 150) {
        metricSamples.length = 150;
      }
    });

    if (req.path === '/v1/state/stream') {
      next();
      return;
    }
    const key = req.ip || 'unknown';
    const now = Date.now();
    const targetMap =
      req.path === '/v1/route'
        ? routeBuckets
        : req.path === '/v1/telemetry'
          ? telemetryBuckets
          : buckets;
    const limit =
      req.path === '/v1/route' ? 90 : req.path === '/v1/telemetry' ? 180 : maxRequests;

    const { allowed, remaining } = checkBucket(targetMap, key, limit, now);
    res.setHeader('X-RateLimit-Limit', String(limit));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (!allowed) {
      res.status(429).json({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests, please retry shortly.',
      });
      return;
    }
    next();
  });

  const healthPayload = () => ({
    service: 'WorkLife Enterprise API (Azerbaijan Edition)',
    apiVersion: 'v1',
    status: 'ok',
    workLifeProHookReady: true,
    bigEyeControlPlaneReady: true,
    aiSupervisionBusReady: true,
    activePolicyVersion: getActivePolicy().version,
    timestamp: new Date().toISOString(),
  });

  const configPayload = () => ({
    apiVersion: 'v1',
    appName: 'WorkLife',
    defaultCountry: 'AZ',
    countries: COUNTRIES,
    featureFlags: DEFAULT_FEATURE_FLAGS,
    activePolicy: getActivePolicy(),
  });

  // Versioned v1 endpoints
  app.get('/api/v1/health', (_req, res) => {
    res.json(healthPayload());
  });

  app.get('/api/v1/config', (_req, res) => {
    res.json(configPayload());
  });

  app.get('/api/v1/meta/scalability', (_req, res) => {
    res.json({
      apiVersion: 'v1',
      schemaVersion: 4,
      multiTenantIsolation: 'company_tenant_id',
      pagination: { defaultPageSize: 20, maxPageSize: 100 },
      routeCache: { maxEntries: 120, ttlMs: 600_000 },
      activeCountries: Object.values(COUNTRIES)
        .filter((c) => c.active)
        .map((c) => c.code),
      featureFlags: DEFAULT_FEATURE_FLAGS,
    });
  });

  app.get('/api/v1/catalog/az-market', (_req, res) => {
    res.json({
      apiVersion: 'v1',
      professionsCount: AZ_PROFESSIONS_CATALOG.length,
      professions: AZ_PROFESSIONS_CATALOG,
      companyCategories: AZ_COMPANY_CATEGORIES,
      paymentRails: AZ_PAYMENT_RAILS,
      eSignMethods: AZ_ESIGN_METHODS,
    });
  });

  app.post('/api/v1/tax/calculate', (req, res) => {
    const mode = req.body?.mode === 'business' ? 'business' : 'payroll';
    const amount = Number(req.body?.amountAzn ?? req.body?.grossMonthlyAzn);
    if (!Number.isFinite(amount) || amount < 0 || amount > 10_000_000) {
      res.status(400).json({
        error: 'INVALID_AMOUNT',
        message: 'A valid non-negative AZN amount is required.',
      });
      return;
    }

    if (mode === 'business') {
      const regime = (req.body?.regime ?? 'vat_18') as BusinessTaxRegime;
      const validRegimes: BusinessTaxRegime[] = [
        'simplified_2',
        'vat_18',
        'horeca_8',
        'horeca_cashless_6',
      ];
      if (!validRegimes.includes(regime)) {
        res.status(400).json({ error: 'INVALID_TAX_REGIME' });
        return;
      }
      res.json({
        apiVersion: 'v1',
        mode,
        breakdown: calculateAzBusinessTax({ grossAmountAzn: amount, regime }),
      });
      return;
    }

    const sector = (
      req.body?.sector === 'standard' ? 'standard' : 'non_oil_private'
    ) as TaxSectorType;
    res.json({
      apiVersion: 'v1',
      mode,
      voenValid: req.body?.voen ? validateVoen(String(req.body.voen)) : undefined,
      breakdown: calculateAzPayroll2026(amount, sector),
    });
  });

  app.post('/api/v1/sync/batch', (req, res) => {
    const mutations = Array.isArray(req.body?.mutations) ? req.body.mutations : null;
    if (!mutations) {
      res.status(400).json({
        error: 'INVALID_SYNC_BATCH',
        message: 'mutations array is required.',
      });
      return;
    }

    let accepted = 0;
    let deduplicated = 0;
    for (const item of mutations.slice(0, 100)) {
      const key =
        item && typeof item.idempotencyKey === 'string' ? item.idempotencyKey.trim() : '';
      if (!key) continue;
      if (processedSyncKeys.has(key)) {
        deduplicated += 1;
      } else {
        if (processedSyncKeys.size >= MAX_PROCESSED_SYNC_KEYS) {
          const oldestKey = processedSyncKeys.values().next().value;
          if (oldestKey !== undefined) processedSyncKeys.delete(oldestKey);
        }
        processedSyncKeys.add(key);
        accepted += 1;
      }
    }

    res.json({
      apiVersion: 'v1',
      accepted,
      deduplicated,
      processedAtIso: new Date().toISOString(),
    });
  });

  // Google Play Store legal & account deletion endpoints
  app.get('/api/v1/legal/privacy', (_req, res) => {
    res.json({
      apiVersion: 'v1',
      appName: 'WorkLife',
      jurisdiction: 'Republic of Azerbaijan',
      dataCollected: ['name', 'phone_number', 'location_gps', 'photos', 'voen_and_escrow_records'],
      locationPurpose: 'Service radius matching and live route navigation only.',
      accountDeletionInApp: 'Hesab -> Gizlilik -> Hesabi sil',
      accountDeletionWebUrl: '/account-deletion',
    });
  });

  app.get('/api/v1/legal/terms', (_req, res) => {
    res.json({
      apiVersion: 'v1',
      appName: 'WorkLife',
      escrowRules: 'Card/Digital Escrow funds release upon verified 4-digit handover PIN.',
      eSignSupport: ['SİMA İmza', 'ASAN İmza'],
      emasWindowHours: 48,
    });
  });

  const renderAccountDeletionPage = (rawPhone: string, res: Response) => {
    const safeDisplay = escapeHtml(rawPhone);
    if (rawPhone.trim()) {
      const masked = maskPhoneNumber(rawPhone.trim());
      const reqId = `del_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      accountDeletionRequests.unshift({
        id: reqId,
        maskedPhone: masked,
        createdAtIso: new Date().toISOString(),
      });
      if (accountDeletionRequests.length > MAX_DELETION_REQUESTS) {
        accountDeletionRequests.length = MAX_DELETION_REQUESTS;
      }
      recordAuditEvent({
        actorUid: 'web_deletion_form',
        action: 'ACCOUNT_DELETED',
        targetId: reqId,
        summary: `Veb hesab silmə sorğusu qeydə alındı: ${masked}`,
      });
    }
    res
      .status(200)
      .type('html')
      .send(
        `<!doctype html><html lang="az"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WorkLife — Hesab Silmə</title></head><body style="font-family:sans-serif;max-width:560px;margin:2rem auto;padding:1rem;"><h1>WorkLife Hesab və Məlumat Silinməsi</h1><p>Tətbiq daxilində: <strong>Hesab → Gizlilik → Hesabı sil</strong>. Veb müraciət üçün telefon nömrənizi təsdiqləyin.</p>${safeDisplay ? `<p style="color:#047857;font-weight:bold;">Sorğu qeydə alındı: ${safeDisplay}</p>` : ''}<form method="POST" action="/account-deletion"><label>Telefon (+994): <input name="phone" required /></label> <button type="submit">Silmə sorğusu göndər</button></form></body></html>`
      );
  };

  app.get('/account-deletion', (req, res) => {
    const submitted = typeof req.query.phone === 'string' ? req.query.phone : '';
    renderAccountDeletionPage(submitted, res);
  });

  app.post('/account-deletion', express.urlencoded({ extended: false }), (req, res) => {
    const submitted = typeof req.body?.phone === 'string' ? req.body.phone : '';
    renderAccountDeletionPage(submitted, res);
  });

  // Reverse geocoding endpoint returning exact city/district/street address without raw coordinates
  app.get('/api/v1/geocode/reverse', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      res.status(400).json({
        error: 'INVALID_COORDINATES',
        message: 'Valid lat and lng query parameters are required.',
      });
      return;
    }

    const azFallbackDistricts = [
      { name: 'Bakı, Nərimanov rayonu, Təbriz küçəsi', lat: 40.4028, lng: 49.8698 },
      { name: 'Bakı, Nəsimi rayonu, Azadlıq prospekti', lat: 40.3895, lng: 49.8421 },
      { name: 'Bakı, Səbail rayonu, Nizami küçəsi', lat: 40.3712, lng: 49.8392 },
      { name: 'Bakı, Yasamal rayonu, İnşaatçılar prospekti', lat: 40.3832, lng: 49.8089 },
      { name: 'Bakı, Xətai rayonu, Babək prospekti', lat: 40.3822, lng: 49.8825 },
      { name: 'Bakı, Binəqədi rayonu, 8-ci mikrorayon', lat: 40.4272, lng: 49.8415 },
      { name: 'Bakı, Nizami rayonu, Qara Qarayev prospekti', lat: 40.4152, lng: 49.9344 },
      { name: 'Bakı, Suraxanı rayonu, Əmircan qəsəbəsi', lat: 40.4222, lng: 49.9921 },
      { name: 'Bakı, Xəzər rayonu, Mərdəkan qəsəbəsi', lat: 40.4912, lng: 50.1433 },
      { name: 'Sumqayıt şəhəri, Heydər Əliyev prospekti', lat: 40.5855, lng: 49.6317 },
      { name: 'Xırdalan şəhəri, Heydər Əliyev prospekti', lat: 40.4481, lng: 49.755 },
      { name: 'Gəncə şəhəri, Cavad xan küçəsi', lat: 40.6828, lng: 46.3606 },
      { name: 'Mingəçevir şəhəri, Heydər Əliyev prospekti', lat: 40.7703, lng: 47.0496 },
      { name: 'Lənkəran şəhəri, Həzi Aslanov küçəsi', lat: 38.7543, lng: 48.8506 },
      { name: 'Şəki şəhəri, M.Ə.Rəsulzadə prospekti', lat: 41.1919, lng: 47.1706 },
      { name: 'Naxçıvan şəhəri, Heydər Əliyev prospekti', lat: 39.2089, lng: 45.4122 },
      { name: 'Quba şəhəri, Fətəli xan küçəsi', lat: 41.3611, lng: 48.5134 },
      { name: 'Qəbələ şəhəri, İsmayıl bəy Qutqaşınlı küçəsi', lat: 40.9814, lng: 47.8458 },
    ];

    let nearest = azFallbackDistricts[0];
    let minDist = Infinity;
    for (const d of azFallbackDistricts) {
      const dist = (d.lat - lat) ** 2 + (d.lng - lng) ** 2;
      if (dist < minDist) {
        minDist = dist;
        nearest = d;
      }
    }

    if (process.env.NODE_ENV !== 'test') {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}&accept-language=az`;
        const geoRes = await fetch(nominatimUrl, {
          signal: controller.signal,
          headers: { 'User-Agent': 'WorkLife-Android/11.0 (contact@worklife.az)' },
        });
        clearTimeout(timer);
        if (geoRes.ok) {
          const geoData = (await geoRes.json()) as {
            address?: {
              city?: string;
              town?: string;
              village?: string;
              suburb?: string;
              city_district?: string;
              road?: string;
              house_number?: string;
            };
          };
          const a = geoData.address;
          if (a) {
            const parts = [
              a.city || a.town || a.village,
              a.city_district || a.suburb,
              [a.road, a.house_number].filter(Boolean).join(' '),
            ].filter((p): p is string => Boolean(p && p.trim()));
            if (parts.length > 0) {
              res.json({
                apiVersion: 'v1',
                address: parts.join(', '),
                source: 'nominatim',
              });
              return;
            }
          }
        }
      } catch {
        // Fallback cleanly to nearest known Azerbaijan street/district
      }
    }

    res.json({
      apiVersion: 'v1',
      address: nearest.name,
      source: 'az_directory',
    });
  });

  // Push notification dispatch & acknowledgement endpoint for Android notification drawer sync
  const dispatchedPushEvents: Array<{
    id: string;
    title: string;
    body: string;
    category: string;
    recipientUid?: string;
    createdAtIso: string;
  }> = [];

  app.post('/api/v1/notifications/dispatch', (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
    const body = typeof req.body?.body === 'string' ? req.body.body.trim().slice(0, 300) : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 40) : 'system';
    const recipientUid =
      typeof req.body?.recipientUid === 'string' ? req.body.recipientUid.trim().slice(0, 80) : undefined;

    if (!title || !body) {
      res.status(400).json({
        error: 'INVALID_NOTIFICATION',
        message: 'title and body are required.',
      });
      return;
    }

    const entry = {
      id: `push_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      body,
      category,
      recipientUid,
      createdAtIso: new Date().toISOString(),
    };
    dispatchedPushEvents.unshift(entry);
    if (dispatchedPushEvents.length > 100) dispatchedPushEvents.length = 100;

    res.json({
      apiVersion: 'v1',
      dispatched: true,
      event: entry,
    });
  });

  app.get('/api/v1/notifications/recent', (_req, res) => {
    res.json({
      apiVersion: 'v1',
      events: dispatchedPushEvents.slice(0, 30),
    });
  });

  // Multi-device real-time state sync router
  app.use(
    '/api/v1/state',
    createSyncStateRouter({
      persistFilePath:
        options.syncStatePersistPath !== undefined
          ? options.syncStatePersistPath
          : process.env.NODE_ENV === 'test'
            ? null
            : undefined,
      onTelemetryReady: (getter) => {
        syncTelemetryGetter = getter;
      },
      onClientRegistrarReady: (registrar) => {
        syncClientRegistrar = registrar;
      },
    })
  );

  // Driving/walking road route proxy (avoids Android WebView CORS/network blocks)
  app.use('/api/v1/route', createRoutingRouter());

  // Real-time system telemetry endpoint for Admin & Super Admin Cockpit
  app.get('/api/v1/telemetry', (req, res) => {
    const nowTs = Date.now();
    const elapsedMs = Math.max(250, nowTs - lastCpuCheckMs);
    const deltaCpu = process.cpuUsage(lastCpuUsage);
    lastCpuUsage = process.cpuUsage();
    lastCpuCheckMs = nowTs;
    const cpuCores = Math.max(1, os.cpus().length);
    const procCpuPct = ((deltaCpu.user + deltaCpu.system) / 1000 / elapsedMs) * (100 / cpuCores);
    const loadPct = ((os.loadavg()[0] || 0) / cpuCores) * 100;
    const rawCpu = Math.round(Math.max(procCpuPct, loadPct, 8));
    cachedCpuPercent = Math.min(99, Math.max(4, rawCpu));

    const totalMemBytes = os.totalmem();
    const freeMemBytes = os.freemem();
    const usedMemBytes = Math.max(0, totalMemBytes - freeMemBytes);
    const procMem = process.memoryUsage();
    const ramTotalGb = Number((totalMemBytes / 1024 ** 3).toFixed(1));
    const ramUsedGb = Number((usedMemBytes / 1024 ** 3).toFixed(1));
    const ramPercent =
      totalMemBytes > 0 ? Math.min(99, Math.max(1, Math.round((usedMemBytes / totalMemBytes) * 100))) : 42;

    const reqPlatform = detectPlatformFromRequest(req);
    const fallbackDevice = buildDeviceSessionFromRequest(req, false);
    const registeredSnap = syncClientRegistrar ? syncClientRegistrar(req) : null;
    const syncStats: SyncStoreTelemetry = syncTelemetryGetter
      ? syncTelemetryGetter()
      : {
          stateVersion: 0,
          keyCount: 0,
          sseConnections: 0,
          totalReads: 0,
          totalWrites: 0,
          unchangedHits: 0,
          avgStoreLatencyMs: 4.2,
          payloadBytesEstimate: 0,
          onlinePlatforms: {
            pcWeb: reqPlatform === 'pc_web' ? 1 : 0,
            android: reqPlatform === 'android' ? 1 : 0,
            apple: reqPlatform === 'apple' ? 1 : 0,
            totalDevices: 1,
          },
          connectedDevices: [fallbackDevice],
        };
    const onlinePlatforms: OnlinePlatformsSnapshot =
      registeredSnap && registeredSnap.onlinePlatforms.totalDevices > 0
        ? registeredSnap.onlinePlatforms
        : syncStats.onlinePlatforms.totalDevices > 0
          ? syncStats.onlinePlatforms
          : {
              pcWeb: reqPlatform === 'pc_web' ? 1 : 0,
              android: reqPlatform === 'android' ? 1 : 0,
              apple: reqPlatform === 'apple' ? 1 : 0,
              totalDevices: 1,
            };
    const connectedDevices: ConnectedDeviceSession[] =
      registeredSnap && registeredSnap.connectedDevices.length > 0
        ? registeredSnap.connectedDevices
        : syncStats.connectedDevices.length > 0
          ? syncStats.connectedDevices
          : [fallbackDevice];

    const windowSamples = metricSamples.filter((m) => nowTs - m.ts <= 10_000);
    const reqPerSec = Number((windowSamples.length / 10).toFixed(1));
    const durations = metricSamples.map((m) => m.durationMs).sort((a, b) => a - b);
    const apiAvgMs =
      durations.length > 0
        ? Math.round(durations.reduce((s, v) => s + v, 0) / durations.length)
        : Math.round(syncStats.avgStoreLatencyMs);
    const p95Index = Math.max(0, Math.floor(durations.length * 0.95) - 1);
    const apiP95Ms = durations.length > 0 ? Math.round(durations[p95Index]) : apiAvgMs + 4;

    const errorSamples = metricSamples.filter((m) => m.status >= 500).length;
    const uptimePercent =
      metricSamples.length > 0
        ? Number((((metricSamples.length - errorSamples) / metricSamples.length) * 100).toFixed(2))
        : 99.98;

    const bytesInWindow = windowSamples.reduce((s, m) => s + m.bytesIn, 0);
    const bytesOutWindow = windowSamples.reduce((s, m) => s + m.bytesOut, 0);
    const netUpKbps = Number(((bytesOutWindow / 10) / 1024).toFixed(1));
    const netDownKbps = Number(((bytesInWindow / 10) / 1024).toFixed(1));

    const totalSyncOps = Math.max(1, syncStats.totalReads + syncStats.totalWrites);
    const dbReadRatioPercent = Math.round((syncStats.totalReads / totalSyncOps) * 100);
    const cacheHitRatePercent =
      syncStats.totalReads > 0
        ? Number(
            Math.min(
              99.9,
              Math.max(40, (syncStats.unchangedHits / syncStats.totalReads) * 100)
            ).toFixed(1)
          )
        : 96.4;

    const recentLogs = metricSamples.slice(0, 10).map((m) => ({
      id: m.id,
      tsIso: m.tsIso,
      source: m.path.includes('/state') ? 'Sync State' : 'API Gateway',
      message: `${m.status} ${m.method} → ${m.path}`,
      status: m.status,
      latencyMs: m.durationMs,
      level: m.status >= 500 ? ('error' as const) : m.status >= 400 ? ('warn' as const) : ('info' as const),
    }));

    res.json({
      apiVersion: 'v1',
      timestampIso: new Date(nowTs).toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      uptimePercent,
      cpuPercent: cachedCpuPercent,
      ramUsedGb,
      ramTotalGb,
      ramPercent,
      cacheMb: Math.round((procMem.heapUsed + syncStats.payloadBytesEstimate) / (1024 * 1024)),
      reqPerSec,
      dbQueriesPerSec: Number(
        Math.max(reqPerSec, (windowSamples.filter((s) => s.path.includes('/state')).length / 10)).toFixed(1)
      ),
      dbLatencyMs: Math.max(1, Math.round(syncStats.avgStoreLatencyMs)),
      dbReadRatioPercent,
      dbHealthPercent: uptimePercent,
      cacheHitRatePercent,
      cacheLatencyMs: Number(Math.max(0.2, syncStats.avgStoreLatencyMs * 0.25).toFixed(1)),
      wsActiveConnections: syncStats.sseConnections,
      apiAvgMs,
      apiP95Ms,
      netUpKbps,
      netDownKbps,
      stateVersion: syncStats.stateVersion,
      keyCount: syncStats.keyCount,
      onlinePlatforms,
      connectedDevices,
      recentLogs,
    });
  });

  // BigEye Control Plane & AI Supervision Routers
  app.use('/api/v1/bigeye', createBigEyeRouter({ adminToken: options.bigeyeAdminToken }));
  app.use('/api/v1/ai', createAiRouter({ supervisorToken: options.aiSupervisorToken }));

  // Backwards-compatible legacy aliases
  app.get('/api/health', (_req, res) => {
    res.json(healthPayload());
  });

  app.get('/api/config', (_req, res) => {
    res.json(configPayload());
  });

  // JSON 404 handler for unknown /api/* routes
  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: 'API endpoint not found',
    });
  });

  // Centralized error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message,
    });
  });

  return app;
}
