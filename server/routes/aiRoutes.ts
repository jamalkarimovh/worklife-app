import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  emitTelemetryEvent,
  listWebhookSubscriptions,
  readAiAnomalies,
  readTelemetryEvents,
  registerWebhookSubscription,
  type AiEventCategory,
} from '../../src/core/aiControlBus.ts';
import { isValidSafeId, sanitizeText } from '../../src/core/security.ts';

export interface AiRouterOptions {
  supervisorToken?: string;
}

const ALLOWED_CATEGORIES: AiEventCategory[] = [
  'auth',
  'job_lifecycle',
  'escrow_payment',
  'company_compliance',
  'policy_override',
  'security',
];

export function createAiRouter(options: AiRouterOptions = {}) {
  const router = Router();

  const requireAiAuth = (req: Request, res: Response, next: NextFunction) => {
    const expectedToken = options.supervisorToken ?? process.env.AI_SUPERVISOR_TOKEN ?? '';
    if (!expectedToken) {
      res.status(503).json({
        error: 'AI_SUPERVISOR_NOT_CONFIGURED',
        message: 'AI_SUPERVISOR_TOKEN is not configured on this server.',
      });
      return;
    }

    const suppliedToken = req.header('X-AI-Supervisor-Token') ?? '';
    if (!suppliedToken || suppliedToken !== expectedToken) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Invalid or missing AI supervisor token.',
      });
      return;
    }
    next();
  };

  router.use(requireAiAuth);

  router.post('/events', (req, res) => {
    const category = req.body?.category as AiEventCategory;
    const eventType = sanitizeText(String(req.body?.eventType ?? ''), 80);
    const actorUid = String(req.body?.actorUid ?? '').trim();
    const targetId = String(req.body?.targetId ?? '').trim();
    const amountAzn =
      req.body?.amountAzn !== undefined ? Number(req.body.amountAzn) : undefined;

    if (
      !ALLOWED_CATEGORIES.includes(category) ||
      !eventType ||
      !isValidSafeId(actorUid) ||
      !isValidSafeId(targetId)
    ) {
      res.status(400).json({
        error: 'INVALID_TELEMETRY_PAYLOAD',
        message: 'Valid category, eventType, actorUid, and targetId are required.',
      });
      return;
    }

    const event = emitTelemetryEvent({
      category,
      eventType,
      actorUid,
      targetId,
      amountAzn: Number.isFinite(amountAzn) ? amountAzn : undefined,
      tenantId: typeof req.body?.tenantId === 'string' ? req.body.tenantId : undefined,
    });

    res.status(201).json({
      apiVersion: 'v1',
      event,
    });
  });

  router.get('/events', (req, res) => {
    const limit = Math.max(1, Math.min(200, Number(req.query.limit ?? 50) || 50));
    res.json({
      apiVersion: 'v1',
      events: readTelemetryEvents(limit),
    });
  });

  router.get('/anomalies', (req, res) => {
    const minScore = Math.max(0, Math.min(100, Number(req.query.minRiskScore ?? 55) || 55));
    res.json({
      apiVersion: 'v1',
      anomalies: readAiAnomalies(minScore),
    });
  });

  router.get('/webhooks', (_req, res) => {
    res.json({
      apiVersion: 'v1',
      webhooks: listWebhookSubscriptions(),
    });
  });

  router.post('/webhooks', (req, res) => {
    const url = typeof req.body?.url === 'string' ? req.body.url : '';
    const events = Array.isArray(req.body?.events)
      ? req.body.events.map((e: unknown) => sanitizeText(String(e), 60)).filter(Boolean)
      : ['*'];

    const result = registerWebhookSubscription({ url, events });
    if (!result.ok) {
      res.status(400).json({
        error: result.error ?? 'INVALID_WEBHOOK_URL',
        message: 'Webhook URL must use HTTPS and target a public internet host.',
      });
      return;
    }

    res.status(201).json({
      apiVersion: 'v1',
      webhook: result.subscription,
    });
  });

  return router;
}
