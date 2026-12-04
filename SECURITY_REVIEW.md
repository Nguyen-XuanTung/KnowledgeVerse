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

`npm audit --omit=dev` (checked on 2026-12-04) reported two open advisories in runtime dependencies with no unmitigated client exploitation path in the current release:

1. `katex` (`0.11.0 .. 0.18.1`, low severity): Upstream advisory affects untrusted user-supplied LaTeX formulas rendered with permissive flags. In KnowledgeVerse, `FormulaBlock` renders only schema-validated static formulas authored in `content/domains/`, never arbitrary user input.
2. `zod` (`< 4.6.6`, high severity): Upstream advisory concerns unbounded recursive or large collection parsing denial-of-service. All browser backup imports in `src/infrastructure/db.ts` enforce a strict 5 MB file size limit prior to JSON parsing, and Worker sync routes (`/api/v1/sync/items`) cap batch payloads at 200 items per authenticated request.
