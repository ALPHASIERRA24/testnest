# TestNest — Architecture Decisions, Product Pivots & Engineering Challenges

> **Purpose:** Engineering Decision Record (ADR) capturing key product pivots, security evolutions, architectural trade-offs, and production lessons learned while building TestNest. Pair this with [TECH_ARCHITECTURE_SPEC.md](./TECH_ARCHITECTURE_SPEC.md) (exact modules, routes, packages, and DB schema) and [SCALING.md](./SCALING.md) (10x/100x scaling blueprint).

---

## 1. Key Product & Security Pivots ("Pivoting Plans")

| Stage                                  | Original Plan                                                                                                            | Why We Pivoted                                                                                                                                                                                             | Final Decision & Outcome                                                                                                                                                                                                                                                                                                                                                          |
| :------------------------------------- | :----------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Access Model (Explore & Ideas)**     | Open `/explore`, `/ideas/:id`, `/search`, `/u/:username` publicly so visitors see content immediately before signing up. | Opened startup pitches to unauthenticated scrapers/bots and increased spam risk on core startup ideas.                                                                                                     | **Login-Gated + Redirect Return + Choice 1 Demo:** Put `/explore`, `/ideas/:id`, `/search`, `/u/:username` behind `requireAuth` (saving `from` route across login/onboarding), leaving only `/`, auth pages, `/terms`, `/privacy`, and `/r/:token` public.                                                                                                                        |
| **Zero-Friction Demo vs Real Privacy** | Login with 1-click Demo (`demo_founder` / `demo_tester`) sharing read queries (`isDemoContent = false`) with real users. | While testing `/dashboard`, we caught a privacy gap: demo visitors could browse real founders' ideas (`@aditya`) via Explore/Search, and `demo_founder` showed Tester switcher + Settings/Delete controls. | **Strict `@demo.testnest.local` Sandbox:** Demo accounts (`isDemo: true`) can ONLY read `@demo.testnest.local` showcase startups + their own `tn_demo_sid` session rows (`404` on all real users/ideas). Baseline demo startups are read-only (`403 DEMO_RESTRICTED` on Delete/Edit/Close), `demo_founder` is locked to `FOUNDER` role, and Settings is hidden for demo sessions. |
| **Cross-Origin Production Cookies**    | Host web on Vercel + API on Render cleanly across different root domains (`sameSite: 'none'`).                           | Safari ITP & modern browsers block third-party cookies on XHR/fetch across different domains (`vercel.app` -> `onrender.com`).                                                                             | **Option A First-Party Rewrite:** Added [apps/web/vercel.json](../apps/web/vercel.json) proxying `/api/:path*` to Render + `VITE_API_URL=""` so auth cookies stay first-party (`sameSite: 'lax'`, `httpOnly: true`) at `$0` extra domain cost.                                                                                                                                    |
| **Workspaces (`BOTH` vs Single Mode)** | Show Founder Dashboard links to everyone so users can jump anywhere.                                                     | Confused testers with founder creation/report CTAs when evaluating tester UX.                                                                                                                              | **`ModeProvider` Workspace Isolation:** `FOUNDER`, `TESTER`, and switchable `BOTH` users see tailored navigation, mobile tabs, and home cards; switching routes redirects cleanly between `/dashboard` and `/feed`.                                                                                                                                                               |
| **Founder Control & Data Hygiene**     | Seed showcase data only in one test seed script.                                                                         | Mixing showcase Indian data with automated Vitest integration fixtures caused duplicate/flaky assertions across runs.                                                                                      | **Separate `seed:demo` vs Test Fixtures:** Created idempotent `npm run seed:demo` (`12` founders, `40` testers, `25` startups, `161` reviews) + daily `03:00` IST reset cron, separate from `DATABASE_URL_TEST` integration fixtures. Added permanent `DELETE /api/v1/ideas/:id` with confirmation modal so founders can clean up old/mistake ideas.                              |

---

## 2. Architecture Decision Records (ADRs)

### ADR-01: Node 22 + Express 4 (`^4.21.2`) over Express 5 or Serverless APIs

