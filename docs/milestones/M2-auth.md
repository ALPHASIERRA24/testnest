# Milestone M2 — Authentication, OAuth, Cookies & Rate Limiting

> **Goal of M2:** Let users create accounts and sign in securely using Email + Password, Google, GitHub, or LinkedIn (OIDC), verify their email, reset forgotten passwords, stay logged in via `httpOnly` JWT + rotated refresh cookies, and protect auth endpoints with rate limiting.

---

## 1. What Problem M2 Solves (From Scratch)

HTTP is **stateless** — every time your browser asks the Express API for data, the server forgets who you were on the previous request unless you prove your identity again.

A beginner mistake is storing a token in `localStorage` or storing plain-text passwords in the database. Here is why M2 is built differently:

1. **Passwords are never stored in plain text:** [service.ts](../../apps/api/src/modules/auth/service.ts) hashes every password with `bcryptjs` (cost factor `12`), so even a leaked database backup cannot reveal anyone's password.
2. **Tokens live in `httpOnly` cookies, not `localStorage`:** JavaScript running on a webpage (including malicious third-party scripts / XSS attacks) **cannot read** an `httpOnly` cookie, whereas the browser sends it automatically on API requests (`credentials: 'include'`).
3. **Two-token session model:**
   - **Access token (`tn_access`, 15 minutes):** A signed JWT checked quickly on every API request without needing to store every session in Postgres.
   - **Refresh token (`tn_refresh`, 30 days):** A random opaque secret whose **SHA-256 hash** is stored in the `RefreshToken` table so we can revoke sessions on logout or password reset—and rotate it on every refresh!

---

## 2. Source-by-Source Walkthrough

### A. Shared Auth Contracts ([packages/shared/src/schemas/auth.ts](../../packages/shared/src/schemas/auth.ts))

Both React Hook Form (in `apps/web`) and Express middleware (in `apps/api`) validate against the **exact same Zod schemas**:

- `signupSchema`: Requires `name` (2–80 chars), `email` (trimmed + lowercased), `password` (8–128 chars), `isAdult: z.literal(true)` (_"I confirm I am 18 or older"_), and `consentAccepted: z.literal(true)` (DPDP consent).
- `loginSchema`, `verifyEmailSchema`, `forgotPasswordSchema`, `resetPasswordSchema`: Strict validation for every auth form and endpoint.
- `authUserSchema`: Whitelists the exact user fields sent to the frontend (`id`, `email`, `emailVerified`, `username`, `name`, `avatarUrl`, `role`, `onboardingCompleted`, `isAdmin`, `linkedinVerified`, `reputation`, `reputationTier`, `currentStreak`, `longestStreak`) so `passwordHash` can **never** leak to the browser.
- `authProvidersSchema`: `{ google: boolean, github: boolean, linkedin: boolean }` tells the UI which OAuth providers have keys configured.

---

### B. Tokens, Hashing & Email ([apps/api/src/lib/jwt.ts](../../apps/api/src/lib/jwt.ts), [mailer.ts](../../apps/api/src/lib/mailer.ts))

1. **[jwt.ts](../../apps/api/src/lib/jwt.ts)**
   - `signAccessToken(userId, role)` & `verifyAccessToken(token)`: Signs/verifies 15-minute JWTs with `JWT_ACCESS_SECRET`.
   - `generateOpaqueToken()`: Creates 32 cryptographically random bytes (`64` hex characters) for refresh tokens, email verification links, and password resets.
   - `hashToken(rawToken)`: Hashes raw tokens with **SHA-256** before saving them to `RefreshToken.tokenHash` or `EmailToken.tokenHash`. Just like passwords, raw tokens never sit in the database.

