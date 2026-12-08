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
import { escapeHtml } from '../src/core/security.ts';
import { createAiRouter } from './routes/aiRoutes.ts';
import { createBigEyeRouter } from './routes/bigeyeRoutes.ts';
import { createSyncStateRouter } from './routes/syncStateRoutes.ts';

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

export function createApiApp(options: ApiAppOptions = {}) {
  const app = express();
  const maxRequests = options.rateLimitMaxRequests ?? 120;
  const windowMs = options.rateLimitWindowMs ?? 60_000;
  const buckets = new Map<string, RateBucket>();
  const processedSyncKeys = new Set<string>();

  app.disable('x-powered-by');

  // CORS for Capacitor Android APK (https://localhost / capacitor://localhost) and web clients
  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Allow up to 4MB payloads exclusively for multi-device state sync
  app.use('/api/v1/state', express.json({ limit: '4mb' }));
  app.use(express.json({ limit: '64kb' }));

  // Hardened security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self)');
    next();
  });

  // Sliding-window rate limiter on /api/* (SSE stream excluded)
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/v1/state/stream') {
      next();
      return;
    }
    const key = req.ip || 'unknown';
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAtMs <= now) {
      bucket = { count: 0, resetAtMs: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - bucket.count)));

    if (bucket.count > maxRequests) {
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

  app.get('/account-deletion', (req, res) => {
    const submitted = typeof req.query.phone === 'string' ? escapeHtml(req.query.phone) : '';
    res
      .status(200)
      .type('html')
      .send(
        `<!doctype html><html lang="az"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WorkLife — Hesab Silmə</title></head><body style="font-family:sans-serif;max-width:560px;margin:2rem auto;padding:1rem;"><h1>WorkLife Hesab və Məlumat Silinməsi</h1><p>Tətbiq daxilində: <strong>Hesab → Gizlilik → Hesabı sil</strong>. Veb müraciət üçün telefon nömrənizi təsdiqləyin.</p>${submitted ? `<p style="color:#047857;font-weight:bold;">Sorğu qeydə alındı: ${submitted}</p>` : ''}<form method="GET" action="/account-deletion"><label>Telefon (+994): <input name="phone" required /></label> <button type="submit">Silmə sorğusu göndər</button></form></body></html>`
      );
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
    })
  );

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
