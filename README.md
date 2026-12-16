# TestNest

**TestNest. Where ideas get tested before they fly.**

_Know if your startup will work before you build it._

TestNest is an open-source (AGPL-3.0) startup validation platform where founders post ideas or prototypes, match with real target-audience testers, and receive structured human feedback alongside sourced AI market research.

## Tech Stack

- **Monorepo:** npm workspaces (`apps/api`, `apps/web`, `packages/shared`)
- **Backend:** Node.js 20+, Express, TypeScript (strict), Zod, Prisma, PostgreSQL (Neon)
- **Frontend:** React 18, Vite, TypeScript (strict), Tailwind CSS, shadcn/ui, TanStack Query, React Router
- **Testing & Quality:** Vitest, Supertest, React Testing Library, ESLint, Prettier, Husky

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `apps/api/.env.example` to `apps/api/.env` and configure your Neon `dev` and `test` database URLs (or use `neon checkout dev` if using Neon CLI).
3. Start both the API (`:4000`) and web app (`:5173`):
   ```bash
   npm run dev
   ```
4. Verify checks:
   ```bash
   npm run lint
   npm run typecheck
   npm test
   ```
