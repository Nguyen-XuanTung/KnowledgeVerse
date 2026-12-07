import { Hono, type Context } from 'hono';
import { z } from 'zod';
import {
  BookmarkEntrySchema,
  LessonProgressSchema,
  SrsCardStateSchema,
  UserCollectionSchema,
  UserNoteSchema,
  UserPreferencesSchema,
  VideoStateEntrySchema,
} from '../src/domain/schemas/user.ts';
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
  verifyPassword,
} from './auth.ts';
import { applyApiSecurityHeaders, checkAllowedOrigin, checkRateLimit } from './securityHeaders.ts';
import type { Env } from './types.ts';

const SYNC_PAYLOAD_SCHEMAS = {
  progress: LessonProgressSchema,
  srs: SrsCardStateSchema,
  note: UserNoteSchema,
  collection: UserCollectionSchema,
  bookmark: BookmarkEntrySchema,
  preferences: UserPreferencesSchema,
  video_state: VideoStateEntrySchema,
} as const;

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

const SyncUpsertSchema = z.object({
  items: z
    .array(
      z.object({
        itemKey: z.string().min(2).max(160),
        itemType: z.enum(['progress', 'srs', 'note', 'collection', 'bookmark', 'preferences', 'video_state']),
        payloadJson: z.string().max(16384),
        updatedAt: z.string().min(10).max(40),
        deleted: z.boolean().default(false),
      }),
    )
    .max(200),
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
    await destroySession(c);
    return c.json({ ok: true });
  });

  // Strict user-isolated sync endpoints
  app.get('/api/v1/sync/items', async (c) => {
    if (!isCloudAuthConfigured(c.env)) {
      return c.json({ error: 'CLOUD_AUTH_NOT_CONFIGURED' }, 503);
    }
    const session = await readSession(c);
    if (!session) return c.json({ error: 'UNAUTHORIZED' }, 401);

    const since = c.req.query('since') ?? '';
    const rows = since
      ? await c.env.DB!
          .prepare(
            'SELECT item_key, item_type, payload_json, updated_at, deleted FROM user_sync_items WHERE user_id = ? AND updated_at > ? ORDER BY updated_at ASC',
          )
          .bind(session.userId, since)
          .all<{ item_key: string; item_type: string; payload_json: string; updated_at: string; deleted: number }>()
      : await c.env.DB!
          .prepare(
            'SELECT item_key, item_type, payload_json, updated_at, deleted FROM user_sync_items WHERE user_id = ? ORDER BY updated_at ASC',
          )
          .bind(session.userId)
          .all<{ item_key: string; item_type: string; payload_json: string; updated_at: string; deleted: number }>();

    return c.json({
      items: rows.results.map((r) => ({
        itemKey: r.item_key,
        itemType: r.item_type,
        payloadJson: r.payload_json,
        updatedAt: r.updated_at,
        deleted: r.deleted === 1,
      })),
    });
  });

  app.post('/api/v1/sync/items', async (c) => {
    if (!isCloudAuthConfigured(c.env)) {
      return c.json({ error: 'CLOUD_AUTH_NOT_CONFIGURED' }, 503);
    }
    const session = await readSession(c);
    if (!session) return c.json({ error: 'UNAUTHORIZED' }, 401);

    const rl = await checkRateLimit(c.env.DB, `sync:${session.userId}`, 60, 900);
    if (!rl.allowed) return c.json({ error: 'RATE_LIMITED' }, 429);

    const csrfHeader = c.req.header('X-CSRF-Token');
    if (!csrfHeader || csrfHeader !== session.csrfToken) {
      return c.json({ error: 'INVALID_CSRF_TOKEN' }, 403);
    }

    const bodyRes = await readBoundedJsonBody(c, {
      maxBytes: 524_288,
      maxDepth: 8,
      maxKeys: 10_000,
      maxArrayLength: 200,
    });
    if (!bodyRes.ok) return c.json({ error: bodyRes.error }, bodyRes.status);

    const parsed = SyncUpsertSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return c.json({ error: 'INVALID_SYNC_PAYLOAD', details: parsed.error.issues }, 400);
    }

    for (const item of parsed.data.items) {
      let innerPayload: unknown;
      try {
        innerPayload = parseBoundedJson(item.payloadJson, {
          maxBytes: 16_384,
          maxDepth: 6,
          maxKeys: 1000,
          maxArrayLength: 2000,
        });
      } catch (err) {
        return c.json(
          { error: 'INVALID_SYNC_ITEM_JSON', itemKey: item.itemKey, detail: err instanceof Error ? err.message : 'ERR' },
          400,
        );
      }
      const schema = SYNC_PAYLOAD_SCHEMAS[item.itemType];
      const itemRes = schema.safeParse(innerPayload);
      if (!itemRes.success) {
        return c.json({ error: 'INVALID_SYNC_ITEM_SCHEMA', itemKey: item.itemKey }, 400);
      }
    }

    if (parsed.data.items.length > 0) {
      const statements = parsed.data.items.map((item) =>
        c.env.DB!
          .prepare(
            `INSERT INTO user_sync_items (user_id, item_key, item_type, payload_json, updated_at, deleted)
             VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT(user_id, item_key) DO UPDATE SET
               item_type = excluded.item_type,
               payload_json = excluded.payload_json,
               updated_at = excluded.updated_at,
               deleted = excluded.deleted
             WHERE excluded.updated_at >= user_sync_items.updated_at`,
          )
          .bind(session.userId, item.itemKey, item.itemType, item.payloadJson, item.updatedAt, item.deleted ? 1 : 0),
      );
      await c.env.DB!.batch(statements);
    }

    return c.json({ ok: true, count: parsed.data.items.length, syncedAt: new Date().toISOString() });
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
