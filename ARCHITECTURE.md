# Architecture Overview (KnowledgeVerse 2.0)

KnowledgeVerse 2.0 is a local-first, curiosity-driven Vietnamese popular-knowledge magazine and PWA running within Cloudflare Workers Free, Cloudflare Static Assets, and Cloudflare D1 Free limits.

## 1. Module Boundaries

- `src/domain/`: Pure TypeScript domain logic with zero React, DOM, or database dependencies:
  - `schemas/`: Versioned Zod schemas for v2 discovery content (`storyV2.ts`: 16 categories, 3 story formats, block-based prose/callouts/figures/collapsible math/simulations, What If assumptions, editorial review rubric >= 85/100, and book-like anthologies) alongside v1 archive schemas (`content.ts`, `whatIf.ts`) and user storage (`user.ts`).
  - `audio/speechText.ts`: Markdown/KaTeX sanitization and sentence-bounded chunking for local Web Speech synthesis.
  - `search/`: Vietnamese diacritic normalization, synonym expansion, Damerau-Levenshtein typo tolerance, and BM25 ranking with v2 story/anthology preference.
  - `recommendation/`: `pickSurpriseStory` across 16 curiosity categories plus legacy Daily Discovery session engine.
  - `graph/`, `memory/`, `reading/`, `timeline/`, `sync/`: Preserved domain engines for cross-linking, highlights, versioned sync, JSON backup merging and reading state tracking.
- `src/simulations/`: 65+ interactive deterministic simulations embedded inside both v2 stories and `/labs/:simId`.
- `src/infrastructure/`: per-profile Dexie IndexedDB, versioned JSON backup export/import, sharded v2 and v1 content client, local `window.speechSynthesis` audio controller (`audioEngine.ts`), offline pack Cache Storage manager, Search Web Worker bridge, and fail-closed cloud sync client.
- `src/ui/`: 3-theme magazine and book reader design system (Light Ivory, Paper/Sepia, Dark Deep Ink), 4-tab navigation (`Hôm nay`, `Khám phá`, `Tuyển tập`, `Thư viện`), `AudioPlayerBar`, flagship `StoryReaderPage` with live highlights/notes and `Aa` popover, plus preserved legacy v1 archive routes.
- `worker/`: Hono Cloudflare Worker serving auth and public APIs under `/api/v1` plus `/api/v2/sync/items`, with PBKDF2-SHA256 authentication, CSRF/Origin validation, rate limiting, and `user_id`-isolated D1 prepared statements.

## 2. Static Asset & Cloudflare Free Optimization

- Educational content is compiled at build time into sharded JSON files under `public/content/v2/` and legacy `public/content/` rather than bundled into JavaScript.
- `wrangler.jsonc` configures `run_worker_first: ["/api/*"]`, ensuring all HTML, JS, CSS, SVG, photo, and content shard requests are served directly by Cloudflare Static Assets.
- Fresh guest mode makes no auth or sync requests until the account panel is opened.

## 3. Reading profiles and sync

Guest data and each verified account use different IndexedDB databases. The app selects one database before mounting reading routes; switching accounts reloads the page and hides account views in other tabs. Signing out leaves the account's local data and any pending edits intact. An offline reload can reopen the last verified account in the same tab if its browser session marker has not changed. This is isolation between app profiles, not encryption or protection against a person with browser developer access.

An account can read without enabling sync. The portable JSON export from shipped 2.0 (format `1.1.0`) does not carry an account identity. Restore displays only the filename and counts, names the selected profile, and requires confirmation. Account restore is merge-only and pauses sync in the same local transaction; a reader must opt in again before the imported data can be sent.

A legacy browser database with a matching ownership marker is copied once without modifying the original. An unmarked database is kept untouched and is not opened for recovery by 3.0: neither a current login nor an absent old sync flag proves who created those records. Before replacing 2.0, readers with known ownership should export from their original profile. They can then merge that file into the intended 3.0 profile. An unmarked database without a verified export is not covered by this migration; don't clear the original browser's site data or claim it migrated.

The data mutation and its pending journal entry commit in the same IndexedDB transaction. The outbox retains the exact operation ID and payload until acknowledged. D1 accepts only the expected per-item revision, stores its own receipt and timestamp, and returns the prior receipt when the same request is retried. A newer local edit cannot be replaced by an older acknowledgement. Local edits made offline stay pending even if the app closes.

For preferences, progress, collections, bookmarks, notes, review cards and video state, causal writes win when their base matches. If two devices edit the same live version, the first committed version wins and the other edit is retained as a downloadable conflict copy. The same rule applies to competing manual and automatic progress changes; no client timestamp breaks the tie. Deletions defeat competing edits. A stale edit cannot revive a tombstoned note; a new note needs a new ID. Re-adding a bookmark requires the version of its tombstone rather than an old copy. Quiz attempts, audio positions, and offline packs stay in their local profile.

D1 migration `0002_causal_sync.sql` preserves old payloads and assigns them initial revisions. The guarded Worker rejects legacy sync reads and writes; migration triggers reject old direct SQL writes. Do not roll back to an unguarded Worker or drop revision or receipt data to fix an app rollout. Use a version-compatible release or keep sync unavailable while repairing it. See the release runbook for the migration and recovery gates.
