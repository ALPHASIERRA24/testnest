# TestNest — Build Plan

> **For the AI agent (Google Antigravity):** This file is the single source of truth for building TestNest. Read it fully before writing any code. Build milestone by milestone, in order (Section 15). Follow the working rules in Section 1 at all times.

---

## 0. What we are building

**TestNest** is an open source web platform where founders post a startup idea or a prototype, and their **real target audience** tests it and gives honest, structured feedback. Founders get a clear report: a human report from real testers plus an AI research report.

**One line:** _Know if your startup will work before you build it._

**Why it exists:** 42% of failed startups said there was no market need for what they built (CB Insights). Founders usually ask friends and family, who are kind, not honest. Existing tools fall short. Quick-vote sites (e.g. Piqd) give a one-tap score from random visitors. AI tools give estimates with no real people involved.

**What makes TestNest different:**

1. **Matching.** Each idea reaches testers whose profile fits its target audience.
2. **Depth over votes.** A quick reaction, then a short structured form that asks _why_.
3. **Two tracks.** A quick _Theory test_ for raw ideas (1–2 weeks). A _Prototype test_ with check-ins over 30–60 days.
4. **Dual report.** A human report (real testers, retention, quotes) plus an AI market research report (labelled as an estimate, with sources).
5. **Honest testers.** Quality rules, founder ratings and a tester reputation score.
6. **A daily habit.** Matched feed, Idea of the Day, streaks, follows, a digest, and updates showing testers their feedback mattered.

**Owner:** Aditya. **Goal:** (a) show real skill in Node.js, React and TypeScript, and (b) grow into a real product. Code quality and clarity matter as much as features.

**Tagline:** _TestNest. Where ideas get tested before they fly._ Use it in the site header, landing page hero, page titles, emails and social previews.

**Positioning:** _The most trustworthy startup feedback in India._ Every feature should support that promise. The code is open source, so it can be copied. TestNest's real edge is its verified tester community and the quality of its reports, so protect those first.

---

## 1. Working rules for the agent

1. **Build in milestones (Section 15), in order.** Finish one milestone, including its acceptance criteria, before starting the next. Don't jump ahead.
2. **Teach as you build.** After each milestone, append a section to `docs/LEARNING.md` that explains:
   - what was built and which files matter,
   - the key Node/React/TypeScript concepts used (e.g. middleware, async/await, Prisma relations, React Query caching), each in 2–4 plain sentences,
   - 2–3 things the owner should try changing to learn,
   - search terms for good YouTube or docs topics on those concepts.
3. **Explain before big changes.** If something in this plan seems wrong or impossible, stop and explain the problem. Propose an alternative and wait for approval. Never silently change the tech stack.
4. **Small, working steps.** The app must run after every milestone. Commit after each milestone with a clear message (`feat(m3): idea posting with media upload`).
5. **Type safety everywhere.** TypeScript strict mode in both apps. Validate every API input with Zod. Share types and schemas through a `packages/shared` workspace.
6. **Tests.** Every API module gets integration tests (Vitest + Supertest). Critical user flows get Playwright end-to-end tests (Milestone 13).
7. **Secrets.** All keys go in `.env` files that are never committed. Keep `.env.example` up to date.
8. **Readable code over clever code.** Use clear names, short functions, and comments only where the _why_ isn't obvious.
9. **Keep this plan current.** If a decision changes, update `plan.md` and note it in Section 19.
10. **Never invent data in AI outputs.** AI features must cite sources or clearly say they are estimates (Section 10.2).
11. **When you need something from the owner, stop and spell it out.** The owner is new to Node.js. Whenever a step needs something installed, an account created, a key pasted or a setting changed, stop and give:
    - **What** is needed and **why**, in one or two plain sentences.
    - **Exact steps:** the download link or the command to run (for Windows, macOS and Linux if they differ), which website page to open, which buttons to click, and which values to copy.
    - **Where it goes:** the file and the exact variable name (e.g. `apps/api/.env` → `GOOGLE_CLIENT_ID=...`).
    - **How to check it worked:** a command or URL and the expected result.
      Then wait for confirmation before continuing. Section 2.1 lists everything needed and when.
12. **When something fails, explain it before fixing it.** Show the key line of the error, explain what it means in plain words, then fix it or tell the owner the exact fix. If the same error happens twice, step back and try a different approach instead of repeating it. Check Section 2.2 (common problems) first.
13. **New packages:** before installing any package not listed in Section 2, say what it is for. Always install with the workspace flag (e.g. `npm install zod -w apps/api`) so it lands in the right app.

---

## 2. Tech stack (locked)

