# Milestone M1 — Complete Data Model, Migrations & Seed Skeleton

> **Goal of M1:** Design and migrate the entire PostgreSQL database schema for TestNest (all 36 tables, enums, relations, unique constraints, indexes, and full-text search columns), create an idempotent seed skeleton (`npm run seed`), and verify everything with Prisma Studio, Vitest integration tests, and CI.

---

## 1. What Problem M1 Solves (From Scratch)

Think of a database schema like the **blueprint and foundation of a building**. Before you build walls (API endpoints) or paint rooms (React pages), you decide:

- **What nouns exist?** Users, Profiles, Ideas, Target Audiences, Reviews, Check-ins, Comments, Notifications, Credits, Payments, Investors.
- **How are they connected?** One `User` can post many `Idea`s (`1:many`), one `User` has one `Profile` (`1:1`), and many `User`s can follow many `User`s (`many:many` via `Follow`).
- **What rules must the database itself enforce?** For example: two users cannot share the same `email` or `username`, and a tester can only submit **one** `Review` per idea version (`@@unique([ideaId, testerId, versionNumber])`).

**Why Prisma?**
Without an ORM (Object-Relational Mapper), you write raw SQL strings everywhere and don't find out about typos (`user.emial`) until the code crashes at runtime. **Prisma** reads [schema.prisma](../../apps/api/prisma/schema.prisma), creates SQL migrations in `prisma/migrations/`, and generates a strictly typed `PrismaClient` (`prisma.user.create(...)`, `prisma.idea.findMany(...)`) so TypeScript checks every column name and relation automatically.

---

## 2. Source-by-Source Walkthrough

### A. Unified Enums & Display Labels ([packages/shared/src/enums.ts](../../packages/shared/src/enums.ts))

In M0, some lists in `enums.ts` used display strings like `'18-24'` or `'Food & Beverage'`, while PostgreSQL `enum` types work cleanest with uppercase identifier names (`AGE_18_24`, `FOOD_BEVERAGE`).

In M1, we aligned `packages/shared/src/enums.ts` and `schema.prisma` **1-to-1**:

- Every enum uses the exact same values in TypeScript, Zod, PostgreSQL, and Prisma (e.g. `AGE_18_24`, `FINTECH`, `SOFTWARE_IT`, `EARLY_CAREER`, `SAVING_MONEY`).
- For human-friendly display in React dropdowns and badges, `enums.ts` exports label maps (`AGE_GROUP_LABELS`, `PROFESSION_LABELS`, `LIFE_STAGE_LABELS`, `SECTOR_LABELS`, `PROBLEM_AREA_LABELS`) so `SECTOR_LABELS['FOOD_BEVERAGE']` renders `'Food & Beverage'`.
- We also added all domain enums used across the 36 tables: `AuthProvider`, `EmailTokenType`, `MediaType`, `CustomQuestionType`, `ReviewStatus`, `TestParticipationStatus`, `AiReportStatus`, `NotificationType`, `PaymentStatus`, `InvestorStatus`, `IntroRequestStatus`, `CommentStatus`, `ContentReportStatus`.

_Why this matters:_ Zero translation bugs between database rows, backend Zod validation, and React forms.

---

### B. Full Prisma Schema ([apps/api/prisma/schema.prisma](../../apps/api/prisma/schema.prisma))

Every model follows three consistent rules:

1. Primary key: `id String @id @default(cuid())` (collision-resistant, URL-safe string IDs).
2. Audit timestamps: `createdAt DateTime @default(now())` and `updatedAt DateTime @updatedAt` on every table.
3. Explicit foreign-key indexes (`@@index([...])`) and `onDelete: Cascade` where child records belong to a parent.

Here are the **7 table groups** inside [schema.prisma](../../apps/api/prisma/schema.prisma):

1. **Users, Auth & Profiles**
   - `User`: Stores credentials (`email`, `passwordHash?`, `emailVerified`), profile handle (`username?`), role (`FOUNDER` / `TESTER` / `BOTH`), `onboardingCompleted`, moderation flags (`isAdmin`, `isBanned`, `deletedAt?`), reputation & streak fields (`reputation`, `reputationTier`, `currentStreak`, `longestStreak`), and `consentAt` (DPDP privacy consent timestamp).
     - _Why `username` and `name` are optional (`String?`):_ When a user first signs up with email or OAuth (M2), they haven't picked a username yet — they set it in onboarding (M3).
   - `Account`: Links OAuth logins (`GOOGLE`, `GITHUB`, `LINKEDIN`) to a `User` with `@@unique([provider, providerAccountId])`.
   - `RefreshToken` & `EmailToken`: Store **hashed** tokens (`tokenHash`) with `expiresAt` and `revokedAt?` / `usedAt?` so leaked DB backups never expose raw tokens.
   - `Profile`: `1:1` with `User` (`userId @unique`), holding the matching fields (`ageGroup`, `city`, `state`, `profession`, `lifeStage`, `interests[]`, `problems[]`) plus optional `bio`, `college`, `company`, `linkedinUrl`.

