# TestNest

**Know if your startup will work before you build it.**  
_TestNest — Where ideas get tested before they fly._

[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-125C3A?style=flat-square&logo=githubactions&logoColor=white)](.github/workflows/ci.yml)
[![Vitest](https://img.shields.io/badge/Vitest-64%20unit%20%26%20integration%20passing-125C3A?style=flat-square)](packages/shared)
[![Playwright E2E](https://img.shields.io/badge/Playwright%20E2E-2%20specs%20passing-125C3A?style=flat-square)](e2e/golden-path.spec.ts)
[![OpenAPI 3.0](https://img.shields.io/badge/OpenAPI%203.0-%2Fdocs-FFB9CF?style=flat-square&labelColor=125C3A)](apps/api/src/lib/openapi.ts)

TestNest is an India-first startup idea and prototype validation platform. Founders match their **Theory** ideas or **Prototype** builds with verified target testers (age, city, life stage, profession, interests, and daily problems) and collect **Sean Ellis 40% PMF benchmarks**, INR pricing sensitivity, anti-spam structured reviews, Day 7 / Day 14 / Final retention data, and grounded AI market research.

---

## Core Features

- **Targeted Tester Matching (6-Dimension Scoring):** Weighted `0–100` match engine (`MATCH_THRESHOLD = 60`) pairing Founders with relevant testers across India, plus fallback discovery on `/feed`.
- **Two Validation Tracks (`THEORY` & `PROTOTYPE`):** Test early concepts for quick PMF signal or run multi-round prototype cohorts with automated Day 7, Day 14, and Final retention check-ins (`pg-boss` scheduled jobs).
- **Sean Ellis PMF Benchmark & Human Reports:** Real-time "Very disappointed" 40% benchmark gauge, Use / Maybe / Pass split, INR willingness-to-pay band distribution, segment breakouts (`n >= 3`), and revocable anonymous share links (`/r/:token`).
- **Anti-Spam Structured Reviews & Community:** Enforces a server-validated `>= 45s` read/think timer, minimum character depth, repeated-character & low-diversity filters, and SHA-256 duplicate review hashing alongside threaded `@mention` comments.
- **NDA-Gated Private Ideas:** Lock confidential pitch, problem, prototype URLs, and JSON fields until matched testers explicitly accept confidentiality terms, with a Founder viewer audit log.
- **AI Synthesis & Grounded Market Research:** Review-only AI qualitative synthesis plus async `pg-boss` market briefs (`Tavily` real web search + strict URL citation allowlist so the LLM never fabricates links), capped per founder/day.
- **Interactive OpenAPI Spec (`/docs`):** Auto-generated OpenAPI 3.0.3 spec from `@testnest/shared` Zod schemas (`GET /api/v1/openapi.json` & Swagger UI at `/docs`).
- **Sandbox Demo Mode & Role-Strict Workspace:** Instant _"Try as a founder"_ and _"Try as a tester"_ flows isolated to `@demo.testnest.local` demo data, plus separate Founder vs. Tester workspaces for dual-role users.

---

## Architecture

```mermaid
flowchart LR
    Browser["Browser · React 18 SPA<br/>(apps/web · TanStack Query · Tailwind)"]
    Proxy["Same-Origin Proxy<br/>(Vite Dev / Vercel Rewrites)"]
    API["Express 4 API Server<br/>(apps/api · Helmet · JWT Cookies · Zod · OpenAPI /docs)"]
    Boss["pg-boss Background Queue<br/>(Check-in Reminders · AI Research · Daily Demo Reset)"]
    PG[("PostgreSQL 16 / Neon<br/>36 Prisma Models · tsvector FTS")]
    Ext["Env-Gated Services<br/>(Resend · OAuth · Cloudinary · Gemini/OpenAI/Anthropic · Tavily)"]

    Browser -->|JSON + httpOnly Cookies| Proxy
    Proxy --> API
    API -->|Prisma ORM| PG
    API --> Boss
    Boss -->|DIRECT_URL| PG
    API --> Ext
    Boss --> Ext
```

---

## Tech Stack

| Layer                    | Technologies                                                                                                                           |
| :----------------------- | :------------------------------------------------------------------------------------------------------------------------------------- |
| **Shared Contract**      | TypeScript 5.7, Zod 3.24 (`@testnest/shared`)                                                                                          |
| **Backend API**          | Node.js 22, Express 4, Prisma 6.19, PostgreSQL 16 (Neon), `pg-boss` 12, JWT + `bcryptjs`, Helmet, `express-rate-limit`, Pino           |
| **API Docs**             | `@asteasolutions/zod-to-openapi` (OpenAPI 3.0.3) + `swagger-ui-express` (`/docs`)                                                      |
| **Frontend Web**         | React 18, Vite 7, React Router 7, TanStack Query 5, React Hook Form, Tailwind CSS 3 (`TESTNEST_BRAND.md` Lotus-Pond tokens)            |
| **Testing & CI**         | Vitest 3 (`@vitest/coverage-v8`), Supertest, Testing Library, Playwright (Chromium E2E), GitHub Actions                                |
| **External (Env-Gated)** | Resend (email), Cloudinary (SHA-1 signed direct uploads), Google/GitHub/LinkedIn OAuth, Gemini/OpenAI/Anthropic, Tavily Search, Sentry |

---

## Try the Demo

TestNest includes a 1-click sandboxed demo mode with realistic Indian startup ideas across Fintech, Kirana SaaS, HealthTech, and EdTech:

1. Set `DEMO_MODE=true` in `apps/api/.env` and seed demo data:
   ```bash
   npm run seed:demo
   ```
2. Open [http://localhost:5173](http://localhost:5173) while logged out and click **"Try as a founder"** or **"Try as a tester"**.
   - Demo visitors only see seeded `@demo.testnest.local` startup data plus their own per-visitor session sandbox (`tn_demo_sid`), never real users' ideas or profiles.
   - Destructive account changes (delete/close/export) are blocked (`403 DEMO_RESTRICTED`), demo writes are capped at 10/hour per IP, and a daily `pg-boss` cron wipes visitor demo writes at 03:00 IST.

---

## Run It Locally in 5 Commands

Prerequisites: **Node.js >= 20**, **npm >= 10**, and a PostgreSQL 16 database URL (local Postgres or [Neon](https://neon.tech)).

```bash
# 1. Clone and install workspace dependencies
git clone https://github.com/Aditya-1812/TestNest.git && cd TestNest && npm install

# 2. Configure API environment variables (edit DATABASE_URL & JWT secrets; copy for tests too)
cp apps/api/.env.example apps/api/.env

# 3. Apply database schema and generate Prisma Client
npm run db:generate && npm run db:migrate

# 4. Start both Express API (:4000) and Vite Web (:5173)
npm run dev

# 5. (Optional) Run the full Playwright Chromium E2E test after building
npm run build && npm run test:e2e
```

Useful local URLs once running:

- **Web App:** [http://localhost:5173](http://localhost:5173)
- **API Health:** [http://localhost:4000/health](http://localhost:4000/health)
- **Interactive Swagger UI:** [http://localhost:4000/docs](http://localhost:4000/docs) (`GET /api/v1/openapi.json`)

---

## Automated Tests & Coverage

All tests run cleanly against PostgreSQL 16 (and real built API + Vite SPA for Playwright E2E) with zero paid mocks required. Last measured with `vitest run --coverage` (`@vitest/coverage-v8`) and `playwright test`:

| Workspace / Suite           |     Files / Specs     | Passing Tests  | Statement / Line Coverage | Branch Coverage | Highlights                                                                                                    |
| :-------------------------- | :-------------------: | :------------: | :-----------------------: | :-------------: | :------------------------------------------------------------------------------------------------------------ |
| **`@testnest/shared`**      |       `1` file        |   `3` passed   |        **85.75%**         |     66.66%      | Zod schemas, domain enums, credit rules                                                                       |
| **`@testnest/api`**         |      `15` files       |  `42` passed   |        **71.15%**         |     67.42%      | `matching` (95.4%), `checkins` (93.9%), `feed` (93.5%), `users` (92.7%), `reports` (91.8%), `openapi` (99.8%) |
| **`@testnest/web`**         |      `11` files       |  `19` passed   |        **44.23%**         |     62.70%      | Single-flight 401 refresh lock (`api.ts` 98.7%), auth guards, dashboard, report charts                        |
| **Playwright E2E (`e2e/`)** |       `1` spec        |   `2` passed   |             —             |        —        | `/docs` Swagger UI + full Founder -> Tester -> PMF Report golden path                                         |
| **Total Automated Suite**   | **27 Vitest + 1 E2E** | **66 passing** |             —             |        —        | Runs in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) on every PR to `main`                          |

Key commands:

```bash
npm run lint && npm run typecheck   # ESLint + strict TypeScript across all workspaces
npm test                            # Run Vitest unit & integration suites
npm run test:coverage -w apps/api   # Generate V8 coverage report per workspace
npm run test:e2e                    # Full Chromium golden-path E2E test
```

---

## Project Structure

```text
TestNest/
├── apps/
│   ├── api/                        # Express 4 API, Prisma schema & migrations, pg-boss jobs, Swagger /docs
│   │   ├── prisma/                 # schema.prisma (36 models, 31 enums), migrations, seed & demoSeed
│   │   └── src/                    # modules/ (auth, users, ideas, matching, feed, feedback, checkins, reports, ai, admin)
│   └── web/                        # React 18 SPA (Vite + TanStack Query + React Hook Form + Tailwind)
│       └── src/                    # app/ (RouteGuards), features/ (slice modules), pages/, components/
├── packages/shared/                # Shared Zod schemas, TypeScript types, enums & credit rules
├── e2e/                            # Playwright end-to-end specs (golden-path Founder -> Tester -> Report)
├── docs/                           # Architecture, ADR, scaling, walkthrough & brand docs
└── .github/workflows/ci.yml        # GitHub Actions: Postgres 16 -> migrate -> build -> lint -> typecheck -> Vitest + E2E
```

---

## Documentation Index

- **[docs/TECH_ARCHITECTURE_SPEC.md](docs/TECH_ARCHITECTURE_SPEC.md)** — Exhaustive engineering breakdown of every package, Prisma model, REST endpoint, class, and env variable.
- **[docs/DECISIONS.md](docs/DECISIONS.md)** — 10 Architecture Decision Records (ADRs), product pivots, privacy evolutions, and solved engineering challenges.
- **[docs/SCALING.md](docs/SCALING.md)** — What breaks at 10x / 100x traffic (DB connections, in-memory rate limits, `pg-boss` worker split, read caching) and concrete fixes.
- **[docs/WALKTHROUGH.md](docs/WALKTHROUGH.md)** — End-to-end code trace of a Founder -> Match -> Tester -> Report lifecycle plus 7 CTO technical Q&As.
- **[docs/LEARNING.md](docs/LEARNING.md)** — Milestone-by-milestone engineering notes (`L1–L4`) written for continuous study.
- **[docs/brand/TESTNEST_BRAND.md](docs/brand/TESTNEST_BRAND.md)** — Lotus-Pond color palette, typography, and component design tokens.
