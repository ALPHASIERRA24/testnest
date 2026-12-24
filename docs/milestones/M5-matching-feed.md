# Milestone M5 — Audience Matching Engine, Matched Feed & Private Confidentiality

**Milestone goal:** Automatically match `LIVE` ideas to the right testers on a `0–100` score, power the personalized `/feed` page (with a `"More to explore"` fallback when matches are scarce), enforce confidential-idea access rules, and log who viewed an idea for its founder.

**Cost check:** Everything in M5 runs inside our existing Node/Express API and Neon Postgres database — **\$0** extra cost and zero new third-party API keys.

---

## 1. Big Picture: Why M5 Exists

In M4, any signed-in user could post an idea and browse all `PUBLIC` ideas on `/explore`. That leaves two big gaps for a startup testing platform:

1. **Signal over noise:** A founder building a FinTech app for college students does not want random feedback from everyone — they want people whose demographics, interests, and daily problems match their `IdeaTarget`.
2. **Confidentiality for sensitive ideas:** A founder with a `PRIVATE` idea should only expose it to matched testers (not on public `/explore` or `/search`), and even matched testers should accept confidentiality terms before reading the full pitch and prototype links.

M5 solves both with a precomputed `IdeaMatch` join table, a pure scoring function (`scoreMatch`), a personalized feed endpoint, and `ConfidentialityAcceptance` + `IdeaView` audit logs.

---

## 2. How the Matching Score Works (`scoreMatch`)

Look at `apps/api/src/modules/matching/scoreMatch.ts`.

We define `MATCH_THRESHOLD = 60` (out of `100`). Whenever a tester scores `>= 60` for an idea, they are considered a match.

The function `scoreMatch(profile, target)` adds points across six weighted dimensions:

| Dimension                 | Max Points | Rule when target is empty (`[]` = "Anyone") | Rule when target has values                                                              |
| ------------------------- | ---------: | ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Problems**              |         25 | Full 25 points                              | `(overlap / target.problems.length) * 25`                                                |
| **Interests vs category** |         20 | — (always checks idea `category`)           | Full 20 if `profile.interests.includes(target.category)`, else 0                         |
| **Life stage**            |         20 | Full 20 points                              | Full 20 if `target.lifeStages.includes(profile.lifeStage)`, else 0                       |
| **Profession**            |         15 | Full 15 points                              | Full 15 if `target.professions.includes(profile.profession)`, else 0                     |
| **Age group**             |         15 | Full 15 points                              | Full 15 if `target.ageGroups.includes(profile.ageGroup)`, else 0                         |
| **City**                  |          5 | Full 5 points                               | Full 5 if any `target.cities` matches `profile.city` (case-insensitive, trimmed), else 0 |
| **Total**                 |    **100** |                                             | Clamped to `0–100` and rounded with `Math.round(score)`                                  |

### Why `"Anyone"` (empty array `[]`) gives full weight

When a founder leaves `Target cities` or `Target professions` blank in the editor, they are saying _"city doesn't matter for this product."_ Giving full points for unspecified dimensions keeps the `0–100` scale fair instead of penalizing broad ideas and locking them below `60`.

### Why `scoreMatch` is a pure function

Notice `scoreMatch.ts` imports **zero** database or Express modules — only TypeScript types from `@testnest/shared`. Because it is pure (same inputs always give the same number, no side effects), we can unit-test all edge cases in milliseconds in `apps/api/src/modules/matching/scoreMatch.test.ts`.

---

## 3. Precomputing Matches in `IdeaMatch`

Look at `apps/api/src/modules/matching/service.ts`.

Instead of re-scoring every idea × every user on every `/feed` page load, we precompute qualifying rows (`score >= 60`) in the `IdeaMatch` table inside a Prisma transaction (`$transaction` = delete old rows + `createMany` new rows atomically):

1. **`computeMatchesForIdea(ideaId)`** — runs whenever an idea goes `LIVE`:
   - Called inside `publishIdea()` in `apps/api/src/modules/ideas/service.ts`.
   - Also called in `apps/api/prisma/seed.ts` so seeded demo ideas appear in matched feeds right away.
   - Skips the idea's own founder (`id: { not: idea.founderId }`), non-onboarded users, banned users, and soft-deleted users.
2. **`computeMatchesForTester(testerId)`** — runs whenever a tester's profile is created or updated:
   - Called inside `completeOnboarding()` and `updateMyProfile()` in `apps/api/src/modules/users/service.ts`.
   - Re-scores that tester against all currently `LIVE` ideas (excluding their own).

**Beginner takeaway:** Precomputing matches on write (publish idea / update profile) makes reads (loading `/feed`) fast and simple, while keeping business logic decoupled from HTTP controllers.

---

## 4. Personalized Feed & Fallback (`GET /api/v1/feed/matched`)

Look at `apps/api/src/modules/feed/routes.ts` and `apps/api/src/app.ts` (mounted at `/api/v1/feed`).

When a signed-in tester visits `/feed`, `getMatchedFeed(userId)` queries `IdeaMatch` where:

- `testerId === userId` and `score >= MATCH_THRESHOLD` (`60`)
- `idea.status === 'LIVE'`
- `idea.founderId !== userId` (never show your own ideas in your tester feed)
- `reviews: { none: { testerId: userId } }` (hide ideas the tester already reviewed)

Then it sorts matched ideas in JavaScript:

1. **`score` descending** (best fit first)
2. **Freshness descending** (`startsAt ?? createdAt`)
3. **Fewest reviews ascending** (helps newer / under-reviewed ideas get feedback)

### The `< 5` Fallback ("More to explore")