2. **Ideas, Targeting, Media & Matching**
   - `Idea`: Core startup submission (`title`, `pitch`, `problem`, `howItWorks`, `category`, `stage`, `track`, `durationDays`, optional `prototypeType`/`prototypeUrl`, `visibility`, `status`, `showToInvestors`, `payMode`, `startsAt`, `endsAt`, `currentVersion`).
     - Compound index `@@index([status, visibility, category])` makes the Explore page filters fast.
   - `IdeaTarget`: `1:1` with `Idea`, storing arrays of target `ageGroups`, `professions`, `lifeStages`, `interests`, `problems`, `cities` (empty array = "Anyone").
   - `IdeaVersion`: Snapshots (`Json`) of each round (`v1`, `v2`, ...) with `@@unique([ideaId, number])`.
   - `IdeaMedia`: Uploaded Cloudinary images/videos (`type`, `url`, `publicId`, `order`).
   - `CustomQuestion`: Up to 3 founder questions (`TEXT` or `CHOICE` with `options[]`).
   - `IdeaMatch`: Precomputed match score (`0–100`) per `(ideaId, testerId)` with `@@index([testerId, score])` so loading a tester's ranked feed is an instant indexed lookup.
   - `IdeaView` & `ConfidentialityAcceptance`: Track who viewed a private idea and who accepted its confidentiality terms (`@@unique([ideaId, userId])`).

3. **Feedback, Prototype Check-ins & Iteration**
   - `Reaction`: One tap (`USE` / `MAYBE` / `PASS`) per user per idea version (`@@unique([ideaId, userId, versionNumber])`).
   - `Review`: Structured tester review (`problemSolved`, `payBand`, `worry`, `disappointment`, `mainBenefit`, `notifyAtLaunch`, `durationSeconds`, `contentHash`, `helpful?`, `status`).
     - `@@index([contentHash])` lets M6 instantly reject copy-pasted reviews across ideas!
   - `CustomAnswer`: Stores answers to `CustomQuestion` per `Review`.
   - `TestParticipation` & `CheckIn`: Track prototype testers joining a test and completing scheduled check-ins (`number` 1/2/3, `dueAt`, `completedAt?`, reminder flags `remindedDayBefore`, `remindedDueDay`).
   - `IterationUpdate`: Founder's "Based on your feedback, we changed X" posts per round.

4. **Reports & AI**
   - `AiSummary`: Cached AI bullet summary of human reviews per `(ideaId, versionNumber)`.
   - `AiReport`: Background AI market research job (`status`: `PENDING` → `RUNNING` → `DONE`/`FAILED`, `content`, `sources`).
   - `ShareLink`: Public read-only report `token` (`@unique`) that the founder can revoke (`revokedAt?`).

5. **Engagement, Notifications, Badges & Perks**
   - `Follow`: Self-referencing `User` ↔ `User` relation (`"UserFollowing"` and `"UserFollowers"`) with `@@unique([followerId, followingId])`.
   - `Notification`: User notifications with `@@index([userId, readAt])` so fetching unread notifications is fast.
   - `Badge` & `UserBadge`: Earned badges (`badgeCode` references `Badge.code`).
   - `Perk` & `UserPerk`: Founder perks awarded to testers who complete tests.
   - `IdeaOfTheDay`: One featured idea per calendar date (`date @unique @db.Date`).

6. **Credits, Payments & Investors**
   - `CreditLedger`: Immutable ledger of every credit change (`+` or `-` `amount`, `reason`, `refId?`). Balance is always computed as the sum of ledger rows—never a mutable number that can drift!
   - `Payment`: Tracks Razorpay test-mode orders (`razorpayOrderId @unique`, `amountPaise`, `credits`, `status`).
   - `InvestorApplication` & `IntroRequest`: Investor onboarding (`PENDING`/`APPROVED`/`REJECTED`) and founder intro requests (`@@unique([investorId, ideaId])`).

7. **Comments & Moderation**
   - `Comment`: Self-relation `"CommentReplies"` (`parentId?`) for one level of replies, `editedAt?`, and `status` (`VISIBLE`/`HIDDEN`/`DELETED`).
   - `CommentVote`: Upvotes with `@@unique([commentId, userId])`.
   - `ContentReport`: Moderation queue flags (`targetType`, `targetId`, `reason`, `status`).

---

