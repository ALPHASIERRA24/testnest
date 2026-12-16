# TestNest Learning Log (From Scratch)

Welcome! This document is your companion textbook as we build **TestNest** from an empty folder to a deployed, production-ready full-stack TypeScript application. Every milestone explains **what** we built, **why** it had to be built that way, and **how** the pieces talk to each other.

---

## Part 1: Big Picture & Milestone Roadmap (M0–M14)

### How a modern web app works (in 60 seconds)

When someone opens TestNest in a browser:

1. **Frontend (`apps/web`, React + Vite)** renders the buttons, forms, charts, and pages on their screen. It runs inside **their browser** (not on our server), so anyone can inspect it and it cannot hold database passwords.
2. **Backend API (`apps/api`, Node.js + Express)** runs on **our server**. When the browser needs data (like an idea or a report) or wants to save something (like a review), it sends an HTTP request (`GET`, `POST`, `PATCH`, `DELETE`) with JSON to our API.
3. **Shared Contract (`packages/shared`, TypeScript + Zod)** sits between them so both the browser and the API agree on exact field names, option lists, and validation rules.
4. **Database (`Neon PostgreSQL` + `Prisma`)** permanently stores users, ideas, reviews, credits, and notifications in structured tables. Only the API talks to the database.
5. **Background Jobs (`pg-boss`)** handle slow or scheduled work (sending emails, computing matches, running AI research, closing expired tests) without making the user's browser wait.

### Why we build in Milestones M0 to M14 (and why in this order)

Building a complex app all at once fails because bugs pile up across layers. Instead, we build **bottom-up in vertical slices**, keeping the app runnable and tested after every step:

| Milestone                                 | What it builds                                                                                                                                                                                           | Why it comes at this step                                                                                                                                                                                  |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **M0 — Setup & Skeleton**                 | Monorepo (`apps/api`, `apps/web`, `packages/shared`), strict TypeScript, Neon Postgres (`dev` + `test` branches), Express `/health`, Vite React shell, ESLint/Prettier/Husky, GitHub Actions CI          | Before writing business features, you need a reliable workbench: type safety, database connectivity, automated tests, and CI so every future change is verified automatically.                             |
| **M1 — Data Model & Seed Skeleton**       | Complete Prisma schema (`schema.prisma`), first database migration, `tsvector` full-text search indexes, seed skeleton                                                                                   | Every feature depends on the database tables and relationships. Designing the schema early ensures user roles, ideas, reviews, credits, and check-ins fit together cleanly without painful rewrites later. |
| **M2 — Authentication**                   | Email/password sign-up + verification + reset, Google/GitHub/LinkedIn OAuth, JWT access + refresh cookies, auth middleware, rate limiting                                                                | Nothing personal (posting ideas, reviewing, following) can exist until the API knows _who_ is making a request and blocks unauthenticated or abusive callers.                                              |
| **M3 — Onboarding & Profiles**            | Mandatory 3-step onboarding (role, live username check, tester profile fields), settings, public `/u/:username` page                                                                                     | TestNest's core value is **audience matching**. Forcing profile fields during onboarding guarantees every tester can be matched accurately before they enter the feed.                                     |
| **M4 — Ideas & Search**                   | Draft/edit/publish ideas, target audience, Theory vs Prototype tracks, prototype links, custom questions, Cloudinary uploads, Explore filters, PostgreSQL full-text search                               | Founders need a way to create and showcase ideas (public or private) before testers have anything to match with or review.                                                                                 |
| **M5 — Matching & Feed**                  | Pure `scoreMatch(profile, target)` engine + unit tests, `IdeaMatch` table, matched feed with "More to explore" fallback, private-idea confidentiality terms & viewer log                                 | Now that both profiles (M3) and ideas (M4) exist, we connect them mathematically so testers only see ideas meant for them (and private ideas stay protected).                                              |
| **M6 — Feedback & Discussion**            | Quick reactions (`USE`/`MAYBE`/`PASS`), structured reviews, custom answers, anti-spam quality rules, founder helpfulness ratings, nested comments + upvotes + `@mentions` + report flags                 | This is the heart of TestNest: turning tester opinions into trustworthy, structured data while filtering out low-effort spam.                                                                              |
| **M7 — Founder Dashboard & Human Report** | Live idea stats, Sean Ellis 40% benchmark chart, reaction/willingness-to-pay charts, audience segment breakdowns (privacy threshold ≥ 3), top quotes, revocable share link, print-to-PDF                 | Once reviews exist (M6), founders need clear visual answers on whether their startup has real demand—and a clean link to share with co-founders or mentors.                                                |
| **M8 — Prototype Check-ins**              | Joining a prototype test, Day 7 / Day 14 / Final check-in forms, `pg-boss` scheduled reminder jobs, retention funnel in reports                                                                          | Theory tests happen once, but prototypes need real usage over weeks. Check-ins prove whether users actually stick around (`pg-boss` automates the reminders).                                              |
| **M9 — AI Features**                      | Provider-agnostic `AiService` + `SearchService`, AI feedback summary (from reviews only), background AI market research report with mandatory source URLs and daily limits                               | Added _after_ human reports so AI complements real human signal instead of replacing it, and runs in background jobs so slow LLM/search calls never freeze the UI.                                         |
| **M10 — Versions & Iteration Updates**    | Idea rounds (`v1`, `v2`, ...), round-over-round report comparisons, founder "what we changed" update posts + tester notifications                                                                        | Startups improve through iteration. Showing testers their feedback led to real changes builds trust and brings them back for round 2.                                                                      |
| **M11 — Engagement & Gamification**       | In-app + email notifications, follows, daily streaks + freezes, Idea of the Day job, badges, reputation formula (`0–100`), leaderboards, perks, digest emails                                            | Keeps testers returning daily so new founders always have an active, high-reputation audience waiting.                                                                                                     |
| **M12 — Business & Monetization**         | Immutable `CreditLedger`, give-to-get posting costs, Razorpay test payments + webhook verification, automatic refund if `< 5` reviews, investor applications, admin approval, deal flow & intro requests | Built _after_ the product works end-to-end so credits, refunds, and investor intros sit cleanly on top of real data without slowing down core product development.                                         |
| **M13 — Admin, Privacy, Polish & E2E**    | `/admin` moderation panel, India DPDP data export (`JSON`) & account deletion/anonymisation, polished landing page, loading/empty/error states, accessibility audit, Playwright E2E suite                | Protects users' privacy and community quality, and tests the full user journey in a real automated browser before going public.                                                                            |
| **M14 — Production Deploy & Docs**        | Neon `production` branch, Render (API + worker), Vercel (web), realistic seed data, Swagger/OpenAPI docs at `/docs`, `README.md` with architecture & screenshots                                         | Ships the live demo to the internet so real founders, testers, and recruiters can try TestNest in seconds.                                                                                                 |

