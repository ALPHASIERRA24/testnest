# TestNest — End-to-End Walkthrough & CTO Interview Study Guide

> **Purpose:** Study companion for explaining how TestNest works under the hood — tracing a real request end-to-end and answering common senior-engineering / CTO architecture questions clearly and honestly.

---

## 1. End-to-End Request Trace (Browser to Postgres and Back)

Let's trace what happens when a logged-in tester clicks **Submit structured review** on `KhataFlow`:

1. **React UI ([ReviewPage.tsx](../apps/web/src/pages/ReviewPage.tsx)):**
   - Captures `durationSeconds` (`Date.now() - openedAtRef.current`), builds payload, and calls `submitReview(idea.id, payload)`.
2. **Client HTTP Wrapper & Refresh Mutex ([api.ts](../apps/web/src/lib/api.ts)):**
   - `apiFetch('/api/v1/ideas/<id>/reviews', { method: 'POST', credentials: 'include', body: ... })` sends cookies (`tn_access`, `tn_refresh`, and `tn_demo_sid` if demo).
   - _(Vercel Option A in prod rewrites `/api/*` first-party to Render API so Safari allows `sameSite: 'lax'` cookies.)_
   - If the 15-minute access cookie expired (`401`), `apiFetch` triggers a **single-flight `tryRefreshSession()` lock** calling `POST /api/v1/auth/refresh` once, then automatically retries the `POST`!
3. **Express Global Middleware ([app.ts](../apps/api/src/app.ts)):**
   - `trust proxy` resolves the true visitor IP across reverse proxies (`req.ip`).
   - `helmet()` applies security headers, `cors()` verifies origin + credentials, `express.json()` parses JSON, `cookieParser()` reads cookies, `pinoHttp()` logs structured trace metadata.
4. **Route Guard Chain ([feedback/routes.ts](../apps/api/src/modules/feedback/routes.ts)):**
   - `writeRateLimiter` (`60/min/IP`) -> `requireAuth` (verifies `tn_access` JWT, loads `User`, rejects deleted/banned users, attaches `demoSessionId`) -> `demoWriteRateLimiter` (`10/hr/IP` if demo) -> `requireVerifiedEmail` (blocks unverified emails with `403 EMAIL_NOT_VERIFIED`) -> `validateBody(createReviewSchema)` (shared Zod validation).
5. **Controller -> Service -> Domain Logic ([feedback/controller.ts](../apps/api/src/modules/feedback/controller.ts), [service.ts](../apps/api/src/modules/feedback/service.ts), [quality.ts](../apps/api/src/modules/feedback/quality.ts)):**
   - `assertIdeaReadable()` verifies idea exists, respects `@demo.testnest.local` isolation, and enforces `PRIVATE` NDA acceptance (`MATCH_THRESHOLD >= 60`).
   - Checks prototype click requirement if `track === 'PROTOTYPE'`, daily 30-review cap, `validateReviewQuality()` (`>= 45s`, no repeated characters like `"aaaaaa"`, computes SHA-256 `contentHash`), and duplicate hash rejection.
   - `prisma.$transaction()` atomically creates the `Review` (tagged `isDemoContent` & `demoSessionId`) plus all `CustomAnswer` rows.
6. **Error Handling & Response ([errorHandler.ts](../apps/api/src/middleware/errorHandler.ts)):**
   - Clean `201 Created` returns `{ review }`. Any `AppError` or `ZodError` flows to `errorHandler` last in middleware order, stripping internal stack traces from client JSON (and reporting unexpected `500` errors to Sentry if configured).

---

## 2. Likely CTO Questions & Honest Answers

### Q1: How does the Node.js event loop handle CPU-heavy work like password hashing?

- Node.js handles HTTP I/O cleanly on a single event loop thread, **but CPU-bound work blocks the loop if run synchronously**.
- In [auth/service.ts](../apps/api/src/modules/auth/service.ts), we deliberately use **`await bcrypt.hash(password, 12)`** (and `await bcrypt.compare(...)`), which delegates `cost = 12` Blowfish rounds off the main event loop onto Node/libuv's worker thread pool (`crypto`/async callbacks), keeping concurrent API requests responsive.

