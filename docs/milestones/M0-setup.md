# Milestone M0 — Project Setup, Monorepo, Neon DB, API & Web Shell

> **Goal of M0:** Build a clean, type-safe workbench where the backend API (`apps/api`), frontend web app (`apps/web`), shared contracts (`packages/shared`), Neon PostgreSQL database, automated tests, and GitHub Actions CI all work together before writing any product features.

---

## 1. What Problem M0 Solves (From Scratch)

When you build a real full-stack product like **TestNest**, you have **two separate programs** running at the same time:

1. **The Web App (`apps/web`)** runs inside the **user's browser** (Chrome/Safari/phone). It renders HTML/CSS/React and cannot safely hold database passwords.
2. **The API Server (`apps/api`)** runs on **your server**. It talks to PostgreSQL, enforces rules, and sends JSON back to the browser.

If you start coding without structure, three things go wrong fast:

- The frontend and backend disagree on field names or valid values (causing silent bugs).
- Tests accidentally overwrite your development database.
- Code works on your laptop, then breaks on another machine or in deployment.

M0 solves all three from day one.

---

## 2. How the Folders Fit Together (Monorepo)

Instead of creating separate Git repositories for the backend and frontend, we use **npm workspaces** in root [package.json](../../package.json):

```text
testnest/
├─ package.json              # Root scripts + "workspaces": ["apps/*", "packages/*"]
├─ tsconfig.base.json        # Strict TypeScript rules shared by every package
├─ eslint.config.mjs         # Code quality & bug-catching rules
├─ .prettierrc               # Consistent formatting rules
├─ .husky/pre-commit         # Runs ESLint + Prettier automatically before every git commit
├─ .github/workflows/ci.yml  # Automated test runner on GitHub
├─ packages/
│  └─ shared/                # @testnest/shared — enums, credit constants, Zod schemas
└─ apps/
   ├─ api/                   # @testnest/api — Node.js + Express + Prisma backend
   └─ web/                   # @testnest/web — React 18 + Vite + Tailwind frontend
```

### Why `workspaces` in `package.json` matter

In [package.json](../../package.json):

- `"workspaces": ["apps/*", "packages/*"]` tells npm that `apps/api`, `apps/web`, and `packages/shared` live together and can import each other as `"@testnest/shared": "*"`.
- `"dev"` uses `concurrently` to start both `apps/api` (blue logs) and `apps/web` (green logs) with one command (`npm run dev`).
- `"build"`, `"lint"`, `"typecheck"`, and `"test"` check every workspace in one sweep.
- Cross-platform packages (`rimraf` for deleting `dist/`, `cross-env` for setting `NODE_ENV=test`) ensure scripts work identically on Windows PowerShell and Linux (GitHub Actions).

---

## 3. Source-by-Source Walkthrough

### A. Strict TypeScript Base ([tsconfig.base.json](../../tsconfig.base.json))

Every workspace extends `tsconfig.base.json`:

- `"strict": true` — Prevents silent `null`/`undefined` crashes and forces every function parameter/type to be clear.
- `"noUncheckedIndexedAccess": true` — When you read `items[0]` from an array, TypeScript reminds you it might be `undefined` so you check it first.
- `"isolatedModules": true` — Ensures every file compiles cleanly on its own (required by Vite and `tsx`).

---

### B. The Shared Package (`packages/shared`)

Why does `packages/shared` exist? Because both the React form and the Express API need the **exact same lists and rules**.

1. **[packages/shared/src/enums.ts](../../packages/shared/src/enums.ts)**
   - Defines constant tuples (`as const`) and matching Zod schemas for every domain choice:
     - `USER_ROLES` (`FOUNDER`, `TESTER`, `BOTH`)
     - `AGE_GROUPS`, `PROFESSIONS`, `LIFE_STAGES`, `SECTORS` (16 startup sectors), `PROBLEM_AREAS` (14 problems), `INDIAN_CITIES` (20 starter cities with state)
     - `IDEA_STAGES`, `IDEA_TRACKS` (`THEORY` / `PROTOTYPE`), `PROTOTYPE_TYPES`, `IDEA_VISIBILITIES`, `IDEA_STATUSES`
     - `REACTION_VALUES` (`USE` / `MAYBE` / `PASS`), `DISAPPOINTMENT_LEVELS`, `PAY_BANDS`, `REPUTATION_TIERS`, `CREDIT_REASONS`, `CONTENT_TARGET_TYPES`
   - _Easy trick to remember:_ Defining `export const USER_ROLES = ['FOUNDER', 'TESTER', 'BOTH'] as const;` gives us **both** a runtime JavaScript array (for dropdowns in React) **and** a TypeScript union type (`'FOUNDER' | 'TESTER' | 'BOTH'`) **and** a Zod validator (`z.enum(USER_ROLES)`), from one line!

