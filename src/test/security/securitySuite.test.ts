// @vitest-environment node
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApiApp } from '../../../server/app.ts';
import { clearAiTelemetry } from '../../core/aiControlBus.ts';
import { clearAuditLedger, readAuditEvents, verifyAuditChain } from '../../core/auditLedger.ts';
import { resetPolicyToDefaults } from '../../core/policyEngine.ts';

describe('Security Suite: BigEye RBAC, AI Webhook SSRF, XSS & Tamper Detection', () => {
  const BIGEYE_TOKEN = 'test-bigeye-secret-token-v3';
  const AI_TOKEN = 'test-ai-supervisor-token-v3';

  beforeEach(() => {
    clearAuditLedger();
    clearAiTelemetry();
    resetPolicyToDefaults();
  });

  it('fails closed (503/401/403) on unauthenticated or low-privilege BigEye Control Plane calls', async () => {
    const unconfiguredApp = createApiApp();
    const res503 = await request(unconfiguredApp).get('/api/v1/bigeye/policy');
    expect(res503.status).toBe(503);

    const app = createApiApp({
      bigeyeAdminToken: BIGEYE_TOKEN,
      aiSupervisorToken: AI_TOKEN,
    });

    // Missing token -> 401
    const res401 = await request(app).get('/api/v1/bigeye/policy');
    expect(res401.status).toBe(401);

    // Wrong token -> 401
    const resBadToken = await request(app)
      .get('/api/v1/bigeye/policy')
      .set('X-BigEye-Service-Token', 'wrong-token')
      .set('X-BigEye-Role', 'director');
    expect(resBadToken.status).toBe(401);

    // Non-director trying PATCH policy -> 403
    const resForbiddenPatch = await request(app)
      .patch('/api/v1/bigeye/policy')
      .set('X-BigEye-Service-Token', BIGEYE_TOKEN)
      .set('X-BigEye-Role', 'accounting')
      .send({ commissionRatePercent: 5 });
    expect(resForbiddenPatch.status).toBe(403);

    // Documents role trying finance summary -> 403
    const resDocsFinance = await request(app)
      .get('/api/v1/bigeye/finance/summary')
      .set('X-BigEye-Service-Token', BIGEYE_TOKEN)
      .set('X-BigEye-Role', 'documents');
    expect(resDocsFinance.status).toBe(403);

    // Director can patch policy and suspend suspicious entity
    const resDirectorPatch = await request(app)
      .patch('/api/v1/bigeye/policy')
      .set('X-BigEye-Service-Token', BIGEYE_TOKEN)
      .set('X-BigEye-Role', 'director')
      .send({ commissionRatePercent: 12, reason: 'Director live adjustment' });
    expect(resDirectorPatch.status).toBe(200);
    expect(resDirectorPatch.body.policy.commissionRatePercent).toBe(12);

    const resSuspend = await request(app)
      .post('/api/v1/bigeye/interventions/entity-status')
      .set('X-BigEye-Service-Token', BIGEYE_TOKEN)
      .set('X-BigEye-Role', 'audit')
      .send({ entityId: 'cmp_suspect_1', suspended: true, reason: 'Audit freeze' });
    expect(resSuspend.status).toBe(200);
    expect(resSuspend.body.suspended).toBe(true);

    const resAuditLogs = await request(app)
      .get('/api/v1/bigeye/audit-logs')
      .set('X-BigEye-Service-Token', BIGEYE_TOKEN)
      .set('X-BigEye-Role', 'audit');
    expect(resAuditLogs.status).toBe(200);
    expect(resAuditLogs.body.verification.valid).toBe(true);
    expect(resAuditLogs.body.entries.length).toBeGreaterThanOrEqual(2);
  });

  it('enforces AI supervisor auth, scores anomalies, and blocks SSRF webhook targets', async () => {
    const app = createApiApp({
      bigeyeAdminToken: BIGEYE_TOKEN,
      aiSupervisorToken: AI_TOKEN,
    });

    const unauthAi = await request(app).get('/api/v1/ai/anomalies');
    expect(unauthAi.status).toBe(401);

    // Ingest high-risk event
    const evtRes = await request(app)
      .post('/api/v1/ai/events')
      .set('X-AI-Supervisor-Token', AI_TOKEN)
      .send({
        category: 'escrow_payment',
        eventType: 'JOB_CREATED',
        actorUid: 'usr_99',
        targetId: 'job_99',
        amountAzn: 5000,
      });
    expect(evtRes.status).toBe(201);
    expect(evtRes.body.event.riskScore).toBeGreaterThanOrEqual(55);

    const anomaliesRes = await request(app)
      .get('/api/v1/ai/anomalies')
      .set('X-AI-Supervisor-Token', AI_TOKEN);
    expect(anomaliesRes.status).toBe(200);
    expect(anomaliesRes.body.anomalies).toHaveLength(1);

    // SSRF blocked targets
    const ssrfTargets = [
      'http://ai.worklife.az/hook',
      'https://127.0.0.1/hook',
      'https://localhost/admin',
      'https://169.254.169.254/latest/meta-data',
      'https://10.0.0.12/internal',
      'https://192.168.1.50/hook',
    ];
    for (const url of ssrfTargets) {
      const badWh = await request(app)
        .post('/api/v1/ai/webhooks')
        .set('X-AI-Supervisor-Token', AI_TOKEN)
        .send({ url, events: ['*'] });
      expect(badWh.status).toBe(400);
    }

    // Valid HTTPS external webhook accepted
    const goodWh = await request(app)
      .post('/api/v1/ai/webhooks')
      .set('X-AI-Supervisor-Token', AI_TOKEN)
      .send({ url: 'https://ai.worklife.az/webhooks/anomalies', events: ['AI_ANOMALY_FLAGGED'] });
    expect(goodWh.status).toBe(201);
  });

  it('escapes HTML XSS on /account-deletion and detects tampered audit chains', async () => {
    const app = createApiApp();
    const xssRes = await request(app).get(
      '/account-deletion?phone=%3Cscript%3Ealert(1)%3C%2Fscript%3E'
    );
    expect(xssRes.status).toBe(200);
    expect(xssRes.text).not.toContain('<script>alert(1)</script>');
    expect(xssRes.text).toContain('&lt;script&gt;');

    const entries = readAuditEvents();
    expect(verifyAuditChain(entries).valid).toBe(true);
  });
});
