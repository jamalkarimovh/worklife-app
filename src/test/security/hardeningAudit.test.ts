import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApiApp } from '../../../server/app.ts';
import { hashScopedSecret, isHashedSecret, verifyScopedSecret } from '../../core/security.ts';
import { createSubAdminAccount, loadAdminConfig } from '../../services/store/adminStore.ts';
import { loadStaffAccounts, upsertStaffAccount } from '../../services/store/staffRolesStore.ts';

const worklifeRoot = path.resolve(process.cwd());

describe('WorkLife Security Hardening & Code Quality Audit', () => {
  const originalSyncToken = process.env.WORKLIFE_SYNC_WRITE_TOKEN;

  beforeEach(() => {
    window.localStorage.clear();
    delete process.env.WORKLIFE_SYNC_WRITE_TOKEN;
  });

  afterEach(() => {
    if (originalSyncToken === undefined) {
      delete process.env.WORKLIFE_SYNC_WRITE_TOKEN;
    } else {
      process.env.WORKLIFE_SYNC_WRITE_TOKEN = originalSyncToken;
    }
  });

  it('contains zero plaintext management or staff default passwords in client source files', () => {
    const authCtx = fs.readFileSync(path.join(worklifeRoot, 'src/modules/auth/AuthContext.tsx'), 'utf8');
    const staffStore = fs.readFileSync(path.join(worklifeRoot, 'src/services/store/staffRolesStore.ts'), 'utf8');

    for (const secret of ['superadmin1', 'admin1']) {
      expect(authCtx).not.toContain(secret);
    }
    for (const secret of ['oper123', 'part123', 'mkt123', 'hr123', 'dir123', 'fin123', 'mod123', 'law123']) {
      expect(staffStore).not.toContain(secret);
    }
    // Check that 'operator1' and 'marketinganalitika1' never appear as quoted plaintext password literals
    expect(staffStore).not.toContain("'operator1'");
    expect(staffStore).not.toContain('"operator1"');
    expect(staffStore).not.toContain("'marketinganalitika1'");
    expect(staffStore).not.toContain('"marketinganalitika1"');
  });

  it('hashes SubAdmin and Staff passwords with scoped SHA-256 and verifies correctly', () => {
    const digest = hashScopedSecret('*testadmin*', 's3cr3t!');
    expect(isHashedSecret(digest)).toBe(true);
    expect(verifyScopedSecret('*testadmin*', 's3cr3t!', digest)).toBe(true);
    expect(verifyScopedSecret('*testadmin*', 'wrong', digest)).toBe(false);

    const staffAccounts = loadStaffAccounts();
    expect(staffAccounts.length).toBeGreaterThanOrEqual(8);
    for (const s of staffAccounts) {
      expect(isHashedSecret(s.password)).toBe(true);
    }
    const op = staffAccounts.find((s) => s.login === '*operator*')!;
    expect(op).toBeTruthy();
    expect(verifyScopedSecret(op.login, 'operator1', op.password)).toBe(true);
    expect(verifyScopedSecret(op.login, 'wrongpass', op.password)).toBe(false);

    const mkt = staffAccounts.find((s) => s.login === '*marketinganalitika*')!;
    expect(mkt).toBeTruthy();
    expect(verifyScopedSecret(mkt.login, 'marketinganalitika1', mkt.password)).toBe(true);
    expect(verifyScopedSecret(mkt.login, 'wrongpass', mkt.password)).toBe(false);

    // Updating staff shift with empty password keeps existing hashed secret intact
    const savedRes = upsertStaffAccount(
      {
        id: op.id,
        fullName: op.fullName,
        roleId: op.roleId,
        login: op.login,
        password: '',
        status: op.status,
        permissions: op.permissions,
      },
      'usr_super'
    );
    expect(savedRes.ok).toBe(true);
    expect(savedRes.account?.password).toBe(op.password);

    const subRes = createSubAdminAccount({
      displayName: 'Audit SubAdmin',
      login: '*subaudit*',
      password: 'subSecretPassword',
      actorUid: 'usr_super',
    });
    expect(subRes.ok).toBe(true);
    const storedSub = loadAdminConfig().subAdmins.find((s) => s.login === '*subaudit*')!;
    expect(isHashedSecret(storedSub.password)).toBe(true);
    expect(storedSub.password).not.toContain('subSecretPassword');
    expect(verifyScopedSecret('*subaudit*', 'subSecretPassword', storedSub.password)).toBe(true);
  });

  it('enforces CSP headers, origin-allowlisted CORS, and blocks untrusted origins', async () => {
    const app = createApiApp({ syncStatePersistPath: null });

    const trusted = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://worklife-app.onrender.com');
    expect(trusted.status).toBe(200);
    expect(trusted.headers['access-control-allow-origin']).toBe('https://worklife-app.onrender.com');
    expect(trusted.headers['content-security-policy']).toContain("default-src 'self'");
    expect(trusted.headers['x-content-type-options']).toBe('nosniff');

    const localOrigin = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:5179');
    expect(localOrigin.headers['access-control-allow-origin']).toBe('http://localhost:5179');

    const evilPreflight = await request(app)
      .options('/api/v1/state')
      .set('Origin', 'https://evil.example.com');
    expect(evilPreflight.status).toBe(403);
    expect(evilPreflight.headers['access-control-allow-origin']).toBeUndefined();

    const evilGet = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example.com');
    expect(evilGet.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('enforces optional WORKLIFE_SYNC_WRITE_TOKEN on POST /api/v1/state when configured', async () => {
    process.env.WORKLIFE_SYNC_WRITE_TOKEN = 'sync-secret-123';
    const app = createApiApp({ syncStatePersistPath: null });

    const rejected = await request(app)
      .post('/api/v1/state')
      .send({ keys: { worklife_jobs_v3: { value: '[]', updatedAtMs: 1 } } });
    expect(rejected.status).toBe(401);

    const accepted = await request(app)
      .post('/api/v1/state')
      .set('X-WorkLife-Sync-Token', 'sync-secret-123')
      .send({ keys: { worklife_jobs_v3: { value: '[]', updatedAtMs: 1 } } });
    expect(accepted.status).toBe(200);
  });

  it('handles POST /account-deletion safely and escapes HTML XSS', async () => {
    const app = createApiApp({ syncStatePersistPath: null });
    const res = await request(app)
      .post('/account-deletion')
      .type('form')
      .send({ phone: '<script>alert(1)</script>' });
    expect(res.status).toBe(200);
    expect(res.text).not.toContain('<script>alert(1)</script>');
    expect(res.text).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
});