When a platform is young — or a tester has very niche interests — `matched.length` might be `< 5`. Rather than showing an empty feed, `getMatchedFeed` queries up to `5` extra **`PUBLIC`** + **`LIVE`** ideas (still excluding the user's own ideas, already-matched IDs, and already-reviewed ideas) and returns them in `fallback`.

On the frontend (`apps/web/src/pages/FeedPage.tsx` and `apps/web/src/features/ideas/IdeaCard.tsx`):

- Matched ideas render with a **`{matchScore}% match`** badge.
- If `fallback.length > 0`, a **"More to explore"** section renders below with public live ideas.
- Both `/feed` (from `SiteHeader` and `HomePage`) and `/explore` exist side by side: `/explore` is open discovery of `PUBLIC` ideas, while `/feed` is your personal matched queue (and can include `PRIVATE` ideas matched specifically to you!).

---

## 5. Private Idea Confidentiality & Viewer Audit Log

Look at `apps/api/src/modules/ideas/service.ts`, `controller.ts`, `routes.ts`, and `apps/web/src/pages/IdeaDetailPage.tsx`.

### Who can open a `PRIVATE` idea?

In `getIdeaDetail(ideaId, viewerId)`:

- **`PUBLIC` ideas** remain viewable to anyone when `LIVE`.
- **`PRIVATE` ideas** require:
  1. `viewerId` to be signed in (`401` if guest), AND
  2. `viewerId === idea.founderId` OR an `IdeaMatch` row exists for `(ideaId, viewerId)` (`403` `"This private idea is only visible to matched testers"` otherwise).

### Confidentiality Gate (`ConfidentialityAcceptance`)

If the viewer is **not** the founder and the idea is `PRIVATE` (`visibility === 'PRIVATE'`):

1. `getIdeaDetail` checks `prisma.confidentialityAcceptance.findUnique({ where: { ideaId_userId: { ideaId, userId: viewerId } } })`.
2. If no acceptance exists yet, the API does **not** send the problem description, target audience, prototype links, media, or custom questions. Instead it returns:
   ```json
   {
     "locked": true,
     "matchScore": 85,
     "preview": { "id": "...", "title": "...", "pitch": "...", ... }
   }
   ```
3. In `IdeaDetailPage.tsx`, the user sees a **"Confidential Idea — Terms Required"** card with a checkbox (`"I agree to keep this idea confidential..."`) and **"Accept Terms & View Idea"** button.
4. Clicking it calls `POST /api/v1/ideas/:id/accept-terms`, which creates (or upserts) a `ConfidentialityAcceptance` row with a timestamp (`acceptedAt`) and unlocks the full idea.

### Founder's Viewer Log (`IdeaView` & `GET /api/v1/ideas/:id/viewers`)

Every time an unlocked `LIVE` idea is viewed by someone other than the founder, `getIdeaDetail` upserts an `IdeaView` row (`firstViewedAt`, `lastViewedAt`) — deduplicated per `(ideaId, viewerId)` thanks to `@@unique([ideaId, viewerId])` in `schema.prisma`.

The founder (and **only** the founder — non-founders get `403 FORBIDDEN`) can call `GET /api/v1/ideas/:id/viewers` and see the **"Who Viewed This Idea"** card at the bottom of `IdeaDetailPage.tsx`, showing who viewed the idea, when they viewed it, and whether they have accepted confidentiality terms for `PRIVATE` ideas.

---

## 6. Files Added or Modified in M5

- **Backend matching & feed:**
  - `apps/api/src/modules/matching/scoreMatch.ts` + `scoreMatch.test.ts`
  - `apps/api/src/modules/matching/service.ts` + `matching.test.ts`
  - `apps/api/src/modules/feed/routes.ts`
  - `apps/api/src/app.ts` (mount `/api/v1/feed`)
  - `apps/api/src/modules/users/service.ts` (recompute matches on onboarding & profile update)
  - `apps/api/src/modules/ideas/service.ts`, `controller.ts`, `routes.ts` (recompute on publish, private/confidentiality gate, `accept-terms`, `IdeaView`, `GET /viewers`)
  - `apps/api/prisma/seed.ts` (compute matches for seeded ideas)
- **Frontend:**
  - `apps/web/src/features/ideas/api.ts` (matched feed, `IdeaDetailResponse` lock union, `acceptConfidentialityTerms`, `fetchIdeaViewers`)
  - `apps/web/src/features/ideas/IdeaCard.tsx` (`{matchScore}% match` & `Private` badges)
  - `apps/web/src/pages/FeedPage.tsx` + `FeedPage.test.tsx` (`/feed` page + `"More to explore"` fallback)
  - `apps/web/src/pages/IdeaDetailPage.tsx` (confidentiality gate UI + founder viewer log)
  - `apps/web/src/pages/IdeaEditorPage.tsx`, `HomePage.tsx`, `SiteHeader.tsx`, `App.tsx`

---

## 7. How We Tested M5

- **Unit tests (`scoreMatch.test.ts`):** Verify `100%` exact match, `"Anyone"` empty-array wildcards, partial problem overlap, low-score `< 60` rejection, and exact `>= 60` boundary inclusion.
- **API integration tests (`matching.test.ts`):** End-to-end Supertest tests against Neon `test` verifying match recomputation on publish & profile update, `PRIVATE` exclusion from unmatched feeds/403, `locked: true` preview -> `POST /accept-terms` -> unlocked details + `IdeaView` recording, `GET /viewers` founder-only enforcement (`403` for non-founders), and `"More to explore"` fallback when `< 5` matches exist.
- **Web component test (`FeedPage.test.tsx`):** Renders `FeedPage` with mocked API data and confirms both the `{matchScore}% match` badge and `"More to explore"` fallback section appear.