---

## Part 2: Milestone M0 — Deep Dive (What We Built & Why)

### 1. Why a Monorepo (`apps/api`, `apps/web`, `packages/shared`)

Instead of creating separate Git repositories for the backend and frontend, we put all three packages in one folder using **npm workspaces**:

- **The problem without a monorepo:** If the backend expects `userRole: 'FOUNDER' | 'TESTER' | 'BOTH'` and the frontend accidentally types `'FOUNDERS'`, you only discover the bug when a user hits an error in production. You end up copy-pasting TypeScript types and validation schemas between two repos.
- **How our monorepo solves it:**
  - [package.json](../package.json) declares `"workspaces": ["apps/*", "packages/*"]`.
  - When you run `npm install` at the root, npm links `@testnest/shared` directly into both `@testnest/api` and `@testnest/web` inside `node_modules`.
  - One command (`npm run dev`, `npm test`, `npm run lint`, `npm run typecheck`) verifies the entire system together.

**Files to know:**

- [package.json](../package.json) — Root scripts (`dev`, `build`, `lint`, `typecheck`, `test`, `db:generate`) and shared dev tools (`concurrently`, `eslint`, `prettier`, `husky`, `typescript`).
- [packages/shared/package.json](../packages/shared/package.json) — Configures `@testnest/shared` to compile to `dist/` with TypeScript declaration files (`.d.ts`) so both Node.js and Vite import it cleanly.
- [packages/shared/src/enums.ts](../packages/shared/src/enums.ts) — Single source of truth for all option lists (16 sectors, age groups, professions, life stages, problem areas, Indian cities, idea stages/tracks/statuses).
- [packages/shared/src/credits.ts](../packages/shared/src/credits.ts) — Single source of truth for credit rules (signup bonus = 6, theory cost = 6, prototype cost = 15, review reward = 2) and INR packs.
- [packages/shared/src/schemas/common.ts](../packages/shared/src/schemas/common.ts) — Shared Zod schemas for `/health` responses and API error shapes (`{ error: { code, message, details? } }`).

---

### 2. Why Strict TypeScript + Runtime Zod Validation

- **Compile-time safety ([tsconfig.base.json](../tsconfig.base.json)):**
  - `"strict": true` catches `null`/`undefined` bugs, missing function return checks, and implicit `any` types before you even run the code.
  - `"noUncheckedIndexedAccess": true` forces you to check if `array[0]` actually exists before reading properties on it, preventing `Cannot read properties of undefined` crashes.
