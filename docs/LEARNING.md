# TestNest Learning Log

This repository includes a **dedicated, source-backed learning guide for each milestone** under `docs/milestones/`, written from scratch so you can understand _what_ was built, _why_ it had to be built that way, and _how_ each file works.

> **Master Visual Slide Deck (M0–M5):** Want everything built so far in one PPT-style visual presentation (all diagrams, classes, functions, schemas, and _"why X is used in Y"_)? Read [ARCHITECTURE-SLIDES-M0-M5.md](./ARCHITECTURE-SLIDES-M0-M5.md).

## Big Picture: How Milestones M0–M14 Fit Together

When someone uses TestNest:

1. **Frontend (`apps/web`, React + Vite)** renders UI in the browser and never holds DB credentials.
2. **API (`apps/api`, Node.js + Express)** handles requests, enforces auth/rules, and talks to Postgres.
3. **Shared (`packages/shared`, TypeScript + Zod)** guarantees both sides agree on types, enums, and validation.
4. **Database (`Neon PostgreSQL + Prisma`)** stores all relational data safely across isolated branches (`dev`, `test`, `production`).
5. **Background Jobs (`pg-boss`)** run async/scheduled tasks (reminders, digests, AI research, match scoring).

| Milestone | Scope                                                                                    | Guide                                                                                |
| --------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **M0**    | Monorepo, strict TS, Neon (`dev`/`test`), Express `/health`, React + Vite + Tailwind, CI | [M0 — Project Setup & Foundation](./milestones/M0-setup.md)                          |
| **M1**    | Full Prisma schema (36 tables), first migration, `tsvector` GIN indexes, seed skeleton   | [M1 — Data Model, Migrations & Seed](./milestones/M1-data-model.md)                  |
| **M2**    | Email + OAuth auth, JWT httpOnly cookies + refresh rotation, rate limits                 | [M2 — Authentication, OAuth & Cookies](./milestones/M2-auth.md)                      |
| **M3**    | Mandatory 3-step onboarding, profile settings, public profile, username check            | [M3 — Onboarding, Profiles & Mode Switch](./milestones/M3-onboarding-profiles.md)    |
| **M4**    | Idea posting, tracks, prototype links, Cloudinary uploads, Explore & full-text search    | [M4 — Ideas, Cloudinary Media & Search](./milestones/M4-ideas-search.md)             |
| **M5**    | `scoreMatch` engine, `IdeaMatch` feed, private idea terms & viewer log                   | [M5 — Matching Engine, Feed & Confidentiality](./milestones/M5-matching-feed.md)     |
| **M6**    | Quick reactions, structured reviews, anti-spam rules, comments & mentions                | [M6 — Feedback, Reviews & Discussion](./milestones/M6-feedback-discussion.md)        |
| **M7**    | Founder dashboard, human report charts, segment privacy, shareable link                  | [M7 — Founder Dashboard & Human Report](./milestones/M7-dashboard-human-report.md)   |
| **M8**    | Prototype test joining, check-ins (Day 7/14/Final), `pg-boss` reminders, retention       | [M8 — Prototype Check-ins & Retention Funnel](./milestones/M8-prototype-checkins.md) |
| **M9**    | `AiService` + `SearchService`, AI feedback summary, sourced AI research report           | [M9 — AI Summary & Sourced Market Research](./milestones/M9-ai-features.md)          |
| **v1**    | Editorial landing `/`, Notifications `/notifications`, Admin `/admin`, DPDP, `README.md` | [v1 Launch Pack — Editorial & Launch Readiness](./milestones/v1-launch-pack.md)      |
| **M10**   | Idea rounds (`v1`, `v2`), round comparison, iteration updates & notifications            | _Planned for v1.1+_                                                                  |
| **M11**   | Notifications, follows, streaks, Idea of the Day, badges, reputation, leaderboards       | _Coming after M11 completes_                                                         |
| **M12**   | Credits ledger, Razorpay test payments + webhooks, auto-refunds, investor flow           | _Coming after M12 completes_                                                         |
| **M13**   | Admin panel, DPDP data export/delete, landing page polish, Playwright E2E                | _Coming after M13 completes_                                                         |
| **M14**   | Render + Vercel + Neon production deploy, demo seed, OpenAPI `/docs`, README             | _Coming after M14 completes_                                                         |

---

## Launch Readiness Log

### L1 — Clean-up and Consistency

**What changed & which files moved:**

