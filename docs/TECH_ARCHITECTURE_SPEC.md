# TestNest — Full Technical Architecture, Modules, Integrations & Deployment Spec

> **Intended Audience:** External AI reviewers, startup CTOs, and incoming engineers. Every package version, class, function, route, database model, constant, and file path below reflects the exact verified repository state on `main`.
>
> **Companion Study Docs:** See [DECISIONS.md](./DECISIONS.md) for all architecture trade-offs, product pivots, security evolutions, and technical challenges solved, [SCALING.md](./SCALING.md) for 10x/100x scaling blueprints, [WALKTHROUGH.md](./WALKTHROUGH.md) for an end-to-end code trace + CTO Q&A, and [LEARNING.md](./LEARNING.md) for milestone-by-milestone engineering notes.

---

## 1. System Overview & Monorepo Topology

TestNest is an India-focused startup idea and prototype validation platform structured as a strict TypeScript npm-workspaces monorepo:

```
testnest/
├── packages/shared/          # @testnest/shared — Zod validation schemas, TypeScript types, domain enums, credit & anti-spam constants
├── apps/api/                 # @testnest/api — Node.js 22 + Express 4 + Prisma ORM + PostgreSQL 16 (Neon) + pg-boss background queue + /docs OpenAPI
├── apps/web/                 # @testnest/web — React 18 SPA + Vite 7 + React Router 7 + TanStack Query 5 + Tailwind CSS 3
├── e2e/                      # Playwright Chromium golden-path end-to-end specs + OpenAPI /docs verification
├── .github/workflows/ci.yml  # CI pipeline (Postgres 16 -> Prisma migrate -> build -> lint -> typecheck -> Vitest + Playwright E2E)
├── docs/planning/            # Build plan & launch readiness roadmap (plan.md, launch-plan.md)
├── docs/brand/               # Lotus-Pond UI design system (TESTNEST_BRAND.md & brand artwork archive)
├── docs/milestones/          # Build history & learning notes (M0–M9 + v1 Launch Pack)
├── docs/DECISIONS.md         # Architecture Decision Records (ADRs), product pivots & solved challenges
├── docs/SCALING.md           # Bottlenecks and upgrade path for 10x / 100x concurrency
├── docs/WALKTHROUGH.md       # Complete request lifecycle trace + CTO interview Q&A
├── docs/LEARNING.md          # Post-MVP launch lessons (L1–L4+)
└── package.json              # Root scripts + Husky + lint-staged + ESLint 9 + Prettier 3
```

### Runtime Architecture & Request Flows

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Browser / React 18 SPA (apps/web)                                           │
│  • TanStack Query + React Hook Form + ModeProvider (FOUNDER / TESTER)       │
│  • apiFetch() sends credentials: 'include' + single-flight 401 refresh lock │
└───────────────────────────────┬─────────────────────────────────────────────┘
                                │ HTTPS (JSON + httpOnly Cookies)
                                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ Express 4 API (apps/api/src/app.ts & server.ts)                             │
│  • Global Middleware: helmet, cors(WEB_URL), express.json(1mb),             │
│    cookie-parser, pino-http, errorHandler (AppError / ZodError mapping)     │
│  • Auth/Guards: requireAuth, optionalAuth, requireVerifiedEmail,            │
│    requireAdmin, authRateLimiter (10/min), writeRateLimiter (60/min)        │
│  • Background Queue (pg-boss in schema "pgboss", started in server.ts):     │
│    1) "checkin-reminders" cron ("0 * * * *" Asia/Kolkata)                   │
│    2) "ai-research-report" async job worker (2s polling)                    │
└────────────┬───────────────────────────────────────┬────────────────────────┘
             │ Prisma Client (@prisma/client)        │ External Integrations
             ▼                                       ▼
┌─────────────────────────────────┐     ┌─────────────────────────────────────┐
│ PostgreSQL 16 / Neon            │     │ Env-Gated Integrations w/ Fallbacks │
│  • 36 Prisma models, 31 enums   │     │  • Auth: Google, GitHub, LinkedIn   │
│  • Generated tsvector FTS       │     │  • Email: Resend (testOutbox in dev)│
│  • Pooled DATABASE_URL +        │     │  • Media: Cloudinary SHA-1 direct   │
│    DIRECT_URL (migrations/jobs) │     │  • AI: Gemini / OpenAI / Anthropic  │
└─────────────────────────────────┘     │  • Search: Tavily Search API        │
                                        └─────────────────────────────────────┘
