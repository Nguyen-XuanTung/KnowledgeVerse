import type { Context, Next } from 'hono';
import type { D1Database, Env } from './types.ts';

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cache-Control': 'no-store',
};

export async function applyApiSecurityHeaders(c: Context<{ Bindings: Env }>, next: Next) {
  await next();
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    c.header(k, v);
  }
}

export function checkAllowedOrigin(c: Context<{ Bindings: Env }>): boolean {
  const method = c.req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const origin = c.req.header('Origin');
  if (!origin) return true; // Non-browser clients or same-origin requests without Origin header
  const requestOrigin = new URL(c.req.url).origin;
  if (origin === requestOrigin) return true;
  const extra = (c.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return extra.includes(origin);
}

export async function checkRateLimit(
  db: D1Database | undefined,
  bucketKey: string,
  maxRequests: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number }> {
  if (!db) return { allowed: true, remaining: maxRequests };
  const nowSec = Math.floor(Date.now() / 1000);
  const windowStart = Math.floor(nowSec / windowSeconds) * windowSeconds;

  const existing = await db
    .prepare('SELECT window_start, request_count FROM rate_limits WHERE bucket_key = ?')
    .bind(bucketKey)
    .first<{ window_start: number; request_count: number }>();

  if (!existing || existing.window_start !== windowStart) {
    await db
      .prepare(
        'INSERT INTO rate_limits (bucket_key, window_start, request_count) VALUES (?, ?, 1) ON CONFLICT(bucket_key) DO UPDATE SET window_start = excluded.window_start, request_count = 1',
      )
      .bind(bucketKey, windowStart)
      .run();
    return { allowed: true, remaining: maxRequests - 1 };
  }

  if (existing.request_count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  await db
    .prepare('UPDATE rate_limits SET request_count = request_count + 1 WHERE bucket_key = ?')
    .bind(bucketKey)
    .run();

  return { allowed: true, remaining: Math.max(0, maxRequests - existing.request_count - 1) };
}