- Moved planning docs (`plan.md`, `launch-plan.md`) into `docs/planning/`, brand docs and archive artwork (`TESTNEST_BRAND.md`, `testnest-final-brand/`) into `docs/brand/`, and the unused Neon CLI template file `neon.ts` into `docs/archive/neon.ts` (and updated `eslint.config.mjs` to ignore `docs/archive/**`).
- Removed unused `@neon/env` and `@neon/config` from root `package.json`, added `"engines": { "node": ">=22" }`, created `.nvmrc` (`22`), and bumped CI in `.github/workflows/ci.yml` from Node `20` (EOL) to Node `22` LTS.
- Fixed the `@types/express` mismatch in `apps/api/package.json` from `^5.0.0` down to `^4.17.21` to match runtime `express` `^4.21.2`.
- Corrected docs in `docs/ARCHITECTURE-SLIDES-M0-M5.md`, `docs/milestones/M0-setup.md`, `docs/milestones/M1-data-model.md`, and `docs/TECH_ARCHITECTURE_SPEC.md` (`bcryptjs` with `BCRYPT_COST = 12` instead of `argon2`, `DATABASE_URL_TEST` instead of `TEST_DATABASE_URL`, and removed local machine paths), and added a root `.env.example` overview.

**Key engineering concepts in plain words:**

- **Type definitions must match runtime packages:** `@types/express` only provides TypeScript compile-time types; using v5 types against v4 runtime code can let you write APIs that compile cleanly but fail at runtime.
- **Why `.nvmrc` + `engines` exist:** Different laptops and CI servers run different Node versions unless pinned explicitly (`22` LTS).
- **Why `bcryptjs` (`cost = 12`):** `bcryptjs` intentionally performs $2^{12}$ rounds of work per password hash so brute-force attackers are slowed dramatically, while pure JS avoids OS-specific C++ native compiler issues (at high traffic, moving hashing to a worker thread keeps the Node event loop free).
- **Why secret scans & `.gitignore` check before making a repo public:** Git keeps old file versions forever in commit history—scanning every commit before pushing ensures no database URLs or API keys ever leak publicly.

**How to check it yourself:**

1. Run `ls` (or `dir`) in the repo root to see the clean top-level folder structure.
2. Run `node -v` (your machine runs `v26.14.0`, satisfying `>=22`).
3. Run `npm run build && npm run lint && npm run typecheck && npm test` to confirm everything builds, typechecks against Express 4 types, and passes all 54 tests.

---

### L2 — Production Fixes

**What changed:**

- Added `TRUST_PROXY_HOPS` (default `0` locally; `1`/`2` behind proxies) in `apps/api/src/config/env.ts` and `app.set('trust proxy', env.TRUST_PROXY_HOPS)` in `apps/api/src/app.ts`, plus a multi-IP rate-limit test in `apps/api/src/modules/auth/auth.test.ts`.
- Implemented **Option A** first-party session cookies: added `apps/web/vercel.json` rewriting `/api/:path*` to the API host and updated `apps/api/src/modules/auth/controller.ts` to use `sameSite: 'lax'`, `httpOnly: true`, `secure: isProd` on login, refresh, and logout cookie clearing.
- Removed hardcoded retired LLM model fallbacks from `apps/api/src/modules/ai/aiService.ts` so `AI_MODEL` comes strictly from `.env` (documented in `.env.example` / `apps/api/.env.example`), keeping the friendly `"not configured"` state when keys are absent.
- Split heavy frontend routes with `React.lazy()` + `<Suspense>` in `apps/web/src/App.tsx`:
  - **Before (`vite build`):** `dist/assets/index-*.js` = **574.80 kB** (`162.77 kB` gzip) with a chunk-size warning.
  - **After (`vite build`):** `dist/assets/index-*.js` = **415.93 kB** (`128.40 kB` gzip) — **158.87 kB smaller**, zero warnings, with page chunks split cleanly (`IdeaDetailPage` 29.63 kB, `IdeaEditorPage` 17.96 kB, `HumanReportView` 15.04 kB, `IdeaReportPage` 13.99 kB).
- Added optional, env-gated Sentry error tracking (`apps/api/src/lib/sentry.ts` via `SENTRY_DSN`, dynamic `import('@sentry/react')` in `apps/web/src/main.tsx` via `VITE_SENTRY_DSN`) with `beforeSend` scrubbing `authorization`, `cookie`, `password`, `token`, and `secret` keys.

**Key engineering concepts in plain words:**