- **Why TypeScript alone isn't enough (Runtime validation with Zod):**
  - TypeScript types are **erased** when code turns into JavaScript. TypeScript cannot inspect an `.env` file at startup or an incoming JSON payload from a user's browser.
  - **Zod** checks real values at runtime _and_ automatically generates the matching TypeScript type via `z.infer<typeof schema>`.
  - In [apps/api/src/config/env.ts](../apps/api/src/config/env.ts), Zod checks `process.env` the instant the API boots. If `DATABASE_URL` is missing, the server refuses to start and prints the exact missing variable instead of crashing unpredictably hours later.
  - In [apps/web/src/lib/api.ts](../apps/web/src/lib/api.ts), `healthResponseSchema.parse(json)` checks that the API actually sent the expected JSON shape.

---

### 3. Why Neon Cloud PostgreSQL + Separate `dev` and `test` Branches

- **Why cloud Postgres (Neon) instead of local Postgres/Docker?** Installing PostgreSQL locally on Windows can cause port conflicts, service headaches, and differences between your laptop and production. Neon gives us serverless PostgreSQL 16 in the cloud with zero local DB setup.
- **Why three branches (`dev`, `test`, `production`)?**
  - `dev` (`br-silent-pond-bi8wn50b`): Used while developing locally (`npm run dev`). You can freely experiment and seed sample data here.
  - `test` (`br-hidden-band-bi8k3edk`): Used automatically when running `npm test` (`NODE_ENV=test`). Automated tests wipe/reset data often — keeping `test` separate ensures tests never destroy your development data!
  - `production` (`br-gentle-wildflower-bi1twwya`): Untouched during development; only used in M14 when deploying live.
- **Why `DATABASE_URL` AND `DIRECT_URL` in [apps/api/prisma/schema.prisma](../apps/api/prisma/schema.prisma)?**
  - In serverless apps, opening hundreds of raw database connections overwhelms Postgres. Neon provides a **pooled** URL (`-pooler` in hostname, used by `DATABASE_URL`) that efficiently shares connections for normal app queries.
  - However, Prisma schema migrations need advisory locks and session-level features that poolers don't support, so Prisma uses the **direct (unpooled)** URL (`DIRECT_URL`) when running migrations.
- **Why `.env` files are never committed:**
  - [.gitignore](../.gitignore) ignores `.env`, `.env.*`, `.env.local`, and `.neon`, while committing [apps/api/.env.example](../apps/api/.env.example) and [apps/web/.env.example](../apps/web/.env.example) as safe templates showing which variable names are needed without exposing passwords.

---

### 4. How the Express Backend Works (`app.ts` vs `server.ts`)

**Files to know:**

- [apps/api/src/app.ts](../apps/api/src/app.ts) — Builds and returns the Express app without opening a network port.
- [apps/api/src/server.ts](../apps/api/src/server.ts) — Imports `createApp()`, starts listening on `PORT` (default `4000`), and cleanly closes the Prisma connection when you press `Ctrl+C` (`SIGINT`/`SIGTERM`).
- [apps/api/src/lib/prisma.ts](../apps/api/src/lib/prisma.ts) — Creates one reusable `PrismaClient` instance (`getActiveDatabaseUrl()` switches to `DATABASE_URL_TEST` during tests).
- [apps/api/src/lib/logger.ts](../apps/api/src/lib/logger.ts) — Structured JSON logger using `pino` (muted during tests so test output stays clean).
- [apps/api/src/middleware/errorHandler.ts](../apps/api/src/middleware/errorHandler.ts) — Defines `AppError`, a 404 handler for unknown URLs, and a global error handler.

**Why separate `app.ts` from `server.ts`?**
When running tests ([apps/api/src/app.test.ts](../apps/api/src/app.test.ts)), **Supertest** imports `createApp()` directly. It doesn't conflict with an already-running dev server on port `4000`, and each test file runs cleanly in isolation.

**What happens when a request hits `GET /api/v1/health`?**
Every middleware registered with `app.use(...)` runs in exact top-to-bottom order:

1. `helmet()` adds security HTTP headers (XSS protection, clickjacking `X-Frame-Options`, hiding `X-Powered-By`).
2. `cors({ origin: allowedOrigins, credentials: true })` tells browsers only our frontend (`http://localhost:5173`) is allowed to read responses and send auth cookies.
3. `express.json({ limit: '1mb' })` parses incoming JSON request bodies safely (blocking huge payloads).
4. `pinoHttp({ logger })` logs the method, URL, status code, and response time.
5. Our `/api/v1/health` handler runs `await prisma.$queryRaw\`SELECT 1\``against Neon Postgres and returns`200 OK`(or`503` if DB is unreachable).
6. If no route matched, `notFoundHandler` returns a consistent `404` JSON error; if anything threw an error, `errorHandler` formats it cleanly without leaking stack traces to users.

---

### 5. How the React Frontend Works (`apps/web`)

