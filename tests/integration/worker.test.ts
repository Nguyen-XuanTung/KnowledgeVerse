import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { SyncMutation, SyncReply, SyncVersion } from '../../src/domain/sync/syncProtocol.ts';
import { createWorkerApp } from '../../worker/index.ts';
import type { D1Database, D1PreparedStatement, D1Result, Env } from '../../worker/types.ts';

const initial = readFileSync(new URL('../../migrations/0001_initial.sql', import.meta.url), 'utf8');
const causal = readFileSync(new URL('../../migrations/0002_causal_sync.sql', import.meta.url), 'utf8');
const app = createWorkerApp();
const dbs: DatabaseSync[] = [];
const time = '2026-12-05T09:00:00.000Z';
const endpoint = '/api/v2/sync/items';

afterEach(() => {
  for (const db of dbs.splice(0)) db.close();
});

function fixture(configured = true, migrated = true) {
  const sql = new DatabaseSync(':memory:');
  dbs.push(sql);
  sql.exec(initial);
  if (migrated) sql.exec(causal);
  const prepare = (query: string): D1PreparedStatement => {
    const stmt = sql.prepare(query);
    let bound: SQLInputValue[] = [];
    const all = async <T = unknown>(): Promise<D1Result<T>> => ({
      results: stmt.all(...bound) as T[], success: true, meta: {},
    });
    return {
      bind(...values) { bound = values as SQLInputValue[]; return this; },
      async first<T = unknown>() { return (await all<T>()).results[0] ?? null; },
      all,
      run: all,
    };
  };
  const DB: D1Database = {
    prepare,
    async batch<T = unknown>(statements: D1PreparedStatement[]) {
      const out: D1Result<T>[] = [];
      sql.exec('BEGIN');
      try {
        for (const stmt of statements) out.push(await stmt.run<T>());
        sql.exec('COMMIT');
        return out;
      } catch (err) {
        sql.exec('ROLLBACK');
        throw err;
      }
    },
  };
  const env: Env = {
    ASSETS: { fetch: async () => new Response('asset') }, DB,
    AUTH_SECRET: configured ? 'synthetic-worker-test-only-config' : undefined,
  };
  return { sql, env };
}

