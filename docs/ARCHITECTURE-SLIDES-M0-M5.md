# TestNest — Complete Architecture & Codebase Slide Deck (M0–M5)

> **Presentation guide:** Read this file like a **14-slide deck**. Each slide explains one layer or milestone visually with a **diagram**, the exact **files, classes, schemas, and functions** in the repository, and **"Why X is used in Y"** explanations so you understand both the **code** and the **engineering reason** behind every piece.

---

## Slide 1 — Big Picture: The 4 Running Pieces of TestNest

```mermaid
flowchart LR
  User["Browser (React + Vite)\nhttp://localhost:5173"] -->|HTTPS / JSON + httpOnly Cookies| API["Express API (Node + TypeScript)\nhttp://localhost:4000"]
  User -->|Direct image/video upload\nafter SHA-1 signature| Cloud["Cloudinary Media CDN"]
  API -->|Prisma ORM\nTCP / TLS| DB["Neon PostgreSQL\n(dev & test branches)"]
  API -->|Verification & reset emails| Mail["Resend Email API\n(or testOutbox in tests)"]
  API -->|OAuth 2.0 Login| OAuth["Google / GitHub / LinkedIn"]
```

### Why this architecture is used

| What (`X`)                      | Where (`Y`)                   | Why it is used                                                                                                                                                       |
| ------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Separate Web & API apps**     | `apps/web` vs `apps/api`      | Browser code is public to anyone (`View Source`). Secrets (`DATABASE_URL`, `JWT_ACCESS_SECRET`, `CLOUDINARY_API_SECRET`) can **only** live safely on the API server. |
| **Neon Postgres branches**      | `dev` vs `test` in `.env`     | Automated tests (`npm test`) wipe and create rows freely on the `test` branch without ever touching your real data on `dev`.                                         |
| **Direct-to-Cloudinary upload** | `IdeaEditorPage` → Cloudinary | Prevents large 50 MB videos from clogging our Node server's RAM or timing out API requests.                                                                          |

---

## Slide 2 — Monorepo & Strict Tooling (`M0`)

```mermaid
flowchart TD
  Shared["packages/shared\n(@testnest/shared)\nEnums, Credit Rules, Zod Schemas"]
  API["apps/api\n(@testnest/api)\nExpress + Prisma + Services"]
  Web["apps/web\n(@testnest/web)\nReact + Vite + Tailwind"]

  Shared -->|imports schemas & types| API
  Shared -->|imports schemas, labels & types| Web
```

### Every M0 Foundation File & Why It Exists

| File / Tool                           | Why it is used in `TestNest`                                                                                          |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `package.json` (workspaces)           | One `npm install`, one `npm test`, and one `npm run build` controls all 3 packages together.                          |
| `tsconfig.base.json` (`strict: true`) | Forces TypeScript to catch `null`/`undefined` bugs and type mismatches before code runs.                              |
| `eslint.config.mjs` & `.prettierrc`   | Keeps code clean and formatted identically across every file; stops style debates.                                    |
| `.husky/` + `lint-staged`             | Automatically formats and lints changed files every time `git commit` runs so broken formatting never reaches GitHub. |
| `.github/workflows/ci.yml`            | Runs build, lint, typecheck, and tests in GitHub Actions automatically on push/PR.                                    |

---

## Slide 3 — Backend Config & Database Layer (`M0` & `M1`)

```mermaid
erDiagram
  User ||--o| Profile : "1:1 demographics"
  User ||--o{ Account : "OAuth links"
  User ||--o{ RefreshToken : "rotating sessions"
  User ||--o{ EmailToken : "verify / reset"
  User ||--o{ Idea : "founder creates"

  Idea ||--o| IdeaTarget : "1:1 target audience"
  Idea ||--o{ IdeaVersion : "round snapshots"
  Idea ||--o{ IdeaMedia : "images & video"
  Idea ||--o{ CustomQuestion : "founder prompts"
  Idea ||--o{ IdeaMatch : "precomputed >= 60"
  Idea ||--o{ IdeaView : "deduped view log"
  Idea ||--o{ ConfidentialityAcceptance : "private unlock log"
  User ||--o{ IdeaMatch : "tester matched"
```

### Core Infrastructure Modules & Why Each Exists

