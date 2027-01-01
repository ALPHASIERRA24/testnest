# TestNest — Launch Readiness Plan (after M9)

> **For the AI agent (Google Antigravity):** TestNest is built up to M9. This file is the next job: make it **clean, correct, live on the internet, and easy for a CTO to try in one click**. Read it fully before changing anything. Work through milestones **L1 → L5** in order. Follow the working rules in Section 1 at all times.

---

## 0. Why this plan exists

The owner (Aditya) will present TestNest to a startup CTO who is deciding whether to hire him for Node.js work. The CTO will:

1. open the live link and click around,
2. read the README and the docs,
3. open the code on GitHub,
4. ask the owner to explain how things work.

So the goal now is **quality, not new features**. Every task below makes the project more correct, more trustworthy, or easier to understand.

**Do not add new product features** (no payments, investors, follows, Idea of the Day, etc.) unless this file says so.

---

## 1. Working rules (same spirit as plan.md)

1. **One milestone at a time, in order.** Finish L1 completely (acceptance criteria met, tests green, committed) before starting L2.
2. **Explain as you go.** After each milestone, append a section to `docs/LEARNING.md`: what changed, which files, the concepts involved in plain words, and how the owner can check it himself.
3. **The owner is new to Node.js.** Whenever a step needs something from him (an account, a key, a setting in a website dashboard, a decision), stop and give exact steps: what, why, where to click, what to copy, where to paste it (file + variable name), and how to check it worked. Then wait for him.
4. **Never delete or rename anything you're unsure about.** List it, say why you think it's unused, and ask first.
5. **Don't change the stack.** Keep Express, Prisma, React, Vite, TanStack Query, pg-boss, Neon. Only the upgrades listed here.
6. **Keep docs true.** Any change that makes `README.md`, `plan.md`, `TECH_ARCHITECTURE_SPEC.md` or `docs/` wrong must be fixed in the same commit.
7. **Small commits** with clear messages, e.g. `fix(l2): trust proxy for rate limiter behind Render`.
8. **When something fails,** show the key error line, explain it in plain words, then fix it. If the same fix fails twice, try a different approach and explain why.
9. **Secrets never go in code, logs, commits or docs.** Only in `.env` files and hosting dashboards.

---

## 2. Milestones at a glance

| #      | Milestone                | Done when                                                            |
| ------ | ------------------------ | -------------------------------------------------------------------- |
| **L1** | Clean-up and consistency | Repo is tidy, safe to make public, and docs match the code exactly   |
| **L2** | Production fixes         | The known bugs that break a live demo are fixed and tested           |
| **L3** | Demo experience          | A visitor sees real-looking content and can try the app in one click |
| **L4** | Proof of quality         | API docs, end-to-end test, stronger tests, README and decision docs  |
| **L5** | Go live                  | Live on the internet, smoke-tested, with a demo-day checklist        |

---

## 3. L1 — Clean-up and consistency

**Goal:** a CTO opening the repo sees a clean, honest, professional project.

### Tasks

1. **Push and back up.** Check `git status` and `git log origin/main..HEAD`. If there are unpushed commits, tell the owner and push them (with his OK) before changing anything.
2. **.gitignore.** Make sure it covers, at every level: `node_modules/`, `dist/`, `build/`, `coverage/`, `.env`, `.env.*` (but **not** `.env.example`), `apps/api/.env`, `apps/web/.env*`, `*.log`, `.DS_Store`, `playwright-report/`, `test-results/`. Run `git ls-files | grep -i env` and confirm no real `.env` file is tracked. If one is tracked, `git rm --cached` it and tell the owner.
3. **Secret scan of the whole history.** Run `npx gitleaks detect --source . --redact` (or the gitleaks binary). If any real secret was ever committed, **do not just delete it**: tell the owner which key it is, and walk him through **rotating** (regenerating) it in that provider's dashboard. Only then consider history cleanup.
4. **Tidy the repo root into clear folders.** The root should hold only what a project needs there (`apps/`, `packages/`, `docs/`, `.github/`, `.husky/`, `package.json`, `package-lock.json`, config files, `README.md`, `LICENSE`, `.env.example`, `.gitignore`, `.nvmrc`). Move the rest:
   - **Planning and build docs → `docs/planning/`:** `plan.md`, `launch-plan.md`, `TECH_ARCHITECTURE_SPEC.md` (or keep the spec in `docs/` if the README links it), any milestone or "how to execute" notes, and the architecture slide notes. Keep `docs/milestones/` and `docs/LEARNING.md` where they are, or move milestones under `docs/planning/` if that's cleaner.
   - **Brand and design files → `docs/brand/`:** `TESTNEST_BRAND.md` and the `testnest-final-brand/` folder. First search the code: if the web app imports any image, logo or font from `testnest-final-brand/`, move only those files into `apps/web/src/assets/` (or `apps/web/public/`) and update the imports; the rest goes to `docs/brand/`.
   - **`neon.ts`:** find out what it is (a database helper? a one-off script?) and whether anything imports it. If the app uses it, move it to the right place in `apps/api/src/` (e.g. `lib/` or `scripts/`). If nothing uses it, ask the owner, then delete it or move it to `docs/archive/`.
   - **`.neon`:** probably a local settings file created by Neon's command-line tool. If so, it's personal to this machine: add `.neon` to `.gitignore` and untrack it (`git rm --cached .neon`). Don't delete the owner's local copy.
   - Any other stray file: explain what it is and propose a home.
     After moving, search the whole repo for links to the old paths (README, docs, scripts, package.json, CI) and fix every one. Run the full build and tests. Show the owner the before-and-after root folder list, and wait for his OK before the commit.
