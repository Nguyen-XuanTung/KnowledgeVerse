import type { Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import type { Env } from './types.ts';

const SESSION_COOKIE = 'kv_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;

export function isCloudAuthConfigured(env: Env): boolean {
  return Boolean(env.DB && env.AUTH_SECRET && env.AUTH_SECRET.length >= 16);
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPassword(password: string, saltHex?: string): Promise<{ hashHex: string; saltHex: string }> {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100_000, hash: 'SHA-256' },
    key,
    256,
  );
  return { hashHex: toHex(bits), saltHex: toHex(salt) };
}

export async function verifyPassword(password: string, storedHashHex: string, storedSaltHex: string): Promise<boolean> {
  const { hashHex } = await hashPassword(password, storedSaltHex);
  return constantTimeEqual(hashHex, storedHashHex);
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return toHex(digest);
}

export interface AuthenticatedSession {
  sessionId: string;
  userId: string;
  username: string;
  displayName: string;
  csrfToken: string;
}

export async function createSession(
  c: Context<{ Bindings: Env }>,
  user: { id: string; username: string; displayName: string },
): Promise<{ csrfToken: string }> {
  const db = c.env.DB!;
  const rawToken = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256Hex(`${c.env.AUTH_SECRET}:${rawToken}`);
  const sessionId = crypto.randomUUID();
  const csrfToken = toHex(crypto.getRandomValues(new Uint8Array(24)));
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);

  const nowIso = now.toISOString();
  await db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(nowIso).run();

  await db
    .prepare(
      'INSERT INTO sessions (id, user_id, token_hash, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .bind(sessionId, user.id, tokenHash, csrfToken, expires.toISOString(), nowIso)
    .run();

  const isHttps = new URL(c.req.url).protocol === 'https:';
  setCookie(c, SESSION_COOKIE, rawToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });

  return { csrfToken };
}

export async function readSession(c: Context<{ Bindings: Env }>): Promise<AuthenticatedSession | null> {
  if (!isCloudAuthConfigured(c.env)) return null;
  const rawToken = getCookie(c, SESSION_COOKIE);
  if (!rawToken) return null;

  const tokenHash = await sha256Hex(`${c.env.AUTH_SECRET}:${rawToken}`);
  const row = await c.env.DB!
    .prepare(
      `SELECT s.id AS session_id, s.user_id, s.csrf_token, s.expires_at, u.username, u.display_name
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .bind(tokenHash)
    .first<{
      session_id: string;
      user_id: string;
      csrf_token: string;
      expires_at: string;
      username: string;
      display_name: string;
    }>();

  if (!row) return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    await c.env.DB!.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(new Date().toISOString()).run();
    return null;
  }

  return {
    sessionId: row.session_id,
    userId: row.user_id,
    username: row.username,
    displayName: row.display_name,
    csrfToken: row.csrf_token,
  };
}

export async function destroySession(c: Context<{ Bindings: Env }>): Promise<void> {
  const rawToken = getCookie(c, SESSION_COOKIE);
  if (rawToken && isCloudAuthConfigured(c.env)) {
    const tokenHash = await sha256Hex(`${c.env.AUTH_SECRET}:${rawToken}`);
    await c.env.DB!.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}