2. **[mailer.ts](../../apps/api/src/lib/mailer.ts)**
   - Uses the **Resend** SDK when `RESEND_API_KEY` is set.
   - In test mode (`NODE_ENV === 'test'`), pushes outgoing emails into an in-memory `testOutbox` array instead of sending real network emails so Supertest can extract the verification/reset token directly.
   - In local dev, if `RESEND_API_KEY` is missing or Resend's free sandbox blocks sending to an address other than your own account email, it logs the `actionUrl` in the server console instead of crashing signup.

---

### C. Middleware: Auth, Validation & Rate Limiting

1. **[apps/api/src/middleware/auth.ts](../../apps/api/src/middleware/auth.ts)**
   - `requireAuth`: Extracts `tn_access` cookie (or `Authorization: Bearer ...`), verifies the JWT, loads the user from Prisma, blocks deleted or banned (`403 ACCOUNT_BANNED`) users, and attaches `req.authUser`.
   - `optionalAuth`: Attaches `req.authUser` when logged in, without failing for public visitors.
   - `requireVerifiedEmail`: Blocks unverified users with `403 EMAIL_NOT_VERIFIED` (used on protected actions in upcoming milestones).

2. **[apps/api/src/middleware/validate.ts](../../apps/api/src/middleware/validate.ts)**
   - Runs `schema.safeParse(req.body)` before controllers execute.
   - **Real bug we caught in M2:** Originally `validateBody` passed `result.error` to `errorHandler`, which checked `err instanceof ZodError`. In an npm workspaces monorepo, `packages/shared` and `apps/api` can resolve slightly different `ZodError` class references across module boundaries, causing `instanceof ZodError` to return `false` and return HTTP `500`! Wrapping failures directly in `new AppError(400, 'VALIDATION_ERROR', 'Invalid request input', result.error.flatten())` inside `validate.ts` solved it cleanly.

3. **[apps/api/src/middleware/rateLimit.ts](../../apps/api/src/middleware/rateLimit.ts)**
   - `authRateLimiter`: Allows **10 requests per minute per IP** on auth routes (`429 RATE_LIMITED`), preventing brute-force password guessing.
   - `writeRateLimiter`: Allows **60 write requests per minute** (ready for M3+ write endpoints).

---

### D. Auth Business Logic & OAuth ([apps/api/src/modules/auth/](../../apps/api/src/modules/auth/))

Notice our clean 3-layer separation from Section 3 of `plan.md`:

- **[routes.ts](../../apps/api/src/modules/auth/routes.ts)** maps URLs → rate limiter → Zod validator → controller.
- **[controller.ts](../../apps/api/src/modules/auth/controller.ts)** handles HTTP cookies (`tn_access`, `tn_refresh`, `tn_oauth_state`) and redirects — zero SQL/Prisma logic here.
- **[service.ts](../../apps/api/src/modules/auth/service.ts)** holds pure business logic (never touches `req`/`res`):
  - **Signup:** Rejects duplicate email (`409 EMAIL_TAKEN`), hashes password with `bcrypt` cost 12, creates `User` + `+6` `SIGNUP_BONUS` in `CreditLedger`, saves hashed `VERIFY` token (24h expiry), sends verification email, issues session cookies.
  - **Refresh token rotation & reuse detection (`refreshSession`):** Every `POST /api/v1/auth/refresh` revokes the old `RefreshToken` and issues a new one. If an attacker (or stale tab) tries to reuse an **already-revoked** refresh token, `refreshSession` detects the replay and immediately revokes **all** active refresh tokens for that user!
  - **Forgot / Reset password:** `POST /forgot-password` always returns `200 { ok: true }` so attackers cannot probe which emails have accounts. `POST /reset-password` updates `passwordHash`, marks the reset token used, and revokes all active refresh tokens.
