# Milestone M3 — Mandatory Onboarding, Profiles, Mode Switch & Terms

> **Goal of M3:** Ensure every new user picks their role (`FOUNDER`, `TESTER`, or `BOTH`), chooses a unique `@username` with live availability checking, and fills out the matching profile fields before reaching the rest of the app—plus provide `/settings`, public `/u/:username` profiles, a top-bar Founder/Tester mode switcher, and readable `/terms` & `/privacy` pages linked from `/signup`.

---

## 1. What Problem M3 Solves (From Scratch)

Most social apps let new users skip filling out their profile. On TestNest, skipping the profile breaks the core promise: **matching ideas to their real target audience**.

So M3 adds two protections working together:

1. **Frontend Route Guard ([RouteGuards.tsx](../../apps/web/src/app/RouteGuards.tsx)):** Any signed-in user with `onboardingCompleted === false` who tries to visit `/`, `/settings`, or `/u/:username` is automatically redirected to `/onboarding`.
2. **Backend Validation & Transaction ([apps/api/src/modules/users/service.ts](../../apps/api/src/modules/users/service.ts)):** When they finish Step 3, the API checks username uniqueness, validates all matching fields with Zod, updates `User.onboardingCompleted = true`, and creates their `Profile` row inside a single database transaction.

We also refined `/signup` in M3 so users tick **one** combined checkbox (_"I confirm I am 18 or older and agree to TestNest's Terms & Conditions and Privacy Notice"_) with clickable links to `/terms` and `/privacy`.

---

## 2. Source-by-Source Walkthrough

### A. Shared Schemas ([packages/shared/src/schemas/users.ts](../../packages/shared/src/schemas/users.ts) & [auth.ts](../../packages/shared/src/schemas/auth.ts))

- **`signupSchema` (`auth.ts`):** Uses a single `acceptedTerms: z.literal(true)` field so the signup UI stays clean while still recording 18+ confirmation and DPDP consent (`consentAt`).
- **`usernameSchema` (`users.ts`):** Enforces `3–30` characters, trims, lowercases automatically, and restricts characters to `/^[a-z0-9_]+$/` so URLs like `/u/aditya_builds` stay clean and `@Aditya` never collides with `@aditya`.
- **`profileFieldsSchema` & `onboardingSchema`:**
  - Enforces all required matching fields: `ageGroup`, `city`, `state`, `profession`, `lifeStage`, `interests` (1–8 sectors), and `problems` (1–6 problem areas).
  - Validates optional fields (`bio` max 300 chars, `college`, `company`, `linkedinUrl` starting with `http(s)://`).
- **`publicProfileSchema`:** Explicitly defines what anyone can see on `/u/:username`—never includes `email`, `passwordHash`, or `DRAFT`/`PRIVATE` ideas.

---

### B. Backend Users & Profile API ([apps/api/src/modules/users/](../../apps/api/src/modules/users/))

In [apps/api/src/app.ts](../../apps/api/src/app.ts), we mounted two routers matching Section 17 of `plan.md`:

- **`/api/v1/users`** (`usersRouter`):
  - `GET /api/v1/users/check-username?username=...` — Runs `checkUsernameAvailability()`. Rejects invalid formats, blocks `RESERVED_USERNAMES` (`admin`, `login`, `onboarding`, etc.), and checks Prisma `user.findUnique({ where: { username } })`. Uses `optionalAuth` so a logged-in user checking their **own** current username in Settings still gets `{ available: true }`.
  - `GET /api/v1/users/:username` — Loads the public profile (`Profile`, earned `UserBadge`s, public `LIVE`/`CLOSED` `Idea`s, follower/following/review counts, and `isFollowing` when logged in). Returns `404 USER_NOT_FOUND` for missing, deleted, or banned users.
- **`/api/v1/me`** (`meRouter`, all protected by `requireAuth`):
  - `PUT /api/v1/me/onboarding` — Protected by `writeRateLimiter` + `validateBody(onboardingSchema)`. Calls `completeOnboarding()`, which uses `prisma.$transaction(async (tx) => ...)` so `User` (`role`, `username`, `onboardingCompleted: true`, `notificationPrefs`) and `Profile` (`upsert`) succeed or fail together atomically.
  - `GET /api/v1/me/profile` & `PUT /api/v1/me/profile` — Loads and updates account settings, profile matching fields, and `notificationPrefs` (`emailMatches`, `emailCheckins`, `emailReplies`, `emailDigest`).

---

### C. Frontend Onboarding, Settings, Public Profile & Guards

1. **Route Guards ([apps/web/src/app/RouteGuards.tsx](../../apps/web/src/app/RouteGuards.tsx) & [App.tsx](../../apps/web/src/App.tsx))**
   - `RequireOnboardedIfSignedIn` wraps app routes (`/`, `/settings`, `/u/:username`). If `user` is signed in and `!user.onboardingCompleted`, it returns `<Navigate to="/onboarding" replace />`.
   - `OnboardingGuard` wraps `/onboarding`. Unauthenticated visitors go to `/login`; already-onboarded users go to `/`.
   - Legal & recovery routes (`/terms`, `/privacy`, `/verify-email`, `/reset-password`) remain accessible without blocking.

