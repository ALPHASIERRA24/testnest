# TestNest Learning Log

This guide grows milestone by milestone as we build TestNest. Each section explains what was built, the core Node.js / React / TypeScript ideas behind it, small experiments you can try, and keywords to look up if you want to dive deeper.

---

## Milestone M0 — Monorepo, API Skeleton, Web Shell, Neon & CI

### What was built and which files matter

We set up a TypeScript monorepo with three workspaces so the backend, frontend, and shared validation rules live in one repository without duplicating types:

- **Monorepo root**
  - [package.json](../package.json) defines `workspaces: ["apps/*", "packages/*"]` and root scripts (`dev`, `build`, `lint`, `typecheck`, `test`) that run across all packages.
  - [tsconfig.base.json](../tsconfig.base.json) turns on `"strict": true` and extra safety flags (`noUncheckedIndexedAccess`, `noImplicitOverride`) inherited by every workspace.
  - [eslint.config.mjs](../eslint.config.mjs) and [.prettierrc](../.prettierrc) enforce consistent code style, backed by `.husky/pre-commit` (`lint-staged`) before commits.
  - [.github/workflows/ci.yml](../.github/workflows/ci.yml) runs lint, typecheck, build, and tests on GitHub Actions using a clean PostgreSQL 16 service container.
- **Shared package (`packages/shared`)**
  - [packages/shared/src/enums.ts](../packages/shared/src/enums.ts) holds all domain option lists (roles, sectors, problem areas, tracks, stages, Indian cities) and Zod schemas.
  - [packages/shared/src/credits.ts](../packages/shared/src/credits.ts) centralizes credit costs and rewards.
  - [packages/shared/src/schemas/common.ts](../packages/shared/src/schemas/common.ts) defines the shared `/health` response schema and standard `{ error: { code, message, details? } }` API error shape.
- **Backend (`apps/api`)**
  - [apps/api/src/config/env.ts](../apps/api/src/config/env.ts) validates environment variables at startup using Zod and picks `DATABASE_URL_TEST` when `NODE_ENV=test`.
  - [apps/api/prisma/schema.prisma](../apps/api/prisma/schema.prisma) configures Prisma for Neon PostgreSQL using both `url` (pooled) and `directUrl` (unpooled, for migrations).
  - [apps/api/src/lib/prisma.ts](../apps/api/src/lib/prisma.ts) exports a single shared `PrismaClient` instance.
  - [apps/api/src/middleware/errorHandler.ts](../apps/api/src/middleware/errorHandler.ts) provides `AppError`, a 404 handler, and an Express error middleware that formats errors consistently.
  - [apps/api/src/app.ts](../apps/api/src/app.ts) wires Express, `helmet`, `cors`, `pino-http`, and `/health` + `/api/v1/health` without calling `.listen()` so tests can import the app directly.
  - [apps/api/src/server.ts](../apps/api/src/server.ts) starts the HTTP server on port `4000` and disconnects Prisma gracefully on `SIGINT`/`SIGTERM`.
  - [apps/api/src/app.test.ts](../apps/api/src/app.test.ts) tests `/health`, `/api/v1/health`, and 404 responses with Vitest + Supertest.
- **Frontend (`apps/web`)**
  - [apps/web/vite.config.ts](../apps/web/vite.config.ts) configures Vite, `@/` path aliases, and a dev proxy forwarding `/api` and `/health` requests to `localhost:4000`.
  - [apps/web/src/app/providers.tsx](../apps/web/src/app/providers.tsx) wraps the app in `QueryClientProvider` (TanStack Query) and `BrowserRouter`.
  - [apps/web/src/lib/api.ts](../apps/web/src/lib/api.ts) fetches `/api/v1/health` and validates the server response at runtime with `healthResponseSchema.parse(...)`.
  - [apps/web/src/pages/HomePage.tsx](../apps/web/src/pages/HomePage.tsx) renders the initial TestNest shell using our `#F7F6F2` canvas, `#121417` ink, `#2448C8` accent, `Instrument Serif` + `DM Sans` fonts, and live API status.

### Key Node / React / TypeScript concepts used

- **npm workspaces:** Workspaces let one repository hold multiple packages (`@testnest/shared`, `@testnest/api`, `@testnest/web`) that import each other like regular npm packages without publishing anything. A single `npm install` at the root links them together via `node_modules`.
- **Runtime validation with Zod (`env.ts` & `api.ts`):** TypeScript types disappear when code compiles to JavaScript, so they cannot catch bad `.env` files or unexpected JSON from a network call. Zod checks the real data at runtime and automatically gives TypeScript the exact inferred type (`z.infer<typeof schema>`).
- **Separating `app.ts` from `server.ts`:** Putting Express routes and middleware in `createApp()` (`app.ts`) without calling `app.listen()` lets Supertest spin up and test your API in memory per test run. `server.ts` only handles binding a real TCP port and shutting down cleanly.
- **Express middleware pipeline:** Functions registered with `app.use(...)` run in order on every incoming request (`helmet` security headers -> `cors` origin checks -> JSON body parser -> route handlers -> `notFoundHandler` -> 4-argument `errorHandler`). Calling `next(err)` or throwing inside async routes jumps straight to the error handler.
- **TanStack Query (`useQuery`):** Instead of manually writing `useState`, `useEffect`, loading flags, and retry logic for every API request, `useQuery` caches responses by `queryKey` (`['health']`), exposes `isLoading` / `isError` / `data`, and lets you trigger `refetch()` cleanly.

### Try changing these to learn

1. **Break env validation on purpose:** Temporarily remove `DATABASE_URL` in `apps/api/.env` (save a copy first!) and run `npm run dev -w apps/api`. Watch how Zod stops the server immediately with a clear field error instead of failing randomly later on a request.
2. **Change the accent color:** Edit `--accent-primary` in [apps/web/src/styles/index.css](../apps/web/src/styles/index.css) from `#2448c8` to another hex color and save while `npm run dev` is running to see Vite Hot Module Replacement update the UI without reloading the page.
3. **Add a field to `/health`:** Add `version: z.string()` to `healthResponseSchema` in [packages/shared/src/schemas/common.ts](../packages/shared/src/schemas/common.ts), rebuild `@testnest/shared` (`npm run build -w packages/shared`), and run `npm run typecheck`. Notice how TypeScript immediately flags both `apps/api` and `apps/web` wherever the new field is missing!

### Good search terms for docs & YouTube

- `"npm workspaces monorepo typescript"`
- `"zod typescript runtime validation"`
- `"express error handling middleware typescript"`
- `"supertest vitest express testing"`
- `"prisma neon postgres pooled direct url"`
- `"tanstack query useQuery react basics"`
