# Milestone M8 — Prototype Check-ins, `pg-boss` Reminders & Retention Funnel

**Cost impact:** `$0` (pg-boss is MIT open-source and runs inside your existing Neon PostgreSQL database in its own `pgboss` schema; reminders reuse the in-app `Notification` table and Resend free tier).

## 1. What Problem M8 Solves

A **Theory Test** tells a founder whether an idea sounds good on day one. A **Prototype Test** answers a much harder question: **do real users still come back and use the product 1 week, 2 weeks, and 30–60 days later?**

Milestone M8 turns one-off feedback into longitudinal retention tracking:

1. Testers explicitly **join** a `PROTOTYPE` track study (`POST /api/v1/ideas/:id/join`).
2. TestNest schedules 3 structured check-ins per tester: **Day 7 (Week 1)**, **Day 14 (Week 2)**, and the **Final day** (`durationDays`: 30, 45, or 60).
3. An hourly `pg-boss` background job (`checkin-reminders`) sends both an in-app `CHECKIN_DUE` notification and an email 1 day before and on the due day — guaranteed **idempotent** (no duplicates even if workers run concurrently).
4. Founders see the live **Prototype Retention Funnel** (`Joined test -> Week 1 -> Week 2 -> Final check-in`) inside both their private Human Report and public shared `/r/:token` reports, plus joined/completed counts on `/dashboard`.

---

## 2. Shared Contracts (`packages/shared/src/schemas/`)

- [`checkins.ts`](../../packages/shared/src/schemas/checkins.ts):
  - `CHECKIN_FREQUENCIES`: `'DAILY' | 'FEW_TIMES_A_WEEK' | 'ONCE' | 'NOT_AT_ALL'`, with display labels.
  - `submitCheckInSchema`: validates `usedThisWeek`, `frequency`, `reaction` (`USE | MAYBE | PASS`), `disappointment` (Sean Ellis question), `whatChanged`, and `fixFirst`, with `.superRefine(...)` so `"No, I didn't use it"` strictly pairs with `'NOT_AT_ALL'`.
  - Shared response types: `TestParticipationItem`, `JoinedCheckInItem`, `MyTestsResponse`.
- [`reports.ts`](../../packages/shared/src/schemas/reports.ts):
  - Added `RetentionFunnelStep` and `RetentionFunnel` as an optional `retention` field on `HumanReportData` (populated only when `idea.track === 'PROTOTYPE'`), plus `joinedTestsCount` / `completedTestsCount` on `DashboardIdeaItem.stats`.

---

## 3. Backend Check-in Lifecycle & Scheduled Worker

- **Service (`apps/api/src/modules/checkins/service.ts`):**
  - `buildCheckInSchedule(joinedAt, durationDays)`: pure helper returning `[Day 7, Day 14, Final day]` timestamps.
  - `joinPrototypeTest(ideaId, viewer, { now })`: enforces `assertIdeaReadable(ideaId, viewer, { requireLive: true })`, blocks Theory-track ideas (`NOT_PROTOTYPE_TEST`) and founder self-joins (`SELF_JOIN_FORBIDDEN`), and idempotently creates the `TestParticipation` row + 3 `CheckIn` rows in a single nested Prisma create.
  - `getMyTests(viewerId, { now })`: returns active/completed/due counts, joined prototype tests with computed check-in state (`UPCOMING | DUE | COMPLETED`), and the tester's submitted structured reviews.
  - `submitCheckIn(checkInId, viewer, input, { now })`: enforces ownership, duplicate check (`CHECKIN_ALREADY_COMPLETED`), and sequential order (`PREVIOUS_CHECKIN_PENDING`), then atomically updates the `CheckIn`, upserts the tester's `Reaction` for that round, and flips `TestParticipation.status` to `'COMPLETED'` when all check-ins finish.
- **Routes (`apps/api/src/modules/checkins/routes.ts` mounted in `app.ts`):**
  - `POST /api/v1/ideas/:id/join`
  - `GET /api/v1/me/tests`
  - `POST /api/v1/checkins/:id`
- **Background Reminders (`apps/api/src/jobs/`):**
  - `checkinReminders.ts` (`runCheckinRemindersJob({ now })`): queries incomplete check-ins due within 24 hours on `ACTIVE` participations for `LIVE` ideas. Uses atomic `updateMany({ where: { id, remindedDayBefore: false, completedAt: null } })` / `remindedDueDay: false` claims before writing `Notification` rows and calling `sendCheckinReminderEmail(...)` (`apps/api/src/lib/mailer.ts`), guaranteeing zero duplicate reminders.
  - `boss.ts` (`startJobQueue` / `stopJobQueue`): initializes `PgBoss` in `schema: 'pgboss'`, schedules `checkin-reminders` hourly (`0 * * * *`, `Asia/Kolkata`), registers the worker in non-test environments, and shuts down cleanly on `SIGINT`/`SIGTERM` in `apps/api/src/server.ts`.

---

## 4. Retention Funnel & Frontend Pages

- **Report & Dashboard Integration (`apps/api/src/modules/reports/`):**
  - `buildHumanReport.ts` (`buildRetentionFunnel`) calculates `Joined prototype test -> Week 1 -> Week 2 -> Final check-in` counts and percentages purely from participation data when `idea.track === 'PROTOTYPE'`.
  - `humanReportService.ts` loads `testParticipation` check-ins for `PROTOTYPE` reports and populates `joinedTestsCount` / `completedTestsCount` on `/api/v1/me/dashboard`.
- **Frontend UI (`apps/web/src/`):**
  - [`TestsPage.tsx`](../../apps/web/src/pages/TestsPage.tsx) (`/tests`): displays due check-in counters, joined prototype timelines, sequential unlock indicators, and the tester's structured reviews. Also added to [`SiteHeader.tsx`](../../apps/web/src/components/layout/SiteHeader.tsx) and [`MobileNav.tsx`](../../apps/web/src/components/layout/MobileNav.tsx) (`Home, Explore, Post, Tests, Profile`).
  - [`CheckInPage.tsx`](../../apps/web/src/pages/CheckInPage.tsx) (`/ideas/:id/checkin/:n`): structured weekly check-in form or read-only summary once completed.
  - [`IdeaDetailPage.tsx`](../../apps/web/src/pages/IdeaDetailPage.tsx): shows `"Join prototype test"` on `LIVE` `PROTOTYPE` ideas (or progress summary linking to `/tests` if already joined).
  - [`HumanReportView.tsx`](../../apps/web/src/features/reports/HumanReportView.tsx): renders the **Prototype Retention Funnel** bar breakdown on both founder reports and public `/r/:token` shared reports.

---

## 5. Testing With Simulated Time

To test a 30-day check-in lifecycle in milliseconds without waiting a month, `checkins.test.ts` combines unit tests, `vi.useFakeTimers({ toFake: ['Date'] })`, and explicit `now` dates passed into `runCheckinRemindersJob({ now })`:

1. **Day 0:** Tester joins -> 3 check-ins created -> `0` reminders sent.
2. **Day 6 & Day 7:** Day-before and due-day reminders fire once (verified idempotent on repeat runs) -> `/api/v1/me/tests` switches Check-in #1 to `DUE` -> tester submits Check-in #1.
3. **Day 13 -> Day 14 -> Day 30:** Reminders and submissions advance through Check-in #2 and Check-in #3 until `TestParticipation.status === 'COMPLETED'`.
4. **Founder Report:** `GET /api/v1/ideas/:id/report` returns `retention.steps` at 100% across all four funnel stages.
