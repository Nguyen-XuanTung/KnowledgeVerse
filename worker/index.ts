import { Hono, type Context } from 'hono';
import { z } from 'zod';
import {
  readSyncValue, SYNC_READ_PAGE, SyncMutationBatchSchema, type SyncVersion,
} from '../src/domain/sync/syncProtocol.ts';
import {
  BoundedJsonError,
  PayloadTooLargeError,
  parseBoundedJson,
  type SafeJsonLimits,
} from '../src/domain/security/safeJson.ts';
import {
  createSession,
  destroySession,
  hashPassword,
  isCloudAuthConfigured,
  readSession,
  sha256Hex,
  verifyPassword,
} from './auth.ts';
import { applyApiSecurityHeaders, checkAllowedOrigin, checkRateLimit } from './securityHeaders.ts';
import type { Env } from './types.ts';

type SyncRow = {
  item_key: string;
  item_type: SyncVersion['itemType'];
  payload_json: string;
  deleted: number;
  revision: number;
};

function versionFromRow(row: SyncRow): SyncVersion {
  return {
    itemKey: row.item_key,
    itemType: row.item_type,
    payloadJson: row.deleted ? 'null' : row.payload_json,
    deleted: Boolean(row.deleted),
    revision: row.revision,
  };
}

async function readBoundedJsonBody(
  c: Context<{ Bindings: Env }>,
  limits: SafeJsonLimits,
): Promise<{ ok: true; data: unknown } | { ok: false; status: 400 | 413; error: string }> {
  let raw = '';
  try {
    raw = await c.req.text();
  } catch {
    return { ok: false, status: 400, error: 'INVALID_BODY' };
  }
  try {
    return { ok: true, data: parseBoundedJson(raw, limits) };
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      return { ok: false, status: 413, error: 'PAYLOAD_TOO_LARGE' };
    }
    return {
      ok: false,
      status: 400,
      error: err instanceof BoundedJsonError ? err.message : 'INVALID_JSON',
    };
  }
}

const CredentialsSchema = z.object({
  username: z.string().trim().min(3).max(48).regex(/^[a-zA-Z0-9_.-]+$/),
  password: z.string().min(8).max(128),
  displayName: z.string().trim().min(2).max(60).optional(),
});

const ReportSchema = z.object({
  targetType: z.enum(['story', 'anthology', 'lesson', 'what_if', 'video', 'asset', 'simulation', 'map', 'timeline', 'myth', 'general']),
  targetId: z.string().trim().min(1).max(100),
  category: z.enum(['factual_error', 'broken_media', 'unclear_explanation', 'translation', 'technical_bug']),
  description: z.string().trim().min(10).max(1500),
});

