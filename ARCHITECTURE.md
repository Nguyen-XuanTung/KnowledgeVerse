# Architecture Overview

KnowledgeVerse is designed as a local-first, mobile-first knowledge platform running within Cloudflare Workers Free, Cloudflare Static Assets, and Cloudflare D1 Free limits.

## 1. Module Boundaries

- `src/domain/`: Pure TypeScript domain logic with zero React, DOM, or database dependencies:
  - `schemas/`: Versioned Zod schemas (`1.0.0`) for taxonomy, lessons, claims, sources, media, quizzes, timelines, maps, and user backups.
  - `search/`: Vietnamese diacritic normalization, synonym expansion, Damerau-Levenshtein typo tolerance, and BM25 ranking.
  - `graph/`: Knowledge Graph adjacency queries, prerequisite DAG cycle detector, and BFS conceptual pathfinder.
  - `recommendation/`: Time-budgeted Daily Discovery session builder with Maximal Marginal Relevance domain diversity.
  - `memory/`: 5-stage mastery classifier, multi-format quiz grader, and spaced-repetition scheduler.
  - `timeline/`: Cosmological, geological, BCE, and modern date formatting and sorting.
  - `sync/`: Deterministic Last-Write-Wins conflict resolution.
- `src/simulations/`: 60 self-contained simulation engines (`astronomyPhysics`, `chemBio`, `earthEnv`, `mathProb`, `econFinance`, `techAi`) using seeded Mulberry32 PRNG and RK4 ODE integration.
- `src/infrastructure/`: Dexie IndexedDB local storage, versioned JSON backup export/import, sharded static content loader, offline pack Cache Storage manager, Search Web Worker bridge, and fail-closed cloud sync client.
- `src/ui/`: Editorial light/dark design system, 4-tab mobile navigation, lazy-loaded route pages, KaTeX formula block, figure lightbox, and click-to-load `youtube-nocookie` video player.
- `worker/`: Hono Cloudflare Worker serving `/api/v1/*` with PBKDF2-SHA256 authentication, CSRF/Origin validation, rate limiting, and `user_id`-isolated D1 prepared statements.

## 2. Static Asset & Cloudflare Free Optimization

- Educational content is compiled at build time into domain-sharded JSON files (`public/content/domains/dom-XX.json`) rather than bundled into JavaScript.
- `wrangler.jsonc` configures `run_worker_first: ["/api/*"]`, ensuring all HTML, JS, CSS, SVG, photo, and content shard requests are served directly by Cloudflare Static Assets (unlimited free requests) without consuming the 100,000/day Worker invocation quota.
- D1 stores only user accounts, sessions, sync deltas, rate-limit buckets, and anonymous content issue reports.
