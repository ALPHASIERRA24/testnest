# Milestone M4 — Posting Ideas, Cloudinary Media, Explore & Full-Text Search

> **Goal of M4:** Let verified founders draft, preview, edit, publish, and close startup ideas (Theory or Prototype tracks, target audience, custom questions, public/private visibility, Cloudinary images/videos), let anyone browse `/explore` with filters & cursor pagination, and power instant + dedicated full-text search across public ideas and onboarded people.

---

## 1. What Problem M4 Solves (From Scratch)

Before testers can match with ideas (M5) or write reviews (M6), founders need a structured way to present a startup idea—without dumping raw messy paragraphs or forcing TestNest's server to store gigabytes of screenshots and videos.

M4 solves three engineering problems cleanly:

1. **Cross-field validation (`superRefine`):** A Theory test lasts `7` or `14` days, whereas a Prototype test lasts `30`, `45`, or `60` days and **requires** an `https://` prototype link. One shared Zod schema validates both React and Express.
2. **Direct-to-Cloudinary uploads:** Instead of uploading a 50 MB demo video through our Node.js server (slow and expensive), the browser asks our API for a cryptographic **signature**, then uploads the file straight from the user's browser to Cloudinary.
3. **Fast, leak-free search & pagination:** PostgreSQL's GIN-indexed `searchVector` columns search thousands of ideas in milliseconds while SQL `WHERE` clauses guarantee `DRAFT` and `PRIVATE` ideas never appear in public search or Explore.

---

## 2. Source-by-Source Walkthrough

### A. Shared Idea, Upload & Search Schemas ([packages/shared/src/schemas/ideas.ts](../../packages/shared/src/schemas/ideas.ts))

- **`ideaUpsertSchema`:** Validates title (max 80), pitch (max 140), problem (20–1,000), howItWorks (20–1,500), sector, stage, track, target audience, up to 3 `customQuestions`, and `media` (up to 6 images, 1 video).
  - `.superRefine(...)` enforces rules that depend on _multiple fields at once_: e.g., `PROTOTYPE` ideas must pick `30`/`45`/`60` days and provide an `https://` `prototypeUrl` (`PROTOTYPE_BUTTON_LABELS` maps `WEBSITE` → _"Open website"_, `DESIGN` → _"View design"_, etc.).
- **`signUploadSchema`:** Enforces `MAX_IMAGE_BYTES` (5 MB) and `MAX_VIDEO_BYTES` (50 MB) before our API even generates a Cloudinary signature.
- **`exploreIdeasQuerySchema` & `searchQuerySchema`:** Validate URL query parameters (`category`, `stage`, `track`, `sort`, `cursor`, `limit`, `q`, `type`).

---

### B. Signed Cloudinary Uploads ([apps/api/src/lib/cloudinary.ts](../../apps/api/src/lib/cloudinary.ts) & [uploads/routes.ts](../../apps/api/src/modules/uploads/routes.ts))

How direct signed uploads work:

1. Browser picks a file and checks size locally, then sends `{ resourceType, fileSizeBytes }` to `POST /api/v1/uploads/sign` (requires verified email).
2. `signCloudinaryUpload()` sorts `{ folder, timestamp }`, appends `CLOUDINARY_API_SECRET`, and hashes it with **SHA-1** (`createCloudinarySignature()`).
3. Browser (`uploadMediaFile()` in [apps/web/src/features/ideas/api.ts](../../apps/web/src/features/ideas/api.ts)) `POST`s the file + `api_key` + `signature` directly to `https://api.cloudinary.com/v1_1/<cloudName>/<resourceType>/upload` and stores the returned `secure_url` and `public_id`.
4. **Why it's safe:** `CLOUDINARY_API_SECRET` never leaves our backend, and if keys aren't configured, `GET /api/v1/uploads/status` returns `{ configured: false }` so the UI shows a helpful notice instead of crashing.

---

### C. Ideas CRUD, Lifecycle & Cursor Pagination ([apps/api/src/modules/ideas/service.ts](../../apps/api/src/modules/ideas/service.ts))

- **Draft → Live → Closed:**
  - `createIdea()` creates the `Idea` as `DRAFT`, along with its `IdeaTarget`, `IdeaMedia[]`, `CustomQuestion[]`, and `IdeaVersion` (`v1` JSON snapshot).
  - `updateIdea()` uses `prisma.$transaction` to update `DRAFT` ideas cleanly.
  - `publishIdea()` transitions `DRAFT` → `LIVE`, setting `startsAt = now` and `endsAt = now + durationDays`.
  - `closeIdea()` transitions `LIVE` → `CLOSED`.