2. **3-Step Onboarding Wizard ([apps/web/src/pages/OnboardingPage.tsx](../../apps/web/src/pages/OnboardingPage.tsx))**
   - **Step 1 (Role):** Pick `Founder`, `Tester`, or `Both` via accessible icon cards.
   - **Step 2 (Username):** Uses a `300ms` **debounce** (`useEffect` + `window.setTimeout` + cleanup `clearTimeout`) so typing `@aditya_24` only calls `/api/v1/users/check-username` after you pause typing—avoiding wasted network calls on every keystroke!
   - **Step 3 (Matching Profile):** Uses our shared [ProfileMatchingFields.tsx](../../apps/web/src/features/users/ProfileMatchingFields.tsx) component:
     - **City autocomplete:** Uses a native HTML `<datalist>` populated from `INDIAN_CITIES` in `@testnest/shared`. When you pick a listed city like `Pune`, `handleCityChange` auto-fills `state` (`Maharashtra`) while still letting you type any town freely!
     - **Multi-select chips:** Interactive pills enforce 1–8 `interests` and 1–6 `problems`, using `SECTOR_LABELS` and `PROBLEM_AREA_LABELS`.
     - Submitting updates TanStack Query's `['auth', 'me']` cache immediately (`queryClient.setQueryData`) so the route guard lets you straight onto `/` without waiting for another fetch.

3. **Founder / Tester Mode Switcher ([ModeProvider.tsx](../../apps/web/src/features/users/ModeProvider.tsx), [useMode.ts](../../apps/web/src/features/users/useMode.ts), [SiteHeader.tsx](../../apps/web/src/components/layout/SiteHeader.tsx))**
   - React Context (`ModeProvider`) stores your active mode (`FOUNDER` or `TESTER`) in `localStorage`.
   - Users with role `BOTH` can toggle between **Founder** and **Tester** right in the top bar; single-role users stay pinned to their role until changed in Settings.
   - _(Notice why `ModeProvider.tsx` and `useMode.ts` are separate files: Vite Fast Refresh prefers `.tsx` files to export only React components!)_

4. **Settings & Public Profile ([SettingsPage.tsx](../../apps/web/src/pages/SettingsPage.tsx), [PublicProfilePage.tsx](../../apps/web/src/pages/PublicProfilePage.tsx))**
   - `/settings` loads `GET /api/v1/me/profile`, reuses `ProfileMatchingFields`, and adds notification toggles + digest frequency (`WEEKLY` / `DAILY` / `NONE`).
   - `/u/:username` renders the public profile card (LinkedIn **Verified** badge if linked, reputation score/tier, streak flame, follower/review counts, city/profession/interests, earned badges, and public ideas).

5. **Readable Legal Pages ([TermsPage.tsx](../../apps/web/src/pages/TermsPage.tsx), [PrivacyPage.tsx](../../apps/web/src/pages/PrivacyPage.tsx))**
   - Linked directly from the single combined 18+ & consent checkbox on [SignupPage.tsx](../../apps/web/src/pages/SignupPage.tsx).

---

## 3. Verification Tests

- **API integration tests ([apps/api/src/modules/users/users.test.ts](../../apps/api/src/modules/users/users.test.ts)):** Tests invalid/reserved/taken username checks, `PUT /me/onboarding` validation & transaction, duplicate username `409`, `GET/PUT /me/profile` updates, and `GET /users/:username` (confirming `email` is never exposed and unknown usernames return `404`).
- **Web UI tests ([apps/web/src/pages/OnboardingPages.test.tsx](../../apps/web/src/pages/OnboardingPages.test.tsx) & [AuthPages.test.tsx](../../apps/web/src/pages/AuthPages.test.tsx)):** Verifies the onboarding redirect gate blocks un-onboarded users from `/` and verifies the combined 18+ & Terms/Privacy links on `/signup`.

---

## 4. Try These Hands-On Experiments

1. **Test the onboarding gate live:**
   Run `npm run dev`, sign up with a brand-new account on `/signup` (or log in with the account you created in M2, which has `onboardingCompleted: false`), and try visiting `http://localhost:5173/` — watch it redirect you straight to `/onboarding` until you finish all 3 steps!
2. **Test city autocomplete + live username check:**
   In Step 2, type `admin` (blocked as reserved) or `demo_founder` (taken by M1's seed user), then type your own handle. In Step 3, type `Pune` or `Bengaluru` in **City** and watch **State** fill automatically.
3. **Visit your public profile:**
   After finishing onboarding, click your `@username` in the top bar (or go to `http://localhost:5173/u/<your-username>`) and see how your public profile renders without showing your private email.

---

## 5. Topics to Search & Study

- `"prisma interactive transactions $transaction"`
- `"react router protected routes navigate replace"`
- `"debouncing input api calls react useEffect"`
- `"react context provider custom hook typescript"`
- `"india dpdp act consent and purpose limitation basics"`