2. **[packages/shared/src/credits.ts](../../packages/shared/src/credits.ts)**
   - Stores business numbers in one place (`SIGNUP_BONUS: 6`, `POST_THEORY_COST: 6`, `POST_PROTOTYPE_COST: 15`, `REVIEW_REWARD: 2`, `CHECKIN_REWARD: 2`, `HELPFUL_REWARD: 1`, `MIN_REVIEWS_FOR_NO_REFUND: 5`, and `CREDIT_PACKS`).
   - If we ever change a credit price, we change it once here instead of hunting through 10 files.

3. **[packages/shared/src/schemas/common.ts](../../packages/shared/src/schemas/common.ts)**
   - Defines `apiErrorSchema`: every error returned by TestNest API follows `{ error: { code, message, details? } }`.
   - Defines `healthResponseSchema`: `{ ok, service: 'testnest-api', database: 'connected' | 'disconnected', timestamp }`.

4. **[packages/shared/src/enums.test.ts](../../packages/shared/src/enums.test.ts)**
   - Runs 3 Vitest unit tests verifying role validation, sector count (16), credit constants, and `healthResponseSchema`.

---

### C. Environment Validation & Neon Database (`apps/api`)

1. **[apps/api/.env.example](../../apps/api/.env.example) vs `apps/api/.env`**
   - `.env` stores real secrets (database passwords, API keys) and is **ignored by Git** in [.gitignore](../../.gitignore).
   - `.env.example` is committed to Git so anyone cloning the repo knows which environment variables are needed.

2. **[apps/api/src/config/env.ts](../../apps/api/src/config/env.ts)**
   - Loads `apps/api/.env` using `fileURLToPath(new URL('../../.env', import.meta.url))` so it finds `.env` whether you run commands from the repository root or inside `apps/api`.
   - Validates `process.env` with Zod (`envSchema.safeParse(process.env)`).
   - If a required variable like `DATABASE_URL` is missing, the app throws immediately with a clear list of missing fields instead of failing randomly later.
   - Keys needed in later milestones (`GOOGLE_CLIENT_ID`, `AI_API_KEY`, `RAZORPAY_KEY_ID`, etc.) are wrapped with `optionalNonEmpty` so empty strings in `.env` become `undefined` and don't crash M0.
   - `getActiveDatabaseUrl()` automatically returns `DATABASE_URL_TEST` when `NODE_ENV === 'test'`, keeping your Neon `dev` branch safe from test runs!

3. **[apps/api/prisma/schema.prisma](../../apps/api/prisma/schema.prisma) & [apps/api/src/lib/prisma.ts](../../apps/api/src/lib/prisma.ts)**
   - Configures Prisma with:
     - `url = env("DATABASE_URL")` — Neon's **pooled** connection string (`-pooler`) for fast runtime queries.
     - `directUrl = env("DIRECT_URL")` — Neon's **unpooled** direct connection string for Prisma migrations (poolers block certain migration locks).
   - Includes a minimal `HealthCheckPing` table for M0 (we replace/expand this with all 30+ TestNest tables in M1).
   - `prisma.ts` stores one `PrismaClient` on `globalThis` so hot-reloading in dev (`tsx watch`) doesn't open dozens of duplicate database connections.

---

### D. The Express API (`apps/api/src/`)

1. **[apps/api/src/lib/logger.ts](../../apps/api/src/lib/logger.ts)**
   - Uses `pino` for fast, structured JSON logs (`debug` in dev, `info` in production, `silent` in tests so test output stays readable).

2. **[apps/api/src/middleware/errorHandler.ts](../../apps/api/src/middleware/errorHandler.ts)**
   - `AppError` — A custom error class carrying `statusCode` (like `400`, `401`, `404`), `code` (like `'NOT_FOUND'`), and `message`.
   - `notFoundHandler` — Catches requests to any URL that doesn't match a route and sends HTTP `404` in our standard `{ error: { code, message } }` format.
   - `errorHandler` — Express identifies error middleware by its **4 parameters** `(err, req, res, next)`. It turns `AppError` into its exact status code, turns `ZodError` into `400 VALIDATION_ERROR` with field details, and logs unexpected crashes as `500 INTERNAL_SERVER_ERROR` without leaking sensitive stack traces to the browser.

3. **[apps/api/src/app.ts](../../apps/api/src/app.ts)**
   - Exports `createApp()` (builds Express without calling `.listen()`).
   - Registers middleware in order:
     1. `helmet()` — Sets security headers.
     2. `cors({ origin: allowedOrigins, credentials: true })` — Only allows our `WEB_URL` origin and enables cookies.
     3. `express.json({ limit: '1mb' })` — Parses JSON request bodies.
     4. `pinoHttp({ logger })` — Logs every HTTP request and response time.
     5. `GET /health` and `GET /api/v1/health` — Runs `await prisma.$queryRaw\`SELECT 1\``to prove the API can actually talk to Neon Postgres, returning`200`if connected or`503` if disconnected.
     6. `notFoundHandler` and `errorHandler`.