async function signIn(env: Env, username: string, mode: 'register' | 'login' = 'register') {
  const response = await app.request(`/api/v1/auth/${mode}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: 'Test only password!' }),
  }, env);
  expect(response.status).toBe(mode === 'register' ? 201 : 200);
  const { csrfToken, user } = await response.json() as { csrfToken: string; user: { id: string } };
  const cookie = response.headers.get('set-cookie')!.split(';')[0]!;
  return { userId: user.id, headers: { Cookie: cookie, 'X-CSRF-Token': csrfToken } };
}

function mutation(itemKey: string, itemType: SyncMutation['itemType'], value: object | null, baseRevision = 0): SyncMutation {
  return { itemKey, itemType, payloadJson: JSON.stringify(value), deleted: value === null, baseRevision, mutationId: crypto.randomUUID() };
}

function note(text: string, updatedAt = time) {
  return { id: 'note-1', lessonId: 'les-01-01', noteText: text, createdAt: time, updatedAt };
}

async function push(env: Env, headers: HeadersInit, ...items: SyncMutation[]): Promise<SyncReply[]> {
  const response = await app.request(endpoint, {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ items }),
  }, env);
  expect(response.status).toBe(200);
  return (await response.json() as { results: SyncReply[] }).results;
}

async function pull(env: Env, headers: HeadersInit) {
  const response = await app.request(endpoint, { headers }, env);
  expect(response.status).toBe(200);
  return await response.json() as { userId: string; items: SyncVersion[]; nextAfter: string | null };
}

describe('Worker API and versioned sync', () => {
  it('keeps public reading local when auth is not configured', async () => {
    const { env } = fixture(false);
    const health = await app.request('/api/v1/health', {}, env);
    expect(await health.json()).toMatchObject({ ok: true, cloudAuthConfigured: false });
    const session = await app.request('/api/v1/auth/session', {}, env);
    expect(await session.json()).toMatchObject({ cloudConfigured: false, authenticated: false, mode: 'guest_local_only' });
    expect((await app.request(endpoint, {}, env)).status).toBe(503);
  });

  it('isolates users and requires the active session token before reading or writing', async () => {
    const { env } = fixture();
    const a = await signIn(env, 'alice');
    const b = await signIn(env, 'belle');
    const op = mutation('note:note-1', 'note', note('Ghi chú của A.'));
    const write = (headers: HeadersInit, record: SyncMutation) => app.request(endpoint, {
      method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [record] }),
    }, env);
    expect((await app.request(endpoint, {}, env)).status).toBe(401);
    expect((await write({ Cookie: a.headers.Cookie }, op)).status).toBe(403);
    expect((await write(a.headers, { ...op, itemKey: 'note:sai-khoa' })).status).toBe(400);
    expect((await write(a.headers, { ...op, payloadJson: '{"noteText":"thiếu trường"}' })).status).toBe(400);
    expect((await app.request(endpoint, {
      headers: { ...a.headers, Cookie: b.headers.Cookie },
    }, env)).status).toBe(403);
    expect((await push(env, a.headers, op))[0]?.acceptedRevision).toBe(1);
    const device2 = await signIn(env, 'alice', 'login');
    expect(await pull(env, device2.headers)).toMatchObject({ userId: a.userId, items: [{ itemKey: op.itemKey }] });
    expect(await pull(env, b.headers)).toMatchObject({ userId: b.userId, items: [] });
    expect((await app.request('/api/v1/sync/items', { headers: a.headers }, env)).status).toBe(426);
    expect((await app.request('/api/v1/sync/items', { method: 'POST', headers: a.headers }, env)).status).toBe(426);
    expect((await app.request('/api/v1/auth/logout', { method: 'POST', headers: { Cookie: a.headers.Cookie } }, env)).status).toBe(403);
    expect((await app.request('/api/v1/auth/logout', { method: 'POST', headers: a.headers }, env)).status).toBe(200);
    expect((await app.request(endpoint, { headers: a.headers }, env)).status).toBe(401);
    expect((await pull(env, device2.headers)).items).toHaveLength(1);
  });

  it('preserves reports rate limits and bounded JSON validation', async () => {
    const { env } = fixture(false);
    const report = (data: unknown, ip = '10.10.1.5') => app.request('/api/v1/reports', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
      body: JSON.stringify(data),
    }, env);
    expect((await report({ description: 'a'.repeat(9000) }, '10.10.1.6')).status).toBe(413);
    let deep: unknown = 'leaf';
    for (let i = 0; i < 20; i++) deep = { nested: deep };
    expect((await report(deep, '10.10.1.6')).status).toBe(400);
    for (let i = 0; i < 11; i++) {
      const result = await report({ targetType: 'what_if', targetId: 'wi-01-001', category: 'factual_error',
        description: 'Đề xuất bổ sung nguồn kiểm chứng.' });
      expect(result.status).toBe(i === 10 ? 429 : 201);
    }
  });

  it('acknowledges an old retry after a newer confirmed edit and never revives a deleted note', async () => {
    const { env, sql } = fixture();
    const a = await signIn(env, 'reader');
    const b = await signIn(env, 'reader', 'login');
    const key = 'note:note-1';
    const first = mutation(key, 'note', note('Bản đầu', '2999-12-01T00:00:00.000Z'));
    expect((await push(env, a.headers, first))[0]?.acceptedRevision).toBe(1);
    const next = mutation(key, 'note', note('Bản đã sửa', '1999-12-01T00:00:00.000Z'), 1);
    expect((await push(env, b.headers, next))[0]?.acceptedRevision).toBe(2);
    const [retry] = await push(env, a.headers, first);
    expect(retry).toMatchObject({ acceptedRevision: 1, current: { revision: 2, payloadJson: next.payloadJson } });
    const concurrent = mutation(key, 'note', note('Bản sửa chưa gửi'), 1);
    expect((await push(env, a.headers, concurrent))[0]).toMatchObject({ acceptedRevision: null, current: { revision: 2 } });
    const tombstone = mutation(key, 'note', null, 2);
    expect((await push(env, b.headers, tombstone))[0]?.acceptedRevision).toBe(3);
    expect((await push(env, a.headers, tombstone))[0]?.acceptedRevision).toBe(3);
    for (const version of [0, 2, 3]) {
      expect((await push(env, a.headers, mutation(key, 'note', note('Cũ'), version)))[0]).toMatchObject({
        acceptedRevision: null, current: { revision: 3, deleted: true },
      });
    }
    expect((await pull(env, a.headers)).items).toEqual([{
      itemKey: key, itemType: 'note', payloadJson: 'null', deleted: true, revision: 3,
    }]);
    expect(sql.prepare('SELECT count(*) AS total FROM user_sync_receipts').get()).toMatchObject({ total: 3 });
  });

  it('syncs reading state, accepts a later manual unread and permits intentional bookmark re-add', async () => {
    const { env } = fixture();
    const a = await signIn(env, 'whatif_reader');
    const progress = {
      lessonId: 'wi-01-001', contentType: 'what_if', readingStatus: 'read', statusOrigin: 'manual',
      manualStatusAt: time, stage: 'read', lastLayer: 'deep', completedLayers: ['quick', 'explore', 'deep'],
      scrollRatio: 1, readCompleted: true, readAgain: true, favorite: true, activeSeconds: 95,
      contentRevision: '1.2.0', updatedAt: time,
    };
    const key = 'bm:anthology:ant-01';
    const bookmark = { id: 'ant-01', kind: 'anthology', updatedAt: time };
    expect(await push(env, a.headers, mutation('prog:wi-01-001', 'progress', progress),
      mutation(key, 'bookmark', bookmark))).toMatchObject([{ acceptedRevision: 1 }, { acceptedRevision: 1 }]);
    expect((await pull(env, a.headers)).items.find(i => i.itemType === 'progress')?.payloadJson).toBe(JSON.stringify(progress));
    const unread = { ...progress, readingStatus: 'unread', readCompleted: false, completedLayers: [], scrollRatio: 0 };
    expect(await push(env, a.headers, mutation('prog:wi-01-001', 'progress', unread, 1),
      mutation(key, 'bookmark', null, 1))).toMatchObject([{ acceptedRevision: 2 }, { acceptedRevision: 2 }]);
    expect((await push(env, a.headers, mutation(key, 'bookmark', bookmark, 2)))[0]?.acceptedRevision).toBe(3);
    expect((await pull(env, a.headers)).items).toMatchObject([
      { itemKey: key, deleted: false, revision: 3 }, { itemType: 'progress', payloadJson: JSON.stringify(unread), revision: 2 },
    ]);
  });

  it('migrates old live rows and tombstones without changing their bytes, and fails closed on old writes', async () => {
    const { env, sql } = fixture(true, false);
    const reader = await signIn(env, 'legacy_reader');
    const legacyWrite = sql.prepare(
      'INSERT INTO user_sync_items (user_id,item_key,item_type,payload_json,updated_at,deleted) VALUES (?,?,?,?,?,?)',
    );
    const bytes = JSON.stringify(note('Ghi chú trước nâng cấp'));
    legacyWrite.run(reader.userId, 'note:note-1', 'note', bytes, time, 0);
    legacyWrite.run(reader.userId, 'note:old-removed', 'note', bytes, time, 1);
    sql.exec(causal);
    expect((await pull(env, reader.headers)).items).toMatchObject([
      { itemKey: 'note:note-1', payloadJson: bytes, revision: 1, deleted: false },
      { itemKey: 'note:old-removed', payloadJson: 'null', revision: 1, deleted: true },
    ]);
    expect(sql.prepare('SELECT payload_json FROM user_sync_items WHERE deleted=1').get()).toMatchObject({ payload_json: bytes });
    expect(() => legacyWrite.run(reader.userId, 'note:legacy-new', 'note', bytes, time, 0)).toThrow('versioned sync required');
    expect(() => sql.prepare('UPDATE user_sync_items SET payload_json=? WHERE user_id=?').run('none', reader.userId))
      .toThrow('versioned sync required');
    expect((await push(env, reader.headers, mutation('note:note-1', 'note', note('Sau nâng cấp'), 1)))[0]?.acceptedRevision).toBe(2);
  });
});