| Module / Export                 | Location                      | Why `X` is used in `Y`                                                                                                                                                 |
| ------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `env`, `getActiveDatabaseUrl()` | `apps/api/src/config/env.ts`  | Validates `.env` variables at startup with Zod. Switches cleanly between `DATABASE_URL` (`dev`) and `DATABASE_URL_TEST` (`NODE_ENV === 'test'`).                       |
| `prisma`                        | `apps/api/src/lib/prisma.ts`  | Exports a single reused `PrismaClient` instance so hot-reloading in dev does not exhaust Postgres connection limits.                                                   |
| `logger`                        | `apps/api/src/lib/logger.ts`  | Uses **Pino** structured JSON logging (faster than `console.log`, and redacts sensitive auth fields in HTTP logs).                                                     |
| `seed.ts`                       | `apps/api/prisma/seed.ts`     | Populates `4` `Badge` rows, `demo_founder`, `demo_tester`, `seed_idea_1` (_KhataSplit_), and computes `IdeaMatch` rows so local dev always has realistic starter data. |
| `tsvector` + GIN indexes        | `apps/api/prisma/migrations/` | Postgres generated columns (`search_vector`) + GIN indexes make full-text search on `Idea` and `User` millisecond-fast without paying for Algolia/Elasticsearch.       |

---

## Slide 4 — Shared Contract: `packages/shared`

> **Rule of thumb:** _Never define the same dropdown options or validation rule twice._ Both React and Express import from `@testnest/shared`.

| File                | Key Exports                                                                                                                                                                                                                                   | Why it lives in `packages/shared`                                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enums.ts`          | `USER_ROLES`, `AGE_GROUPS`, `PROFESSIONS`, `LIFE_STAGES`, `SECTORS`, `PROBLEM_AREAS`, `IDEA_STAGES`, `IDEA_TRACKS`, `PROTOTYPE_TYPES`, `IDEA_VISIBILITIES`, `IDEA_STATUSES`, `INDIAN_CITIES`, + `*_LABELS` & Zod schemas                      | Guarantees UI dropdowns, React state, Express validation, and `scoreMatch` all spell enum keys identically (e.g., `WORKING_PROFESSIONAL`, `FINTECH`). |
| `schemas/common.ts` | `apiErrorSchema`, `healthResponseSchema`                                                                                                                                                                                                      | Standardizes the `{ error: { code, message, details } }` JSON envelope returned by the API and parsed by `apiFetch`.                                  |
| `schemas/auth.ts`   | `signupSchema`, `loginSchema`, `verifyEmailSchema`, `forgotPasswordSchema`, `resetPasswordSchema`, `authUserSchema`, `authProvidersSchema`                                                                                                    | Enforces matching password rules, email trimming/lowercasing, and terms acceptance on both client and server.                                         |
| `schemas/users.ts`  | `usernameSchema`, `notificationPrefsSchema`, `profileFieldsSchema`, `onboardingSchema`, `updateProfileSchema`, `publicProfileSchema`                                                                                                          | Enforces `3–30` char `^[a-z0-9_]+$` usernames and `min(1)` interests/problems across onboarding and `/settings`.                                      |
| `schemas/ideas.ts`  | `ideaUpsertSchema`, `ideaTargetSchema`, `customQuestionInputSchema`, `ideaMediaInputSchema`, `signUploadSchema`, `exploreIdeasQuerySchema`, `searchQuerySchema`, `ideaSummarySchema`, `MAX_IMAGE_BYTES` (`5 MB`), `MAX_VIDEO_BYTES` (`50 MB`) | Keeps upload limits, idea word/char bounds, and filter query params synchronized across editor, Explore, Search, and API.                             |
| `credits.ts`        | `CREDITS`, `CREDIT_PACKS`                                                                                                                                                                                                                     | Centralizes give-to-get credit constants ready for later milestones.                                                                                  |

---

## Slide 5 — Inside the Backend (`apps/api` Request Pipeline)

Every HTTP call enters `apps/api/src/server.ts`, which runs `createApp()` from `apps/api/src/app.ts` and passes the request left-to-right through Express layers:

```mermaid
flowchart LR
  Req["Incoming HTTP Request"] --> Sec["helmet() + cors()"]
  Sec --> Parse["express.json() + cookieParser() + pinoHttp()"]
  Parse --> Route["Router (/api/v1/*)\ne.g. ideasRouter"]
  Route --> MW["Middleware\nrequireAuth / validateBody / writeRateLimiter"]
  MW --> Ctrl["Controller\ne.g. publishIdeaController"]
  Ctrl --> Svc["Service\ne.g. publishIdea()"]
  Svc --> DB["Prisma -> Neon Postgres"]
  Ctrl -.->|"on thrown error\nnext(err)"| Err["errorHandler\n(formats AppError)"]
