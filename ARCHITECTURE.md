# Architecture Overview (KnowledgeVerse 2.0)

KnowledgeVerse 2.0 is a local-first, curiosity-driven Vietnamese popular-knowledge magazine and PWA running within Cloudflare Workers Free, Cloudflare Static Assets, and Cloudflare D1 Free limits.

## 1. Module Boundaries

- `src/domain/`: Pure TypeScript domain logic with zero React, DOM, or database dependencies:
  - `schemas/`: Versioned Zod schemas for v2 discovery content (`storyV2.ts`: 16 categories, 3 story formats, block-based prose/callouts/figures/collapsible math/simulations, What If assumptions, editorial review rubric >= 85/100, and book-like anthologies) alongside v1 archive schemas (`content.ts`, `whatIf.ts`) and user storage (`user.ts`).
  - `audio/speechText.ts`: Markdown/KaTeX sanitization and sentence-bounded chunking for local Web Speech synthesis.
  - `search/`: Vietnamese diacritic normalization, synonym expansion, Damerau-Levenshtein typo tolerance, and BM25 ranking with v2 story/anthology preference.
  - `recommendation/`: `pickSurpriseStory` across 16 curiosity categories plus legacy Daily Discovery session engine.
  - `graph/`, `memory/`, `reading/`, `timeline/`, `sync/`: Preserved domain engines for cross-linking, highlights, conflict-safe LWW sync, and reading state tracking.
- `src/simulations/`: 65+ interactive deterministic simulations embedded inside both v2 stories and `/labs/:simId`.
- `src/infrastructure/`: Dexie IndexedDB `knowledgeverse_local_v1` (version 2 with `audioStates`), versioned JSON backup export/import, sharded v2 and v1 content client, local `window.speechSynthesis` audio controller (`audioEngine.ts`), offline pack Cache Storage manager, Search Web Worker bridge, and fail-closed cloud sync client.
- `src/ui/`: 3-theme magazine and book reader design system (Light Ivory, Paper/Sepia, Dark Deep Ink), 4-tab navigation (`Hôm nay`, `Khám phá`, `Tuyển tập`, `Thư viện`), `AudioPlayerBar`, flagship `StoryReaderPage` with live highlights/notes and `Aa` popover, plus preserved legacy v1 archive routes.
- `worker/`: Hono Cloudflare Worker serving `/api/v1/*` with PBKDF2-SHA256 authentication, CSRF/Origin validation, rate limiting, and `user_id`-isolated D1 prepared statements.

## 2. Static Asset & Cloudflare Free Optimization

- Educational content is compiled at build time into sharded JSON files under `public/content/v2/` and legacy `public/content/` rather than bundled into JavaScript.
- `wrangler.jsonc` configures `run_worker_first: ["/api/*"]`, ensuring all HTML, JS, CSS, SVG, photo, and content shard requests are served directly by Cloudflare Static Assets.
- Personal local mode makes zero `/api/v1/auth/` or `/api/v1/sync/` network calls while unauthenticated.
