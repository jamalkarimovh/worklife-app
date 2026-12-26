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

  it('CRDT-merges user directory & live online presence across physical phones while stripping admin/deleted accounts', async () => {
    const app = createApiApp({ syncStatePersistPath: null });
    const now = Date.now();

    // Phone A registers Worker 1 + also accidentally attempts to push *admin* profile
    await request(app)
      .post('/api/v1/state')
      .send({
        keys: {
          worklife_user_directory_v1: {
            value: JSON.stringify([
              {
                uid: 'usr_phone_a_worker',
                userIdCode: '46887151',
                displayName: 'Çinare Nurumova',
                activePortal: 'worker',
                ownedPortals: ['employer', 'worker'],
                updatedAtIso: new Date(now).toISOString(),
              },
              {
                uid: 'usr_super_leaked',
                displayName: '*superadmin*',
                accountType: 'super_admin',
                activePortal: 'employer',
                updatedAtIso: new Date(now).toISOString(),
              },
            ]),
            updatedAtMs: 5000,
          },
          worklife_online_presence_v1: {
            value: JSON.stringify({
              usr_phone_a_worker: {
                uid: 'usr_phone_a_worker',
                displayName: 'Çinare Nurumova',
                activePortal: 'worker',
                online: true,
                lastSeenAtMs: now,
              },
              usr_admin: {
                uid: 'usr_admin',
                displayName: '*admin*',
                accountType: 'admin',
                activePortal: 'employer',
                online: true,
                lastSeenAtMs: now,
              },
            }),
            updatedAtMs: 5000,
          },
        },
      });

    // Phone B registers Courier 2 even with an older client clock (updatedAtMs: 3000) -> must MERGE, not overwrite Phone A
    await request(app)
      .post('/api/v1/state')
      .send({
        keys: {
          worklife_user_directory_v1: {
            value: JSON.stringify([
              {
                uid: 'usr_phone_b_courier',
                userIdCode: '77889900',
                displayName: 'Rəşad Kuryer',
                activePortal: 'delivery',
                ownedPortals: ['employer', 'delivery'],
                updatedAtIso: new Date(now - 2000).toISOString(),
              },
            ]),
            updatedAtMs: 3000,
          },
          worklife_online_presence_v1: {
            value: JSON.stringify({
              usr_phone_b_courier: {
                uid: 'usr_phone_b_courier',
                displayName: 'Rəşad Kuryer',
                activePortal: 'delivery',
                online: true,
                lastSeenAtMs: now,
              },
            }),
            updatedAtMs: 3000,
          },
        },
      });

    const getRes = await request(app).get('/api/v1/state');
    expect(getRes.status).toBe(200);
    const mergedDir = JSON.parse(getRes.body.keys.worklife_user_directory_v1.value) as Array<{
      uid: string;
      displayName: string;
    }>;
    const mergedPresence = JSON.parse(getRes.body.keys.worklife_online_presence_v1.value) as Record<
      string,
      unknown
    >;

    expect(mergedDir.map((u) => u.uid).sort()).toEqual([
      'usr_phone_a_worker',
      'usr_phone_b_courier',
    ]);
    expect(mergedPresence.usr_phone_a_worker).toBeDefined();
    expect(mergedPresence.usr_phone_b_courier).toBeDefined();
    expect(mergedPresence.usr_admin).toBeUndefined();
  });

  it('syncs directory, presence & receipts across phones via worklife_qr_v4 CRDT relay envelope even on legacy allowlists', async () => {
    const serverStore: Record<string, { value: string; updatedAtMs: number }> = {
      worklife_qr_v4: {
        value: JSON.stringify({
          v: 1,
          updatedAtMs: 5000,
          users: [
            {
              uid: 'usr_remote_worker_9',
              userIdCode: '99112233',
              displayName: 'Nigar Usta',
              avatarUrl: 'https://example.com/nigar.png',
              activePortal: 'worker',
              ownedPortals: ['employer', 'worker'],
              updatedAtIso: new Date(5000).toISOString(),
            },
          ],
          presence: {
            usr_remote_worker_9: {
              uid: 'usr_remote_worker_9',
              displayName: 'Nigar Usta',
              activePortal: 'worker',
              online: true,
              lastSeenAtMs: Date.now(),
            },
          },
        }),
        updatedAtMs: 5000,
      },
    };
    let serverVersion = 1;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (init?.method === 'POST' && url.endsWith('/api/v1/state')) {
          const parsed = JSON.parse(String(init.body)) as {
            keys: Record<string, { value: string; updatedAtMs: number }>;
          };
          let acceptedCount = 0;
          // Simulate legacy server accepting ONLY worklife_qr_v4 and ignoring worklife_user_directory_v1
          if (parsed.keys.worklife_qr_v4) {
            serverStore.worklife_qr_v4 = parsed.keys.worklife_qr_v4;
            acceptedCount = 1;
            serverVersion += 1;
          }
          return new Response(JSON.stringify({ version: serverVersion, acceptedCount }), { status: 200 });
        }
        return new Response(
          JSON.stringify({ version: serverVersion, unchanged: false, keys: serverStore }),
          { status: 200 }
        );
      })
    );

    // Seed local user on Phone A before sync starts
    storageSet('worklife_user_directory_v1', [
      {
        uid: 'usr_local_emp_1',
        userIdCode: '11220099',
        displayName: 'Rauf İşsahibi',
        activePortal: 'employer',
        ownedPortals: ['employer'],
        updatedAtIso: new Date(6000).toISOString(),
      },
    ]);

    const stopSync = startCloudSync({
      forceInTest: true,
      baseUrl: 'https://worklife-app.onrender.com',
      pollIntervalMs: 60_000,
    });

    await new Promise((r) => setTimeout(r, 150));

    const localDir = storageGetString('worklife_user_directory_v1') || '';
    const localPresence = storageGetString('worklife_online_presence_v1') || '';
    expect(localDir).toContain('Nigar Usta');
    expect(localDir).toContain('Rauf İşsahibi');
    expect(localDir).toContain('https://example.com/nigar.png');
    expect(localPresence).toContain('usr_remote_worker_9');

    // Merged envelope pushed back to relay contains BOTH Phone A and Phone B users
    expect(serverStore.worklife_qr_v4.value).toContain('usr_local_emp_1');
    expect(serverStore.worklife_qr_v4.value).toContain('usr_remote_worker_9');

    stopSync();
  });

  it('exposes real-time telemetry snapshot and rolling request logs via GET /api/v1/telemetry', async () => {
    const app = createApiApp({ syncStatePersistPath: null });
    await request(app).get('/api/v1/health');
    await request(app).post('/api/v1/state').send({
      keys: {
        worklife_jobs_v3: { value: '[]', updatedAtMs: Date.now() },
      },
    });

    const telRes = await request(app).get('/api/v1/telemetry');
    expect(telRes.status).toBe(200);
    expect(telRes.body.apiVersion).toBe('v1');
    expect(typeof telRes.body.cpuPercent).toBe('number');
    expect(typeof telRes.body.ramPercent).toBe('number');
    expect(typeof telRes.body.wsActiveConnections).toBe('number');
    expect(typeof telRes.body.dbHealthPercent).toBe('number');
    expect(typeof telRes.body.apiP95Ms).toBe('number');
    expect(Array.isArray(telRes.body.recentLogs)).toBe(true);
    expect(telRes.body.recentLogs.length).toBeGreaterThanOrEqual(1);
  });

  it('v41: recovers after server restart (serverBootId change / sinceVersion > version) and never gets stuck on unchanged:true', async () => {
    const app = createApiApp({ syncStatePersistPath: null });
    const postRes = await request(app)
      .post('/api/v1/state')
      .send({
        keys: {
          worklife_market_orders_v1: {
            value: JSON.stringify([
              { id: 'ord_boot_1', status: 'employer_approved', updatedAtIso: '2026-12-22T10:00:00.000Z' },
            ]),
            updatedAtMs: 5000,
          },
        },
      });
    expect(postRes.status).toBe(200);
    expect(typeof postRes.body.serverBootId).toBe('string');

    // Simulate client holding a higher version from before server restart
    const afterReboot = await request(app).get('/api/v1/state?sinceVersion=99&bootId=old_boot_id');
    expect(afterReboot.status).toBe(200);
    expect(afterReboot.body.unchanged).toBe(false);
    expect(afterReboot.body.keys.worklife_market_orders_v1.value).toContain('employer_approved');

    // Same bootId and exact matching version returns unchanged: true
    const sameBoot = await request(app).get(
      `/api/v1/state?sinceVersion=${afterReboot.body.version}&bootId=${afterReboot.body.serverBootId}`
    );
    expect(sameBoot.status).toBe(200);
    expect(sameBoot.body.unchanged).toBe(true);
  });

  it('v41: CRDT-merges worklife_market_orders_v1 with clock skew so requested never overwrites employer_approved', async () => {
    const app = createApiApp({ syncStatePersistPath: null });

    // Market accepts contact with an OLDER device clock (updatedAtMs: 2000)
    const acceptRes = await request(app)
      .post('/api/v1/state')
      .send({
        keys: {
          worklife_market_orders_v1: {
            value: JSON.stringify([
              {
                id: 'ord_crdt_41',
                status: 'employer_approved',
                workerId: 'wrk_41',
                approvedAtIso: '2026-12-22T10:01:00.000Z',
                messages: [{ sender: 'market', text: 'Əlaqə qəbul edildi', time: '10:01' }],
              },
            ]),
            updatedAtMs: 2000,
          },
        },
      });
    expect(acceptRes.status).toBe(200);

    // Worker pushes stale requested copy with a NEWER device clock (updatedAtMs: 9999999)
    const staleWorkerRes = await request(app)
      .post('/api/v1/state')
      .send({
        keys: {
          worklife_market_orders_v1: {
            value: JSON.stringify([
              {
                id: 'ord_crdt_41',
                status: 'requested',
                workerId: 'wrk_41',
                itemsSummary: 'İlkin sorğu',
                messages: [{ sender: 'worker', text: 'Salam', time: '10:00' }],
              },
            ]),
            updatedAtMs: 9999999,
          },
        },
      });
    expect(staleWorkerRes.status).toBe(200);

    const getRes = await request(app).get('/api/v1/state');
    const orders = JSON.parse(getRes.body.keys.worklife_market_orders_v1.value) as Array<{
      id: string;
      status: string;
      approvedAtIso?: string;
      messages: Array<{ sender: string; text: string }>;
    }>;
    const merged = orders.find((o) => o.id === 'ord_crdt_41');
    expect(merged?.status).toBe('employer_approved');
    expect(merged?.approvedAtIso).toBe('2026-12-22T10:01:00.000Z');
    expect(merged?.messages.map((m) => m.text)).toEqual(
      expect.arrayContaining(['Əlaqə qəbul edildi', 'Salam'])
    );
  });

  it('v41: GET /api/v1/route validates coordinates and returns driving road route', async () => {
    const app = createApiApp({ syncStatePersistPath: null });

    const bad = await request(app).get('/api/v1/route?fromLat=999&fromLng=49&toLat=40&toLng=49');
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe('INVALID_COORDINATES');

    const ok = await request(app).get(
      '/api/v1/route?fromLat=40.4093&fromLng=49.8671&toLat=40.3768&toLng=49.8262&mode=driving'
    );
    expect(ok.status).toBe(200);
    expect(ok.body.apiVersion).toBe('v1');
    expect(ok.body.route.travelMode).toBe('driving');
    expect(ok.body.route.distanceKm).toBeGreaterThan(5.3); // Road route > straight ~5.0 km air-line
    expect(ok.body.route.points.length).toBeGreaterThan(2);
  });
});
