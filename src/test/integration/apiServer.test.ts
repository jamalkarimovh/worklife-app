// @vitest-environment node
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApiApp } from '../../../server/app.ts';

describe('Express API v1 & legacy endpoints', () => {
  it('serves /api/v1/health, /api/v1/config, /api/v1/meta/scalability and legacy aliases with security headers', async () => {
    const app = createApiApp();

    const v1Health = await request(app).get('/api/v1/health');
    expect(v1Health.status).toBe(200);
    expect(v1Health.body.status).toBe('ok');
    expect(v1Health.body.apiVersion).toBe('v1');
    expect(v1Health.headers['x-content-type-options']).toBe('nosniff');
    expect(v1Health.headers['x-frame-options']).toBe('DENY');
    expect(v1Health.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(v1Health.headers['x-powered-by']).toBeUndefined();

    const legacyHealth = await request(app).get('/api/health');
    expect(legacyHealth.status).toBe(200);
    expect(legacyHealth.body.status).toBe('ok');

    const v1Config = await request(app).get('/api/v1/config');
    expect(v1Config.status).toBe(200);
    expect(v1Config.body.defaultCountry).toBe('AZ');
    expect(v1Config.body.countries.AZ).toBeDefined();

    const meta = await request(app).get('/api/v1/meta/scalability');
    expect(meta.status).toBe(200);
    expect(meta.body.schemaVersion).toBe(4);
    expect(meta.body.activeCountries).toContain('AZ');

    const catalog = await request(app).get('/api/v1/catalog/az-market');
    expect(catalog.status).toBe(200);
    expect(catalog.body.professionsCount).toBe(18);
    expect(catalog.body.companyCategories).toHaveLength(12);
    expect(catalog.body.paymentRails).toHaveLength(9);

    const payrollCalc = await request(app)
      .post('/api/v1/tax/calculate')
      .send({ mode: 'payroll', grossMonthlyAzn: 1000, sector: 'non_oil_private', voen: '1400998811' });
    expect(payrollCalc.status).toBe(200);
    expect(payrollCalc.body.voenValid).toBe(true);
    expect(payrollCalc.body.breakdown.netSalary).toBe(865);

    const sync1 = await request(app)
      .post('/api/v1/sync/batch')
      .send({ mutations: [{ idempotencyKey: 'k1' }, { idempotencyKey: 'k1' }, { idempotencyKey: 'k2' }] });
    expect(sync1.status).toBe(200);
    expect(sync1.body.accepted).toBe(2);
    expect(sync1.body.deduplicated).toBe(1);

    const privacy = await request(app).get('/api/v1/legal/privacy');
    expect(privacy.status).toBe(200);
    expect(privacy.body.accountDeletionWebUrl).toBe('/account-deletion');

    const notFound = await request(app).get('/api/v1/unknown-route');
    expect(notFound.status).toBe(404);
    expect(notFound.body.error).toBe('NOT_FOUND');
  });

  it('enforces sliding-window rate limit on /api/*', async () => {
    const app = createApiApp({ rateLimitMaxRequests: 2, rateLimitWindowMs: 60_000 });

    const r1 = await request(app).get('/api/v1/health');
    const r2 = await request(app).get('/api/v1/health');
    const r3 = await request(app).get('/api/v1/health');

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.body.error).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('tracks real client platforms (PC/Web, Android, Apple) on /api/v1/telemetry without fake splits', async () => {
    const app = createApiApp({ syncStatePersistPath: null });

    const pcRes = await request(app)
      .get('/api/v1/telemetry?platform=pc_web&clientId=pc_chrome_1')
      .set('X-Forwarded-For', '185.146.112.45, 10.0.0.1')
      .set('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0');
    expect(pcRes.status).toBe(200);
    expect(pcRes.body.onlinePlatforms).toEqual({
      pcWeb: 1,
      android: 0,
      apple: 0,
      totalDevices: 1,
    });
    expect(pcRes.body.connectedDevices).toHaveLength(1);
    expect(pcRes.body.connectedDevices[0]).toMatchObject({
      clientId: 'pc_chrome_1',
      platform: 'pc_web',
      ip: '185.146.112.45',
    });
    expect(typeof pcRes.body.connectedDevices[0].lat).toBe('number');
    expect(typeof pcRes.body.connectedDevices[0].lng).toBe('number');

    const androidRes = await request(app)
      .get('/api/v1/telemetry?clientId=android_apk_1&lat=40.3777&lng=49.8920')
      .set('X-Forwarded-For', '91.199.10.22')
      .set('User-Agent', 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 WorkLife/3.0');
    expect(androidRes.status).toBe(200);
    expect(androidRes.body.onlinePlatforms).toEqual({
      pcWeb: 1,
      android: 1,
      apple: 0,
      totalDevices: 2,
    });
    const androidDev = androidRes.body.connectedDevices.find(
      (d: { clientId: string }) => d.clientId === 'android_apk_1'
    );
    expect(androidDev).toMatchObject({
      platform: 'android',
      ip: '91.199.10.22',
      lat: 40.3777,
      lng: 49.892,
      geoSource: 'gps',
    });
  });
});
