# TestNest

**TestNest — Where ideas get tested before they fly.**

_Know if your startup will work before you build it._

TestNest is an open-source (AGPL-3.0) startup validation platform built for India. Founders submit a raw startup pitch (**Theory Test**, 7–14 days) or live product (**Prototype Test**, 30–60 days), match with verified target-audience testers, collect structured feedback gated by anti-spam rules, track multi-week check-in retention, and read Sean Ellis PMF reports alongside grounded AI market research.

---

## Architecture Overview

```mermaid
flowchart LR
  Web["React + Vite + Tailwind\n(apps/web)"] -- "REST + httpOnly JWT cookies" --> Api["Express + TypeScript API\n(apps/api)"]
  Shared["@testnest/shared\n(Zod Schemas & Enums)"] --> Web
  Shared --> Api
  Api -- "Prisma ORM" --> Neon["Neon PostgreSQL\n(dev & test branches)"]
  Api -- "pg-boss Queue\n(pgboss schema)" --> Neon
  Api -. "Optional free tiers" .-> Extras["Resend · Cloudinary\nGemini · Tavily Search"]
```

### Core Capabilities Included in v1

- **Auth & 3-Step Onboarding:** Email verification, password reset, Google/GitHub/LinkedIn OAuth, rotating refresh cookies, and mandatory matching-profile onboarding.
- **Ideas, Media & Search:** Theory vs Prototype tracks, public or NDA-gated Private visibility, Cloudinary signed uploads, PostgreSQL `tsvector` GIN full-text search, and cursor-paginated `/explore`.
- **Audience Matching & Confidentiality:** Deterministic `scoreMatch` engine storing `IdeaMatch` scores, matched feeds with `"More to explore"` fallback, and founder viewer logs.
- **Quality-Gated Feedback:** Quick reactions (`USE`/`MAYBE`/`PASS`), structured reviews (`>= 45s` timer, min character counts, duplicate-hash protection, mandatory prototype click), helpfulness ratings, and 1-level threaded comments with `@mentions`.
- **Reports & Prototype Retention:** Sean Ellis 40% PMF benchmark, willingness-to-pay & segment breakdown (`min 3` privacy threshold), shareable anonymized `/r/:token` reports, Day 7 / Day 14 / Final check-ins via `pg-boss`, and Prototype Retention Funnel.
- **AI Summary & Sourced Research:** Pluggable `AiService` + `SearchService` interfaces with strict source URL verification, `"No reliable source found"` labels, `3/day` quota, and calm `"Not configured"` fallback when API keys are omitted.
- **Safety, Notifications & DPDP:** In-app notification bell (`/notifications`), admin moderation queue (`/admin`), and India DPDP JSON data export + account anonymizing deletion (`/settings`).

---

## Running Locally (< 5 Commands)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:** Configure `apps/api/.env` with your Neon `DATABASE_URL` (`dev`) and `DATABASE_URL_TEST` (`test`). Apply migrations and seed demo data:
   ```bash
   npm run prisma:migrate:deploy -w apps/api
   npm run seed
   ```
3. **Start the API (`:4000`) and Web App (`:5173`):**
   ```bash
   npm run dev
   ```
4. **Run checks & tests:**
   ```bash
   npm run lint && npm run typecheck && npm test
   ```

---

## Demo Accounts (`npm run seed`)

All three seeded accounts share the password **`TestNestDemo123!`**:

| Role    | Email                  | Username       | What to explore                                                      |
| ------- | ---------------------- | -------------- | -------------------------------------------------------------------- |
| Founder | `founder@testnest.dev` | `demo_founder` | `/dashboard`, `/ideas/seed_idea_1/report` (Human + AI Research tabs) |
| Tester  | `tester@testnest.dev`  | `demo_tester`  | `/feed`, `/tests` (Due Week 1 check-in on _PulseStandup_)            |
| Admin   | `admin@testnest.dev`   | `demo_admin`   | `/admin` (Moderation queue & platform counters)                      |

---

## Learning Guides

Every milestone includes a source-backed walkthrough in [docs/LEARNING.md](./docs/LEARNING.md) plus a visual slide deck in [docs/ARCHITECTURE-SLIDES-M0-M5.md](./docs/ARCHITECTURE-SLIDES-M0-M5.md).