- **Visibility protection (`getIdeaDetail`):**
  - `DRAFT` or `HIDDEN` ideas return `404 IDEA_NOT_FOUND` to everyone except the founder or an admin.
  - `PRIVATE` ideas return `403 PRIVATE_IDEA` to non-founders until M5 adds matching + confidentiality acceptance.
- **Cursor pagination (`exploreIdeas`):**
  - Queries `take: query.limit + 1` with `cursor: { id: query.cursor }, skip: 1`. If 13 rows come back for `limit = 12`, we return the first 12 and set `nextCursor` to the 12th item's ID. Unlike `OFFSET` pagination, cursor pagination doesn't skip or duplicate items when new ideas are published while someone is scrolling!

---

### D. PostgreSQL Full-Text Search ([apps/api/src/modules/search/routes.ts](../../apps/api/src/modules/search/routes.ts))

`GET /api/v1/search?q=...&type=all|ideas|people` runs parameterized `prisma.$queryRaw` queries against the GIN-indexed `searchVector` columns created in M1:

- `buildPrefixTsQuery()` turns `"khata split"` into `'khata:* & split:*'` so partial typing in the header search box matches `"KhataSplit"` immediately.
- Uses **tagged template literals** (``prisma.$queryRaw`... ${prefixQuery}` ``), which Prisma sends as SQL bind parameters—preventing SQL injection completely.
- Filters strictly to `visibility = 'PUBLIC'`, `status IN ('LIVE', 'CLOSED')`, and onboarded, non-banned users.

---

### E. Frontend Pages & Navigation ([apps/web/src/](../../apps/web/src/))

- **[SiteHeader.tsx](../../apps/web/src/components/layout/SiteHeader.tsx) & [MobileNav.tsx](../../apps/web/src/components/layout/MobileNav.tsx):** Added **Explore**, **Post idea**, a debounced (`250ms`) instant search dropdown in the header, and a mobile bottom tab bar (`Home`, `Explore`, `Post`, `Search`, `Profile`) on phone screens.
- **[ExplorePage.tsx](../../apps/web/src/pages/ExplorePage.tsx):** Uses TanStack Query's `useInfiniteQuery` for Sector, Stage, Track filters, Sort (`Newest`, `Trending`, `Most needed`), and **Load more** cursor pagination.
- **[SearchPage.tsx](../../apps/web/src/pages/SearchPage.tsx):** Dedicated `/search?q=` page with `All`, `Ideas`, and `People` tabs.
- **[IdeaEditorPage.tsx](../../apps/web/src/pages/IdeaEditorPage.tsx):** Handles both `/ideas/new` and `/ideas/:id/edit` with live **Preview** toggle, target audience chips, custom questions (`TEXT` / `CHOICE`), Cloudinary uploader, and **Save as draft** vs **Publish idea**.
- **[IdeaDetailPage.tsx](../../apps/web/src/pages/IdeaDetailPage.tsx):** Renders media gallery, prototype CTA button (`Open website` / `View design` / etc.), target audience tags, custom questions, and founder **Edit draft / Publish / Close test** actions.

---

## 3. Try These Hands-On Experiments

1. **Post a Draft, Preview, and Publish:**
   Go to `/ideas/new`, fill out a Theory or Prototype idea, click **Save as draft**, notice it does **not** appear on `/explore` yet, then click **Publish** on `/ideas/:id` and watch it immediately appear in `/explore` and `/search`!
2. **Test Prefix Search:**
   Type just the first 4 letters of an idea title (e.g. `khat`) or username (`demo`) into the top header search box and watch PostgreSQL's `tsvector` GIN index return instant results.
3. **Test Private Idea Isolation:**
   Create a `PRIVATE` idea and publish it, then log out (or open an incognito tab) and visit `/explore` or `/search`—confirm the private idea stays hidden!

---

## 4. Topics to Search & Study

- `"cloudinary signed upload direct browser nodejs"`
- `"cursor based pagination vs offset pagination"`
- `"postgresql to_tsquery prefix matching :* ts_rank"`
- `"tanstack query useInfiniteQuery pagination"`
- `"zod superRefine cross field validation"`