```

### Classes & Layers Explained

| Symbol / File                             | What it is                                                          | Why it is used                                                                                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createApp()` (`app.ts`)                  | Express app factory                                                 | Separated from `server.ts` (`app.listen`) so Vitest + Supertest can test all API routes in memory without binding real OS ports in every test.          |
| `helmet()`                                | Security headers middleware                                         | Sets safe HTTP headers (XSS protection, frame options) automatically.                                                                                   |
| `cors({ credentials: true })`             | Cross-Origin middleware                                             | Allows `localhost:5173` (web) to send cookies (`tn_access`, `tn_refresh`) to `localhost:4000` (API), while blocking unknown origins.                    |
| `cookieParser()`                          | Cookie parsing middleware                                           | Reads `httpOnly` JWT cookies into `req.cookies` so routes can authenticate users securely.                                                              |
| `AppError` (`middleware/errorHandler.ts`) | **Custom Error class** (`statusCode`, `code`, `message`, `details`) | Lets any service throw `new AppError(403, 'PRIVATE_IDEA', ...)` cleanly instead of manually formatting HTTP JSON responses deep inside business logic.  |
| `errorHandler` & `notFoundHandler`        | Express error middleware (4 arguments `(err, req, res, next)`)      | Catches all errors passed via `next(err)`, converts `AppError` to clean JSON, logs `500` server errors with Pino, and hides stack traces in production. |

---

## Slide 6 — Inside the Frontend (`apps/web` Component & Data Pipeline)

```mermaid
flowchart TD
  Main["main.tsx"] --> Providers["AppProviders (providers.tsx)\nQueryClientProvider + BrowserRouter + ModeProvider"]
  Providers --> Routes["AppRoutes (App.tsx)"]
  Routes --> Guards["RouteGuards.tsx\nRequireOnboardedIfSignedIn / OnboardingGuard"]
  Guards --> Pages["Page Components\nHomePage, FeedPage, ExplorePage, IdeaDetailPage, IdeaEditorPage..."]
  Pages --> Hooks["Hooks & Feature APIs\nuseAuth, useAppMode, features/*/api.ts"]
  Hooks --> Fetch["apiFetch<T>() + ApiClientError (lib/api.ts)"]
  Fetch -->|credentials: include| Express["Express API (/api/v1/*)"]
```

### Key Frontend Building Blocks & Why Each Is Used

| Export / File                                                  | Type                                                 | Why `X` is used in `Y`                                                                                                                                              |
| -------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ApiClientError` (`lib/api.ts`)                                | **Custom Error class** (`status`, `code`, `details`) | Mirrors backend `AppError` in the browser so UI pages can check `err.code === 'PRIVATE_IDEA'` or `'USERNAME_TAKEN'` and show exact messages.                        |
| `apiFetch<T>()` (`lib/api.ts`)                                 | Typed `fetch` wrapper                                | Automatically sends cookies (`credentials: 'include'`), parses JSON, **attempts silent token refresh** if needed, and throws `ApiClientError` on non-2xx responses. |
| `AppProviders` (`app/providers.tsx`)                           | Context wrapper                                      | Wraps the whole app in TanStack **React Query** (caching, loading states, automatic refetches), **Router**, and **ModeProvider**.                                   |
| `Button`, `Card`, `Badge`, `Input`, `Label` (`components/ui/`) | Reusable Tailwind UI primitives                      | Gives consistent accessible styling (`focus-visible`, variants like `success`, `warning`, `outline`) without repeating Tailwind classes on every page.              |
| `SiteHeader` & `MobileNav` (`components/layout/`)              | Persistent navigation                                | Desktop top bar (with debounced search dropdown, Explore, Feed, Post idea, Founder/Tester toggle) + mobile bottom navigation bar.                                   |

---

## Slide 7 — Authentication, OAuth & Rotating Sessions (`M2`)

```mermaid
sequenceDiagram
  actor U as User (LoginPage / SignupPage)
  participant API as authRouter -> controller -> service
  participant DB as Neon (User, Account, RefreshToken)

  U->>API: POST /api/v1/auth/login (or signup)
  API->>DB: Verify bcryptjs password hash
  API->>DB: Store hashed opaque refreshToken (RefreshToken)
  API-->>U: Set-Cookie: tn_access (JWT 15m, httpOnly) + tn_refresh (httpOnly)

  Note over U,API: When tn_access expires:
  U->>API: POST /api/v1/auth/refresh
  API->>DB: Revoke old RefreshToken + issue new pair (rotation!)
  API-->>U: Fresh tn_access + tn_refresh cookies