**Files to know:**

- [apps/web/index.html](../apps/web/index.html) — Loads `Instrument Serif` (headings) and `DM Sans` (body) fonts and mounts React into `<div id="root">`.
- [apps/web/tailwind.config.js](../apps/web/tailwind.config.js) & [apps/web/src/styles/index.css](../apps/web/src/styles/index.css) — Defines our design system tokens (`#F7F6F2` warm off-white canvas, `#121417` ink, `#2448C8` accent blue via `--accent-primary`, `12px` card radius, `1120px` max content width).
- [apps/web/vite.config.ts](../apps/web/vite.config.ts) — Configures the `@/` import alias (`@/components/...`) and a **dev proxy** so browser requests to `/api/...` on `:5173` automatically forward to Express on `:4000` (avoiding CORS headaches in local dev).
- [apps/web/src/app/providers.tsx](../apps/web/src/app/providers.tsx) — Wraps the app in `QueryClientProvider` (TanStack Query) and `BrowserRouter` (React Router).
- [apps/web/src/components/ui/](../apps/web/src/components/ui/) — Reusable shadcn-style UI primitives (`Button`, `Card`, `Badge`) built with Tailwind + `class-variance-authority`.
- [apps/web/src/pages/HomePage.tsx](../apps/web/src/pages/HomePage.tsx) — Uses `useQuery({ queryKey: ['health'], queryFn: fetchHealth })` to show live API + Neon database status with loading, error, and connected states.
- [apps/web/src/pages/HomePage.test.tsx](../apps/web/src/pages/HomePage.test.tsx) — Uses Vitest + React Testing Library (`jsdom`) with a mocked `fetch` response to verify the UI renders correctly without needing a live server during frontend unit tests.

---

### 6. Code Quality, Git Hooks & Continuous Integration (CI)

- **Prettier ([.prettierrc](../.prettierrc)):** Automatically formats spacing, quotes, and semicolons so you never waste time arguing about formatting.
- **ESLint ([eslint.config.mjs](../eslint.config.mjs)):** Catches real coding mistakes (unused variables, broken React hook rules, unsafe `require()` in ESM files).
- **Husky + `lint-staged` ([.husky/pre-commit](../.husky/pre-commit)):** Every time you run `git commit`, Husky automatically runs ESLint and Prettier on the files you changed so broken formatting never enters Git history.
- **GitHub Actions CI ([.github/workflows/ci.yml](../.github/workflows/ci.yml)):** On every push to `main`, GitHub spins up a clean Linux machine with a fresh PostgreSQL 16 database and runs `npm ci` → `db:generate` → `build` → `lint` → `typecheck` → `test`. This proves the codebase works from scratch on any machine, not just yours!

---

### 7. Command Cheat Sheet (PowerShell in `D:\TestNest`)

| Command               | What it does                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run dev`         | Starts both Express API (`localhost:4000`) and Vite web app (`localhost:5173`) with auto-reload  |
| `npm run build`       | Compiles `@testnest/shared`, `@testnest/api`, and builds production Vite bundle                  |
| `npm run lint`        | Checks all files with ESLint                                                                     |
| `npm run typecheck`   | Runs TypeScript `tsc --noEmit` across all 3 workspaces                                           |
| `npm test`            | Runs Vitest across `@testnest/shared`, `@testnest/api` (Neon `test` branch), and `@testnest/web` |
| `npm run format`      | Auto-formats all files with Prettier                                                             |
| `npm run db:generate` | Regenerates `@prisma/client` after editing `schema.prisma`                                       |

---

### Try changing these to learn

1. **Break env validation on purpose:** Temporarily remove `DATABASE_URL` in `apps/api/.env` (keep a backup!) and run `npm run dev -w apps/api`. Watch Zod stop the server immediately with a clear error message.
2. **Change the accent color:** Edit `--accent-primary` in [apps/web/src/styles/index.css](../apps/web/src/styles/index.css) from `#2448c8` to `#0f766e` while `npm run dev` is running to see Vite Hot Module Replacement update the browser instantly without a full reload.
3. **Trace shared type safety across the stack:** Add `version: z.string()` to `healthResponseSchema` in [packages/shared/src/schemas/common.ts](../packages/shared/src/schemas/common.ts), rebuild shared (`npm run build -w packages/shared`), and run `npm run typecheck`. Watch TypeScript flag `apps/api/src/app.ts` because the backend doesn't return `version` yet!

### Good search terms for docs & YouTube

- `"npm workspaces monorepo typescript"`
- `"zod typescript runtime validation"`
- `"express middleware pipeline error handling typescript"`
- `"supertest vitest express integration testing"`
- `"prisma neon postgres pooled direct url"`
- `"tanstack query useQuery react tutorial"`
- `"github actions ci nodejs postgres"`