### Q2: Why does middleware order matter in Express, and why is `errorHandler` last?

- Express executes middleware in strict registration order in [app.ts](../apps/api/src/app.ts):
  1. `trust proxy` MUST come before rate limiters (`req.ip` would otherwise return the proxy's IP).
  2. `cookieParser()` MUST come before `requireAuth` (`req.cookies.tn_access` doesn't exist without it).
  3. On routes: `requireAuth` comes before `blockDemoUsers`, `demoWriteRateLimiter`, and controllers because `req.authUser` isn't populated yet!
  4. `notFoundHandler` and the 4-arg `errorHandler(err, req, res, next)` sit **at the very bottom** after all routes — Express only forwards `next(err)` to middleware registered _after_ the throwing route.

### Q3: How do refresh token rotation and concurrent refreshes work?

- Every `/auth/login` or `/auth/refresh` issues a new 15-minute access JWT and a new random 30-day refresh token stored only as its **SHA-256 hash** in Postgres (`RefreshToken`).
- **Reuse detection:** If an attacker steals and replays an already-revoked refresh token, `refreshSession()` sees `revokedAt !== null`, revokes **all active refresh tokens for that user**, and rejects the request (`401 INVALID_REFRESH_TOKEN`).
- **Concurrent refresh race:** Without client coordination, 2 tabs/fetches firing when JWT expires would send the same old refresh token twice -> triggering reuse detection! Our client `apiFetch()` prevents this with a shared module-level `refreshPromise` mutex (`tryRefreshSession`), so simultaneous `401`s wait on **one** `/auth/refresh` call and then retry cleanly.

### Q4: How do you avoid N+1 database queries?

- Instead of looping over ideas or reports and querying relations per row, services use **Prisma `include` / nested `select`** and parallel `Promise.all` (`getIdeaFeedback`, `loadIdeaReportData`, `admin/routes.ts` batching ID lookups with `in: [...]` + `Map`).
- Feed matching (`IdeaMatch`) precomputes match scores on write so `/feed/matched` executes one indexed query with `_count` aggregations instead of scoring hundreds of users on every page load.

### Q5: How are database indexes and transactions used?

- **Indexes:** GIN indexes on `searchVector` (`Idea`, `User`), composite `[status, visibility, category]` on `Idea`, `[testerId, score]` on `IdeaMatch`, `[userId, readAt]` on `Notification`, and `[isDemoContent, demoSessionId]` across demo-isolated models.
- **Transactions (`prisma.$transaction`):** Used anywhere partial writes would leave inconsistent state — email verification (`emailToken` + `user`), idea editing (`deleteMany` + nested updates), deleting an idea (`contentReport` cleanup + `idea.delete`), structured reviews + custom answers, check-in submit + reaction upsert, and nightly demo cleanup.

### Q6: How do your cookies defend against XSS vs. CSRF?

- **XSS defense:** Auth tokens (`tn_access`, `tn_refresh`, `tn_demo_sid`) live in **`httpOnly: true` cookies**, never `localStorage` or `sessionStorage` — JavaScript cannot read or exfiltrate them even if an injection ever occurred. Helmet enforces strict security headers too.
- **CSRF defense:** Cookies use **`sameSite: 'lax'`** (first-party via Vercel Option A rewrite in prod), combined with strict CORS (`origin: allowedOrigins`, `credentials: true`) and an explicit CSRF state cookie (`tn_oauth_state`) on OAuth callbacks. Write requests also require JSON payloads / non-GET methods.

### Q7: What would you change first for 10,000+ concurrent users?

1. Move `express-rate-limit` counters from Node memory into **Redis / Upstash** so multiple API containers share limits.
2. Split `pg-boss` background workers (`ai-research-report`, hourly `checkin-reminders`, nightly `demo-reset`) into a **separate worker process**, and queue `computeMatchesForIdea` asynchronously instead of inline on `publish`.
3. Add **Neon read replicas** for heavy read queries (`/ideas`, `/report`, `/search`) and short-TTL caching on hot feeds.
   _(See [SCALING.md](./SCALING.md) for the full table.)_