```

### Auth Files & Why Each Exists

| Symbol / File                                                                             | What it does                                                                 | Why it is used                                                                                                                                                    |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bcryptjs` (`modules/auth/service.ts`)                                                    | Adaptive slow password hashing (`BCRYPT_COST = 12`, pure JS)                 | Intentionally slows brute-force password guessing while avoiding native C++ build friction across OSes.                                                           |
| `signAccessToken`, `verifyAccessToken`, `generateOpaqueToken`, `hashToken` (`lib/jwt.ts`) | Signs 15-min JWTs; creates & hashes opaque refresh/email tokens              | Keeping access tokens short-lived (`15m`) limits exposure, while hashing refresh tokens in Postgres lets `/logout` and rotation immediately revoke stolen tokens. |
| `httpOnly` cookies (`tn_access`, `tn_refresh`, `tn_oauth_state`)                          | Browser cookies inaccessible to JS                                           | Unlike `localStorage`, JavaScript (and XSS attacks) cannot read `httpOnly` cookies.                                                                               |
| `buildAuthorizationUrl`, `exchangeCodeForProfile` (`modules/auth/oauth.ts`)               | Implements Google, GitHub, and LinkedIn OAuth 2.0                            | Uses CSRF `state` cookie (`tn_oauth_state`), links accounts by verified email (`Account` table), and sets `linkedinVerified: true` for LinkedIn users.            |
| `sendVerificationEmail`, `sendPasswordResetEmail` (`lib/mailer.ts`)                       | Sends transactional links via Resend; captures in `testOutbox` during Vitest | Keeps tests deterministic (`testOutbox`) without hitting real email inboxes during CI.                                                                            |
| `useAuth`, `useAuthProviders`, `OAuthButtons` (`features/auth/`)                          | React Query auth state (`['auth', 'me']`) + login UI                         | Every protected route and header component reads the same cached user object (`AUTH_QUERY_KEY`).                                                                  |

---

## Slide 8 — Security Guardrails: Auth Middleware & Rate Limits (`M2`)

```mermaid
flowchart TD
  Req["Protected Request"] --> Rate["authRateLimiter (10/min)\nor writeRateLimiter"]
  Rate -->|Too many requests| R429["429 Too Many Requests"]
  Rate --> Auth["requireAuth (middleware/auth.ts)"]
  Auth -->|No/invalid tn_access| R401["401 UNAUTHORIZED"]
  Auth -->|Banned / deleted| R403["403 FORBIDDEN"]
  Auth --> Ver["requireVerifiedEmail"]
  Ver -->|emailVerified === false| R403v["403 EMAIL_NOT_VERIFIED"]
  Ver --> Val["validateBody(zodSchema)"]
  Val -->|Zod fails| R400["400 VALIDATION_ERROR"]
  Val -->|Valid| Handler["Controller -> Service"]
```

### Middleware Inventory (`apps/api/src/middleware/`)

| Export                                                         | Location                  | Why it is used                                                                                                                                                                                |
| -------------------------------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `optionalAuth`                                                 | `middleware/auth.ts`      | Populates `req.authUser` if logged in, or lets guests pass through as `undefined` (used on `GET /ideas/:id` so guests can view `PUBLIC` ideas while matched users can unlock `PRIVATE` ones). |
| `requireAuth`                                                  | `middleware/auth.ts`      | Rejects unauthenticated callers with `401` and blocks banned/soft-deleted accounts.                                                                                                           |
| `requireVerifiedEmail`                                         | `middleware/auth.ts`      | Prevents unverified spam accounts from posting ideas or mutating platform state.                                                                                                              |
| `USER_SELECT`, `toAuthUser`                                    | `middleware/auth.ts`      | Selects only safe public/session columns (never `passwordHash`) when converting a Prisma user to `AuthUser`.                                                                                  |
| `validateBody(schema)`                                         | `middleware/validate.ts`  | Parses `req.body` against a `@testnest/shared` Zod schema and forwards field-level errors cleanly via `AppError(400)`.                                                                        |
| `createAuthRateLimiter`, `authRateLimiter`, `writeRateLimiter` | `middleware/rateLimit.ts` | Protects login/signup/password-reset and write endpoints from brute-force or automated flooding.                                                                                              |