export function createWorkerApp() {
  const app = new Hono<{ Bindings: Env }>();

  app.use('/api/*', applyApiSecurityHeaders);
  app.use('/api/*', async (c, next) => {
    if (!checkAllowedOrigin(c)) {
      return c.json({ error: 'ORIGIN_NOT_ALLOWED' }, 403);
    }
    await next();
  });

  app.get('/api/v1/health', (c) => {
    return c.json({
      ok: true,
      service: 'knowledgeverse',
      cloudAuthConfigured: isCloudAuthConfigured(c.env),
      timestamp: new Date().toISOString(),
    });
  });

  // Anonymous, rate-limited content/bug reporting (works even without user login if DB is bound)
  app.post('/api/v1/reports', async (c) => {
    const clientIp = c.req.header('CF-Connecting-IP') ?? 'local';
    const rl = await checkRateLimit(c.env.DB, `report:${clientIp}`, 10, 3600);
    if (!rl.allowed) {
      return c.json({ error: 'RATE_LIMITED', message: 'Bạn đã gửi quá nhiều báo cáo trong giờ này.' }, 429);
    }

    const bodyRes = await readBoundedJsonBody(c, { maxBytes: 8192, maxDepth: 6, maxKeys: 40, maxArrayLength: 20 });
    if (!bodyRes.ok) return c.json({ error: bodyRes.error }, bodyRes.status);

    const parsed = ReportSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return c.json({ error: 'INVALID_REPORT', details: parsed.error.issues }, 400);
    }

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    if (c.env.DB) {
      await c.env.DB
        .prepare(
          'INSERT INTO issue_reports (id, target_type, target_id, category, description, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .bind(id, parsed.data.targetType, parsed.data.targetId, parsed.data.category, parsed.data.description, createdAt)
        .run();
    }

    return c.json({ ok: true, id, storedInCloud: Boolean(c.env.DB), createdAt }, 201);
  });

  // Cloud auth status
  app.get('/api/v1/auth/session', async (c) => {
    if (!isCloudAuthConfigured(c.env)) {
      return c.json({
        cloudConfigured: false,
        authenticated: false,
        mode: 'guest_local_only',
        message: 'Đồng bộ đám mây chưa được cấu hình. Dữ liệu của bạn vẫn được lưu an toàn trên thiết bị.',
      });
    }

    const session = await readSession(c);
    if (!session) {
      return c.json({ cloudConfigured: true, authenticated: false });
    }
    return c.json({
      cloudConfigured: true,
      authenticated: true,
      user: { id: session.userId, username: session.username, displayName: session.displayName },
      csrfToken: session.csrfToken,
    });
  });

  app.post('/api/v1/auth/register', async (c) => {
    if (!isCloudAuthConfigured(c.env)) {
      return c.json({ error: 'CLOUD_AUTH_NOT_CONFIGURED' }, 503);
    }
    const clientIp = c.req.header('CF-Connecting-IP') ?? 'local';
    const rl = await checkRateLimit(c.env.DB, `reg:${clientIp}`, 5, 3600);
    if (!rl.allowed) return c.json({ error: 'RATE_LIMITED' }, 429);

    const bodyRes = await readBoundedJsonBody(c, { maxBytes: 4096, maxDepth: 4, maxKeys: 20, maxArrayLength: 10 });
    if (!bodyRes.ok) return c.json({ error: bodyRes.error }, bodyRes.status);

    const parsed = CredentialsSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return c.json({ error: 'INVALID_INPUT', details: parsed.error.issues }, 400);
    }

    const existing = await c.env.DB!
      .prepare('SELECT id FROM users WHERE username = ?')
      .bind(parsed.data.username)
      .first<{ id: string }>();
    if (existing) {
      return c.json({ error: 'USERNAME_TAKEN' }, 409);
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const { hashHex, saltHex } = await hashPassword(parsed.data.password);
    const displayName = parsed.data.displayName ?? parsed.data.username;

    await c.env.DB!
      .prepare(
        'INSERT INTO users (id, username, password_hash, password_salt, display_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(id, parsed.data.username, hashHex, saltHex, displayName, now, now)
      .run();

    const { csrfToken } = await createSession(c, { id, username: parsed.data.username, displayName });
    return c.json({ ok: true, user: { id, username: parsed.data.username, displayName }, csrfToken }, 201);
  });

  app.post('/api/v1/auth/login', async (c) => {
    if (!isCloudAuthConfigured(c.env)) {
      return c.json({ error: 'CLOUD_AUTH_NOT_CONFIGURED' }, 503);
    }
    const clientIp = c.req.header('CF-Connecting-IP') ?? 'local';
    const rl = await checkRateLimit(c.env.DB, `login:${clientIp}`, 12, 900);
    if (!rl.allowed) return c.json({ error: 'RATE_LIMITED' }, 429);

    const bodyRes = await readBoundedJsonBody(c, { maxBytes: 4096, maxDepth: 4, maxKeys: 20, maxArrayLength: 10 });
    if (!bodyRes.ok) return c.json({ error: bodyRes.error }, bodyRes.status);

    const parsed = CredentialsSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return c.json({ error: 'INVALID_INPUT' }, 400);
    }

    const user = await c.env.DB!
      .prepare('SELECT id, username, display_name, password_hash, password_salt FROM users WHERE username = ?')
      .bind(parsed.data.username)
      .first<{ id: string; username: string; display_name: string; password_hash: string; password_salt: string }>();

    if (!user) {
      return c.json({ error: 'INVALID_CREDENTIALS' }, 401);
    }

    const ok = await verifyPassword(parsed.data.password, user.password_hash, user.password_salt);
    if (!ok) {
      return c.json({ error: 'INVALID_CREDENTIALS' }, 401);
    }

    const { csrfToken } = await createSession(c, {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
    });
    return c.json({ ok: true, user: { id: user.id, username: user.username, displayName: user.display_name }, csrfToken });
  });

  app.post('/api/v1/auth/logout', async (c) => {
    const session = await readSession(c);
    if (!session) return c.json({ error: 'UNAUTHORIZED' }, 401);
    if (c.req.header('X-CSRF-Token') !== session.csrfToken) {
      return c.json({ error: 'INVALID_CSRF_TOKEN' }, 403);
    }
    await destroySession(c);
    return c.json({ ok: true });
  });

  // Do not let a cached legacy client merge data into a shared browser store.
  app.all('/api/v1/sync/items', async (c) => {
    if (!isCloudAuthConfigured(c.env)) return c.json({ error: 'CLOUD_AUTH_NOT_CONFIGURED' }, 503);
    if (!await readSession(c)) return c.json({ error: 'UNAUTHORIZED' }, 401);
    return c.json({ error: 'SYNC_UPGRADE_REQUIRED' }, 426);
  });

  app.get('/api/v2/sync/items', async (c) => {
    if (!isCloudAuthConfigured(c.env)) return c.json({ error: 'CLOUD_AUTH_NOT_CONFIGURED' }, 503);
    const session = await readSession(c);
    if (!session) return c.json({ error: 'UNAUTHORIZED' }, 401);
    if (c.req.header('X-CSRF-Token') !== session.csrfToken) {
      return c.json({ error: 'INVALID_CSRF_TOKEN' }, 403);
    }
    const after = c.req.query('after') ?? '';
    if (after.length > 160) return c.json({ error: 'INVALID_CURSOR' }, 400);
    const { results } = await c.env.DB!.prepare(
      `SELECT item_key, item_type, payload_json, deleted, revision
       FROM user_sync_items WHERE user_id = ? AND item_key > ? ORDER BY item_key LIMIT ?`,
    ).bind(session.userId, after, SYNC_READ_PAGE + 1).all<SyncRow>();
    const items = results.slice(0, SYNC_READ_PAGE).map(versionFromRow);
    return c.json({
      userId: session.userId,
      items,
      nextAfter: results.length > SYNC_READ_PAGE ? items[SYNC_READ_PAGE - 1]!.itemKey : null,
    });
  });

  app.post('/api/v2/sync/items', async (c) => {
    if (!isCloudAuthConfigured(c.env)) return c.json({ error: 'CLOUD_AUTH_NOT_CONFIGURED' }, 503);
    const session = await readSession(c);
    if (!session) return c.json({ error: 'UNAUTHORIZED' }, 401);
    if (c.req.header('X-CSRF-Token') !== session.csrfToken) {
      return c.json({ error: 'INVALID_CSRF_TOKEN' }, 403);
    }
    const rl = await checkRateLimit(c.env.DB, `sync:${session.userId}`, 60, 900);
    if (!rl.allowed) return c.json({ error: 'RATE_LIMITED' }, 429);
    const body = await readBoundedJsonBody(c, { maxBytes: 524_288, maxDepth: 8, maxKeys: 500, maxArrayLength: 32 });
    if (!body.ok) return c.json({ error: body.error }, body.status);
    const parsed = SyncMutationBatchSchema.safeParse(body.data);
    if (!parsed.success) return c.json({ error: 'INVALID_SYNC_PAYLOAD' }, 400);
    const { items } = parsed.data;
    if (new Set(items.map(item => item.itemKey)).size !== items.length ||
        new Set(items.map(item => item.mutationId)).size !== items.length) {
      return c.json({ error: 'DUPLICATE_SYNC_OP' }, 400);
    }
    for (const item of items) {
      try {
        readSyncValue(item);
      } catch {
        return c.json({ error: 'INVALID_SYNC_ITEM', itemKey: item.itemKey }, 400);
      }
    }

    const db = c.env.DB!;
    const uid = session.userId;
    const hashes = await Promise.all(items.map(item =>
      sha256Hex(JSON.stringify([item.itemKey, item.itemType, item.payloadJson, item.deleted, item.baseRevision])),
    ));
    const now = new Date().toISOString();
    const statements = items.flatMap((item, index) => [
      db.prepare(
        `INSERT INTO user_sync_items
           (user_id, item_key, item_type, payload_json, updated_at, deleted, revision, mutation_id)
         SELECT ?, ?, ?, ?, ?, ?, ?, ?
         WHERE (? = 0 OR EXISTS (SELECT 1 FROM user_sync_items WHERE user_id = ? AND item_key = ?))
           AND NOT EXISTS (SELECT 1 FROM user_sync_receipts WHERE user_id = ? AND mutation_id = ?)
         ON CONFLICT(user_id, item_key) DO UPDATE SET
           payload_json = excluded.payload_json, updated_at = excluded.updated_at, deleted = excluded.deleted,
           revision = excluded.revision, mutation_id = excluded.mutation_id
         WHERE user_sync_items.revision = ? AND user_sync_items.item_type = excluded.item_type
           AND NOT (user_sync_items.item_type = 'note' AND user_sync_items.deleted = 1 AND excluded.deleted = 0)`,
      ).bind(uid, item.itemKey, item.itemType, item.payloadJson, now, Number(item.deleted),
        item.baseRevision + 1, item.mutationId, item.baseRevision, uid, item.itemKey,
        uid, item.mutationId, item.baseRevision),
      db.prepare(
        `INSERT OR IGNORE INTO user_sync_receipts (user_id, mutation_id, request_hash, revision)
         SELECT user_id, mutation_id, ?, revision FROM user_sync_items
         WHERE user_id = ? AND item_key = ? AND mutation_id = ?`,
      ).bind(hashes[index]!, uid, item.itemKey, item.mutationId),
      db.prepare(
        `SELECT item_key, item_type, payload_json, deleted, user_sync_items.revision,
                user_sync_receipts.revision AS accepted_revision, request_hash
         FROM user_sync_items LEFT JOIN user_sync_receipts
           ON user_sync_receipts.user_id = user_sync_items.user_id AND user_sync_receipts.mutation_id = ?
         WHERE user_sync_items.user_id = ? AND item_key = ?`,
      ).bind(item.mutationId, uid, item.itemKey),
    ]);
    // D1 batches are atomic. A retry can see its receipt even after a later mutation.
    const batch = await db.batch<SyncRow & { accepted_revision: number | null; request_hash: string | null }>(statements);
    const results = items.map((item, index) => {
      const row = batch[index * 3 + 2]?.results[0];
      return {
        mutationId: item.mutationId,
        acceptedRevision: row && row.request_hash === hashes[index] ? row.accepted_revision : null,
        current: row ? versionFromRow(row) : null,
      };
    });
    return c.json({ userId: uid, results });
  });

  app.delete('/api/v1/account', async (c) => {
    if (!isCloudAuthConfigured(c.env)) {
      return c.json({ error: 'CLOUD_AUTH_NOT_CONFIGURED' }, 503);
    }
    const session = await readSession(c);
    if (!session) return c.json({ error: 'UNAUTHORIZED' }, 401);

    const rl = await checkRateLimit(c.env.DB, `acct_del:${session.userId}`, 3, 3600);
    if (!rl.allowed) return c.json({ error: 'RATE_LIMITED' }, 429);

    const csrfHeader = c.req.header('X-CSRF-Token');
    if (!csrfHeader || csrfHeader !== session.csrfToken) {
      return c.json({ error: 'INVALID_CSRF_TOKEN' }, 403);
    }

    await c.env.DB!.prepare('DELETE FROM users WHERE id = ?').bind(session.userId).run();
    await destroySession(c);
    return c.json({ ok: true });
  });

  // Fallback to Cloudflare Static Assets (SPA routing handled via wrangler.jsonc not_found_handling)
  app.all('*', async (c) => {
    if (c.env.ASSETS) {
      return c.env.ASSETS.fetch(c.req.raw);
    }
    return c.text('Not Found', 404);
  });

  return app;
}

const app = createWorkerApp();
export default app;