5. **Password hashing, one story.** Find which library actually hashes passwords (`bcryptjs` is in `apps/api/package.json`; some docs say Argon2). Keep the one in use, remove any unused one from `package.json`, and update every doc to name the real one. Add one line to the decisions doc (L4) on why it was chosen, including that `bcryptjs` is pure JavaScript and runs on the main thread, with the cost factor used.
6. **Env variable names, one story.** The code uses `DATABASE_URL_TEST` (per the spec); some docs say `TEST_DATABASE_URL`. Search every file and doc, make them all match the code, and update `.env.example`.
7. **Express types.** `apps/api` uses Express 4. Make `@types/express` match the major version (`^4`). Do **not** upgrade to Express 5 in this plan. Run `npm run typecheck` after.
8. **Node version → current LTS.** Node 20 is past its end of life. Move to **Node 22 LTS**:
   - root `package.json`: `"engines": { "node": ">=22" }`
   - add a `.nvmrc` with `22`
   - `.github/workflows/ci.yml`: `node-version: 22`
   - run the full test suite on Node 22 and fix anything that breaks.
     Tell the owner exactly how to install Node 22 on his machine and check it with `node -v`.
9. **Unused dependencies.** Run `npx depcheck` in each workspace. Report anything unused; remove only what is clearly unused (ask if unsure).
10. **Docs hygiene.** Remove local machine paths (like `d:\TestNest`) from all docs. Make sure `TECH_ARCHITECTURE_SPEC.md` matches the code after every change in this plan (it claims to be exact, so it must be).
11. **Licence.** Add a `LICENSE` file with **AGPL-3.0** and the licence field in the root `package.json`.

### Acceptance criteria