4. **[apps/api/src/server.ts](../../apps/api/src/server.ts)**
   - Calls `createApp().listen(env.PORT)` and listens for `SIGINT` / `SIGTERM` to close the HTTP server and run `prisma.$disconnect()` cleanly.

5. **[apps/api/src/app.test.ts](../../apps/api/src/app.test.ts)**
   - Uses **Vitest** + **Supertest** to send real HTTP requests to `createApp()`:
     - `GET /health` returns `200` and `database: 'connected'` (talking to the Neon `test` branch!).
     - `GET /api/v1/health` matches `healthResponseSchema`.
     - `GET /api/v1/does-not-exist` returns `404` with `{ error: { code: 'NOT_FOUND', ... } }`.

---

### E. The React Frontend (`apps/web`)

1. **[apps/web/vite.config.ts](../../apps/web/vite.config.ts)**
   - Configures `@` to point to `apps/web/src` (so we write `@/components/ui/button` instead of `../../../components/ui/button`).
   - Proxies `/api` and `/health` on port `5173` to `http://localhost:4000` during development.

2. **[apps/web/index.html](../../apps/web/index.html), [apps/web/tailwind.config.js](../../apps/web/tailwind.config.js), [apps/web/src/styles/index.css](../../apps/web/src/styles/index.css)**
   - Loads `Instrument Serif` (display headings) and `DM Sans` (body text).
   - Sets our design tokens: `canvas: '#F7F6F2'`, `ink: '#121417'`, `muted: '#5C626E'`, `--accent-primary: #2448c8`, `rounded-card: 12px`, `max-w-content: 1120px`.

3. **[apps/web/src/app/providers.tsx](../../apps/web/src/app/providers.tsx) & [apps/web/src/App.tsx](../../apps/web/src/App.tsx)**
   - Wraps the app with `QueryClientProvider` (TanStack Query cache) and `BrowserRouter` (client-side routing).

4. **[apps/web/src/lib/api.ts](../../apps/web/src/lib/api.ts)**
   - `fetchHealth()` calls `/api/v1/health` with `credentials: 'include'` (important for cookie-based auth in M2!) and parses the response through `healthResponseSchema.parse(json)`.

5. **[apps/web/src/components/ui/](../../apps/web/src/components/ui/)**
   - Minimal shadcn-style components (`Button`, `Card`, `Badge`) built with `class-variance-authority` (`cva`) and `cn()` from [apps/web/src/lib/utils.ts](../../apps/web/src/lib/utils.ts).

6. **[apps/web/src/pages/HomePage.tsx](../../apps/web/src/pages/HomePage.tsx) & [apps/web/src/pages/HomePage.test.tsx](../../apps/web/src/pages/HomePage.test.tsx)**
   - Uses `useQuery({ queryKey: ['health'], queryFn: fetchHealth })` to show Checking / Connected / Offline states and lets the user click **Re-check API**.
   - `HomePage.test.tsx` mocks `globalThis.fetch` and verifies with React Testing Library that the heading, tagline, and `Connected` badge render in `jsdom`.

---

### F. CI & Git Hooks ([.github/workflows/ci.yml](../../.github/workflows/ci.yml), [.husky/pre-commit](../../.husky/pre-commit))

- **Local pre-commit hook:** Whenever you run `git commit`, `.husky/pre-commit` runs `npx lint-staged`, which runs `eslint --fix` and `prettier --write` only on the files you staged.
- **GitHub Actions CI:** Every push to `main` boots Ubuntu + a temporary `postgres:16` Docker container, installs dependencies with `npm ci`, generates Prisma Client (`npm run db:generate`), builds all 3 packages (`npm run build`), runs `npm run lint`, `npm run typecheck`, and `npm test` against the CI Postgres container.

---

## 4. Try These Hands-On Experiments

1. **Test Zod env validation:** Temporarily rename `DATABASE_URL` in `apps/api/.env` to `DATABASE_URL_BAK`, run `npm run dev -w apps/api`, and read the error Zod prints. Then change it back!
2. **Test shared type checking:** Add `uptime: z.number()` inside `healthResponseSchema` in [packages/shared/src/schemas/common.ts](../../packages/shared/src/schemas/common.ts), run `npm run build -w packages/shared`, then run `npm run typecheck`. See how TypeScript immediately catches the missing field in `apps/api/src/app.ts`! (Revert when done.)
3. **Test Vite hot reload:** Run `npm run dev`, open `http://localhost:5173`, and edit `--accent-primary` in [apps/web/src/styles/index.css](../../apps/web/src/styles/index.css) from `#2448c8` to `#0f766e` — watch the color change instantly without refreshing.

---

## 5. Topics to Search & Study

- `"npm workspaces monorepo typescript"`
- `"zod runtime validation typescript infer"`
- `"express error handling middleware 4 arguments"`
- `"supertest vitest express testing"`
- `"prisma neon pooled vs direct connection"`
- `"tanstack query useQuery react"`