- **Reverse proxy IP masking (`trust proxy`):** Cloud hosts place a proxy in front of Node. Without `trust proxy`, Express sees the proxy's IP for every request, causing all users to share one 10-req/min rate-limit bucket.
- **Why Option A (`vercel.json` rewrite) solves Safari cookies:** Safari's ITP blocks third-party cookies across different root domains (e.g. `.vercel.app` → `.onrender.com`). Rewriting `/api/*` through the Vercel domain makes every cookie first-party (`sameSite: 'lax'`).
- **Route-level code splitting (`React.lazy`):** Visitors landing on `/` no longer download Admin, Editor, or Report charts up front—each route downloads on demand when navigated to.

**How to check it yourself:**

1. Run `npm run build -w apps/web` and check the `dist/assets/index-*.js` size (`~415.93 kB`).
2. Add your free Google AI Studio (`AI_API_KEY`, `AI_MODEL`) and Tavily (`TAVILY_API_KEY`) keys in `apps/api/.env` to generate a real AI summary & grounded market research brief on any idea with reviews.

---

### L3 — Demo Experience & Security Regression (Choice 1)

**What changed:**

- Kept `/explore`, `/ideas/:id`, `/search`, `/u/:username`, and `/feed` strictly behind `requireAuth` (Choice 1) so scrapers and unauthenticated bots cannot harvest startup ideas while leaving `/`, auth pages, `/terms`, `/privacy`, and `/r/:token` public.
- Added `DEMO_MODE` (`apps/api/src/config/env.ts` via `isDemoModeEnabled()`) and `POST /api/v1/auth/demo-login` (`{ as: 'founder' | 'tester' }`), plus `demoMode` in `GET /api/v1/auth/providers`. Returns `404` whenever `DEMO_MODE` is not `'true'`.
- Added per-visitor demo session isolation (`tn_demo_sid` httpOnly cookie + `isDemo` on `User` + `isDemoContent` & `demoSessionId` columns on user-generated tables via Prisma migration `20270101182000_l3_demo_experience` and helpers in `apps/api/src/lib/demo.ts`): demo visitors only see `@demo.testnest.local` demo startups/profiles plus their own trial writes (real users and real ideas stay hidden), concurrent demo visitors never collide or leak edits to each other, baseline seeded demo ideas stay read-only (`403 DEMO_RESTRICTED` on delete/edit/close), and real accounts (`@aditya`) never see demo clutter.
- Locked `demo_founder` to `FOUNDER` role (`SiteHeader` also hides Settings and long nav collisions) so Founder Demo mirrors a clean founder workspace without account settings or tester-switcher clutter.
- Added `blockDemoUsers` (`403 DEMO_RESTRICTED`: `"Sign up to do this for real."`) across sensitive routes (`/me/*`, `/auth/resend-verification`, `/admin/*`, `/uploads/sign`, `/ai-summary`, `/ai-report`, `/share-link`, `/content-reports`) and `demoWriteRateLimiter` (`10` demo writes/hour/IP in `apps/api/src/middleware/demo.ts`), plus outbound email suppression in `apps/api/src/lib/mailer.ts`.
- Added `npm run seed:demo` (`apps/api/src/lib/demoSeed.ts` + `apps/api/prisma/seedDemo.ts`): idempotent Indian startup dataset (`12` founders, `40` testers, `25` ideas across PUBLIC/PRIVATE/LIVE/CLOSED, `161` quality-valid reviews, prototype check-in retention drop-off curves, pre-computed AI feedback summaries, and an active Check-in #1 DUE test for `demo_tester`).
- Added daily 03:00 IST reset cron (`DEMO_RESET_QUEUE` in `apps/api/src/jobs/boss.ts` when `DEMO_MODE=true`) and manual admin reset (`POST /api/v1/admin/demo-reset` + button on `AdminPage`), plus `"Try as a founder"` / `"Try as a tester"` buttons (`DemoButtons.tsx` on `HomePage` & `LoginPage`) and a slim `SiteHeader` demo banner.
- Added comprehensive API + Web regression tests (`apps/api/src/modules/auth/securityDemo.test.ts`, `apps/web/src/pages/DemoUx.test.tsx`).

**Key engineering concepts in plain words:**

- **Multi-visitor demo isolation on shared demo personas:** Without a per-visitor `tn_demo_sid` cookie scoped into compound unique constraints (`demoSessionId`), two people clicking "Try as a tester" simultaneously would share one user ID and block each other's reviews or see each other's private drafts. Tagging every demo write with `isDemoContent = true` + `demoSessionId` keeps each browser tab isolated while making nightly cleanup a single transaction (`deleteMany({ where: { isDemoContent: true } })`).
- **Defense in depth for write routes:** An automated loop hits all 30 write endpoints as an unauthenticated guest (`401`), plus all content-creation write endpoints as an unverified user (`403 EMAIL_NOT_VERIFIED`), ensuring future route refactors cannot silently drop middleware.

**How to check it yourself:**

1. Run `npm run seed:demo` to populate the 25 Indian demo ideas safely without touching real user accounts.
2. Set `DEMO_MODE=true` in `apps/api/.env` and open `/` while logged out to see **"Try as a founder"** and **"Try as a tester"**. Set `DEMO_MODE=false` to hide the buttons and lock `POST /api/v1/auth/demo-login` (`404`).

---

## L4 — Proof of quality (OpenAPI Docs, Playwright E2E, Coverage & CTO Docs)

### What changed and why it matters

- **Auto-generated OpenAPI 3.0.3 (`/docs` & `/api/v1/openapi.json`):** Built [apps/api/src/lib/openapi.ts](../apps/api/src/lib/openapi.ts) directly from the existing `@testnest/shared` Zod schemas using `@asteasolutions/zod-to-openapi` (`^7.3.0`, compatible with Zod v3) and mounted interactive Swagger UI via `swagger-ui-express`. In production, `supportedSubmitMethods: ['get']` disables write-route "Try it out" mutations while keeping read inspection live, and `res.removeHeader('Content-Security-Policy')` is scoped strictly to `/docs` so API endpoints retain strict Helmet CSP.
- **Full Golden-Path Browser E2E ([e2e/golden-path.spec.ts](../e2e/golden-path.spec.ts)):** Using Playwright Chromium against the compiled API (`dist/server.js`) and Vite SPA (`http://localhost:5173`), two specs now verify `/docs` rendering and the entire product loop: Founder signs up -> verifies email via test-only outbox (`/api/v1/auth/test-outbox`, disabled outside `NODE_ENV=test`) -> completes onboarding -> creates & publishes an idea -> matched Tester signs up in an isolated browser context -> verifies -> onboards -> finds the idea in `/feed` -> submits a structured review (with `page.clock.install()` fast-forwarding past the 45-second anti-spam timer) -> Founder sees `Very disappointed: 100%` and review insights on `/ideas/:id/report`, followed by self-cleaning teardown. Wired into [`.github/workflows/ci.yml`](../.github/workflows/ci.yml).
- **Risky-Area Regression Tests & Coverage Telemetry:** Added `@vitest/coverage-v8` (`^3.0.5`) across all workspaces and verified:
  - Concurrent `401` single-flight refresh lock in [apps/web/src/lib/api.test.ts](../apps/web/src/lib/api.test.ts) (`api.ts` at **98.7%** coverage — 2 simultaneous `401` calls trigger only 1 `/api/v1/auth/refresh` request).
  - Explicit JSON redaction check on locked private ideas in [apps/api/src/modules/matching/matching.test.ts](../apps/api/src/modules/matching/matching.test.ts) (ensuring NDA-locked fields never leak into `/api/v1/ideas/:id` JSON before accepting terms) plus deterministic `beforeAll` non-demo DB cleanup.
  - Observed workspace coverage: `@testnest/shared` **85.75%**, `@testnest/api` **71.15%**, `@testnest/web` **44.23%** across `66` total automated checks.
- **CTO-Ready Engineering Documentation:** Rewrote [README.md](../README.md) with Mermaid architecture diagram and verified coverage numbers, expanded [DECISIONS.md](./DECISIONS.md) to 10 ADRs, and authored [SCALING.md](./SCALING.md) and [WALKTHROUGH.md](./WALKTHROUGH.md).

### Key debugging takeaway

Running all integration tests against a shared Postgres instance (`DATABASE_URL_TEST`) means an aborted earlier run can leave `LIVE` ideas behind. Because `getMatchedFeed` suppresses fallback ideas once `matched.length >= 5`, stale rows from a previous crashed run caused an unexpected empty `fallback` array until `beforeAll` cleanup made `matching.test.ts` idempotent. Similarly, in Playwright E2E, `/ideas/new` already matches `/\/ideas\/[^/]+$/` — asserting negative lookahead `/\/ideas\/(?!new$)[^/]+$/` prevents reading `'new'` as the published idea ID before navigation finishes.