### C. Generated `tsvector` Columns & GIN Indexes ([migration.sql](../../apps/api/prisma/migrations/20261216071422_init/migration.sql))

Section 16 requires fast PostgreSQL full-text search on `User` (`name`, `username`) and `Idea` (`title`, `pitch`, `problem`).

1. In [schema.prisma](../../apps/api/prisma/schema.prisma), both models declare:
   ```prisma
   searchVector Unsupported("tsvector")?
   @@index([searchVector], type: Gin)
   ```
   - `Unsupported("tsvector")?` tells Prisma the column and its **GIN index** exist, while omitting `searchVector` from `prisma.user.create(...)` inputs so our TypeScript code never tries to write to it manually.
2. We generated the migration with `prisma migrate dev --create-only --name init`, then edited [migration.sql](../../apps/api/prisma/migrations/20261216071422_init/migration.sql) so Postgres populates `searchVector` automatically on every `INSERT` or `UPDATE`:
   - **On `User`:**
     `GENERATED ALWAYS AS (to_tsvector('simple', coalesce("name", '') || ' ' || coalesce("username", ''))) STORED`
     _(Using `'simple'` avoids English word-stemming on people's names and usernames.)_
   - **On `Idea`:**
     `GENERATED ALWAYS AS (to_tsvector('english', coalesce("title", '') || ' ' || coalesce("pitch", '') || ' ' || coalesce("problem", ''))) STORED`
     _(Using `'english'` handles stems like "inverters" matching "inverter".)_
3. Both Neon branches (`dev` and `test`) received the migration via `prisma migrate deploy`, and `prisma migrate status` confirmed **zero schema drift**.

---

### D. Idempotent Seed Skeleton ([apps/api/prisma/seed.ts](../../apps/api/prisma/seed.ts))

Running `npm run seed` executes `tsx prisma/seed.ts`:

- Uses `prisma.<model>.upsert({ where: ..., update: ..., create: ... })` to create:
  - 4 starter `Badge` definitions (`FIRST_10_REVIEWS`, `TOP_TESTER_FINTECH`, `STREAK_30`, `HELPFUL_REVIEWER`).
  - Demo founder (`founder@testnest.dev` / `demo_founder`) with `Profile` and `SIGNUP_BONUS` (`+6` credits).
  - Demo tester (`tester@testnest.dev` / `demo_tester`) with `Profile` and `SIGNUP_BONUS` (`+6` credits).
  - One live sample idea (`seed_idea_1`: _KhataSplit_) with `IdeaTarget` and `IdeaVersion` v1.
- Because it uses `upsert` with fixed IDs/emails, running `npm run seed` twice succeeds cleanly without duplicating rows!

---

### E. Verification: Integration Tests & CI ([apps/api/src/db.test.ts](../../apps/api/src/db.test.ts), [.github/workflows/ci.yml](../../.github/workflows/ci.yml))

1. **[apps/api/src/db.test.ts](../../apps/api/src/db.test.ts)** connects to your Neon `test` branch and verifies:
   - All 36 expected tables exist in `pg_tables`.
   - Creating a `User` + `Profile` + `CreditLedger` + `Idea` automatically populates PostgreSQL's `searchVector` columns so `to_tsquery('simple', 'Vikram')` and `to_tsquery('english', 'solar & inverter')` find the new records, then cleans up in `afterAll`.
2. **[.github/workflows/ci.yml](../../.github/workflows/ci.yml)** now runs `npm run db:migrate:deploy` against the CI PostgreSQL 16 service before `npm test` so every push tests real migrations from an empty DB!

---

## 3. Try These Hands-On Experiments

1. **Browse your live Neon tables in Prisma Studio:**
   Run `npm run db:studio` from the repository root. Open the browser URL it prints and inspect `User`, `Profile`, `Idea`, `IdeaTarget`, `Badge`, and `CreditLedger` populated by `npm run seed`.
2. **Test idempotency yourself:**
   Run `npm run seed` twice in a row in PowerShell. Refresh Prisma Studio and verify there is still only 1 `demo_founder`, 1 `demo_tester`, and 4 `Badge`s.
3. **Inspect the generated SQL:**
   Open [migration.sql](../../apps/api/prisma/migrations/20261216071422_init/migration.sql) and see how Prisma translates models into `CREATE TYPE` (enums), `CREATE TABLE`, `CREATE INDEX`, and `ALTER TABLE ... ADD CONSTRAINT ... FOREIGN KEY`.

---

## 4. Topics to Search & Study

- `"prisma schema relations one to one one to many"`
- `"prisma migrate dev vs migrate deploy"`
- `"postgresql tsvector gin index full text search"`
- `"postgresql generated always as stored column"`
- `"database ledger pattern vs balance column"`
