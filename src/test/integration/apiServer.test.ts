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
});
