# Milestone M7 — Founder Dashboard & Human Report

**Milestone goal:** Give founders a centralized `/dashboard` with live validation metrics across all their ideas, plus a full **Human Report** (`/ideas/:id/report`) with the 40% Sean Ellis PMF benchmark, reaction & willingness-to-pay charts, top helpful quotes, privacy-protected demographic segments (`>= 3` reviews per segment), round switcher, print-to-PDF layout, and revocable anonymized share links (`/r/:token`).

**Cost check:** Purely inside Express, React, and Neon Postgres — **\$0** extra cost.

---

## 1. Pure Report Aggregation (`apps/api/src/modules/reports/buildHumanReport.ts`)

Instead of scattering aggregation loops inside Express routes, `buildHumanReport()` computes the entire report cleanly from arrays of reactions and visible reviews:

- **Headline PMF Benchmark (`PMF_BENCHMARK_PCT = 40`):** Calculates `% Very disappointed`, `% Somewhat disappointed`, and `% Not disappointed`, and outputs a plain-English verdict (`< 3` reviews = early signal, `>= 40%` = strong PMF signal, `< 40%` = building toward fit).
- **Reaction Split & Willingness to Pay:** Totals `USE` / `MAYBE` / `PASS` counts and distributes reviews across all six `PAY_BANDS` (`Nothing` through `₹2,000+`).
- **Top 3 Helpful Quotes:** Sorts `VISIBLE` reviews with `helpful === true` first, then neutral (`null`), then `helpful === false`, breaking ties by combined answer length.
- **Privacy Rule for Demographic Segments (`SEGMENT_MIN_REVIEWS = 3`):** Groups reviews by `lifeStage`, `profession`, and `ageGroup`, but drops any bucket with fewer than **3** reviews so a founder cannot reverse-engineer an individual tester's identity.
- **Anonymization (`anonymize: true`):** When building a public `/r/:token` report, `tester` on every quote becomes `null` and `shareLinks` is omitted.

---

## 2. Founder Dashboard, Share Links & Print Export

- **Founder Dashboard (`GET /api/v1/me/dashboard` -> `/dashboard`):** Summarizes total ideas, live tests, views, quick reactions, structured reviews, and per-idea `% Very disappointed` and launch opt-ins.
- **Shareable Read-Only Links (`ShareLink` table):**
  - `POST /api/v1/ideas/:id/share-link`: Founder generates an unguessable opaque token (`generateOpaqueToken()`).
  - `GET /api/v1/r/:token` (`SharedReportPage.tsx`): Public, login-free anonymized report view.
  - `DELETE /api/v1/share-links/:id`: Sets `revokedAt` so any previously shared URL immediately returns `404`.
- **Print / Export PDF:** `HumanReportView.tsx` hides navigation, share controls, and action buttons with Tailwind `print:hidden` so browser Print (`window.print()`) produces a clean report PDF.

---

## 3. Files Added or Updated

- **Shared & Seed:** `packages/shared/src/schemas/reports.ts`, `packages/shared/src/index.ts`, `apps/api/prisma/seed.ts` (adds sample testers, reactions, and 4 reviews on `seed_idea_1` so reports render richly from seed data).
- **Backend:** `apps/api/src/modules/reports/{buildHumanReport,humanReportService,humanReportRoutes}.ts`, `apps/api/src/app.ts`.
- **Frontend:** `apps/web/src/features/reports/{api,HumanReportView}.tsx`, `apps/web/src/pages/{DashboardPage,IdeaReportPage,SharedReportPage}.tsx`, `SiteHeader.tsx`, `HomePage.tsx`, `IdeaDetailPage.tsx`, `App.tsx`.
- **Tests:** `apps/api/src/modules/reports/{buildHumanReport.test.ts,reports.test.ts}`, `apps/web/src/pages/IdeaReportPage.test.tsx`.
