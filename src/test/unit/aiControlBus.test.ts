import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAiTelemetry,
  emitTelemetryEvent,
  readAiAnomalies,
  readTelemetryEvents,
  registerAiAdapter,
  registerWebhookSubscription,
  resetAiAdapter,
  signWebhookPayload,
  validateWebhookUrl,
} from '../../core/aiControlBus.ts';

describe('AI Supervision Telemetry Bus & Webhook Guard', () => {
  beforeEach(() => {
    clearAiTelemetry();
    resetAiAdapter();
  });

  it('scores high-risk anomalies and allows pluggable AI adapters', () => {
    const normal = emitTelemetryEvent({
      category: 'job_lifecycle',
      eventType: 'JOB_CREATED',
      actorUid: 'usr_1',
      targetId: 'job_1',
      amountAzn: 80,
    });
    expect(normal.riskSeverity).toBe('low');
    expect(normal.recommendedAction).toBe('allow');

    const highValue = emitTelemetryEvent({
      category: 'escrow_payment',
      eventType: 'JOB_CREATED',
      actorUid: 'usr_2',
      targetId: 'job_2',
      amountAzn: 4500,
    });
    expect(highValue.riskScore).toBeGreaterThanOrEqual(55);
    expect(highValue.riskFlags).toContain('HIGH_VALUE_THRESHOLD_EXCEEDED');

    const badPin = emitTelemetryEvent({
      category: 'security',
      eventType: 'PIN_VERIFICATION_FAILED',
      actorUid: 'usr_3',
      targetId: 'job_3',
    });
    expect(badPin.riskFlags).toContain('REPEATED_OR_INVALID_HANDOVER_PIN');

    expect(readTelemetryEvents()).toHaveLength(3);
    expect(readAiAnomalies().length).toBe(2);

    // Plug in custom ML adapter
    registerAiAdapter({
      id: 'custom_ml',
      name: 'Custom ML Fraud',
      evaluate: () => ({
        riskScore: 95,
        riskSeverity: 'critical',
        riskFlags: ['ML_SCORE_CRITICAL'],
        recommendedAction: 'block_and_escalate',
      }),
    });
    const mlEvent = emitTelemetryEvent({
      category: 'auth',
      eventType: 'CUSTOM_CHECK',
      actorUid: 'usr_4',
      targetId: 'usr_4',
    });
    expect(mlEvent.riskSeverity).toBe('critical');
    expect(mlEvent.riskFlags).toEqual(['ML_SCORE_CRITICAL']);
  });

  it('blocks non-HTTPS and SSRF private hosts in webhook registration and signs payloads', async () => {
    expect(validateWebhookUrl('https://ai.worklife.az/hooks/events').ok).toBe(true);
    expect(validateWebhookUrl('http://ai.worklife.az/hooks/events').ok).toBe(false);
    expect(validateWebhookUrl('https://localhost/hook').ok).toBe(false);
    expect(validateWebhookUrl('https://127.0.0.1/hook').ok).toBe(false);
    expect(validateWebhookUrl('https://169.254.169.254/latest/meta-data').ok).toBe(false);
    expect(validateWebhookUrl('https://10.0.0.5/internal').ok).toBe(false);
    expect(validateWebhookUrl('https://192.168.1.10/hook').ok).toBe(false);

    const good = registerWebhookSubscription({
      url: 'https://bigeye-ai.worklife.az/v1/events',
      events: ['AI_ANOMALY_FLAGGED'],
    });
    expect(good.ok).toBe(true);

    const sig1 = await signWebhookPayload('{"hello":"world"}', 'test_secret');
    const sig2 = await signWebhookPayload('{"hello":"world"}', 'test_secret');
    expect(sig1).toBe(sig2);
    expect(sig1.length).toBeGreaterThanOrEqual(8);
  });
});
