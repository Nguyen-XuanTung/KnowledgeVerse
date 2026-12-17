# KnowledgeVerse

## Start here

1. Read [docs/PROJECT_MAP.md](docs/PROJECT_MAP.md) and the newest entry in [work.log](work.log).
2. Check `git status --short` and the relevant `git diff`. Preserve unrelated and uncommitted work.
3. Open only the modules and tests for the task. Expand the search when evidence calls for it; don't re-audit the whole repository by default.

## Development

- React, TypeScript, Vite, Dexie/IndexedDB, Hono on Cloudflare Workers with D1. Keep the local-first reader, public URLs, 1.x archive and reading data compatible.
- Use locked npm dependencies. No global installs, machine or credential changes, external writes, or real user data in tests. Keep sandboxing on. Production changes and GitHub writes require explicit authorization for the current task **and** the [release checks](DEPLOYMENT_GUIDE_VI.md).
- Use the project `astra` reviewer when configured. Its review is read-only. Keep changes focused; add tests that fail for the defect rather than relaxing assertions to pass.
- For content, follow the [editorial guide](docs/EDITORIAL_GUIDELINES_VI.md) and [fact-checking rules](docs/SCIENTIFIC_FACT_CHECKING.md). Start where the reader's question begins, explain the mechanism plainly and verify claims and media licenses. Don't pad, invent sources, or treat the anti-slop validator as human review. For UI, use the existing [design system](docs/DESIGN_SYSTEM.md).

## Verification

- Run `npm run content:validate`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e`. Test the affected user flow on Chromium, Firefox and WebKit.
- Build can rewrite `public/content` and `dist/client`. Preserve prior outputs with a project-local isolated build when needed. Use loopback and disposable D1 only for tests.
- At handoff, append a short dated entry to `work.log`: task, files, tests, associated commit if one exists, and remaining work. Never include secrets, transcripts or full logs.