- **Context:** TestNest runs stateful cookie auth, rate limiters, `AppError` middleware, and a `pg-boss` worker loop (`checkin-reminders` cron, `ai-research-report` queue, `demo-reset` 03:00 IST cron).
- **Decision:** Always-on Node 22 LTS process with Express 4 (`@types/express` pinned at `4.17.21` via root `overrides`).
- **Why:** Serverless functions sleep/freeze background loops (`pg-boss` wouldn't fire scheduled jobs reliably), and Express 5's type changes broke strict TS resolution across sub-packages.
- **Trade-off:** Needs an always-on container host (Render/Railway/Fly) rather than Vercel Functions; cold starts if hosted on a sleeping free dyno.

### ADR-02: npm Workspaces Monorepo + Shared Zod Package (`@testnest/shared`)

- **Context:** Forms in React (`react-hook-form`) and API controllers (`validateBody`) must agree on character minimums, enums, pay bands, and durations (`MIN_REVIEW_DURATION_SECONDS = 45`).
- **Decision:** Single TypeScript workspace monorepo where `packages/shared` exports Zod schemas, derived types, and constants consumed by both `apps/api` and `apps/web`.
- **Why:** Eliminates client/server validation drift cleanly at compile time and runtime.
- **Trade-off:** Any edit to `packages/shared/src` requires rebuilding `packages/shared/dist` (`npm run build -w packages/shared`) so downstream Vitest/Vite resolve the latest compiled exports.

### ADR-03: Neon Serverless PostgreSQL (`DATABASE_URL` Pooled vs `DIRECT_URL`)

- **Context:** App queries hit connection pools frequently, while Prisma migrations and `pg-boss` advisory locks need direct session connections.
- **Decision:** Dual env strings — pooled `-pooler` URL (`DATABASE_URL`) for Prisma runtime queries + unpooled `DIRECT_URL` for `schema.prisma` (`directUrl`) and `pg-boss`.
- **Why:** Prevents connection exhaustion under traffic while avoiding Neon pooler timeouts/failures on DDL locks and `LISTEN`/advisory locks.
- **Trade-off:** Local dev requires stable IPv4 + IPv6 DNS resolution for `*.aws.neon.tech` hosts (some Indian ISP IPv6 resolvers drop Neon DNS unless Google/Cloudflare DNS is set).

### ADR-04: Rotating `httpOnly` Refresh Cookies + Reuse Detection + Single-Flight Client Mutex

- **Context:** Mobile & SPA tabs often fire multiple parallel API calls when a 15-minute access JWT expires.
- **Decision:** Store short-lived JWT (`tn_access`, 15m) + opaque SHA-256 hashed refresh token (`tn_refresh`, 30d) in `httpOnly` cookies; reuse of any already-revoked refresh token revokes all user sessions; client `apiFetch()` queues concurrent 401s behind one `tryRefreshSession()` promise.
- **Why:** Prevents XSS token theft (no `localStorage` tokens), catches stolen refresh tokens cleanly, and stops parallel tabs from falsely tripping reuse detection.
- **Trade-off:** Requires Option A proxy rewrite or shared root domain so cookies stay first-party.

### ADR-05: `pg-boss` inside PostgreSQL (`schema: 'pgboss'`) instead of Redis + BullMQ

- **Context:** TestNest needs reliable scheduled check-in reminders, async AI web-research jobs, and nightly demo resets within a **$0 launch budget**.
- **Decision:** Use `pg-boss` backed by a dedicated `pgboss` schema inside the existing Neon Postgres DB.
- **Why:** Saves managing and paying for a separate Redis instance while still giving transactional retries, scheduling (`Asia/Kolkata` timezone cron), and job status tracking.
- **Trade-off:** Polling/query load shares Postgres connections with the app; extract to a dedicated worker process or Redis/Upstash once scaling beyond ~10k concurrent active users.

### ADR-06: Precomputed `IdeaMatch` Scores (0–100, `MATCH_THRESHOLD = 60`)

- **Context:** Computing 6-dimension compatibility (Problems, Category/Interests, Life Stage, Profession, Age Group, City) dynamically on every `/feed/matched` load won't scale cleanly with complex SQL joins.
- **Decision:** Precompute rows in `IdeaMatch` whenever an idea is published or a tester updates their profile (`computeMatchesForIdea` / `computeMatchesForTester`), keeping `score >= 60`.
- **Why:** Instant O(indexed lookup) on `/feed/matched`, clean Private-idea authorization (`403 PRIVATE_IDEA`), and deterministic unit-testable matching math (`scoreMatch.ts`).
- **Trade-off:** Matching large user bases (>50k users) synchronously on publish will need batching into a background `pg-boss` job later.

### ADR-07: Direct-to-Cloudinary Signed Uploads

- **Context:** Proxying pitch screenshots/videos through a Node API container burns memory and bandwidth.
- **Decision:** Server generates a short-lived SHA-1 signature (`POST /api/v1/uploads/sign` scoped to `testnest/ideas/<userId>`), and React uploads directly to Cloudinary.
- **Why:** Zero binary throughput on the API server and free-tier CDN delivery automatically.
- **Trade-off:** Unsigned/unconfigured Cloudinary mode gracefully disables media upload UI while keeping text/link validation running.

### ADR-08: Grounded AI Summaries + Tavily Research (Strict Env Model & URL Allowlist)

- **Context:** Generic AI hallucinated startup competitors or retired hardcoded model names break silently across releases, and founders can abuse unthrottled AI endpoints.
- **Decision:**
  1. Remove hardcoded fallback models — `AI_MODEL` must be explicitly configured via `.env` (e.g. `gemini-3.8-flash`).
  2. AI Feedback Summary (`POST /ai-summary`) strictly feeds structured reviews (`problemSolved`, `worry`, `mainBenefit`, pay bands).
  3. Deep Market Research (`POST /ai-report`) queries Tavily first, passes web snippets to Gemini with `AbortSignal.timeout`, Zod-validates output JSON, and strips any cited URL not in the retrieved Tavily allowlist (`sanitizeGroundedResearch()`), capped at 3 reports/founder/day.
- **Why:** Prevents fabricated citations, protects free-tier quota, and gives a clean `"not configured"` fallback when keys are absent.

### ADR-09: `bcryptjs` (`BCRYPT_COST = 12`) over `argon2` Native Addons

- **Context:** Windows local development + Linux CI/Render deploys need reliable, zero-C++-toolchain password hashing.
- **Decision:** Async `bcryptjs` with work factor `12` (`await bcrypt.hash` / `await bcrypt.compare`).
- **Why:** Pure JavaScript avoids native node-gyp/C++ compilation failures across Windows & Render containers while keeping password cracking computationally expensive. Note that `bcryptjs` runs on the main JS thread and **does not use the libuv thread pool** (unlike native `bcrypt`/`argon2`); its async API yields between chunks so other requests interleave cleanly.
- **Trade-off:** ~200–350ms main-thread JS CPU work per hash/compare vs ~100ms offloaded to libuv threads in native Argon2id; mitigated by `authRateLimiter` (`10/min/IP`), with a clean upgrade path to native `argon2`/`bcrypt` or `worker_threads` at scale.

### ADR-10: PostgreSQL Generated `tsvector` GIN Full-Text Search over Algolia/Typesense

- **Context:** Founders & testers need fast keyword + prefix search across ideas and people at `$0` external infra cost.
- **Decision:** Database-level `tsvector` columns + GIN indexes on `Idea` (`english`) and `User` (`simple`), queried with prefix `to_tsquery('...:*')` + `ts_rank` filtering in [search/routes.ts](../apps/api/src/modules/search/routes.ts).
- **Why:** Stays transactional with Postgres (zero dual-write indexing lag, `$0`), respects SQL privacy/demo filters natively, and scales cleanly to hundreds of thousands of rows.
- **Trade-off:** Less typo-tolerant than dedicated SaaS search; upgrade path is `pg_trgm` or Typesense if typo correction becomes critical.

---

## 3. Real Technical Challenges & Gotchas We Solved

1. **Multi-Visitor Demo Collisions on Shared Demo Accounts (`tn_demo_sid` + Unique Keys):**
   - _Challenge:_ Two strangers clicking "Try as a tester" simultaneously share the `demo_tester` `User.id`. Originally, `Review`, `Reaction`, `IdeaView`, `TestParticipation`, `CommentVote`, and `ConfidentialityAcceptance` had compound unique keys on `(ideaId, userId)`, so Visitor 2 reviewing an idea Visitor 1 reviewed would fail (`409 ALREADY_REVIEWED`).
   - _Fix:_ Added non-null `demoSessionId String @default("")` to those compound unique indexes + `tn_demo_sid` cookie per browser session. Real users always get `demoSessionId = ""` (strict 1-review-per-user), while concurrent demo visitors each get isolated sandboxes.
2. **Zod Env Parsing Trap (`z.coerce.boolean()`):**
   - _Challenge:_ `z.coerce.boolean()` converts the string `"false"` into JS boolean `true` (`Boolean("false") === true`), which would accidentally turn `DEMO_MODE=false` ON in production!
   - _Fix:_ Explicit string parser `(v) => v?.trim().toLowerCase() === 'true'` via `isDemoModeEnabled()`.
3. **Prisma `searchVector` Migration Diff Gotcha:**
   - _Challenge:_ `prisma migrate diff` attempted to emit `ALTER COLUMN "searchVector" DROP DEFAULT` because generated `tsvector` SQL lives inside the initial migration (`Unsupported("tsvector")`), AND `prisma migrate dev` rejected non-interactive shells on unique-index warnings.
   - _Fix:_ Always inspect generated migration SQL and strip accidental `searchVector` `DROP DEFAULT` statements before running `prisma migrate deploy` on both `DATABASE_URL` and `DIRECT_URL` / `DATABASE_URL_TEST`.
4. **React Bundle Bloat (`574.80 kB -> 418 kB`):**
   - _Challenge:_ Single eager Vite chunk caused slow initial landing loads and Vite chunk-size warnings.
   - _Fix:_ Converted secondary pages (`AdminPage`, `IdeaEditorPage`, `IdeaReportPage`, `IdeaDetailPage`, `HumanReportView`, etc.) to `React.lazy()` + `<Suspense>` in `App.tsx`, trimming main landing JS by ~156 kB.
5. **Dual IPv4 + IPv6 ISP DNS Blocking Neon on Windows:**
   - _Challenge:_ Local Chrome worked (via browser Secure DNS) while Node/Prisma threw `ENOTFOUND ep-...aws.neon.tech` even when IPv4 DNS was set, because Windows fell back to the ISP's DHCP IPv6 DNS server.
   - _Fix:_ Setting both IPv4 (`8.8.8.8`/`8.8.4.4`) and IPv6 (`2001:4860:4860::8888`) DNS on the Windows Wi-Fi profile resolved Neon reliably.
6. **Frontend UX Details Caught During Live Reviews:**
   - `express-rate-limit` proxy IP awareness (`TRUST_PROXY_HOPS` + multi-IP regression test so Vercel->Render rewrites don't rate-limit all users under one proxy IP).
   - Fixed `Delete` idea action safety (added inline confirmation prompt + transactional `ContentReport` cleanup + hiding Delete on baseline demo startups).
   - Fixed Hero `bg-petal overflow-hidden` bottom-left rounded corner clipping error text & fixed desktop `SiteHeader` flex squeeze (`shrink-0 whitespace-nowrap`).

---

## 4. Launch Readiness Status

- **L1–L4 Completed (Verified on `main`):** Repository & secret hygiene, Option A first-party Vercel rewrite + `TRUST_PROXY_HOPS` & env-validated `AI_MODEL`, strict `@demo.testnest.local` demo sandbox isolation, auto-generated OpenAPI 3.0.3 Swagger UI (`/docs`), Playwright Chromium E2E golden path (`npm run test:e2e`), V8 coverage telemetry (`66` passing automated checks across `shared`, `api`, `web`, and `e2e`), [README.md](../README.md), [DECISIONS.md](./DECISIONS.md), [SCALING.md](./SCALING.md), and [TECH_ARCHITECTURE_SPEC.md](./TECH_ARCHITECTURE_SPEC.md).
- **L5 (Optional Public Hosting — Deferred):** Deploying to Render (`TRUST_PROXY_HOPS`, health check `/api/v1/health`) + Vercel (`apps/web/vercel.json`) + production OAuth/Resend callbacks when transitioning from local demos/evaluations to public traffic.
