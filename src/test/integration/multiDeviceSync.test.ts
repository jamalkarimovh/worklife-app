// @vitest-environment jsdom
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiApp } from '../../../server/app.ts';
import { storageGetString, storageSet } from '../../core/storage.ts';
import { startCloudSync } from '../../services/cloudSync.ts';
import { subscribeWorkLifeState } from '../../services/store/eventBus.ts';

describe('Multi-device cross-phone real-time state sync', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('syncs shared cross-role state via /api/v1/state with CORS and filters private keys', async () => {
    const app = createApiApp({ syncStatePersistPath: null });

    const preflight = await request(app).options('/api/v1/state');
    expect(preflight.status).toBe(204);
    expect(preflight.headers['access-control-allow-origin']).toBe('*');

    const postRes = await request(app)
      .post('/api/v1/state')
      .send({
        keys: {
          worklife_jobs_v3: {
            value: JSON.stringify([{ id: 'job_sync_1', title: 'Elektrik işi' }]),
            updatedAtMs: 1000,
          },
          worklife_market_orders_v1: {
            value: JSON.stringify([{ id: 'ord_sync_1', status: 'pending' }]),
            updatedAtMs: 1000,
          },
          worklife_courier_callouts_v1: {
            value: JSON.stringify([{ id: 'call_sync_1', status: 'open' }]),
            updatedAtMs: 1000,
          },
          worklife_credentials_v1: {
            value: 'SECRET_MUST_BE_IGNORED',
            updatedAtMs: 1000,
          },
        },
      });

    expect(postRes.status).toBe(200);
    expect(postRes.body.version).toBe(1);
    expect(postRes.body.acceptedCount).toBe(3);

    const getRes = await request(app).get('/api/v1/state');
    expect(getRes.status).toBe(200);
    expect(getRes.body.version).toBe(1);
    expect(getRes.body.unchanged).toBe(false);
    expect(getRes.body.keys.worklife_jobs_v3.value).toContain('job_sync_1');
    expect(getRes.body.keys.worklife_market_orders_v1.value).toContain('ord_sync_1');
    expect(getRes.body.keys.worklife_courier_callouts_v1.value).toContain('call_sync_1');
    expect(getRes.body.keys.worklife_credentials_v1).toBeUndefined();

    const unchangedRes = await request(app).get('/api/v1/state?sinceVersion=1');
    expect(unchangedRes.status).toBe(200);
    expect(unchangedRes.body.unchanged).toBe(true);
    expect(unchangedRes.body.keys).toEqual({});
  });

  it('hydrates remote state from cloud and pushes local writes without echo loops', async () => {
    const serverStore: Record<string, { value: string; updatedAtMs: number }> = {
      worklife_jobs_v3: {
        value: JSON.stringify([{ id: 'job_remote_99', title: 'Santexnik işi' }]),
        updatedAtMs: 5000,
      },
    };
    let serverVersion = 1;

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (init?.method === 'POST' && url.endsWith('/api/v1/state')) {
        const parsed = JSON.parse(String(init.body)) as {
          keys: Record<string, { value: string; updatedAtMs: number }>;
        };
        for (const [k, v] of Object.entries(parsed.keys)) {
          serverStore[k] = v;
        }
        serverVersion += 1;
        return new Response(JSON.stringify({ version: serverVersion }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ version: serverVersion, unchanged: false, keys: serverStore }),
        { status: 200 }
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const stateNotified = vi.fn();
    const unsubEvent = subscribeWorkLifeState(stateNotified);
    const stopSync = startCloudSync({
      forceInTest: true,
      baseUrl: 'https://worklife-app.onrender.com',
      pollIntervalMs: 60_000,
    });

    // Wait for initial hydration microtasks
    await new Promise((r) => setTimeout(r, 40));

    expect(storageGetString('worklife_jobs_v3')).toContain('job_remote_99');
    expect(stateNotified).toHaveBeenCalled();

    // Local write on Phone A pushes to server
    storageSet('worklife_courier_callouts_v1', [{ id: 'call_phone_a', status: 'arrived' }]);
    await new Promise((r) => setTimeout(r, 120));

    expect(serverStore.worklife_courier_callouts_v1.value).toContain('call_phone_a');

    stopSync();
    unsubEvent();
  });
});