| Layer                    | Choice                                                                                                                                                                 | Why                                                   |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Language                 | TypeScript (strict) everywhere                                                                                                                                         | Catches mistakes early, shows professional skill      |
| Monorepo                 | npm workspaces: `apps/api`, `apps/web`, `packages/shared`                                                                                                              | One repo, shared types                                |
| Backend                  | **Node.js 20+ with Express** (a separate API, not Next.js API routes)                                                                                                  | Makes the Node skills clearly visible                 |
| Validation               | Zod (shared between API and web)                                                                                                                                       | One schema, both sides                                |
| Database                 | PostgreSQL 16                                                                                                                                                          | Relational data, strong queries                       |
| ORM                      | Prisma                                                                                                                                                                 | Clean schema, migrations, typed queries               |
| Auth                     | Email + password (bcrypt), Google, GitHub, LinkedIn (OpenID Connect) via Passport or openid-client. Sessions as JWT in httpOnly cookies, with refresh tokens.          | Secure, standard                                      |
| Background jobs          | pg-boss (Postgres-based queue, no Redis needed)                                                                                                                        | Check-in reminders, digests, AI jobs, Idea of the Day |
| File uploads             | Cloudinary (images and short videos), uploaded directly from the browser with a signed preset                                                                          | No file hosting on our server                         |
| Email                    | Resend (fallback: Nodemailer with SMTP)                                                                                                                                | Verification, reminders, digests                      |
| AI                       | Provider-agnostic `AiService` interface; the provider and model come from env (Gemini, OpenAI or Anthropic)                                                            | Swap providers freely                                 |
| Web research (AI report) | Tavily search API (or the provider's built-in web search), behind a `SearchService` interface                                                                          | Sourced market research                               |
| Payments                 | Razorpay in **test mode**                                                                                                                                              | India-first; real payments later                      |
| Frontend                 | React 18 + Vite + TypeScript, React Router                                                                                                                             | Fast, clear SPA                                       |
| Data fetching            | TanStack Query                                                                                                                                                         | Caching, loading states                               |
| Forms                    | React Hook Form + Zod resolver                                                                                                                                         | Shared validation                                     |
| UI                       | Tailwind CSS + shadcn/ui + lucide-react icons                                                                                                                          | Clean, minimal, accessible                            |
| Motion                   | Framer Motion (subtle only)                                                                                                                                            | Premium feel                                          |
| Charts                   | Recharts                                                                                                                                                               | Report charts                                         |
| Testing                  | Vitest, Supertest, React Testing Library, Playwright                                                                                                                   | Full coverage of key flows                            |
| Quality                  | ESLint, Prettier, Husky + lint-staged                                                                                                                                  | Consistent code                                       |
| Logging                  | pino (API)                                                                                                                                                             | Structured logs                                       |
| Security                 | helmet, cors (allow-list), express-rate-limit, csurf-style double-submit token or SameSite=strict cookies                                                              | Basic hardening                                       |
| API docs                 | OpenAPI generated from Zod (zod-to-openapi), served at `/docs`                                                                                                         | Shows professionalism                                 |
| Database hosting (dev)   | **Neon** cloud PostgreSQL, free tier, from day one: one branch for `dev`, one for `test`, and later `main` for production. No Docker or local Postgres install needed. | Nothing to install; same database type as production  |
| Deploy                   | API on Render, web on Vercel, DB on Neon (all free tiers)                                                                                                              | Live demo link                                        |
| CI                       | GitHub Actions: lint, typecheck, test on every push (tests use GitHub Actions' built-in PostgreSQL service, so nothing runs on the owner's machine)                    | Professional workflow                                 |
| Licence                  | AGPL-3.0 (open source; copies run as a service must stay open)                                                                                                         | Protects the project                                  |
| Search                   | PostgreSQL full-text search (`tsvector` columns + GIN index)                                                                                                           | No extra service needed                               |

### 2.1 Setup checklist (what the owner needs, and when)

The agent must walk the owner through each item when its milestone starts, following rule 11. Everything has a free tier.

| Needed for | Item                                                                                                        | Where                                                                                                                                                                                                                   | What goes in `.env`                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| M0         | **Node.js 20 LTS** (includes npm)                                                                           | nodejs.org → LTS installer. Check: `node -v` shows v20+                                                                                                                                                                 | —                                                                                       |
| M0         | **Git**                                                                                                     | git-scm.com. Check: `git --version`                                                                                                                                                                                     | —                                                                                       |
| M0         | **Neon** (cloud PostgreSQL)                                                                                 | neon.tech → sign in with GitHub → create project `testnest` (region: AWS Asia Pacific, Singapore, closest to India) → create branches `dev` and `test` → copy each branch's connection string (with `?sslmode=require`) | `DATABASE_URL` (dev branch), `DATABASE_URL_TEST` (test branch)                          |
| M0         | **GitHub account + empty repo** `testnest`                                                                  | github.com                                                                                                                                                                                                              | —                                                                                       |
| M2         | **Google OAuth client**                                                                                     | console.cloud.google.com → new project → APIs & Services → OAuth consent screen (External) → Credentials → OAuth client ID (Web). Redirect URI: `http://localhost:4000/api/v1/auth/google/callback`                     | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`                                              |
| M2         | **GitHub OAuth app**                                                                                        | github.com → Settings → Developer settings → OAuth Apps → New. Callback: `http://localhost:4000/api/v1/auth/github/callback`                                                                                            | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`                                              |
| M2         | **LinkedIn app**                                                                                            | linkedin.com/developers → Create app (needs a LinkedIn Page; create a simple "TestNest" page) → Products: "Sign In with LinkedIn using OpenID Connect". Redirect: `http://localhost:4000/api/v1/auth/linkedin/callback` | `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`                                          |
| M2         | **Resend** (emails)                                                                                         | resend.com → API key. Until a domain is verified, it can only send to the account's own email, which is fine for development                                                                                            | `RESEND_API_KEY`, `EMAIL_FROM`                                                          |
| M4         | **Cloudinary** (images/videos)                                                                              | cloudinary.com → Dashboard shows cloud name and keys                                                                                                                                                                    | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`                  |
| M9         | **AI API key**                                                                                              | Google AI Studio (Gemini), OpenAI or Anthropic console                                                                                                                                                                  | `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`                                                 |
| M9         | **Tavily** (web search for the AI report)                                                                   | tavily.com → API key                                                                                                                                                                                                    | `TAVILY_API_KEY`                                                                        |
| M12        | **Razorpay (test mode)**                                                                                    | dashboard.razorpay.com → Test mode → API keys; Webhooks (needs a public URL: use the Render deploy or a tunnel such as ngrok)                                                                                           | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`                     |
| M14        | **Neon** production branch (`main`, in the project made in M0), **Render** (API + worker), **Vercel** (web) | neon.tech, render.com, vercel.com, all signed in with GitHub                                                                                                                                                            | Production env vars set in each dashboard; OAuth redirect URIs updated to the live URLs |

### 2.2 Common problems and fixes (check here first)

| Symptom                                                     | Likely cause                                                                                                  | Fix                                                                                                                                                        |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Can't reach database / `P1001` / SSL error                  | Wrong or missing connection string, missing `?sslmode=require`, or the Neon branch is asleep after inactivity | Copy the connection string again from the Neon dashboard (include `?sslmode=require`); the first query after sleep can take a few seconds, so just retry   |
| Prisma migrations hang or fail on Neon                      | Using the pooled connection string for migrations                                                             | Set `DIRECT_URL` to Neon's direct (non-pooled) connection string and add `directUrl = env("DIRECT_URL")` in `schema.prisma`                                |
| `EADDRINUSE :4000` or `:5173`                               | Another process uses the port                                                                                 | Stop the other dev server, or change `PORT` in `.env`                                                                                                      |
| `@prisma/client did not initialize yet`                     | Prisma client not generated                                                                                   | `npx prisma generate -w apps/api` (runs automatically after `npm install` via a `postinstall` script)                                                      |
| Prisma migration drift / "database schema is not in sync"   | Schema edited without a migration                                                                             | In development only: `npx prisma migrate dev`; if stuck, `npx prisma migrate reset` (wipes the dev branch's data, then reseed; never run it on production) |
| `Cannot find module` / types missing after adding a package | Installed in the wrong workspace                                                                              | Reinstall with `-w apps/api` or `-w apps/web`; restart the TypeScript server in the editor                                                                 |
| Env value is `undefined`                                    | `.env` missing, misnamed or in the wrong folder                                                               | Copy `.env.example` to `.env` in the same app folder; restart the dev server; the zod env check names the missing variable                                 |
| OAuth error `redirect_uri_mismatch`                         | Callback URL doesn't match exactly                                                                            | Copy the exact callback URL (protocol, port, path) into the provider's console                                                                             |
| Logged in but every request is 401 in production            | Cookies blocked across domains                                                                                | Production cookies need `SameSite=None; Secure`, CORS `credentials: true` with the exact web origin, and `fetch(..., { credentials: 'include' })`          |
| CORS error in the browser                                   | API origin allow-list doesn't include the web URL                                                             | Add the web URL to `WEB_URL` / the CORS allow-list                                                                                                         |
| Cloudinary upload fails with 401                            | Wrong signature or keys                                                                                       | Check the three Cloudinary env values; the signature must be created by the API, never in the browser                                                      |
| Razorpay webhook never arrives                              | Localhost isn't reachable from the internet                                                                   | Use the Render deploy or an ngrok tunnel URL as the webhook URL                                                                                            |
| Windows: scripts fail with `rm` or `export` errors          | Unix-only shell commands in npm scripts                                                                       | Use cross-platform tools (`rimraf`, `cross-env`) in all scripts                                                                                            |
| Emails don't arrive                                         | Resend test mode only sends to your own address                                                               | Use the Resend account email while testing, or verify a domain                                                                                             |

---

## 3. Folder structure

```
testnest/
├─ plan.md
├─ README.md               # what it is, screenshots, how to run, live link
├─ .github/workflows/ci.yml
├─ docs/
│  ├─ LEARNING.md          # agent appends a lesson after each milestone
│  └─ ARCHITECTURE.md      # diagram + module overview
├─ packages/shared/        # zod schemas, enums, shared types
├─ apps/api/
│  ├─ prisma/schema.prisma
│  ├─ prisma/seed.ts
│  └─ src/
│     ├─ app.ts            # express app (no listen) — testable
│     ├─ server.ts         # listen + job workers
│     ├─ config/           # env parsing with zod
│     ├─ lib/              # prisma client, logger, mailer, cloudinary, ai, search
│     ├─ middleware/       # auth, validate, error handler, rate limit
│     ├─ modules/          # one folder per domain:
│     │   auth/ users/ profiles/ ideas/ matching/ feedback/ checkins/
│     │   reports/ ai/ engagement/ notifications/ credits/ payments/
│     │   investors/ admin/
│     │   (each: routes.ts, controller.ts, service.ts, schema.ts, *.test.ts)
│     └─ jobs/             # pg-boss job handlers
└─ apps/web/
   └─ src/
      ├─ app/              # router, providers, layout
      ├─ pages/            # one folder per route
      ├─ components/       # ui (shadcn) + feature components
      ├─ features/         # hooks + api calls per domain
      ├─ lib/              # api client, utils
      └─ styles/
```

**Pattern:** route → controller (HTTP only) → service (business logic) → Prisma. Services never touch `req`/`res`.

---

## 4. Users and roles

- **Roles:** `FOUNDER`, `TESTER`, `BOTH` (chosen at onboarding, changeable later), plus `ADMIN` (set manually).
- One account, two modes. A switch in the top bar changes between **Founder mode** (my ideas, reports) and **Tester mode** (feed, my tests, reputation).
- **18+ only** (age group options start at 18–24). Required checkbox: "I confirm I am 18 or older."

---

## 5. Authentication and onboarding

### 5.1 Sign in

- Options: **Continue with Google**, **Continue with LinkedIn**, **Continue with GitHub**, and **Email + password**.
- Email sign-up requires email verification (a link via Resend) before posting or testing.
- Password rules: at least 8 characters. Hash with bcrypt (cost 12). Include a forgot/reset password flow.
- Accounts are linked by verified email. If an OAuth email matches an existing account, link the provider.
- A **"Verified" badge** goes to users who connected LinkedIn.
- Sessions: a short-lived access JWT (15 min) plus a refresh token (30 days, rotated, stored hashed in the DB), both as httpOnly, Secure, SameSite cookies.

### 5.2 Onboarding (3 steps, all required, under a minute)

1. **Role:** Founder / Tester / Both (cards with an icon and one line each).
2. **Username:** 3–30 characters, letters, numbers and underscores; live availability check.
3. **Profile:** the matching fields (Section 6). Optional: bio (max 300 characters), college, company, LinkedIn URL.

- Consent screen: terms, privacy notice (what we collect and why), and an opt-in for email notifications.
- Unlike Piqd, the profile step is **not optional**, because matching depends on it.

---

## 6. Tester profile (matching fields)

| Field                 | Type         | Values                                                                                                                                                                                |
| --------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Age group             | single       | 18–24, 25–34, 35–44, 45–54, 55+                                                                                                                                                       |
| City                  | text + state | Free text with autocomplete from a list of Indian cities; `state` stored too                                                                                                          |
| Profession            | single       | Student, Software/IT, Business/Sales, Design/Creative, Healthcare, Education, Finance, Government, Self-employed, Homemaker, Other                                                    |
| Life stage            | single       | Student, Early career, Working professional, Parent, Business owner, Retired                                                                                                          |
| Interests             | multi (1–8)  | The sector list below                                                                                                                                                                 |
| Problems I care about | multi (1–6)  | Saving money, Health & fitness, Career growth, Learning, Productivity, Mental wellbeing, Parenting, Travel, Shopping, Food, Home & living, Safety, Entertainment, Starting a business |

**Sectors** (shared by ideas and interests): Fintech, Healthtech, Edtech, Food & Beverage, D2C, SaaS, Social, Entertainment, Agritech, Logistics, AI/ML, Sustainability, Real Estate, Travel, Fitness & Wellness, Other.

All option lists live in `packages/shared/enums.ts` so they're easy to edit.

---

## 7. Posting an idea (founder)

### 7.1 Fields

- **Title** (max 80) and **one-line pitch** (max 140)
- **Problem it solves** (rich-ish text, max 1,000)
- **How it works** (max 1,500)
- **Category** (one sector) and **Stage**: Just an idea / Building / Prototype ready / Launched
- **Target audience:** picked from the same fields as the tester profile (age groups, professions, life stages, interests, problems, optional cities). Any field can be "Anyone".
- **Track:**
  - **Theory test:** duration 7 or 14 days.
  - **Prototype test:** duration 30, 45 or 60 days, plus a **prototype link** (see 7.2).
- **Custom questions:** 0–3 founder questions (short text answer, or single choice with up to 5 options).
- **Media:** up to 6 images (max 5 MB each) and 1 short video (max 60 s or 50 MB), uploaded to Cloudinary.
- **Visibility:**
  - **Public:** anyone can browse; matched testers see it in their feed.
  - **Private:** only matched testers see it, and only after accepting the confidentiality terms ("I won't copy or share this idea"). Founders see who viewed it.
  - **Public is the default.** The form explains that public ideas get more testers and feed the community; private is for founders who really need it.
- Save as **draft**, then **publish**. Ideas have statuses: `DRAFT`, `LIVE`, `CLOSED`, `HIDDEN` (by admin).

### 7.2 Prototypes are links, not files

The founder picks a type and pastes a URL. We store `prototypeType` + `prototypeUrl` and show the right button.

| Type    | Example                         | Button label    |
| ------- | ------------------------------- | --------------- |
| WEBSITE | https://myapp.com               | Open website    |
| DESIGN  | Figma prototype link            | View design     |
| ANDROID | Play Store / internal test link | Get Android app |
| IOS     | TestFlight link                 | Get iOS beta    |
| VIDEO   | YouTube / Loom demo             | Watch demo      |

Validate URLs with Zod (https only). Never host founders' app files.

### 7.3 Versions and iteration updates

- An idea can have **rounds** (`IdeaVersion`: v1, v2 …). A new round reopens testing with updated text, media or link. Reports compare rounds ("Very disappointed: 22% → 41%").
- **Iteration update:** the founder posts "Based on your feedback, we changed X." Everyone who reviewed the idea gets notified. This is a key engagement loop.

---

## 8. Matching

**Goal:** show each tester the ideas they are the real audience for.

**Score (0–100)** between a tester profile and an idea's target audience. A field set to "Anyone" counts as a full match.

| Field                 | Weight | Rule                                                                |
| --------------------- | ------ | ------------------------------------------------------------------- |
| Problems              | 25     | Overlap ratio between the tester's problems and the target problems |
| Interests vs category | 20     | Full if the idea's category is in the tester's interests, else 0    |
| Life stage            | 20     | Full if included                                                    |
| Profession            | 15     | Full if included                                                    |
| Age group             | 15     | Full if included                                                    |
| City                  | 5      | Full if included or the target is "Anyone"                          |

- **Matched** = score ≥ 60 (constant `MATCH_THRESHOLD`, easy to tune).
- **Feed order:** match score, then freshness, then fewest reviews so far (so new ideas get testers), then idea quality. Exclude the user's own ideas and ideas they already reviewed.
- Private ideas appear only to matched testers.
- **Fallback for a young platform:** if a tester has fewer than 5 unreviewed matched ideas, fill the rest of the feed with the best public ideas under a "More to explore" heading, so the feed is never empty. Matched ideas always come first.
- Implement as a pure function `scoreMatch(profile, target)` in `modules/matching`, fully unit-tested. Compute matches on publish and on profile change, and store them in an `IdeaMatch` table for fast feeds.

---

## 9. Feedback (tester)

### 9.1 Two layers

1. **Quick reaction (one tap):** USE / MAYBE / PASS. Anyone browsing can react.
2. **Structured review** (matched testers, about 2–3 minutes):
   - _What problem would this solve for you?_ (min 40 characters)
   - _What would you pay?_ (Nothing / Free only / ₹1–99 / ₹100–499 / ₹500–1,999 / ₹2,000+, per month or one-time; the founder picks which applies)
   - _What's your biggest worry or doubt?_ (min 30 characters)
   - _How would you feel if you could no longer use this?_ (Very disappointed / Somewhat disappointed / Not disappointed — the Sean Ellis question)
   - _Main benefit for you_ (one short line)
   - The founder's custom questions
   - Optional: "Notify me when this launches" (counts as a commitment signal)

### 9.2 Prototype check-ins

- A tester **joins** a prototype test. Check-ins are due at **day 7, day 14 and the final day** (the test duration).
- Each check-in: "Did you use it this week?" (yes / no + how often), a reaction, the disappointment question, "What changed for you?", and "What should they fix first?"
- Reminders by email and in-app (pg-boss scheduled jobs), sent 1 day before and on the due day.
- Retention = the share of joined testers who completed each check-in.

### 9.3 Honesty and quality rules

- Minimum answer lengths (above). Reject low-effort text: repeated characters, copy-pasted identical answers across ideas (hash check), or very fast submissions (under 45 s for a structured review; for prototypes, the tester must click the prototype link before reviewing).
- **Founders rate each review:** Helpful / Not helpful, plus an optional flag ("spam", "abusive").
- One account per person. Rate-limit reviews (max 30 per day per user).
- Low-reputation testers (Section 11.3) see fewer private ideas.

### 9.4 Comments and discussion

- Public discussion on every idea (private ideas: only people who can see the idea). Separate from structured reviews: comments are for conversation, reviews are the data.
- One level of replies. A "Founder" label on the founder's comments. Edit within 15 minutes; delete own comments.
- Sort: top (by upvotes) or newest. One upvote per user per comment.
- `@username` mentions notify the mentioned user.
- Every comment has a **Report** button; rate limit 20 comments per hour per user.
- Notifications: the founder gets new comments; a commenter gets replies to their comment.

---

## 10. Reports

### 10.1 Human report (per idea and per round)

- **Headline:** % "Very disappointed", with the 40% benchmark line, plus a sentence on what it means.
- **Reaction split:** USE / MAYBE / PASS (bar).
- **Willingness to pay** distribution (bar).
- **AI summary of feedback** (generated from the reviews only): top likes, top worries, top feature wishes, and "what to fix first" (3–5 bullets).
- **Top quotes:** the 3 most helpful reviews, word for word (ranked by founder rating, then length).
- **By audience segment:** results split by life stage, profession and age group (only segments with ≥ 3 reviews, to protect privacy).
- **Retention** (prototype tests): started → week 1 → week 2 → final (funnel chart).
- **Commitment signals:** "notify me at launch" count.
- **Round comparison** when an idea has several versions.
- **Shareable link:** a public read-only report page with an unguessable token; the founder can revoke it. It shows no tester names.
- **Export:** a print-friendly page (browser print to PDF).

### 10.2 AI research report

- Generated on demand by the founder (a background job; progress shown in the UI).
- Uses `SearchService` to find real sources, then `AiService` to write:
  - Similar products and competitors (with links)
  - Rough market size and trends (with links, or marked "no reliable source found")
  - Pricing benchmarks
  - Key risks
  - Suggested positioning
- **Every claim lists its source URL.** The report header says: _"AI estimate based on public web sources. Treat it as a starting point; the human report is the real signal."_
- Store the full output and its sources in `AiReport`. Limit: 3 reports per idea per day (cost control).
- Show both reports side by side as tabs: **Human report** | **AI research**.

---

## 11. Engagement (why testers come back)

### 11.1 Daily habit

- **Matched feed as a to-do list:** "3 ideas matched to you today", with a progress ring.
- **Idea of the Day:** one featured idea (a daily job picks a strong, recently live public idea); a one-tap reaction from the home page.
- **Streaks:** consecutive days with at least one quick reaction or review. Show the flame and count; streak freeze once a week.
- **Follow** founders and testers. "Following" tab in the feed.
- **Notifications** (in-app bell + email, user-controlled): new matches, check-in due, founder replied, iteration update on an idea you reviewed, review marked helpful, badge earned.
- **Digest email:** weekly (opt-in daily): new matches, trending ideas, your stats.

### 11.2 Rewards for testers

- **Credits:** earn credits for each structured review (+2), each check-in (+2) and each review marked helpful (+1). (Credits are used in 12.1.)
- **Badges** shown on profiles and shareable to LinkedIn: e.g. "First 10 reviews", "Top tester in Fintech", "30-day streak", "Helpful reviewer".
- **Leaderboards (Hall of Fame):** Top 10 testers (by reputation, this month and all time) and Top 10 ideas (by Very-disappointed %, minimum 10 reviews).
- **Early access and perks:** founders can attach a perk to a test (e.g. "free 3 months at launch"); testers who completed it get it in "My perks".
- **"Your feedback mattered":** iteration updates link back to the tester's review.

### 11.3 Reputation score (0–100, per tester)

`reputation = 40 × helpfulRate + 20 × completionRate + 15 × avgLengthScore + 15 × streakScore + 10 × verifiedBonus`

- `helpfulRate` = helpful ÷ rated reviews (default 0.5 until 5 ratings)
- `completionRate` = completed check-ins ÷ due check-ins
- `avgLengthScore` = clamp(average answer length ÷ 200, 0, 1)
- `streakScore` = clamp(longest streak in the last 30 days ÷ 14, 0, 1)
- `verifiedBonus` = 1 if LinkedIn is connected
- Recompute nightly (job) and on rating. Tiers: New, Trusted (≥ 60), Top (≥ 80).

---

## 12. Business features (built last)

### 12.1 Credits (give to get)

- Posting a **Theory test** costs 6 credits; a **Prototype test** costs 15 credits.
- New users start with 6 credits, so their first theory test is free.
- Credits can also be bought (12.2). All amounts are constants in `packages/shared/credits.ts`.
- A `CreditLedger` table records every change (never just a balance field). The balance = the sum of the ledger.

### 12.2 Payments (Razorpay test mode)

- Credit packs (placeholder prices, set later): 20 credits ₹199, 50 credits ₹449, 120 credits ₹999.
- Flow: create order (API) → Razorpay Checkout (web) → verify signature (API) → webhook confirms → ledger entry. Make it idempotent.
- **Rule:** if a paid test gets fewer than 5 structured reviews by its end date, refund the credits automatically.

### 12.3 Investor access

- An application form: name, firm (optional), LinkedIn (required), website, thesis (max 500), sectors, preferred stage, ticket size in lakhs (min/max).
- An admin approves or rejects it. Approved investors get an **Investor** badge and see a curated list of ideas whose founders opted in to "Show to investors", sorted by human report strength, with each idea's shareable report.
- Investors can send a "Request intro". The founder accepts or declines; on accept, both get each other's email.

---

## 13. Trust, privacy and safety

- **India DPDP Act basics:** a clear privacy notice at sign-up, consent recorded with a timestamp, use of data only for matching and reports, **download my data** (JSON) and **delete my account** (hard-delete personal data; anonymise reviews) in settings. No users under 18.
- **Idea protection:** visibility settings, confidentiality terms for private ideas, a viewer list for founders, and a timestamped idea history (proof of when it was posted).
- **Segment privacy:** never show a segment with fewer than 3 people; never show tester names on shared reports.
- **Admin panel** (`/admin`, ADMIN only): a reports queue (ideas, reviews, users flagged with **Report** buttons), hide or restore ideas and reviews, ban or unban users, approve investors, pick or override Idea of the Day, and basic stats (users, ideas, reviews per day).
- **Security:** helmet, a CORS allow-list, rate limits (auth: 10/min/IP; writes: 60/min/user), input validation everywhere, no raw SQL from user input, file type and size checks on uploads, secrets only in env.

---

## 14. Frontend: pages and design

### 14.1 Routes

| Route                                                   | Page                                                                                                                                       |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`                                                     | Landing page (logged out): hook, how it works, two tracks, report preview, CTA. Logged in: home (today's matches, Idea of the Day, streak) |
| `/login`, `/signup`, `/verify-email`, `/reset-password` | Auth                                                                                                                                       |
| `/onboarding`                                           | 3-step onboarding                                                                                                                          |
| `/explore`                                              | Browse public ideas: filters (category, stage, track), sort (trending, newest, most needed)                                                |
| `/search?q=`                                            | Search ideas (title, pitch, problem) and people (name, username); search box in the top bar with instant results                           |
| `/feed`                                                 | Tester feed: Matched / Following tabs                                                                                                      |
| `/ideas/new`, `/ideas/:id/edit`                         | Post or edit an idea (multi-step form with preview)                                                                                        |
| `/ideas/:id`                                            | Idea detail: media gallery, prototype button, quick reaction, "Start review" / "Join test"                                                 |
| `/ideas/:id/review`                                     | Structured review form                                                                                                                     |
| `/ideas/:id/checkin/:n`                                 | Check-in form                                                                                                                              |
| `/dashboard`                                            | Founder dashboard: my ideas, live stats, check-in progress                                                                                 |
| `/ideas/:id/report`                                     | Report: Human / AI research tabs, round switcher                                                                                           |
| `/r/:token`                                             | Public shared report                                                                                                                       |
| `/tests`                                                | Tester: my reviews, joined tests, check-ins due, perks                                                                                     |
| `/u/:username`                                          | Public profile: badges, reputation tier, ideas, follow button                                                                              |
| `/leaderboard`                                          | Hall of Fame                                                                                                                               |
| `/notifications`                                        | Notifications                                                                                                                              |
| `/credits`                                              | Balance, ledger, buy credits                                                                                                               |
| `/investors`, `/investors/apply`, `/investors/deals`    | Investor access                                                                                                                            |
| `/settings`                                             | Profile, matching fields, notifications, connected accounts, privacy (download / delete)                                                   |
| `/admin/*`                                              | Admin panel                                                                                                                                |

### 14.2 Design direction (details can be tuned while building)

- **Minimal and premium:** an off-white background (`#F7F6F2`), near-black text (`#121417`), one accent colour (default blue `#2448C8`, matching the pitch deck; easy to change via a CSS variable), and grey for secondary text.
- **Type:** a serif for big headings (Instrument Serif) and a clean sans for everything else (DM Sans or Inter).
- Generous white space, thin 1px borders instead of heavy shadows, rounded corners (12px), max content width about 1120px.
- **Motion:** subtle only (fade/slide 150–250 ms on page and card entry, smooth hover). Respect `prefers-reduced-motion`.
- **Mobile-first:** most users in India are on phones. A bottom tab bar on mobile (Home, Explore, Post, Tests, Profile).
- **States:** every list has loading skeletons, empty states with a helpful action, and error states.
- **Accessibility:** keyboard navigation, focus rings, alt text, contrast at least 4.5:1, labels on all inputs.
- Light theme first; a dark theme is optional later.

---

## 15. Milestones (build in this order)

Each milestone ends with: the app running, tests passing, a commit, and a `docs/LEARNING.md` entry.

| #       | Milestone                                                                                                                                                                                                                        | Done when                                                                          |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **M0**  | **Setup:** monorepo, TypeScript strict, ESLint/Prettier, Neon Postgres (dev + test branches), Prisma, Express skeleton with `/health`, Vite React app, Tailwind + shadcn, shared package, env validation, GitHub Actions CI      | `npm run dev` starts API + web; `/health` returns OK; CI green                     |
| **M1**  | **Data model:** full Prisma schema (Section 16), first migration, seed script skeleton                                                                                                                                           | Migration runs; Prisma Studio shows tables                                         |
| **M2**  | **Auth:** email sign-up/login, verification, reset, JWT cookies + refresh, Google, GitHub and LinkedIn OAuth, auth middleware, rate limits                                                                                       | Can sign up via each method; protected route works; tests pass                     |
| **M3**  | **Onboarding and profiles:** 3-step onboarding, profile settings, public profile page, username check                                                                                                                            | A new user can't reach the app until onboarding is done                            |
| **M4**  | **Ideas:** create/edit/draft/publish, target audience, tracks, prototype links, custom questions, Cloudinary media, visibility, Explore page with filters, idea detail page, full-text search for ideas and people               | A founder posts a public and a private idea with media; search finds it            |
| **M5**  | **Matching and feed:** `scoreMatch` + unit tests, `IdeaMatch` table, matched feed with "More to explore" fallback, private-idea access + confidentiality terms, viewer list                                                      | Testers see only correctly matched private ideas; the feed is never empty          |
| **M6**  | **Feedback and discussion:** quick reactions, structured review, custom answers, quality rules, founder helpful rating, comments with replies, upvotes and mentions, report/flag buttons                                         | Low-effort reviews are rejected; founders rate reviews; comment threads work       |
| **M7**  | **Founder dashboard + human report:** stats, all report sections from 10.1 except AI summary and retention, charts, shareable link, print view                                                                                   | A report renders correctly from seed data                                          |
| **M8**  | **Prototype check-ins:** join test, check-in schedule, pg-boss reminders, check-in forms, retention funnel in the report                                                                                                         | Simulated time (test helper) moves a tester through all check-ins                  |
| **M9**  | **AI features:** `AiService` + `SearchService` interfaces, AI feedback summary in the report, AI research report as a background job with sources and labelling, rate limits                                                     | Both AI outputs appear; every research claim has a source                          |
| **M10** | **Versions and iteration updates:** idea rounds, round comparison in the report, iteration update posts + notifications                                                                                                          | Testers get notified when an idea they reviewed changes                            |
| **M11** | **Engagement:** notifications (in-app + email), follows, streaks, Idea of the Day job, badges, reputation job, leaderboards, perks, digest email                                                                                 | A tester's streak, badges and reputation update correctly                          |
| **M12** | **Business:** credits ledger, give-to-get costs, Razorpay test payments + webhook, auto-refund rule, investor application, admin approval, deals page, intro requests                                                            | A full payment works in test mode; an investor gets approved and requests an intro |
| **M13** | **Admin, privacy, polish:** admin panel, data download/delete, landing page, empty/loading/error states, accessibility pass, Playwright E2E for: sign-up → onboarding → post idea → matched tester reviews → founder sees report | E2E suite passes                                                                   |
| **M14** | **Deploy + README:** Render (API + job worker), Vercel (web), Neon (DB), production env vars, seed demo data, README with screenshots, architecture diagram, live link, OpenAPI docs at `/docs`                                  | The live demo works end to end                                                     |

---

## 16. Data model (Prisma, summary)

Use `cuid()` ids, `createdAt`/`updatedAt` on every table, and enums from `packages/shared` mirrored in Prisma.

- **User:** id, email (unique), emailVerified, passwordHash?, username (unique), name, avatarUrl, role (FOUNDER/TESTER/BOTH), isAdmin, isBanned, linkedinVerified, reputation, reputationTier, currentStreak, longestStreak, lastActiveDate, consentAt, notificationPrefs (json), deletedAt?
- **Account:** userId, provider (GOOGLE/GITHUB/LINKEDIN), providerAccountId — unique(provider, providerAccountId)
- **RefreshToken:** userId, tokenHash, expiresAt, revokedAt?
- **EmailToken:** userId, type (VERIFY/RESET), tokenHash, expiresAt, usedAt?
- **Profile:** userId (1:1), ageGroup, city, state, profession, lifeStage, interests (enum[]), problems (enum[]), bio?, college?, company?, linkedinUrl?
- **Idea:** id, founderId, title, pitch, problem, howItWorks, category, stage, track (THEORY/PROTOTYPE), durationDays, prototypeType?, prototypeUrl?, visibility (PUBLIC/PRIVATE), status (DRAFT/LIVE/CLOSED/HIDDEN), showToInvestors, payMode (MONTHLY/ONE_TIME), startsAt?, endsAt?, currentVersion
- **IdeaTarget:** ideaId (1:1), ageGroups[], professions[], lifeStages[], interests[], problems[], cities[] (empty = Anyone)
- **IdeaVersion:** ideaId, number, snapshot (json of text/media/link), changeNote?
- **IdeaMedia:** ideaId, type (IMAGE/VIDEO), url, publicId, order
- **CustomQuestion:** ideaId, order, text, type (TEXT/CHOICE), options[]
- **IdeaMatch:** ideaId, testerId, score — unique(ideaId, testerId)
- **IdeaView:** ideaId, userId, viewedAt; **ConfidentialityAcceptance:** ideaId, userId, acceptedAt
- **Reaction:** ideaId, userId, versionNumber, value (USE/MAYBE/PASS) — unique(ideaId, userId, versionNumber)
- **Review:** ideaId, testerId, versionNumber, problemSolved, payBand, worry, disappointment, mainBenefit, notifyAtLaunch, durationSeconds, contentHash, helpful (null/true/false), status (VISIBLE/HIDDEN)
- **CustomAnswer:** reviewId, questionId, answer
- **TestParticipation:** ideaId, testerId, versionNumber, joinedAt, status (ACTIVE/COMPLETED/DROPPED)
- **CheckIn:** participationId, number (1/2/3), dueAt, completedAt?, usedThisWeek, frequency, disappointment, whatChanged, fixFirst
- **IterationUpdate:** ideaId, versionNumber, text
- **AiSummary:** ideaId, versionNumber, content (json), generatedAt
- **AiReport:** ideaId, status (PENDING/RUNNING/DONE/FAILED), content (json), sources (json: url, title), createdAt
- **ShareLink:** ideaId, token (unique), revokedAt?
- **Follow:** followerId, followingId — unique pair
- **Notification:** userId, type, data (json), readAt?
- **Badge:** code, name, description; **UserBadge:** userId, badgeCode, awardedAt
- **Perk:** ideaId, text; **UserPerk:** userId, perkId
- **IdeaOfTheDay:** date (unique), ideaId
- **CreditLedger:** userId, amount (+/−), reason (SIGNUP_BONUS/REVIEW/CHECKIN/HELPFUL/POST_THEORY/POST_PROTOTYPE/PURCHASE/REFUND), refId?
- **Payment:** userId, razorpayOrderId, razorpayPaymentId?, amountPaise, credits, status
- **InvestorApplication:** userId, firm?, linkedinUrl, website?, thesis, sectors[], stage, ticketMinLakh, ticketMaxLakh, status (PENDING/APPROVED/REJECTED)
- **IntroRequest:** investorId, ideaId, message, status (PENDING/ACCEPTED/DECLINED)
- **Comment:** ideaId, authorId, parentId? (one level of replies), body (max 1,000), editedAt?, status (VISIBLE/HIDDEN/DELETED)
- **CommentVote:** commentId, userId — unique pair
- **ContentReport:** reporterId, targetType (IDEA/REVIEW/COMMENT/USER), targetId, reason, status (OPEN/RESOLVED)
- **Search:** generated `tsvector` columns on `Idea` (title, pitch, problem) and `User` (name, username), each with a GIN index

Add indexes on foreign keys, `Idea(status, visibility, category)`, `IdeaMatch(testerId, score)` and `Notification(userId, readAt)`.

---

## 17. API (REST, JSON, prefix `/api/v1`)

All write routes need auth unless marked public. Errors look like `{ error: { code, message, details? } }`. Lists use cursor pagination (`?cursor=&limit=`).

- **Auth:** `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `POST /auth/verify-email`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/{google|github|linkedin}` + `/callback`, `GET /auth/me`
- **Users/profiles:** `GET /users/check-username`, `PUT /me/onboarding`, `GET/PUT /me/profile`, `GET /users/:username`, `POST/DELETE /users/:id/follow`, `GET /me/export`, `DELETE /me`
- **Ideas:** `POST /ideas`, `PUT /ideas/:id`, `POST /ideas/:id/publish`, `POST /ideas/:id/close`, `GET /ideas` (explore, public), `GET /ideas/:id`, `POST /ideas/:id/accept-terms`, `GET /ideas/:id/viewers`, `POST /ideas/:id/versions`, `POST /ideas/:id/updates`, `POST /uploads/sign` (Cloudinary signature)
- **Feed:** `GET /feed/matched`, `GET /feed/following`, `GET /idea-of-the-day` (public)
- **Search:** `GET /search?q=&type=ideas|people` (public; private ideas excluded)
- **Comments:** `GET /ideas/:id/comments?sort=top|new`, `POST /ideas/:id/comments`, `PATCH /comments/:id`, `DELETE /comments/:id`, `POST/DELETE /comments/:id/vote`
- **Feedback:** `POST /ideas/:id/reactions`, `POST /ideas/:id/reviews`, `PATCH /reviews/:id/helpful`, `POST /ideas/:id/join`, `GET /me/tests`, `POST /checkins/:id`
- **Reports:** `GET /ideas/:id/report?version=`, `POST /ideas/:id/ai-summary`, `POST /ideas/:id/ai-report`, `GET /ideas/:id/ai-report`, `POST /ideas/:id/share-link`, `DELETE /share-links/:id`, `GET /r/:token` (public)
- **Engagement:** `GET /notifications`, `POST /notifications/read`, `GET /leaderboard?type=testers|ideas&period=`, `GET /me/badges`, `GET /me/perks`
- **Credits/payments:** `GET /me/credits`, `POST /payments/order`, `POST /payments/verify`, `POST /webhooks/razorpay` (public, signature-checked)
- **Investors:** `POST /investors/apply`, `GET /investors/deals`, `POST /ideas/:id/intro-requests`, `PATCH /intro-requests/:id`
- **Admin:** `GET /admin/reports`, `PATCH /admin/reports/:id`, `PATCH /admin/ideas/:id`, `PATCH /admin/reviews/:id`, `PATCH /admin/users/:id`, `GET /admin/investors`, `PATCH /admin/investors/:id`, `PUT /admin/idea-of-the-day`, `GET /admin/stats`
- **Reports (flagging):** `POST /content-reports`

---

## 18. Background jobs (pg-boss)

| Job                                | Schedule                                 | What it does                                       |
| ---------------------------------- | ---------------------------------------- | -------------------------------------------------- |
| `compute-matches`                  | On idea publish / profile change         | Fill `IdeaMatch`                                   |
| `checkin-reminders`                | Every hour                               | Email + notify for check-ins due within 24 h       |
| `close-tests`                      | Every hour                               | Close ideas past `endsAt`; apply the refund rule   |
| `idea-of-the-day`                  | Daily 06:00 IST                          | Pick and store today's idea                        |
| `reputation-and-badges`            | Nightly 02:00 IST                        | Recompute reputation, tiers, badges, streak resets |
| `digest-email`                     | Weekly Mon 09:00 IST (daily for opt-ins) | Send digests                                       |
| `ai-summary`, `ai-research-report` | On request                               | Generate and store AI outputs                      |

All job handlers are idempotent and logged.

---

## 19. Seed data, environment and open decisions

### 19.1 Seed data (`npm run seed`)

About 40 testers with varied profiles, 12 founders, 25 ideas across sectors, stages and both tracks (some private), and realistic reviews, check-ins, reactions, follows, badges and a leaderboard. Include one demo founder and one demo tester with known logins (listed in the README). The demo must never look empty.

### 19.2 Environment variables (`.env.example`)

`DATABASE_URL`, `DIRECT_URL`, `DATABASE_URL_TEST`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `WEB_URL`, `API_URL`, `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET`, `LINKEDIN_CLIENT_ID/SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET`, `AI_PROVIDER` (gemini|openai|anthropic), `AI_API_KEY`, `AI_MODEL`, `TAVILY_API_KEY`, `RAZORPAY_KEY_ID/KEY_SECRET/WEBHOOK_SECRET`. If an optional key is missing (AI, Razorpay, OAuth), that feature shows a friendly "not configured" state instead of crashing.

### 19.3 Open decisions (decide while building; update here)

- Final accent colour and logo
- Real credit prices in rupees
- Whether to add small UPI cash rewards for top testers later
- Starting category for the Pune pilot

### 19.4 Change log

- 2026-12-17: Combined signup age (18+) and Terms/Privacy consent into a single checkbox with dedicated `/terms` and `/privacy` reading pages.
- 2026-12-16: Added per-milestone deep-dive guides under `docs/milestones/M<n>-*.md` (referenced from `docs/LEARNING.md`) after each milestone completes.
- 2026-12-15: Removed Docker. Development uses Neon cloud PostgreSQL from day one (dev and test branches); CI uses GitHub Actions' built-in Postgres service.
- 2026-12-14: Added comments and discussion, search, the feed fallback, public-by-default ideas, the positioning line, the setup checklist (2.1), common problems (2.2) and rules 11–13 on guiding the owner through setup and errors.
- _(agent: record any further change here, with the date and reason)_

---

## 20. Definition of done (whole project)

- Every milestone's acceptance criteria are met; CI is green; Playwright E2E passes.
- The live demo works on mobile and desktop, with seed data.
- `README.md` has: what TestNest is, screenshots, the tech stack, an architecture diagram, how to run locally in under 5 commands, demo logins and the live link.
- `docs/LEARNING.md` has one lesson per milestone, so the owner can study how everything was built.

---

## Starting prompt for the agent

> Read `plan.md` fully. Then start **Milestone M0** only. Before writing code, give me a short summary of what you'll do in M0 and the commands you'll run. After M0 is done and working, write its lesson in `docs/LEARNING.md`, commit, and stop so I can review before M1.