---

## Slide 9 — Onboarding Gate, Profiles & Mode Switching (`M3`)

```mermaid
flowchart TD
  Sign["Signed-in User visits /explore, /feed, /ideas/new..."] --> Guard{"RequireOnboardedIfSignedIn\n(RouteGuards.tsx)"}
  Guard -->|onboardingCompleted === false| Redir["Redirect to /onboarding"]
  Guard -->|onboardingCompleted === true| Page["Render Requested Page"]
  Redir --> Steps["OnboardingPage (3 Steps)\n1. Role & @username\n2. ProfileMatchingFields\n3. Bio & Preferences"]
  Steps -->|PUT /api/v1/me/onboarding| Svc["users/service.ts -> completeOnboarding()\n+ computeMatchesForTester()"]
```

### Users & Profile Modules Explained

| Export / Component                          | Location                                                | Why it is used                                                                                                                                               |
| ------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `checkUsernameAvailability`                 | `apps/api/src/modules/users/service.ts`                 | Blocks reserved system paths (`admin`, `api`, `feed`, `explore`, `login`, `settings`...) and checks live DB availability before submission.                  |
| `completeOnboarding`, `updateMyProfile`     | `apps/api/src/modules/users/service.ts`                 | Saves `User` (`role`, `username`, `onboardingCompleted`, `consentAt`) + 1:1 `Profile` in a transaction, then triggers `computeMatchesForTester` immediately. |
| `getPublicProfile`                          | `apps/api/src/modules/users/service.ts`                 | Looks up `@username` (`GET /api/v1/users/:username`), returning `PublicProfile` + their `PUBLIC` `LIVE`/`CLOSED` ideas and badges.                           |
| `ProfileMatchingFields`                     | `apps/web/src/features/users/ProfileMatchingFields.tsx` | Shared form component reused across **both** `OnboardingPage` and `SettingsPage` so matching fields stay DRY (Don't Repeat Yourself).                        |
| `ModeProvider`, `ModeContext`, `useAppMode` | `apps/web/src/features/users/`                          | Persists whether a `BOTH` user is viewing as `FOUNDER` or `TESTER` (`localStorage`), locking single-role users to their assigned mode (`canSwitch`).         |

---

## Slide 10 — Ideas Lifecycle, Tracks & Versioning (`M4`)

```mermaid
stateDiagram-v2
  [*] --> DRAFT: createIdea() / Save draft
  DRAFT --> DRAFT: updateIdea()
  DRAFT --> LIVE: publishIdea()\nSets startsAt, endsAt,\ncreates IdeaVersion #1,\nruns computeMatchesForIdea()
  LIVE --> CLOSED: closeIdea()
```

### Idea Backend & Frontend Pieces

| Export / Page              | Location                                | Why `X` is used in `Y`                                                                                                                                                                                   |
| -------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createIdea`, `updateIdea` | `apps/api/src/modules/ideas/service.ts` | Only allows editing while `DRAFT`, verifies `prototypeType`/`prototypeUrl` when `track === 'PROTOTYPE'`, and saves nested `IdeaTarget`, `IdeaMedia`, and `CustomQuestion` rows together.                 |
| `publishIdea`              | `apps/api/src/modules/ideas/service.ts` | Transitions `DRAFT → LIVE`, calculates `startsAt` & `endsAt` from `durationDays`, records an immutable `IdeaVersion` JSON snapshot (`number: 1`), and calls `computeMatchesForIdea(id)`.                 |
| `closeIdea`, `listMyIdeas` | `apps/api/src/modules/ideas/service.ts` | Lets founders mark active tests `CLOSED` and list their drafts/live/closed ideas.                                                                                                                        |
| `IdeaEditorPage`           | `apps/web/src/pages/IdeaEditorPage.tsx` | Multi-step founder editor supporting both new ideas (`/ideas/new`) and draft editing (`/ideas/:id/edit`), tracks (`THEORY` vs `PROTOTYPE`), custom questions, target audience arrays, and media uploads. |

---

## Slide 11 — Cloudinary Direct Media Uploads (`M4`)

```mermaid
sequenceDiagram
  actor Founder as Founder (IdeaEditorPage)
  participant API as uploadsRouter -> cloudinary.ts
  participant CDN as Cloudinary Upload API
  participant DB as IdeaMedia Table

  Founder->>Founder: Validate file <= 5MB (image) or <= 50MB (video)
  Founder->>API: POST /api/v1/uploads/sign (filename, resourceType, byteSize)
  API->>API: createCloudinarySignature() using SHA-1 + CLOUDINARY_API_SECRET
  API-->>Founder: { signature, timestamp, apiKey, cloudName, folder }
  Founder->>CDN: POST multipart form-data (file + signature directly to Cloudinary)
  CDN-->>Founder: { secure_url, public_id }
  Founder->>API: Save Idea with media: [{ url, publicId, type, order }]
  API->>DB: Insert IdeaMedia rows
```

### Why Signed Direct Uploads Are Used

| Symbol                                                                        | File                                     | Why it is used                                                                                                                                                        |
| ----------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isCloudinaryConfigured`, `createCloudinarySignature`, `signCloudinaryUpload` | `apps/api/src/lib/cloudinary.ts`         | Keeps `CLOUDINARY_API_SECRET` strictly on the server while authorizing a one-time direct upload to a specific folder (`testnest/...`).                                |
| `uploadsRouter`                                                               | `apps/api/src/modules/uploads/routes.ts` | Exposes `GET /api/v1/uploads/status` (gracefully tells UI whether Cloudinary keys are set) and `POST /api/v1/uploads/sign` (`requireAuth` + `requireVerifiedEmail`).  |
| `fetchUploadStatus`, `uploadMediaFile`                                        | `apps/web/src/features/ideas/api.ts`     | Pre-checks file size client-side (`MAX_IMAGE_BYTES` / `MAX_VIDEO_BYTES`), requests signature, and posts `FormData` straight to `https://api.cloudinary.com/v1_1/...`. |

---

## Slide 12 — Explore Discovery & Postgres Full-Text Search (`M4`)

```mermaid
flowchart LR
  Bar["SiteHeader debounced input (250ms)"] -->|"GET /api/v1/search?q=..."| SearchRoute["search/routes.ts -> runSearch()"]
  SearchRoute -->|raw SQL tsquery on search_vector GIN| PG["PostgreSQL FTS\nIdeas (title, pitch, problem)\n+ Users (name, username)"]
  Explore["ExplorePage (/explore)"] -->|"GET /api/v1/ideas/explore?category=&stage=&track=&sort="| ExploreSvc["ideas/service.ts -> exploreIdeas()"]
  ExploreSvc -->|"visibility: PUBLIC, status: LIVE"| PG
```

### Why Two Different Discovery Endpoints Exist

| Endpoint / Function                                                | Location                              | Why both exist                                                                                                                                                                                                                 |
| ------------------------------------------------------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `exploreIdeas()` (`GET /api/v1/ideas/explore`) & `ExplorePage`     | `ideas/service.ts`, `ExplorePage.tsx` | Structured browsing with dropdown filters (`category`, `stage`, `track`) and sorting (`trending`, `newest`, `most_needed`). Strictly shows `PUBLIC` + `LIVE` ideas.                                                            |
| `runSearch()` (`GET /api/v1/search`) & `SearchPage` + `SiteHeader` | `search/routes.ts`, `SearchPage.tsx`  | Keyword search across **both** ideas and `@username` / names using Postgres `websearch_to_tsquery` / `plainto_tsquery` on GIN-indexed `search_vector` columns (with safe fallback when needed). Private ideas remain excluded. |

---

## Slide 13 — Audience Matching Engine & Personalized Feed (`M5`)

```mermaid
flowchart TD
  Score["scoreMatch(profile, target) -> 0 to 100\nProblems (25) + Category/Interests (20) + LifeStage (20)\n+ Profession (15) + AgeGroup (15) + City (5)"]
  Score -->|"score >= MATCH_THRESHOLD (60)"| MatchTable["Saved in IdeaMatch(ideaId, testerId, score)"]
  MatchTable -->|"GET /api/v1/feed/matched"| Feed["getMatchedFeed(userId)"]
  Feed --> Sort["Exclude own & reviewed ideas\nSort: score DESC -> freshness DESC -> fewest reviews ASC"]
  Sort -->|"if matched.length < 5"| Fallback["Fallback: up to 5 PUBLIC LIVE ideas\n('More to explore' on FeedPage)"]
```

### Matching & Feed Exports Explained

| Symbol                                                 | Location                                                         | Why it is used                                                                                                                                                                      |
| ------------------------------------------------------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MATCH_THRESHOLD` (`60`), `scoreMatch()`               | `apps/api/src/modules/matching/scoreMatch.ts`                    | Pure, DB-free scoring math. Empty target arrays (`[]`) mean `"Anyone"` and award full weight so broad ideas still match fairly.                                                     |
| `computeMatchesForIdea()`, `computeMatchesForTester()` | `apps/api/src/modules/matching/service.ts`                       | Precomputes qualifying `IdeaMatch` rows atomically (`$transaction`: `deleteMany` + `createMany`) when an idea publishes or a tester edits their profile, making `/feed` reads fast. |
| `getMatchedFeed()`, `feedRouter`                       | `apps/api/src/modules/feed/routes.ts`                            | Powers `GET /api/v1/feed/matched`; returns `{ threshold, matched, fallback }` so a tester's feed is never blank even when `< 5` ideas match.                                        |
| `FeedPage`, `IdeaCard`                                 | `apps/web/src/pages/FeedPage.tsx`, `features/ideas/IdeaCard.tsx` | Displays **Matched for you** (`{matchScore}% match` + optional `Private` badge), **More to explore** fallback, and the **Following** tab placeholder (M11).                         |

---

## Slide 14 — Private Confidentiality Gate & Founder Viewer Log (`M5`)

```mermaid
sequenceDiagram
  actor Tester as Tester
  actor Founder as Founder
  participant API as ideas/controller & service
  participant DB as IdeaMatch / ConfidentialityAcceptance / IdeaView

  Tester->>API: GET /api/v1/ideas/:id (on a PRIVATE idea)
  API->>DB: Check IdeaMatch for (ideaId, testerId)
  alt Not matched
    API-->>Tester: 403 PRIVATE_IDEA
  else Matched, terms NOT accepted
    API-->>Tester: 200 { locked: true, matchScore, preview }
    Tester->>API: POST /api/v1/ideas/:id/accept-terms
    API->>DB: Upsert ConfidentialityAcceptance
    API-->>Tester: { accepted: true }
  end
  Tester->>API: GET /api/v1/ideas/:id (unlocked)
  API->>DB: Upsert IdeaView (deduped per ideaId + userId)
  API-->>Tester: 200 { locked: false, matchScore, idea }
  Founder->>API: GET /api/v1/ideas/:id/viewers
  API-->>Founder: Viewers list + acceptedTermsAt (403 for non-founders)
```

### Why Every Piece of This Flow Exists

| Mechanism                                                     | File                                             | Why it is used                                                                                                                                                                     |
| ------------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getIdeaDetail` lock union (`locked: true \| false`)          | `apps/api/src/modules/ideas/service.ts`          | Guarantees confidential `problem`, `howItWorks`, `prototypeUrl`, `media`, and `customQuestions` are **never even sent over the network** until `ConfidentialityAcceptance` exists. |
| `acceptConfidentialityTerms` (`POST /:id/accept-terms`)       | `ideas/service.ts`, `controller.ts`, `routes.ts` | Creates a timestamped `ConfidentialityAcceptance` audit record before unlocking.                                                                                                   |
| `IdeaView` upsert (`@@unique([ideaId, userId])`)              | `apps/api/src/modules/ideas/service.ts`          | Tracks who opened a `LIVE` idea without inflating viewer counts if a tester refreshes the page 10 times.                                                                           |
| `getIdeaViewers` (`GET /:id/viewers`) + `IdeaDetailPage` card | `ideas/service.ts`, `IdeaDetailPage.tsx`         | Shows the founder _"Who Viewed This Idea"_ (with `Accepted terms` badges) while strictly returning `403 FORBIDDEN` if any non-founder requests it.                                 |
