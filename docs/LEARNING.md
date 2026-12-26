# TestNest Learning Log

This repository includes a **dedicated, source-backed learning guide for each milestone** under `docs/milestones/`, written from scratch so you can understand _what_ was built, _why_ it had to be built that way, and _how_ each file works.

> **Master Visual Slide Deck (M0–M5):** Want everything built so far in one PPT-style visual presentation (all diagrams, classes, functions, schemas, and _"why X is used in Y"_)? Read [ARCHITECTURE-SLIDES-M0-M5.md](./ARCHITECTURE-SLIDES-M0-M5.md).

## Big Picture: How Milestones M0–M14 Fit Together

When someone uses TestNest:

1. **Frontend (`apps/web`, React + Vite)** renders UI in the browser and never holds DB credentials.
2. **API (`apps/api`, Node.js + Express)** handles requests, enforces auth/rules, and talks to Postgres.
3. **Shared (`packages/shared`, TypeScript + Zod)** guarantees both sides agree on types, enums, and validation.
4. **Database (`Neon PostgreSQL + Prisma`)** stores all relational data safely across isolated branches (`dev`, `test`, `production`).
5. **Background Jobs (`pg-boss`)** run async/scheduled tasks (reminders, digests, AI research, match scoring).

| Milestone | Scope                                                                                    | Guide                                                                                |
| --------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **M0**    | Monorepo, strict TS, Neon (`dev`/`test`), Express `/health`, React + Vite + Tailwind, CI | [M0 — Project Setup & Foundation](./milestones/M0-setup.md)                          |
| **M1**    | Full Prisma schema (36 tables), first migration, `tsvector` GIN indexes, seed skeleton   | [M1 — Data Model, Migrations & Seed](./milestones/M1-data-model.md)                  |
| **M2**    | Email + OAuth auth, JWT httpOnly cookies + refresh rotation, rate limits                 | [M2 — Authentication, OAuth & Cookies](./milestones/M2-auth.md)                      |
| **M3**    | Mandatory 3-step onboarding, profile settings, public profile, username check            | [M3 — Onboarding, Profiles & Mode Switch](./milestones/M3-onboarding-profiles.md)    |
| **M4**    | Idea posting, tracks, prototype links, Cloudinary uploads, Explore & full-text search    | [M4 — Ideas, Cloudinary Media & Search](./milestones/M4-ideas-search.md)             |
| **M5**    | `scoreMatch` engine, `IdeaMatch` feed, private idea terms & viewer log                   | [M5 — Matching Engine, Feed & Confidentiality](./milestones/M5-matching-feed.md)     |
| **M6**    | Quick reactions, structured reviews, anti-spam rules, comments & mentions                | [M6 — Feedback, Reviews & Discussion](./milestones/M6-feedback-discussion.md)        |
| **M7**    | Founder dashboard, human report charts, segment privacy, shareable link                  | [M7 — Founder Dashboard & Human Report](./milestones/M7-dashboard-human-report.md)   |
| **M8**    | Prototype test joining, check-ins (Day 7/14/Final), `pg-boss` reminders, retention       | [M8 — Prototype Check-ins & Retention Funnel](./milestones/M8-prototype-checkins.md) |
| **M9**    | `AiService` + `SearchService`, AI feedback summary, sourced AI research report           | [M9 — AI Summary & Sourced Market Research](./milestones/M9-ai-features.md)          |
| **v1**    | Editorial landing `/`, Notifications `/notifications`, Admin `/admin`, DPDP, `README.md` | [v1 Launch Pack — Editorial & Launch Readiness](./milestones/v1-launch-pack.md)      |
| **M10**   | Idea rounds (`v1`, `v2`), round comparison, iteration updates & notifications            | _Planned for v1.1+_                                                                  |
| **M11**   | Notifications, follows, streaks, Idea of the Day, badges, reputation, leaderboards       | _Coming after M11 completes_                                                         |
| **M12**   | Credits ledger, Razorpay test payments + webhooks, auto-refunds, investor flow           | _Coming after M12 completes_                                                         |
| **M13**   | Admin panel, DPDP data export/delete, landing page polish, Playwright E2E                | _Coming after M13 completes_                                                         |
| **M14**   | Render + Vercel + Neon production deploy, demo seed, OpenAPI `/docs`, README             | _Coming after M14 completes_                                                         |