- `git status` is clean and everything is pushed.
- The repo root is tidy: planning docs are in `docs/planning/`, brand files in `docs/brand/` (or the web app's assets), and every link to a moved file still works.
- gitleaks reports nothing, or every finding was rotated and explained.
- `npm ci && npm run build && npm run lint && npm run typecheck && npm test` all pass on Node 22.
- No doc contradicts the code on hashing, env names, versions or paths.

---

## 4. L2 — Production fixes

**Goal:** fix the things that would break or embarrass a live demo.

### Tasks

1. **Trust proxy (critical).** Behind Render (and Vercel, if used), every request reaches Express through proxies. Without `trust proxy`, `express-rate-limit` sees one IP for everyone, so the 10-per-minute login limit is shared by **all users**.
   - Add an env var `TRUST_PROXY_HOPS` (number, default `0` locally) and in `createApp()`: `app.set('trust proxy', env.TRUST_PROXY_HOPS)`.
   - Production value depends on L2.2: `1` if the browser talks to Render directly, likely `2` if requests go through a Vercel rewrite first. **Verify in production**, don't guess: temporarily log `req.ip` and `X-Forwarded-For` on `/api/v1/health` (remove after checking) and confirm `req.ip` is the visitor's real IP.
   - Add a test proving two different client IPs get separate rate-limit counters.
2. **Login cookies that work in every browser (critical).** If the website (Vercel) and API (Render) are on different sites, Safari and other browsers can block the login cookies, so login silently fails. Implement **Option A** unless the owner chooses B:
   - **Option A (default, no domain needed): Vercel rewrite.** The browser only ever talks to the Vercel site; Vercel forwards `/api/*` to Render. Cookies become first-party. Add `apps/web/vercel.json`:
     ```json
     {
       "rewrites": [
         { "source": "/api/:path*", "destination": "https://<render-api-host>/api/:path*" },
         { "source": "/(.*)", "destination": "/index.html" }
       ]
     }
     ```
     The web app then calls relative URLs (`/api/v1/...`), so `VITE_API_URL` is empty in production. Set `API_URL` and the OAuth callback URLs to the **Vercel** address.
   - **Option B: own domain.** `testnest.in` (web) and `api.testnest.in` (API) are the same site, so cookies work. Needs a domain purchase and DNS setup; walk the owner through it if he picks this.
   - Cookie settings in production: `httpOnly: true`, `secure: true`, `sameSite: 'lax'`, path `/`. Locally keep `secure: false`.
   - Ask the owner which option before building it; default to A if he has no preference.
3. **AI model names.** `aiService.ts` defaults to `gemini-2.0-flash`, `gpt-4o-mini` and `claude-3-5-haiku-latest`, which may be retired. Make defaults come only from env (`AI_MODEL`), check the chosen provider's current docs for a supported model, and set it in `.env.example` with a comment. Then generate one AI summary and one research report end to end and confirm they work. If no AI key is set, the feature must show its friendly "not configured" state.
4. **Cookie and security check.** Confirm in production mode: CORS allows only the real web origin; `helmet` is on; the error handler hides stack traces; `/health` doesn't leak secrets or versions.
5. **Smaller first download.** The main JS file is ~575 kB. Use `React.lazy()` + `Suspense` for heavy routes (report page, idea editor, admin, settings). Show the new chunk sizes from `npm run build` before and after in `docs/LEARNING.md`.
6. **Error tracking (optional, env-gated).** Add Sentry to API and web, enabled only when `SENTRY_DSN` / `VITE_SENTRY_DSN` is set. If unset, nothing changes. Never send passwords, tokens or cookies to Sentry.

### Acceptance criteria

- Rate-limit test with two IPs passes; `trust proxy` is configurable.
- Login works with cookies through the chosen option (verified for real in L5).
- One AI summary and one research report succeed with a current model, or show "not configured" cleanly.
- Build output shows the main chunk clearly smaller.
- All tests pass.

---

## 5. L3 — Demo experience

**Goal:** a CTO who opens the link sees a living product and can try it in one click, without signing up.

### Tasks

1. **Public browsing.** Make these readable without login, showing only **PUBLIC + LIVE** data (private ideas stay locked exactly as now):
   - `GET /api/v1/ideas` (Explore) and `GET /api/v1/ideas/:id` for public ideas (use `optionalAuth`)
   - the Explore and idea detail pages in the web app (guests see a "Sign in to react or review" prompt instead of action buttons)
   - shared reports `/r/:token` (already public)
     Keep everything that writes data behind login. Add tests: guests can read public ideas; guests get 403 on private ideas; guests can't write.
2. **"Try the demo" button.** Only when `DEMO_MODE=true`:
   - `POST /api/v1/auth/demo-login` with body `{ "as": "founder" | "tester" }` signs in as `demo_founder` or `demo_tester` and sets the normal cookies. Rate-limited.
   - Demo accounts **cannot** change email or password, delete the account, export data, or use admin.
   - Demo accounts also **cannot** do anything that costs money or reaches real people: no media uploads (Cloudinary), no AI summaries or research reports (AI costs), no emails sent, no share links, no content reports.
   - Demo accounts **can** try the core actions (react, review, comment, join a test, post a draft idea), but with tight limits: at most 10 writes per hour per visitor IP, and anything a demo account writes is visible **only to that same demo session**, never to real users or other visitors. Store it with a `isDemoContent` flag and filter it out of every public list, feed, search and report.
   - Every blocked action returns a clear `403 DEMO_RESTRICTED` with a friendly message in the UI: "Sign up to do this for real."
   - A thin banner in the web app: "You're exploring a demo account. Data resets daily."
   - Buttons on the home page: **Try as a founder** and **Try as a tester**.
   - When `DEMO_MODE` is not `true`, the route returns 404 and the buttons are hidden.
3. **Realistic demo data.** Create `npm run seed:demo` (idempotent: safe to run many times):
   - about 12 founders, 40 testers with varied profiles (age groups, cities, professions, life stages, interests, problems)
   - about 25 ideas across sectors, both tracks, some private, mostly LIVE, a few CLOSED
   - reactions, structured reviews (that pass the quality rules), comments, helpful ratings, check-ins with realistic drop-off, and at least 3 ideas with a full human report (some above the 40% "very disappointed" mark, some below)
   - `demo_founder` owns at least 3 ideas with good reports; `demo_tester` has a full matched feed and a joined prototype test with one check-in due
   - all text written to sound like real Indian founders and students; no real people's names or brands
4. **Daily reset (required).** A pg-boss cron job at 03:00 IST that deletes all `isDemoContent` rows and restores the seeded demo data, only when `DEMO_MODE=true`. Add an admin-only button to run it on demand (useful right before the CTO demo).
5. **Guests stay read-only.** Re-check every write route (`POST`, `PUT`, `PATCH`, `DELETE`) still uses `requireAuth`, and every route that creates content also uses `requireVerifiedEmail` and a rate limiter. Add one test that loops over all write routes as a guest and expects `401`.

### Acceptance criteria

- In a private browser window with no account: Explore shows ideas, an idea page opens, a shared report opens.
- "Try as a tester" lands on a full matched feed in one click; "Try as a founder" lands on a dashboard with reports.
- Demo accounts are blocked from account changes, uploads, AI, emails and share links (tests prove it).
- Content written by a demo session never appears to anyone else (tests prove it), and the daily reset clears it.
- A guest gets `401` on every write route (one looping test proves it).
- With `DEMO_MODE` off, none of this is reachable.

---

## 6. L4 — Proof of quality

**Goal:** give the CTO evidence that the engineering is solid, and give the owner material to explain it.

### Tasks

1. **API docs at `/docs`.** Generate an OpenAPI spec from the existing Zod schemas (e.g. `@asteasolutions/zod-to-openapi`) and serve Swagger UI at `/docs` (`swagger-ui-express`). Cover at least auth, ideas, feed, feedback, check-ins and reports. Mark which routes need login. Disable "Try it out" for write routes in production.
2. **End-to-end test (Playwright).** One golden-path test, run in CI against a test database: sign up → (verify email via `testOutbox`) → onboarding → post and publish an idea → a second, matched tester sees it in the feed → leaves a review → founder opens the report and sees it. Add `npm run test:e2e`.
3. **Stronger tests on risky parts.** Add tests for:
   - refresh token rotation, including reuse of an old refresh token (must fail)
   - two refreshes at the same time (the web's single-flight lock; API behaviour stays correct)
   - private idea lock: not matched → 403; matched but terms not accepted → no secret fields in the JSON; accepted → full idea
   - `scoreMatch` edge cases: all "Anyone", nothing matching, exactly 60
   - review quality rules: too fast, repeated characters, duplicate content hash
   - rate limiting per IP (from L2)
     Turn on coverage (`vitest --coverage`) and put the total in the README.
4. **README.md (the front door).** Rewrite it with: one-line pitch and tagline ("TestNest. Where ideas get tested before they fly."), **live link**, **Try the demo** instructions, 3–4 screenshots or a short GIF, the feature list, the tech stack, an architecture diagram (Mermaid), "Run it locally in 5 commands", the test and CI badges and coverage number, the project structure, and links to the docs below.
5. **`docs/DECISIONS.md`.** Short architecture decision records, one per decision, each with _context → decision → why → trade-off_:
   Express + Prisma; npm workspaces monorepo with a shared Zod package; Neon PostgreSQL; JWT access token + rotating refresh token in httpOnly cookies; the password hashing library; pg-boss instead of Redis/BullMQ; precomputed `IdeaMatch` instead of scoring on every read; direct-to-Cloudinary signed uploads; Postgres full-text search instead of a search service; grounded AI with a URL allowlist; the Vercel rewrite (or domain) for cookies.
6. **`docs/SCALING.md` (owning the weak spots).** Plain-language list of current limits and how to grow past them: in-memory rate limiter → Redis/Upstash when there's more than one API instance; pg-boss workers → separate worker service; read replicas or caching for the feed; CDN for images (already Cloudinary); monitoring and alerts; database backups (Neon point-in-time restore). This shows maturity: the owner can say "here's where it breaks, and here's my plan".
7. **`docs/WALKTHROUGH.md` (for the owner).** A study guide for the interview: one request traced end to end (browser → `apiFetch` → middleware → controller → service → Prisma → back), then likely questions with short honest answers: the Node event loop and why CPU-heavy work (like password hashing) matters, middleware order and why the error handler is last, refresh rotation and concurrent refresh, N+1 queries and how Prisma `include` helps, indexes and transactions, CSRF vs XSS and how the cookies defend, and "what would you change for 10,000 users?".

### Acceptance criteria

- `/docs` shows the API locally and in production.
- `npm run test:e2e` passes locally and in CI.
- New tests pass; the coverage number is in the README.
- README, DECISIONS, SCALING and WALKTHROUGH exist, are accurate and readable by a non-expert.

---

## 7. L5 — Go live

**Goal:** TestNest running publicly, tested, with a checklist for demo day. Walk the owner through every dashboard step (rule 3).

### Tasks

1. **Database (Neon).** Create a `main` branch for production in the existing project. Copy its pooled connection string (`DATABASE_URL`) and direct one (`DIRECT_URL`). Run `npx prisma migrate deploy` against it. Then run `npm run seed:demo` against it (demo data only, never test data).
2. **API (Render).** Create a Web Service from the GitHub repo:
   - Node 22, root directory and build command for the API workspace (e.g. `npm ci && npm run build -w apps/api`), start command (e.g. `node apps/api/dist/server.js`); adjust to the real scripts
   - pre-deploy command: `npx prisma migrate deploy` for the API
   - health check path: `/api/v1/health`
   - env vars: everything in `.env.example` for production, plus `NODE_ENV=production`, `TRUST_PROXY_HOPS` (from L2), `DEMO_MODE=true`, strong random `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` (show the owner how to generate them)
   - **Plan:** Render's free tier may put the service to sleep when idle, which makes the first visit slow and stops the hourly check-in job. Check Render's current plans and recommend an always-on plan at least for the interview period. The owner decides.
3. **Web (Vercel).** Import the repo, root `apps/web`, Vite preset, Node 22. With Option A, the `vercel.json` rewrite points at the Render URL and `VITE_API_URL` stays empty. Set `VITE_SENTRY_DSN` if using Sentry.
4. **Sign-in providers and email.** Update the Google, GitHub and LinkedIn callback URLs to the production address (the Vercel URL with Option A). In Resend, verify a sending domain if the owner has one; otherwise explain the limits of test mode and keep email-based steps working for demo accounts.
5. **Smoke test, for real, in production.** Check each and write the result in `docs/LAUNCH_CHECK.md`:
   - home page loads fast on mobile and desktop
   - guest can browse Explore and open a public idea
   - Try as tester / Try as founder both work
   - sign up with email, verify, onboard, log out, log in again (in Chrome **and** Safari or an iPhone)
   - Google login works
   - post and publish an idea with an image upload
   - leave a review from another account and see it in the founder's report
   - AI summary works (or shows "not configured")
   - `/docs` opens; `/api/v1/health` is green
   - `req.ip` shows real visitor IPs (then remove the temporary log from L2)
   - rate limit: 11 quick wrong logins from one device are blocked, another device still works
6. **Demo-day checklist** in `docs/LAUNCH_CHECK.md`: open the site 10 minutes before (wakes a sleeping service), have both demo buttons ready, a backup screen recording of the full flow in case the internet fails, the README and `/docs` open in tabs, and the WALKTHROUGH notes nearby.

### Acceptance criteria

- Public URL works end to end, including in Safari.
- Every smoke test item is ticked in `docs/LAUNCH_CHECK.md`.
- The README's live link and demo instructions work for a stranger.

---

## 8. Owner checklist (what Aditya needs ready)

| Needed for    | Item                                                                                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L1            | Node 22 installed (`node -v`), Git access to push                                                                                                                                 |
| L2            | Decision: Option A (Vercel rewrite, no domain) or Option B (own domain); an AI provider key if AI is to be shown                                                                  |
| L2 (optional) | Sentry account (free tier)                                                                                                                                                        |
| L5            | Neon, Render and Vercel accounts (sign in with GitHub); access to the Google, GitHub and LinkedIn developer consoles to update callback URLs; Resend account; optionally a domain |

---

## 9. Change log

- 2026-12-31: Created after the M9 review. Covers clean-up, production fixes (trust proxy, cross-site cookies, Node 22, AI models), demo mode, quality proof (OpenAPI, Playwright, tests, decision docs) and going live.
- 2026-12-31: L1 now tidies the repo root: planning docs into `docs/planning/`, brand files into `docs/brand/`, and a check of `neon.ts` and `.neon`.
- 2026-12-31: Tightened demo safety in L3: demo accounts can't upload, use AI, send emails or share; demo writes are rate-limited and visible only to their own session; daily reset is required; guest write routes are tested.
- _(agent: record any change to this plan here, with the date and reason)_

---

## Starting prompt for the agent

> Read `launch-plan.md` fully, then `plan.md` and `TECH_ARCHITECTURE_SPEC.md` for context (after L1 they will live in `docs/planning/`). Start **L1 only**. First, list what you found for each L1 task (especially unpushed commits, tracked env files, leftover files, the hashing library and env variable names) and what you plan to change. Wait for my OK, then do it, write the L1 lesson in `docs/LEARNING.md`, commit, and stop so I can review before L2.
