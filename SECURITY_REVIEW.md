# Security and Privacy Review

## 1. Authentication, Authorization, and Isolation

- Cloud authentication uses WebCrypto `PBKDF2-SHA256` (100,000 iterations, random 16-byte per-user salt) with constant-time comparison and `HttpOnly`, `SameSite=Lax`, `Secure` (over HTTPS) session cookies storing only SHA-256 salted token hashes in D1.
- Every state-changing sync or account deletion endpoint validates `Origin` against allowed origins and enforces a per-session `X-CSRF-Token`.
- All D1 queries use bound prepared statements and filter strictly by `session.userId`.
- If `AUTH_SECRET` or `DB` is not configured, private sync/auth endpoints fail closed (`503 CLOUD_AUTH_NOT_CONFIGURED`) while guest reading, simulations, quizzes, and IndexedDB storage remain 100% operational.

## 2. XSS, Framing, and Third-Party Embed Controls

- Content Security Policy in `public/_headers` sets `script-src 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, and restricts `frame-src` strictly to `https://www.youtube-nocookie.com` and `https://www.youtube.com`.
- `PrivacyVideoPlayer` validates every embed URL against an explicit HTTPS host allowlist and defers loading the iframe until user click.
- No untrusted HTML is rendered from user input or backups; JSON backup import enforces Zod schema validation and a 5 MB size cap.
- `sw.js` never caches `/api/*` endpoints.

## 3. Privacy Design

- Local-first by default: reading progress, notes, collections, and SRS cards remain in the browser's IndexedDB unless the user explicitly signs in to sync.
- No third-party behavioral analytics or ad trackers are installed.
- Users can export all data as JSON, clear personalization history, or delete their cloud account (`DELETE /api/v1/account`).

## 4. Dependency Audit and Runtime Mitigations

- Upgraded runtime and test dependencies cleanly without forced overrides:
  - `zod`: upgraded from `3.24.2` to `4.6.7` (resolving `GHSA-mrhx-c7xc-m3w5`, constrained oversized collection memory exhaustion).
  - `katex`: upgraded from `0.16.21` to `0.19.1` (resolving `GHSA-238p-pmpm-9mq7`, prototype pollution trust bypass).
  - `vitest`: upgraded from `3.0.7` to `5.1.2` (resolving dev advisories on `vitest`, `@vitest/mocker`, and `tinypool`).
- Post-upgrade `npm audit --omit=dev` and full `npm audit` report **0 vulnerabilities**.
- Beyond upstream library patches and payload size caps, both Worker endpoints and client IndexedDB sync/backup import enforce iterative `parseBoundedJson` structural verification (`src/domain/security/safeJson.ts`) checking UTF-8 byte cap, maximum nesting depth, array/key count bounds, own-key prototype pollution rejection (`__proto__`, `constructor`, `prototype`), and strict per-item Zod schema validation before D1 or IndexedDB writes.
- Session lifecycle management opportunistically prunes expired D1 session rows (`expires_at <= now`), and authenticated sync (`POST /api/v1/sync/items`) and account deletion (`DELETE /api/v1/account`) enforce per-user rate limits in addition to per-IP auth limits.
- Cloud sync remains strictly fail-closed (`503 CLOUD_AUTH_NOT_CONFIGURED`) when `AUTH_SECRET` is absent, preserving full offline/guest capability without exposing unconfigured auth routes.
- Personal account provisioning (`npm run account:setup` / `scripts/setup-account.ts`) masks password and confirmation input with `*` in raw TTY mode, verifies or provisions `AUTH_SECRET` via `wrangler secret` (without printing secret bytes), refuses to overwrite existing users, and executes PBKDF2-hashed SQL via a temporary `0600` file deleted in `finally`.
- Conflict-safe reading state and note merging (`src/domain/sync/syncEngine.ts`): concurrent differing notes across devices preserve both edits (`[Bản ghi thiết bị khác]`), while `tryMergeProgressRecord` ensures newer manual status changes (`statusOrigin: 'manual'`, `manualStatusAt`) take precedence over background `auto` updates while preserving the maximum `activeSeconds` and earliest `firstOpenedAt`, alongside `kv_cloud_active` suppression of unauthenticated Worker sync traffic.
- Extended sync schema coverage: `LessonProgressSchema`, `BookmarkEntrySchema` (including `kind: 'what_if'`), and Worker `/api/v1/reports` (`targetType: 'what_if'`) are strictly validated server-side via Zod and `parseBoundedJson` prior to D1 persistence.
