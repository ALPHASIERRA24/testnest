# Milestone M6 — Quick Reactions, Structured Reviews & Discussion

**Milestone goal:** Let browsing testers leave one-tap quick reactions (`USE` / `MAYBE` / `PASS`), let testers submit high-signal structured reviews protected by server-side anti-spam checks, let founders rate reviews helpful/not helpful, and add threaded comments with upvotes, `@username` mentions, and content reporting.

**Cost check:** Zero new external services — **\$0** extra cost.

---

## 1. Why M6 Separates Reactions, Structured Reviews, and Comments

In TestNest, feedback serves three distinct jobs:

1. **Quick Reactions (`Reaction`):** Zero-friction pulse check (`USE`, `MAYBE`, `PASS`) for anyone browsing a `LIVE` idea (1 vote per user per version, switchable anytime).
2. **Structured Reviews (`Review` + `CustomAnswer`):** High-signal product validation data collected on `/ideas/:id/review` — problem fit, willingness-to-pay band, biggest worry, Sean Ellis disappointment question, main benefit, launch opt-in, and the founder's custom questions.
3. **Threaded Comments (`Comment` + `CommentVote`):** Open conversation on `/ideas/:id` with 1-level replies, founder badges, upvotes, and `@username` mentions — kept separate from structured review data.

---

## 2. Quality & Anti-Spam Rules (`apps/api/src/modules/feedback/quality.ts` & `service.ts`)

Unfiltered review forms attract AI paste or 3-second spam clicks. Before saving a review in `POST /api/v1/ideas/:id/reviews`, the API enforces:

- **Daily limit (`MAX_REVIEWS_PER_DAY = 30`):** Blocks automated flooding.
- **Minimum time (`MIN_REVIEW_DURATION_SECONDS = 45`):** `ReviewPage.tsx` tracks reading/writing duration and rejects fast submissions (`REVIEW_TOO_FAST`).
- **Prototype link gate (`IdeaView.prototypeClickedAt`):** For `PROTOTYPE` ideas, testers must click the prototype link (hitting `POST /api/v1/ideas/:id/prototype-click`) before `createReview` accepts their submission (`PROTOTYPE_NOT_OPENED`).
- **Minimum lengths & repeated-character check:** Zod requires `>= 40` chars on `problemSolved` and `>= 30` chars on `worry`; `hasExcessiveRepeatedChars()` rejects patterns like `aaaaaa` or low-diversity strings (`LOW_EFFORT_REVIEW`).
- **Duplicate paste detection (`contentHash`):** `computeReviewContentHash()` normalizes whitespace/casing with SHA-256 so the same tester cannot copy-paste identical reviews across multiple ideas (`DUPLICATE_REVIEW`).

---

## 3. Private Idea Access Guard (`apps/api/src/modules/feedback/access.ts`)

`assertIdeaReadable()` ensures that all M6 endpoints (`GET /feedback`, `POST /reactions`, `POST /prototype-click`, `POST /reviews`, `GET/POST /comments`, `POST/DELETE /comments/:id/vote`) enforce the exact same visibility rules from M5: `PRIVATE` ideas are invisible unless the caller is the founder/admin or a matched tester who already accepted confidentiality terms.

---

## 4. Founder Helpful Rating, Mentions & Reports

- **`PATCH /api/v1/reviews/:id/helpful`:** Only the idea's founder can rate a review `Helpful` or `Not helpful` (and optionally pass `flagReason`, which creates a `ContentReport`). Rating a review `Helpful` inserts a `REVIEW_HELPFUL` row into `Notification` for the tester.
- **Comments (`apps/api/src/modules/comments/`):**
  - Top-level comments + **one level of replies** (`NESTING_NOT_ALLOWED` on deeper nesting).
  - `Founder` badge shown automatically when `comment.authorId === idea.founderId`.
  - **15-minute edit window** (`COMMENT_EDIT_WINDOW_MINUTES = 15`), author/admin delete (`status: 'DELETED'`), hourly limit (`MAX_COMMENTS_PER_HOUR = 20`), `top` vs `new` sort, and idempotent `CommentVote` toggles.
  - Creates `Notification` rows for `NEW_COMMENT` (founder), `COMMENT_REPLY` (parent author), and `COMMENT_MENTION` (parsed `@username` tags).
- **Flagging (`POST /api/v1/content-reports` in `apps/api/src/modules/reports/routes.ts`):** Any signed-in member can report an `IDEA`, `REVIEW`, `COMMENT`, or `USER` into `ContentReport` (deduplicated if an `OPEN` report by that user already exists on the same item).

---

## 5. Files Added or Updated

- **Schema & shared validators:** `apps/api/prisma/schema.prisma` + `20261225002000_add_prototype_click/migration.sql`, `packages/shared/src/schemas/feedback.ts`, `packages/shared/src/index.ts`
- **Backend modules:** `apps/api/src/modules/feedback/{access,quality,service,controller,routes}.ts`, `apps/api/src/modules/comments/{service,controller,routes}.ts`, `apps/api/src/modules/reports/routes.ts`, `apps/api/src/app.ts`
- **Frontend:** `apps/web/src/features/feedback/{api,ReviewsSection,CommentsSection}.tsx`, `apps/web/src/pages/{ReviewPage,IdeaDetailPage}.tsx`, `apps/web/src/App.tsx`
- **Tests:** `apps/api/src/modules/feedback/{quality.test.ts,feedback.test.ts}`, `apps/web/src/pages/ReviewPage.test.tsx`