- **[oauth.ts](../../apps/api/src/modules/auth/oauth.ts)** implements OAuth 2.0 / OpenID Connect for **Google**, **GitHub**, and **LinkedIn**:
  - `GET /api/v1/auth/:provider` generates a random `state` token stored in an `httpOnly` `tn_oauth_state` cookie and redirects to the provider. If that provider's keys aren't in `.env` (like LinkedIn right now), it cleanly returns `503 PROVIDER_NOT_CONFIGURED` (or redirects browser requests to `/login?error=provider_not_configured`).
  - `GET /api/v1/auth/:provider/callback` verifies `state` (preventing CSRF login attacks), exchanges `code` for the user's verified email & profile, and calls `handleOAuthLogin()`:
    1. Matches existing `(provider, providerAccountId)` in `Account`, **or**
    2. Links automatically to an existing `User` with the same **verified** email, **or**
    3. Creates a new `User` + `Account` + `+6` `SIGNUP_BONUS` credits.
    - Connecting **LinkedIn** automatically sets `linkedinVerified: true` (awarding the **"Verified"** badge!).

---

### E. Frontend Auth Flow ([apps/web/src/](../../apps/web/src/))

1. **[apps/web/src/lib/api.ts](../../apps/web/src/lib/api.ts)**
   - Wraps `fetch(..., { credentials: 'include' })` so cookies always travel with API requests.
   - If a request gets `401` (because the 15-min access JWT expired), `apiFetch` automatically calls `POST /api/v1/auth/refresh` once (deduplicated via `refreshPromise` so parallel requests don't trigger duplicate rotations!) and retries the original request seamlessly.

2. **[apps/web/src/features/auth/useAuth.ts](../../apps/web/src/features/auth/useAuth.ts) & [OAuthButtons.tsx](../../apps/web/src/features/auth/OAuthButtons.tsx)**
   - `useAuth()` manages the signed-in user in TanStack Query (`['auth', 'me']`) and exposes `login`, `signup`, and `logout` mutations.
   - `OAuthButtons` fetches `/api/v1/auth/providers` and shows disabled **"Not configured"** buttons for any provider without env keys instead of broken links.

3. **Pages & Header:**
   - [SiteHeader.tsx](../../apps/web/src/components/layout/SiteHeader.tsx) — Shows Log in / Sign up, or your name + LinkedIn **Verified** badge + **Unverified email** badge + Log out.
   - [LoginPage.tsx](../../apps/web/src/pages/LoginPage.tsx) (`/login`), [SignupPage.tsx](../../apps/web/src/pages/SignupPage.tsx) (`/signup`), [VerifyEmailPage.tsx](../../apps/web/src/pages/VerifyEmailPage.tsx) (`/verify-email`), [ResetPasswordPage.tsx](../../apps/web/src/pages/ResetPasswordPage.tsx) (`/reset-password`), and updated [HomePage.tsx](../../apps/web/src/pages/HomePage.tsx).

---

## 3. Try These Hands-On Experiments

1. **Test full email signup & Resend in your browser:**
   Run `npm run dev`, open `http://localhost:5173/signup`, sign up with `adityashelar24@gmail.com`, check your Gmail inbox for the Resend verification email, click the link (`/verify-email?token=...`), and watch the **"Unverified email"** badge disappear in the header!
2. **Test Google or GitHub OAuth linking:**
   Log out, then click **Continue with Google** (or **Continue with GitHub**) on `/login` using the same email — inspect the `Account` table in `npm run db:studio` and see how TestNest linked the OAuth provider to your existing `User` instead of creating a duplicate account.
3. **Inspect refresh tokens in Prisma Studio:**
   Open `RefreshToken` in `npm run db:studio` after logging in, logging out, or refreshing — notice `tokenHash` is a 64-character SHA-256 hash and `revokedAt` fills in automatically on logout or rotation.

---

## 4. Topics to Search & Study

- `"jwt access token vs refresh token httponly cookie"`
- `"refresh token rotation and reuse detection"`
- `"oauth 2.0 authorization code flow state parameter csrf"`
- `"bcrypt password hashing cost factor"`
- `"react hook form zod resolver tutorial"`
