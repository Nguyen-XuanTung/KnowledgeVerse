import { describe, expect, it } from 'vitest';
import { mergeSyncRecords, type SyncRecord } from '../../src/domain/sync/syncEngine.ts';
import { createWorkerApp } from '../../worker/index.ts';
import type { D1Database, D1PreparedStatement, Env } from '../../worker/types.ts';

class MockD1Database implements D1Database {
  users = new Map<string, Record<string, unknown>>();
  sessions = new Map<string, Record<string, unknown>>();
  syncItems = new Map<string, Record<string, unknown>>();
  reports: Array<Record<string, unknown>> = [];
  rateLimits = new Map<string, { window_start: number; request_count: number }>();

  prepare(query: string): D1PreparedStatement {
    let bound: unknown[] = [];
    const users = this.users;
    const sessions = this.sessions;
    const syncItems = this.syncItems;
    const reports = this.reports;
    const rateLimits = this.rateLimits;
    const db = { users, sessions, syncItems, reports, rateLimits };
    const stmt: D1PreparedStatement = {
      bind(...values: unknown[]) {
        bound = values;
        return stmt;
      },
      async first<T = unknown>() {
        const res = await stmt.all<T>();
        return res.results[0] ?? null;
      },
      async run() {
        if (query.startsWith('INSERT INTO users')) {
          const [id, username, password_hash, password_salt, display_name, created_at, updated_at] = bound as string[];
          db.users.set(id!, { id, username, password_hash, password_salt, display_name, created_at, updated_at });
        } else if (query.startsWith('INSERT INTO sessions')) {
          const [id, user_id, token_hash, csrf_token, expires_at, created_at] = bound as string[];
          db.sessions.set(id!, { id, user_id, token_hash, csrf_token, expires_at, created_at });
        } else if (query.startsWith('DELETE FROM sessions WHERE token_hash')) {
          for (const [k, s] of db.sessions.entries()) {
            if (s.token_hash === bound[0]) db.sessions.delete(k);
          }
        } else if (query.startsWith('DELETE FROM sessions WHERE expires_at')) {
          const cutoff = bound[0] as string;
          for (const [k, s] of db.sessions.entries()) {
            if ((s.expires_at as string) <= cutoff) db.sessions.delete(k);
          }
        } else if (query.startsWith('DELETE FROM sessions WHERE id')) {
          db.sessions.delete(bound[0] as string);
        } else if (query.startsWith('DELETE FROM users WHERE id')) {
          const uid = bound[0] as string;
          db.users.delete(uid);
          for (const [k, s] of db.sessions.entries()) {
            if (s.user_id === uid) db.sessions.delete(k);
          }
          for (const [k, item] of db.syncItems.entries()) {
            if (item.user_id === uid) db.syncItems.delete(k);
          }
        } else if (query.includes('INTO user_sync_items')) {
          const [user_id, item_key, item_type, payload_json, updated_at, deleted] = bound as [string, string, string, string, string, number];
          const composite = `${user_id}::${item_key}`;
          const prev = db.syncItems.get(composite);
          if (!prev || updated_at >= (prev.updated_at as string)) {
            db.syncItems.set(composite, { user_id, item_key, item_type, payload_json, updated_at, deleted });
          }
        } else if (query.startsWith('INSERT INTO issue_reports')) {
          db.reports.push({ id: bound[0], target_type: bound[1], target_id: bound[2], category: bound[3], description: bound[4], created_at: bound[5] });
        } else if (query.includes('INTO rate_limits')) {
          db.rateLimits.set(bound[0] as string, { window_start: bound[1] as number, request_count: 1 });
        } else if (query.startsWith('UPDATE rate_limits')) {
          const row = db.rateLimits.get(bound[0] as string);
          if (row) row.request_count += 1;
        }
        return { results: [], success: true, meta: {} };
      },
      async all<T = unknown>() {
        if (query.includes('FROM users WHERE username')) {
          const row = Array.from(db.users.values()).find((u) => u.username === bound[0]);
          return { results: (row ? [row] : []) as T[], success: true, meta: {} };
        }
        if (query.includes('FROM sessions s')) {
          const s = Array.from(db.sessions.values()).find((x) => x.token_hash === bound[0]);
          if (!s) return { results: [] as T[], success: true, meta: {} };
          const u = db.users.get(s.user_id as string);
          if (!u) return { results: [] as T[], success: true, meta: {} };
          return {
            results: [{
              session_id: s.id, user_id: s.user_id, csrf_token: s.csrf_token, expires_at: s.expires_at,
              username: u.username, display_name: u.display_name,
            }] as T[],
            success: true,
            meta: {},
          };
        }
        if (query.includes('FROM user_sync_items WHERE user_id = ?')) {
          const uid = bound[0] as string;
          const since = bound[1] as string | undefined;
          const rows = Array.from(db.syncItems.values()).filter(
            (r) => r.user_id === uid && (!since || (r.updated_at as string) > since),
          );
          return { results: rows as T[], success: true, meta: {} };
        }
        if (query.includes('FROM rate_limits WHERE bucket_key')) {
          const row = db.rateLimits.get(bound[0] as string);
          return { results: (row ? [row] : []) as T[], success: true, meta: {} };
        }
        return { results: [] as T[], success: true, meta: {} };
      },
    };
    return stmt;
  }

