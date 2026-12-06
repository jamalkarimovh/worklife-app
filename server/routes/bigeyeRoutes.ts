import { Router, type NextFunction, type Request, type Response } from 'express';
import { queryAuditEvents, verifyAuditChain } from '../../src/core/auditLedger.ts';
import { ALL_BIGEYE_ROLES, type BigEyeRole } from '../../src/core/bigeyeContracts.ts';
import {
  applyBigEyePolicyOverride,
  getActivePolicy,
  rollbackPolicy,
  setEntitySuspension,
  type PolicyOverridePatch,
} from '../../src/core/policyEngine.ts';
import { isValidSafeId, sanitizeText } from '../../src/core/security.ts';
import { buildBigEyeExecutiveSnapshot } from '../../src/services/store/enterpriseStore.ts';

export interface BigEyeRouterOptions {
  adminToken?: string;
}

function isBigEyeRole(val: string): val is BigEyeRole {
  return ALL_BIGEYE_ROLES.includes(val as BigEyeRole);
}

export function createBigEyeRouter(options: BigEyeRouterOptions = {}) {
  const router = Router();

  const requireBigEyeAuth = (req: Request, res: Response, next: NextFunction) => {
    const expectedToken = options.adminToken ?? process.env.BIGEYE_ADMIN_TOKEN ?? '';
    if (!expectedToken) {
      res.status(503).json({
        error: 'BIGEYE_NOT_CONFIGURED',
        message: 'BIGEYE_ADMIN_TOKEN is not configured on this server.',
      });
      return;
    }

    const suppliedToken = req.header('X-BigEye-Service-Token') ?? '';
    if (!suppliedToken || suppliedToken !== expectedToken) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Invalid or missing BigEye service token.',
      });
      return;
    }

    const rawRole = (req.header('X-BigEye-Role') ?? '').trim().toLowerCase();
    if (!isBigEyeRole(rawRole)) {
      res.status(403).json({
        error: 'FORBIDDEN_ROLE',
        message: 'Missing or invalid X-BigEye-Role header.',
      });
      return;
    }

    res.locals.bigeyeRole = rawRole;
    res.locals.bigeyeActor = sanitizeText(req.header('X-BigEye-Actor') ?? `bigeye-${rawRole}`, 60);
    next();
  };

  router.use(requireBigEyeAuth);

  router.get('/policy', (_req, res) => {
    res.json({
      apiVersion: 'v1',
      policy: getActivePolicy(),
    });
  });

  router.patch('/policy', (req, res) => {
    const role = res.locals.bigeyeRole as BigEyeRole;
    if (role !== 'director') {
      res.status(403).json({
        error: 'DIRECTOR_ROLE_REQUIRED',
        message: 'Only BigEye Director profile can modify live WorkLife policy.',
      });
      return;
    }
    const patch = (req.body ?? {}) as PolicyOverridePatch;
    const updated = applyBigEyePolicyOverride(patch, res.locals.bigeyeActor as string);
    res.json({
      apiVersion: 'v1',
      policy: updated,
    });
  });

  router.post('/policy/rollback', (_req, res) => {
    const role = res.locals.bigeyeRole as BigEyeRole;
    if (role !== 'director') {
      res.status(403).json({
        error: 'DIRECTOR_ROLE_REQUIRED',
        message: 'Only BigEye Director profile can rollback policy.',
      });
      return;
    }
    const result = rollbackPolicy(res.locals.bigeyeActor as string);
    res.json({
      apiVersion: 'v1',
      rolledBack: result.ok,
      policy: result.policy,
    });
  });

  router.post('/interventions/entity-status', (req, res) => {
    const role = res.locals.bigeyeRole as BigEyeRole;
    if (role !== 'director' && role !== 'audit') {
      res.status(403).json({
        error: 'INTERVENTION_FORBIDDEN',
        message: 'Only Director or Audit profiles may suspend or reactivate entities.',
      });
      return;
    }

    const entityId = typeof req.body?.entityId === 'string' ? req.body.entityId.trim() : '';
    const suspended = Boolean(req.body?.suspended);
    const reason = sanitizeText(
      typeof req.body?.reason === 'string' ? req.body.reason : 'BigEye manual intervention',
      180
    );

    if (!isValidSafeId(entityId)) {
      res.status(400).json({
        error: 'INVALID_ENTITY_ID',
        message: 'Valid alphanumeric entityId is required.',
      });
      return;
    }

    const policy = setEntitySuspension(
      entityId,
      suspended,
      reason,
      res.locals.bigeyeActor as string
    );
    res.json({
      apiVersion: 'v1',
      entityId,
      suspended,
      policyVersion: policy.version,
    });
  });

  router.get('/audit-logs', (req, res) => {
    const role = res.locals.bigeyeRole as BigEyeRole;
    if (role !== 'director' && role !== 'audit' && role !== 'accounting') {
      res.status(403).json({
        error: 'AUDIT_ACCESS_FORBIDDEN',
        message: 'Role does not have audit log read access.',
      });
      return;
    }
    const rawLimit = Number(req.query.limit ?? 50);
    const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(200, rawLimit)) : 50;
    const entries = queryAuditEvents({ limit });
    res.json({
      apiVersion: 'v1',
      verification: verifyAuditChain(),
      entries,
    });
  });

  router.get('/finance/summary', (_req, res) => {
    const role = res.locals.bigeyeRole as BigEyeRole;
    if (role === 'documents') {
      res.status(403).json({
        error: 'FINANCE_SUMMARY_FORBIDDEN',
        message: 'Documents role is scoped away from executive finance totals.',
      });
      return;
    }
    res.json({
      apiVersion: 'v1',
      snapshot: buildBigEyeExecutiveSnapshot(),
    });
  });

  return router;
}
