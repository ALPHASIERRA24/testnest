# v1 Launch Pack — Editorial Landing, Notifications, Moderation & DPDP

**Cost impact:** `$0` (uses existing Neon PostgreSQL tables, zero new packages, and zero paid external services).

## What This Launch Pack Completes for v1

1. **Editorial Landing & Workspace Home ([HomePage.tsx](../../apps/web/src/pages/HomePage.tsx)):**
   - Replaced the starter developer health box with an asymmetric editorial hero, a **Live Report Specimen** previewing real Sean Ellis PMF + AI Feedback Synthesis signals, a `01 / 02 / 03` process ledger, a Theory vs Prototype comparison section, and a clean single-line status footer.
   - Logged-in builders land on a focused workspace home with direct jumps to `/feed`, `/tests`, `/dashboard`, and `/ideas/new`.
2. **In-App Notification Bell & Inbox ([notifications/routes.ts](../../apps/api/src/modules/notifications/routes.ts), [NotificationsPage.tsx](../../apps/web/src/pages/NotificationsPage.tsx)):**
   - Added `GET /api/v1/notifications` and `POST /api/v1/notifications/read` so `CHECKIN_DUE` reminders, comment replies, new comments, and `@mentions` already saved in PostgreSQL appear live in [SiteHeader.tsx](../../apps/web/src/components/layout/SiteHeader.tsx) with unread counts.
3. **Admin Moderation Queue ([admin/routes.ts](../../apps/api/src/modules/admin/routes.ts), [AdminPage.tsx](../../apps/web/src/pages/AdminPage.tsx)):**
   - Added admin-only `GET /api/v1/admin/stats`, `GET /api/v1/admin/reports`, and `PATCH /api/v1/admin/reports/:id` (`DISMISS | HIDE_TARGET | BAN_USER`) closing the loop on content reporting.
4. **India DPDP Data Export & Account Deletion ([users/service.ts](../../apps/api/src/modules/users/service.ts), [SettingsPage.tsx](../../apps/web/src/pages/SettingsPage.tsx)):**
   - `GET /api/v1/me/export` returns a safe JSON snapshot of the user's account, profile, ideas, reviews, comments, and check-ins (without password or token hashes).
   - `DELETE /api/v1/me` hard-deletes personal rows (`Profile`, `Account`, `RefreshToken`, `EmailToken`, `Notification`, `IdeaMatch`, `IdeaView`, `ConfidentialityAcceptance`, `Follow`), anonymizes the `User` record, clears auth cookies, and preserves anonymized reviews inside aggregate reports.
5. **Demo Accounts & Portfolio README ([seed.ts](../../apps/api/prisma/seed.ts), [README.md](../../README.md)):**
   - Added `TestNestDemo123!` credentials for `demo_founder`, `demo_tester`, and `demo_admin`, plus an architecture diagram and setup guide.