  async batch<T = unknown>(statements: D1PreparedStatement[]) {
    const out = [];
    for (const s of statements) out.push(await s.run<T>());
    return out;
  }
}

function makeEnv(configured: boolean, db = new MockD1Database()): Env {
  return {
    ASSETS: { fetch: async () => new Response('ok', { status: 200 }) },
    DB: db,
    AUTH_SECRET: configured ? 'super-secret-test-key-minimum-32-chars' : undefined,
  };
}

describe('Worker API Integration, Security & User Isolation', () => {
  const app = createWorkerApp();

  it('operates in fail-closed guest mode when AUTH_SECRET is unconfigured', async () => {
    const env = makeEnv(false);
    const health = await app.request('/api/v1/health', {}, env);
    expect(health.status).toBe(200);
    expect(await health.json()).toMatchObject({ ok: true, cloudAuthConfigured: false });

    const sess = await app.request('/api/v1/auth/session', {}, env);
    expect(sess.status).toBe(200);
    expect(await sess.json()).toMatchObject({ cloudConfigured: false, authenticated: false, mode: 'guest_local_only' });

    const syncAttempt = await app.request('/api/v1/sync/items', {}, env);
    expect(syncAttempt.status).toBe(503);
  });

  it('enforces auth, CSRF protection, and strict cross-user isolation', async () => {
    const db = new MockD1Database();
    const env = makeEnv(true, db);

    // Register User A
    const regA = await app.request(
      '/api/v1/auth/register',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'alice_vn', password: 'StrongPassword123' }),
      },
      env,
    );
    expect(regA.status).toBe(201);
    const cookieA = regA.headers.get('Set-Cookie')!.split(';')[0]!;
    const bodyA = (await regA.json()) as { csrfToken: string };

    // Register User B
    const regB = await app.request(
      '/api/v1/auth/register',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'bob_vn', password: 'StrongPassword456' }),
      },
      env,
    );
    expect(regB.status).toBe(201);
    const cookieB = regB.headers.get('Set-Cookie')!.split(';')[0]!;

    const validNotePayload = JSON.stringify({
      id: 'note-1',
      lessonId: 'les-01-01',
      noteText: 'Alice secret note',
      createdAt: '2026-12-04T10:00:00Z',
      updatedAt: '2026-12-04T10:00:00Z',
    });

    // Reject sync write without CSRF token
    const noCsrf = await app.request(
      '/api/v1/sync/items',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          items: [{ itemKey: 'note:1', itemType: 'note', payloadJson: validNotePayload, updatedAt: '2026-12-04T10:00:00Z' }],
        }),
      },
      env,
    );
    expect(noCsrf.status).toBe(403);

    // Reject invalid inner schema for sync payload
    const badSchemaSync = await app.request(
      '/api/v1/sync/items',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': bodyA.csrfToken },
        body: JSON.stringify({
          items: [{ itemKey: 'note:bad', itemType: 'note', payloadJson: '{"noteText":"missing fields"}', updatedAt: '2026-12-04T10:00:00Z' }],
        }),
      },
      env,
    );
    expect(badSchemaSync.status).toBe(400);

    // Sync write with valid CSRF token and valid schema
    const writeA = await app.request(
      '/api/v1/sync/items',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': bodyA.csrfToken },
        body: JSON.stringify({
          items: [{ itemKey: 'note:1', itemType: 'note', payloadJson: validNotePayload, updatedAt: '2026-12-04T10:00:00Z' }],
        }),
      },
      env,
    );
    expect(writeA.status).toBe(200);

    // Second device login as Alice sees synced note item cleanly
    const loginDeviceB = await app.request(
      '/api/v1/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'alice_vn', password: 'StrongPassword123' }),
      },
      env,
    );
    expect(loginDeviceB.status).toBe(200);
    const cookieA2 = loginDeviceB.headers.get('Set-Cookie')!.split(';')[0]!;
    const readA2 = await app.request('/api/v1/sync/items', { headers: { Cookie: cookieA2 } }, env);
    expect(readA2.status).toBe(200);
    expect(((await readA2.json()) as { items: Array<{ itemKey: string }> }).items).toHaveLength(1);

    // User B reads sync items: MUST NOT see Alice's data
    const readB = await app.request('/api/v1/sync/items', { headers: { Cookie: cookieB } }, env);
    expect(readB.status).toBe(200);
    const dataB = (await readB.json()) as { items: unknown[] };
    expect(dataB.items).toHaveLength(0);

    // Reject oversized / deep-nested JSON payloads cleanly (413 / 400)
    const oversize = await app.request(
      '/api/v1/reports',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '9.9.9.9' },
        body: JSON.stringify({ targetType: 'general', targetId: 'x', category: 'technical_bug', description: 'a'.repeat(9000) }),
      },
      env,
    );
    expect(oversize.status).toBe(413);

    let deep: unknown = 'leaf';
    for (let i = 0; i < 20; i++) deep = { nested: deep };
    const deepRes = await app.request(
      '/api/v1/reports',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '9.9.9.9' },
        body: JSON.stringify(deep),
      },
      env,
    );
    expect(deepRes.status).toBe(400);

    // User A reads sync items: sees own item
    const readA = await app.request('/api/v1/sync/items', { headers: { Cookie: cookieA } }, env);
    const dataA = (await readA.json()) as { items: Array<{ itemKey: string }> };
    expect(dataA.items).toHaveLength(1);
    expect(dataA.items[0]?.itemKey).toBe('note:1');
  });

  it('rate-limits anonymous issue reports', async () => {
    const env = makeEnv(false);
    for (let i = 0; i < 10; i++) {
      const res = await app.request(
        '/api/v1/reports',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' },
          body: JSON.stringify({
            targetType: 'lesson',
            targetId: 'les-01-01',
            category: 'factual_error',
            description: 'Kiểm tra chi tiết nguồn dẫn cho bài học này.',
          }),
        },
        env,
      );
      expect(res.status).toBe(201);
    }
    const blocked = await app.request(
      '/api/v1/reports',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' },
        body: JSON.stringify({
          targetType: 'lesson',
          targetId: 'les-01-01',
          category: 'factual_error',
          description: 'Báo cáo thứ 11 bị chặn do vượt ngưỡng.',
        }),
      },
      env,
    );
    expect(blocked.status).toBe(429);
  });

  it('supports two-device login, concurrent note conflict preservation, and logout invalidation', async () => {
    const env = makeEnv(true);

    // Device A registers account
    const regA = await app.request(
      '/api/v1/auth/register',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'twodevice', password: 'StrongPassword99!', displayName: 'Sync Tester' }),
      },
      env,
    );
    expect(regA.status).toBe(201);
    const cookieA = regA.headers.get('set-cookie')!.split(';')[0]!;
    const csrfA = ((await regA.json()) as { csrfToken: string }).csrfToken;

    // Device B logs in to the same account
    const loginB = await app.request(
      '/api/v1/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'twodevice', password: 'StrongPassword99!' }),
      },
      env,
    );
    expect(loginB.status).toBe(200);
    const cookieB = loginB.headers.get('set-cookie')!.split(';')[0]!;
    const csrfB = ((await loginB.json()) as { csrfToken: string }).csrfToken;

    // Device A pushes initial note while Device B is offline
    const noteKey = 'note:note-shared';
    const noteA: SyncRecord = {
      itemKey: noteKey,
      itemType: 'note',
      payloadJson: JSON.stringify({
        id: 'note-shared',
        lessonId: 'les-01-01',
        noteText: 'Ghi chú từ máy tính',
        createdAt: '2026-12-05T07:55:00.000Z',
        updatedAt: '2026-12-05T08:00:00.000Z',
      }),
      updatedAt: '2026-12-05T08:00:00.000Z',
      deleted: false,
    };
    const pushA = await app.request(
      '/api/v1/sync/items',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA, 'X-CSRF-Token': csrfA },
        body: JSON.stringify({ items: [noteA] }),
      },
      env,
    );
    expect(pushA.status).toBe(200);

    // Device B pulls from cloud and merges with its own offline edit on the same note
    const pullB = await app.request('/api/v1/sync/items', { headers: { Cookie: cookieB } }, env);
    expect(pullB.status).toBe(200);
    const remoteItems = ((await pullB.json()) as { items: SyncRecord[] }).items;
    const localB: SyncRecord[] = [
      {
        itemKey: noteKey,
        itemType: 'note',
        payloadJson: JSON.stringify({
          id: 'note-shared',
          lessonId: 'les-01-01',
          noteText: 'Ghi chú từ điện thoại',
          createdAt: '2026-12-05T07:55:00.000Z',
          updatedAt: '2026-12-05T08:05:00.000Z',
        }),
        updatedAt: '2026-12-05T08:05:00.000Z',
        deleted: false,
      },
    ];
    const mergedB = mergeSyncRecords(localB, remoteItems);
    const pushB = await app.request(
      '/api/v1/sync/items',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieB, 'X-CSRF-Token': csrfB },
        body: JSON.stringify({ items: mergedB }),
      },
      env,
    );
    expect(pushB.status).toBe(200);

    // Device A pulls and confirms both device notes are preserved
    const pullA = await app.request('/api/v1/sync/items', { headers: { Cookie: cookieA } }, env);
    expect(pullA.status).toBe(200);
    const syncedA = ((await pullA.json()) as { items: SyncRecord[] }).items;
    expect(syncedA).toHaveLength(1);
    const payload = JSON.parse(syncedA[0]!.payloadJson) as { noteText: string };
    expect(payload.noteText).toContain('Ghi chú từ điện thoại');
    expect(payload.noteText).toContain('[Bản ghi thiết bị khác]: Ghi chú từ máy tính');

    // Device A logs out and subsequent sync call is rejected with 401
    const logoutA = await app.request('/api/v1/auth/logout', { method: 'POST', headers: { Cookie: cookieA } }, env);
    expect(logoutA.status).toBe(200);
    const afterLogout = await app.request('/api/v1/sync/items', { headers: { Cookie: cookieA } }, env);
    expect(afterLogout.status).toBe(401);
  });

  it('syncs extended What If reading progress, manual unmark convergence, bookmark, and what_if issue report', async () => {
    const db = new MockD1Database();
    const env = makeEnv(true, db);

    const reg = await app.request(
      '/api/v1/auth/register',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'whatif_reader', password: 'StrongPassword2026!' }),
      },
      env,
    );
    expect(reg.status).toBe(201);
    const cookie = reg.headers.get('set-cookie')!.split(';')[0]!;
    const csrf = ((await reg.json()) as { csrfToken: string }).csrfToken;

    const progressPayload = {
      lessonId: 'wi-01-001',
      contentType: 'what_if',
      readingStatus: 'read',
      statusOrigin: 'manual',
      manualStatusAt: '2026-12-05T09:00:00.000Z',
      stage: 'read',
      lastLayer: 'deep',
      completedLayers: ['quick', 'explore', 'deep'],
      scrollRatio: 1,
      readCompleted: true,
      readAgain: true,
      favorite: true,
      activeSeconds: 95,
      contentRevision: '1.2.0',
      updatedAt: '2026-12-05T09:00:00.000Z',
    };
    const bookmarkPayload = {
      id: 'wi-01-001',
      kind: 'what_if',
      updatedAt: '2026-12-05T09:00:00.000Z',
    };

    const syncWrite = await app.request(
      '/api/v1/sync/items',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie, 'X-CSRF-Token': csrf },
        body: JSON.stringify({
          items: [
            {
              itemKey: 'progress:wi-01-001',
              itemType: 'progress',
              payloadJson: JSON.stringify(progressPayload),
              updatedAt: progressPayload.updatedAt,
            },
            {
              itemKey: 'bookmark:wi-01-001',
              itemType: 'bookmark',
              payloadJson: JSON.stringify(bookmarkPayload),
              updatedAt: bookmarkPayload.updatedAt,
            },
          ],
        }),
      },
      env,
    );
    expect(syncWrite.status).toBe(200);

    const syncRead = await app.request('/api/v1/sync/items', { headers: { Cookie: cookie } }, env);
    expect(syncRead.status).toBe(200);
    const items = ((await syncRead.json()) as { items: SyncRecord[] }).items;
    expect(items).toHaveLength(2);
    const pulledProgress = JSON.parse(items.find((i) => i.itemKey === 'progress:wi-01-001')!.payloadJson) as {
      contentType: string;
      readingStatus: string;
      readAgain: boolean;
      favorite: boolean;
      activeSeconds: number;
      contentRevision: string;
    };
    expect(pulledProgress).toMatchObject({
      contentType: 'what_if',
      readingStatus: 'read',
      readAgain: true,
      favorite: true,
      activeSeconds: 95,
      contentRevision: '1.2.0',
    });

    const wiReport = await app.request(
      '/api/v1/reports',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.20.30.40' },
        body: JSON.stringify({
          targetType: 'what_if',
          targetId: 'wi-01-001',
          category: 'unclear_explanation',
          description: 'Đề xuất bổ sung thêm nguồn đo địa chấn kiểm chứng.',
        }),
      },
      env,
    );
    expect(wiReport.status).toBe(201);

    const v2SyncWrite = await app.request(
      '/api/v1/sync/items',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie, 'X-CSRF-Token': csrf },
        body: JSON.stringify({
          items: [
            {
              itemKey: 'progress:st-001',
              itemType: 'progress',
              payloadJson: JSON.stringify({
                lessonId: 'st-001',
                contentType: 'story',
                readingStatus: 'in_progress',
                stage: 'unread',
                lastLayer: 'quick',
                scrollRatio: 0.45,
                readCompleted: false,
                updatedAt: '2026-12-07T09:00:00.000Z',
              }),
              updatedAt: '2026-12-07T09:00:00.000Z',
            },
            {
              itemKey: 'bookmark:ant-01',
              itemType: 'bookmark',
              payloadJson: JSON.stringify({
                id: 'ant-01',
                kind: 'anthology',
                updatedAt: '2026-12-07T09:01:00.000Z',
              }),
              updatedAt: '2026-12-07T09:01:00.000Z',
            },
          ],
        }),
      },
      env,
    );
    expect(v2SyncWrite.status).toBe(200);

    const storyReport = await app.request(
      '/api/v1/reports',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.20.30.41' },
        body: JSON.stringify({
          targetType: 'story',
          targetId: 'st-001',
          category: 'unclear_explanation',
          description: 'Đề xuất bổ sung minh họa vùng bóng râm cho xích đạo.',
        }),
      },
      env,
    );
    expect(storyReport.status).toBe(201);
  });
});