```

---

## 2. Exact Tech Stack & Package Inventory

### Root Workspace (`package.json`)

- **Language / Compiler:** `typescript` `^5.7.3` (ESM `"type": "module"` across packages)
- **Linting & Formatting:** `eslint` `^9.18.0`, `@eslint/js` `^9.18.0`, `typescript-eslint` `^8.21.0`, `eslint-plugin-react-hooks` `^5.1.0`, `eslint-plugin-react-refresh` `^0.4.18`, `globals` `^15.14.0`, `prettier` `^3.4.2`, `eslint-config-prettier` `^10.0.1`
- **Hooks & Orchestration:** `husky` `^9.1.7`, `lint-staged` `^15.4.1`, `concurrently` `^9.1.2`, `cross-env` `^7.0.3`, `rimraf` `^6.0.1`

### Shared Package (`packages/shared/package.json`)

- **Dependencies:** `zod` `^3.24.2`
- **DevDependencies:** `vitest` `^3.0.5`

### Backend API (`apps/api/package.json`)

- **Dependencies:** `express` `^4.21.2`, `@prisma/client` `^6.19.2`, `@testnest/shared` `*`, `pg-boss` `^12.43.0`, `bcryptjs` `^3.0.3`, `jsonwebtoken` `^9.0.3`, `cookie-parser` `^1.4.7`, `cors` `^2.8.5`, `helmet` `^8.0.0`, `express-rate-limit` `^8.7.6`, `dotenv` `^16.4.7`, `pino` `^9.6.0`, `pino-http` `^10.4.0`, `resend` `^6.47.0`, `zod` `^3.24.2`, `@asteasolutions/zod-to-openapi` `^7.3.0`, `swagger-ui-express` `^5.0.1`
- **DevDependencies:** `prisma` `^6.19.2`, `tsx` `^4.19.2`, `vitest` `^3.0.5`, `@vitest/coverage-v8` `^3.0.5`, `supertest` `^7.0.0`, `@types/bcryptjs`, `@types/cookie-parser`, `@types/cors`, `@types/express`, `@types/jsonwebtoken`, `@types/supertest`, `@types/swagger-ui-express` (plus root `@playwright/test` `^1.59.1` for browser E2E)

### Frontend Web (`apps/web/package.json`)

- **Dependencies:** `react` `^18.3.1`, `react-dom` `^18.3.1`, `react-router-dom` `^7.1.5`, `@tanstack/react-query` `^5.66.0`, `react-hook-form` `^7.93.0`, `@hookform/resolvers` `^7.0.22`, `@testnest/shared` `*`, `tailwindcss` `^3.4.17`, `tailwindcss-animate` `^1.0.7`, `class-variance-authority` `^0.7.1`, `clsx` `^2.1.1`, `tailwind-merge` `^3.0.1`, `lucide-react` `^0.474.0`
- **DevDependencies:** `@vitejs/plugin-react` `^4.3.4`, `vitest` `^3.0.5`, `@testing-library/react` `^16.2.0`, `@testing-library/jest-dom` `^6.6.3`, `jsdom` `^26.0.0`, `autoprefixer` `^10.4.20`, `postcss` `^8.5.1`, `@types/react`, `@types/react-dom`

---

## 3. Shared Contract Layer (`packages/shared/src/`)

Re-exported cleanly from `packages/shared/src/index.ts` so backend controllers and React forms share identical types and constraints:

- **`enums.ts`:** All Zod enums & display label maps (`USER_ROLES`, `AUTH_PROVIDERS`, `AGE_GROUPS`, `PROFESSIONS`, `LIFE_STAGES`, `SECTORS`, `PROBLEM_AREAS`, `IDEA_STAGES`, `IDEA_TRACKS`, `PROTOTYPE_TYPES`, `IDEA_VISIBILITIES`, `IDEA_STATUSES`, `PAY_MODES`, `REACTION_VALUES`, `DISAPPOINTMENT_LEVELS`, `PAY_BANDS`, `REPUTATION_TIERS`, `CREDIT_REASONS`, etc.).
- **`credits.ts`:**
  - `CREDITS`: `SIGNUP_BONUS = 6`, `POST_THEORY_COST = 6`, `POST_PROTOTYPE_COST = 15`, `REVIEW_REWARD = 2`, `CHECKIN_REWARD = 2`, `HELPFUL_REWARD = 1`, `MIN_REVIEWS_FOR_NO_REFUND = 5`.
  - `CREDIT_PACKS`: INR packs (`pack_20`: ₹199, `pack_50`: ₹449, `pack_120`: ₹999).
- **`schemas/`:**
  - `auth.ts` (`signupSchema`, `loginSchema`, `verifyEmailSchema`, `forgotPasswordSchema`, `resetPasswordSchema`)
  - `users.ts` (`onboardingSchema`, `updateProfileSchema`, `publicProfileSchema`)
  - `ideas.ts` (`ideaUpsertSchema`, `exploreIdeasQuerySchema`, upload limits `MAX_IMAGE_BYTES`, `MAX_VIDEO_BYTES`)
  - `feedback.ts` (`MIN_REVIEW_DURATION_SECONDS = 45`, `MIN_PROBLEM_SOLVED_LENGTH = 40`, `MIN_WORRY_LENGTH = 30`, `COMMENT_EDIT_WINDOW_MINUTES = 15`, `MAX_REVIEWS_PER_DAY = 30`, `MAX_COMMENTS_PER_HOUR = 20`, `reactionInputSchema`, `createReviewSchema`, `createCommentSchema`, `createContentReportSchema`)
  - `checkins.ts` (`submitCheckInSchema`)
  - `reports.ts` (`HumanReportData`, `AiFeedbackSummaryContent`, `AiResearchReportContent`)
  - `launchPack.ts` (`markNotificationsReadSchema`, `adminResolveReportSchema`)
  - `common.ts` (`healthResponseSchema`, `ApiErrorResponse`)

---

## 4. Core Backend Libraries, Classes, Middleware & Jobs (`apps/api/src/`)

### Entry Points & Environment

- **`config/env.ts`:** Validates environment variables via `zod` (`envSchema`) and exports `env` (including `TRUST_PROXY_HOPS`, `AI_MODEL`, optional `SENTRY_DSN`) + `getActiveDatabaseUrl()` (picks `DATABASE_URL_TEST` when `NODE_ENV=test`).
- **`app.ts`:** `createApp()` initializes optional Sentry (`initApiSentry()`), configures `app.set('trust proxy', env.TRUST_PROXY_HOPS)`, registers `helmet()`, `cors({ origin: allowedOrigins, credentials: true })`, `express.json({ limit: '1mb' })`, `cookieParser()`, `pinoHttp({ logger })`, health checks (`/health`, `/api/v1/health`), OpenAPI 3.0.3 spec & interactive Swagger UI (`/api/v1/openapi.json`, `/docs` with `supportedSubmitMethods: ['get']` in production), `NODE_ENV=test`-only email test outbox (`/api/v1/auth/test-outbox`), 22 router mounts under `/api/v1/*`, `notFoundHandler`, and `errorHandler`.
- **`lib/openapi.ts`:** Builds the OpenAPI 3.0.3 document from `@testnest/shared` Zod schemas via `@asteasolutions/zod-to-openapi`.
- **`server.ts`:** Starts Express server on `env.PORT`, starts `pg-boss` via `startJobQueue()`, and handles graceful `SIGINT` / `SIGTERM` shutdown (`stopJobQueue()` -> `server.close()` -> `prisma.$disconnect()`).

### Core Libraries (`apps/api/src/lib/`)

- **`prisma.ts`:** Singleton `PrismaClient` bound to `getActiveDatabaseUrl()`, cached on `globalThis` outside production.
- **`jwt.ts`:** `signAccessToken(userId, role)` (`15m` HS256 JWT), `verifyAccessToken(token)`, `generateOpaqueToken()` (32 random bytes hex), `hashToken(rawToken)` (SHA-256 digest for stored refresh/email tokens).
- **`sentry.ts`:** Optional `@sentry/node` wrapper (`initApiSentry`, `captureApiException`) active only when `SENTRY_DSN` is set, scrubbing `authorization`, `cookie`, `password`, `token`, and `secret` fields in `beforeSend`.
- **`cloudinary.ts`:** `isCloudinaryConfigured()`, `createCloudinarySignature(params, apiSecret)` (sorted SHA-1 parameter digest), `signCloudinaryUpload(userId, resourceType)` (issues direct-upload signatures scoped to `testnest/ideas/<userId>`).
- **`mailer.ts`:** Uses `Resend` SDK (`env.RESEND_API_KEY`) to deliver verification, password-reset, and reminder emails styled with Lotus-Pond HTML templates; falls back to an inspectable in-memory `testOutbox` in dev/test when unconfigured.
- **`logger.ts`:** `pino` structured JSON logger.

### Middleware (`apps/api/src/middleware/`)

- **`errorHandler.ts`:** Exports `class AppError extends Error` (`statusCode`, `code`, `details`), `notFoundHandler`, and `errorHandler` (handles `AppError`, `ZodError` -> `400 VALIDATION_ERROR`, and fallback `500`).
- **`auth.ts`:** Extracts JWT from `tn_access` cookie or `Bearer` header (`requireAuth`, `optionalAuth`, `requireVerifiedEmail`, `requireAdmin`), attaches `demoSessionId` from `tn_demo_sid` for demo accounts, and maps DB user via `toAuthUser()`. Rejects soft-deleted or banned accounts.
- **`demo.ts` (`middleware/demo.ts` & `lib/demo.ts`):** `blockDemoUsers` rejects restricted demo actions with `403 DEMO_RESTRICTED`; `demoWriteRateLimiter` caps allowed demo writes at `10` writes/hour per IP; `getDemoVisibilityWhere()`, `getDemoIdeaVisibilityWhere()`, and `canViewerAccessIdea()` isolate demo-session content per visitor while restricting demo accounts strictly to `@demo.testnest.local` demo data (real users' ideas and profiles remain hidden).
- **`rateLimit.ts`:** `createAuthRateLimiter(10)` (`authRateLimiter`: 10/min) and `writeRateLimiter` (60/min), bypassed in `NODE_ENV=test` unless `ENABLE_RATE_LIMIT_TEST=true`.
- **`validate.ts`:** `validateBody(schema)` validates request bodies via Zod.

### Job Queues (`apps/api/src/jobs/`)

- **`boss.ts` (`PgBoss` using schema `'pgboss'` and `DIRECT_URL ?? getActiveDatabaseUrl()`):**
  - `CHECKIN_REMINDERS_QUEUE` (`'checkin-reminders'`): scheduled `'0 * * * *'` (`Asia/Kolkata`) executing `runCheckinRemindersJob()`.
  - `AI_RESEARCH_QUEUE` (`'ai-research-report'`): polled every 2 seconds executing `processAiResearchReportJob(reportId)`.
  - `DEMO_RESET_QUEUE` (`'demo-reset'`): scheduled `'0 3 * * *'` (`Asia/Kolkata`) when `DEMO_MODE=true`, calling `resetDemoData(prisma)` to wipe `isDemoContent: true` writes and restore seeded demo state (`npm run seed:demo` -> `apps/api/src/lib/demoSeed.ts`).

### Key Domain Classes & Pure Algorithms

- **`modules/matching/scoreMatch.ts` (`scoreMatch()`, `MATCH_THRESHOLD = 60`):**
  Computes a 0–100 score across 6 weighted dimensions (empty target arrays = "Anyone", awarding full weight):
  1. Target Problems overlap: `25`
  2. Tester Interests contain Idea Category: `20`
  3. Life Stage match: `20`
  4. Profession match: `15`
  5. Age Group match: `15`
  6. City exact match (case-insensitive): `5`
- **`modules/feedback/quality.ts` (`validateReviewQuality()`):**
  Enforces `durationSeconds >= 45`, checks `hasExcessiveRepeatedChars()` (`6+` repeated consecutive characters or `>= 20` compact chars with `< 5` distinct characters), and returns SHA-256 `computeReviewContentHash(problemSolved, worry)` to block duplicate copy-paste spam.
- **`modules/reports/buildHumanReport.ts` (`buildHumanReport()`):**
  Pure aggregation engine computing the `40%` Sean Ellis PMF benchmark (`VERY_DISAPPOINTED` %), Use/Maybe/Pass split, INR pay-band mode/distribution, dimension segment rollups (`SEGMENT_MIN_REVIEWS = 3`), helpful/recent top quotes, and Prototype Day 7 / Day 14 / Final retention funnel.
- **`modules/ai/aiService.ts` (`class ProviderAiService implements AiService`):**
  Unified adapter calling Gemini, OpenAI, or Anthropic via `fetch()` using env-configured `AI_MODEL` and `AbortSignal.timeout`, validating strict JSON output with Zod (`summaryOutputSchema`, `researchOutputSchema`), and filtering grounded research citations through `sanitizeGroundedResearch()` against an explicit allowlist of Tavily URLs.
- **`modules/ai/searchService.ts` (`class TavilySearchService implements SearchService`):**
  Calls `https://api.tavily.com/search` (`search_depth: 'basic'`) to fetch real web sources prior to LLM synthesis.

---

## 5. Complete REST API Endpoint Reference (`/api/v1`)

| Prefix             | Endpoint                                                                            | Auth / Guard Middleware                                                         | Responsibility                                                                       |
| :----------------- | :---------------------------------------------------------------------------------- | :------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------- |
| `/` & `/api/v1`    | `GET /health`, `GET /api/v1/health`                                                 | Public                                                                          | DB connectivity probe (`SELECT 1`)                                                   |
| `/auth`            | `GET /providers`                                                                    | Public                                                                          | Enabled OAuth flags (`google`, `github`, `linkedin`, `demoMode`)                     |
| `/auth`            | `GET /me`                                                                           | `requireAuth`                                                                   | Current authenticated user session                                                   |
| `/auth`            | `POST /signup`, `/login`, `/demo-login`, `/logout`, `/refresh`                      | `authRateLimiter` (+ `validateBody`)                                            | Signup (+6 credits), login, 1-click demo login (when enabled), refresh rotation      |
| `/auth`            | `POST /verify-email`, `/forgot-password`, `/reset-password`, `/resend-verification` | `authRateLimiter` (+ `requireAuth` on resend)                                   | Email verification & password reset token workflows                                  |
| `/auth`            | `GET /:provider`, `GET /:provider/callback`                                         | Public + CSRF `tn_oauth_state` cookie                                           | Google, GitHub, LinkedIn OAuth 2.0 (awards `linkedinVerified` badge)                 |
| `/users`           | `GET /check-username`                                                               | `optionalAuth`                                                                  | Username availability & reserved-word check                                          |
| `/users`           | `GET /:username`                                                                    | `requireAuth`                                                                   | Public profile card + public ideas (email excluded)                                  |
| `/me`              | `PUT /onboarding`, `GET /profile`, `PUT /profile`                                   | `requireAuth` (+ `writeRateLimiter`)                                            | 3-step onboarding & persona updates (triggers match recalculation)                   |
| `/me`              | `GET /export`, `DELETE /`                                                           | `requireAuth`                                                                   | DPDP JSON data export & full account deletion                                        |
| `/me`              | `GET /dashboard`, `GET /tests`                                                      | `requireAuth`                                                                   | Founder analytics dashboard & tester joined prototype queue                          |
| `/uploads`         | `GET /status`, `POST /sign`                                                         | `requireAuth` (+ `requireVerifiedEmail` on `/sign`)                             | Cloudinary status & SHA-1 signed direct upload params                                |
| `/ideas`           | `GET /`, `GET /mine`, `GET /:id`                                                    | `requireAuth`                                                                   | Cursor-paginated Explore, Founder's ideas, Idea detail (w/ Private NDA check)        |
| `/ideas`           | `POST /`, `PUT /:id`, `POST /:id/publish`, `POST /:id/close`, `DELETE /:id`         | `requireAuth` + `writeRateLimiter` (+ `requireVerifiedEmail` on create/publish) | Full idea lifecycle + transactional delete (owner/admin only)                        |
| `/ideas`           | `POST /:id/accept-terms`, `GET /:id/viewers`                                        | `requireAuth`                                                                   | Private confidentiality acceptance & founder viewer log                              |
| `/ideas/:id`       | `GET /feedback`, `POST /reactions`, `POST /prototype-click`, `POST /reviews`        | `requireAuth` (+ `requireVerifiedEmail` on writes)                              | Quick reactions (`USE`/`MAYBE`/`PASS`), prototype visit log, anti-spam review submit |
| `/reviews`         | `PATCH /:id/helpful`                                                                | `requireAuth`, `writeRateLimiter`                                               | Founder marks review helpful / not helpful                                           |
| `/ideas/:id`       | `GET /comments`, `POST /comments`                                                   | `requireAuth` (+ `requireVerifiedEmail` on POST)                                | Threaded discussion comments + `@mention` notifications                              |
| `/comments`        | `PATCH /:id`, `DELETE /:id`, `POST /:id/vote`, `DELETE /:id/vote`                   | `requireAuth`, `writeRateLimiter`                                               | 15m comment edit window, delete, and upvotes                                         |
| `/ideas/:id`       | `POST /join`                                                                        | `requireAuth`, `requireVerifiedEmail`                                           | Join Prototype track for Day 7 / Day 14 / Final schedule                             |
| `/checkins`        | `POST /:id`                                                                         | `requireAuth`, `requireVerifiedEmail`                                           | Submit scheduled Day 7 / Day 14 / Final retention check-in                           |
| `/ideas/:id`       | `GET /report`, `POST /share-link`                                                   | `requireAuth`                                                                   | Human PMF report + create anonymous revocable share link                             |
| `/share-links`     | `DELETE /:id`                                                                       | `requireAuth`, `writeRateLimiter`                                               | Revoke public share link                                                             |
| `/r`               | `GET /:token`                                                                       | Public (token-gated)                                                            | Anonymous founder-shared Human Report view                                           |
| `/ideas/:id`       | `POST /ai-summary`, `GET /ai-report`, `POST /ai-report`                             | `requireAuth` (+ `writeRateLimiter` on POST)                                    | Review-only AI summary & async Tavily+LLM research brief (3/day cap)                 |
| `/content-reports` | `POST /`                                                                            | `requireAuth`, `writeRateLimiter`                                               | User abuse reporting on ideas, reviews, comments, or users                           |
| `/notifications`   | `GET /`, `POST /read`                                                               | `requireAuth`                                                                   | Notification inbox (`unreadCount`) & mark-read batching                              |
| `/admin`           | `GET /stats`, `GET /reports`, `PATCH /reports/:id`, `POST /demo-reset`              | `requireAuth`, `blockDemoUsers`, `requireAdmin`                                 | Platform counts, moderation resolution queue, and on-demand demo reset               |
| `/feed`            | `GET /matched`                                                                      | `requireAuth`                                                                   | Matched ideas (`score >= 60`) + fallback explore list                                |
| `/search`          | `GET /`                                                                             | `requireAuth`                                                                   | PostgreSQL `tsvector` prefix search across live ideas & profiles                     |

---

## 6. Database Architecture (`apps/api/prisma/schema.prisma`)

PostgreSQL 16 (Neon Serverless Postgres in cloud environments) managed via Prisma (`6.19.2`) with **36 models** and **31 enums**:

- **Identity & Sessions (4):** `User`, `Account`, `RefreshToken`, `EmailToken`
- **Matching & Profiles (2):** `Profile`, `IdeaMatch`
- **Ideas & Structure (6):** `Idea` (with DB-generated `searchVector` `tsvector`), `IdeaTarget`, `IdeaVersion`, `IdeaMedia`, `CustomQuestion`, `IterationUpdate`
- **Validation & Prototype Tracking (7):** `IdeaView`, `ConfidentialityAcceptance`, `Reaction`, `Review`, `CustomAnswer`, `TestParticipation`, `CheckIn`
- **Community, Reports & Notifications (6):** `Comment`, `CommentVote`, `ContentReport`, `Notification`, `ShareLink`, `Follow`
- **AI & Grounded Briefs (2):** `AiSummary`, `AiReport`
- **Gamification & Phase-2 Runway (9):** `Badge`, `UserBadge`, `Perk`, `UserPerk`, `IdeaOfTheDay`, `CreditLedger`, `Payment`, `InvestorApplication`, `IntroRequest`

> **Live MVP vs. Schema-Reserved Distinction:** Core identity, onboarding, matching, ideas, uploads, reactions, structured reviews, comments, Day 7/14/Final check-ins, human PMF reports, share links, notifications, moderation, full-text search, and grounded AI reports are **live end-to-end**. `Payment` (Razorpay env keys in `env.ts`), `Perk`, `UserPerk`, `Follow`, `InvestorApplication`, `IntroRequest`, `IdeaOfTheDay`, and `IterationUpdate` are modeled in `schema.prisma` ahead of Phase-2 feature rollout.

---

## 7. Frontend Architecture (`apps/web/src/`)

### Route Guards & Auth Redirect Flow (`app/RouteGuards.tsx`, `app/redirect.ts`)

- **Public Routes:** `/` (`HomePage`), `/login` (`LoginPage`), `/signup` (`SignupPage`), `/verify-email` (`VerifyEmailPage`), `/reset-password` (`ResetPasswordPage`), `/terms` (`TermsPage`), `/privacy` (`PrivacyPage`), `/r/:token` (`SharedReportPage`).
- **Protected Routes (`RequireOnboardedIfSignedIn requireLogin`):** `/explore`, `/search`, `/feed`, `/tests`, `/ideas/new`, `/ideas/:id`, `/ideas/:id/edit`, `/ideas/:id/review`, `/ideas/:id/checkin/:n`, `/ideas/:id/report`, `/dashboard`, `/notifications`, `/admin`, `/settings`, `/u/:username`.
- **Onboarding Route (`OnboardingGuard`):** `/onboarding` blocks unauthenticated guests and redirects completed users to `/`.
- **Destination Preservation:** Unauthenticated access to any protected route stores `pathname + search` in router state, validated via `getSafeRedirectFromState()` across login, signup, and onboarding so users return cleanly to their intended page.

### API Client, State & Brand System

- **API Client (`lib/api.ts`):** `class ApiClientError` + `apiFetch()` using `credentials: 'include'` and a single-flight mutex `tryRefreshSession()` that transparently invokes `POST /api/v1/auth/refresh` on `401` responses before retrying once.
- **Feature Slices (`src/features/`):** `auth` (`useAuth`, `OAuthButtons`, `DemoButtons`), `users` (`ModeProvider`, `useMode`, `ProfileMatchingFields`), `ideas` (`IdeaCard`, `DeleteIdeaButton`), `feedback` (`ReviewsSection`, `CommentsSection`), `checkins`, `reports` (`HumanReportView`, `AiResearchPanel`), `launch`. Also includes global `SiteHeader` demo banner (`user.isDemo`) and friendly restriction notices in `SettingsPage`.
- **Mode Isolation (`ModeProvider`):** Signed-in `BOTH` users toggle between `FOUNDER` (Dashboard, Post Idea) and `TESTER` (Feed, Tests) modes across `SiteHeader`, `MobileNav`, `HomePage`, and `DashboardPage`.
- **Design Tokens (`docs/brand/TESTNEST_BRAND.md`):** Tailwind mapped to CSS variables (`--tn-petal: #FFEDF1`, `--tn-leaf: #125C3A`, `--tn-lotus: #FFB9CF`, `--tn-lime: #7DC03A`, `--tn-raspberry: #E0316A`, `--tn-ink: #0A3322`, `--tn-error: #A31515`), `Rubik` typography, `24px` card radius, `14px` control radius, and shared `BrandStatusState` / `BrandErrorAlert` components.

---

## 8. Environment Variable Matrix

| Layer | Variable(s)                                                                               | Required?                   | Purpose / Fallback Behavior                                                          |
| :---- | :---------------------------------------------------------------------------------------- | :-------------------------- | :----------------------------------------------------------------------------------- |
| API   | `DATABASE_URL`, `DIRECT_URL`                                                              | Required                    | Pooled Neon runtime DB + direct Postgres connection for Prisma migrate & `pg-boss`   |
| API   | `DATABASE_URL_TEST`                                                                       | Test only                   | Overrides `DATABASE_URL` when `NODE_ENV=test`                                        |
| API   | `PORT`, `TRUST_PROXY_HOPS`, `DEMO_MODE`, `WEB_URL`, `API_URL`, `NODE_ENV`                 | Defaults exist              | Server port (`4000`), proxy hops (`0`/`2`), `DEMO_MODE` (`false`), CORS (`WEB_URL`)  |
| API   | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`                                                 | **Required in prod**        | Signs 15m JWTs and 30d `sameSite: 'lax'` refresh tokens (throws if missing)          |
| API   | `RESEND_API_KEY`, `EMAIL_FROM`                                                            | Optional (Recommended prod) | Transactional emails via Resend; falls back to in-memory `testOutbox` if omitted     |
| API   | `GOOGLE_*`, `GITHUB_*`, `LINKEDIN_*` (`CLIENT_ID`/`SECRET`)                               | Optional                    | Enables OAuth buttons; unconfigured providers report `503` cleanly                   |
| API   | `CLOUDINARY_CLOUD_NAME`, `API_KEY`, `API_SECRET`                                          | Optional                    | Enables direct image/video uploads; `GET /uploads/status` reports `false` if omitted |
| API   | `AI_PROVIDER` (`gemini`/`openai`/`anthropic`), `AI_API_KEY`, `AI_MODEL`, `TAVILY_API_KEY` | Optional                    | Enables AI feedback summaries & grounded research briefs (`AI_MODEL` required)       |
| API   | `SENTRY_DSN`                                                                              | Optional                    | Enables backend Sentry error tracking (scrubbing PII/tokens/cookies)                 |
| API   | `RAZORPAY_KEY_ID`, `KEY_SECRET`, `WEBHOOK_SECRET`                                         | Optional (Phase 2)          | Env-validated for upcoming paid credit pack checkout                                 |
| Web   | `VITE_API_URL`, `VITE_SENTRY_DSN`                                                         | Optional / Option A empty   | Leave `VITE_API_URL` empty with `apps/web/vercel.json` rewrite; optional web Sentry  |

---

## 9. Automated Testing, CI/CD & Production Readiness

### CI Pipeline (`.github/workflows/ci.yml`)

Triggered on `push` and `pull_request` to `main`: starts `postgres:16`, runs `npm ci`, `npm run db:generate`, `npm run db:migrate:deploy`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`, installs Playwright Chromium, and executes `npm run test:e2e`.

### Test Coverage Inventory (27 Vitest Files · 64 Unit/Integration Tests + 2 Playwright E2E Specs)

- **`@testnest/shared` (`1` file, `3` tests · `85.75%` stmts/lines):** `enums.test.ts`
- **`@testnest/api` (`15` files, `42` tests · `71.15%` stmts/lines):** `app.test.ts`, `db.test.ts`, `auth.test.ts`, `securityDemo.test.ts`, `users.test.ts`, `ideas.test.ts`, `matching.test.ts`, `scoreMatch.test.ts`, `feedback.test.ts`, `quality.test.ts`, `reports.test.ts`, `buildHumanReport.test.ts`, `checkins.test.ts`, `ai.test.ts`, `launchPack.test.ts`
- **`@testnest/web` (`11` files, `19` tests · `44.23%` stmts/lines):** `api.test.ts`, `HomePage.test.tsx`, `AuthPages.test.tsx`, `DemoUx.test.tsx`, `OnboardingPages.test.tsx`, `IdeasPages.test.tsx`, `FeedPage.test.tsx`, `ReviewPage.test.tsx`, `TestsPage.test.tsx`, `IdeaReportPage.test.tsx`, `LaunchPackPages.test.tsx`
- **Playwright E2E (`1` spec, `2` tests):** `e2e/golden-path.spec.ts` (`/docs` Swagger UI + Founder signup/publish -> Tester feed/review -> Founder PMF report)

### Hosting Topology & Pre-Scale Hardening Notes

- **Recommended Hosting (Option A First-Party Rewrite):**
  - `apps/web` -> Static CDN on **Vercel** with `apps/web/vercel.json` proxying `/api/:path*` and `/docs` to the Render API so auth cookies stay first-party (`sameSite: 'lax'`) across all browsers including Safari/iOS.
  - `apps/api` -> Always-on Node 22 container (**Render**, **Railway**, or **Fly.io** — _not_ serverless functions, because `server.ts` runs `app.listen()` + `pg-boss` worker polling) with `TRUST_PROXY_HOPS` configured.
  - Database -> **Neon Serverless PostgreSQL**
- **Known Gaps Before High-Concurrency Scale (detailed in [SCALING.md](./SCALING.md)):**
  1. **Multi-replica scaling:** Replace in-memory `express-rate-limit` store with Redis/Upstash and extract `pg-boss` workers into a standalone worker service when scaling beyond 1 API instance.
  2. **Production ops:** Set `RESEND_API_KEY` and configure `SENTRY_DSN` / `VITE_SENTRY_DSN` before public launch in L5.
