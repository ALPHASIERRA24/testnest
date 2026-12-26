# Milestone M9 — AI Feedback Summary & Sourced AI Research Report

**Cost impact:** `$0` (zero new npm dependencies — uses built-in `fetch` against configurable provider adapters; optional `AI_API_KEY` + `TAVILY_API_KEY` both offer `$0` free tiers and show a calm `"Not configured"` state when omitted).

## 1. Interfaces & Hallucination Guardrails

- [`searchService.ts`](../../apps/api/src/modules/ai/searchService.ts):
  - Defines `SearchService` (`isConfigured()`, `search(query, maxResults)`) and `TavilySearchService` using native `fetch` against Tavily's REST endpoint.
- [`aiService.ts`](../../apps/api/src/modules/ai/aiService.ts):
  - Defines `AiService` (`isConfigured()`, `summarizeFeedback()`, `writeResearchReport()`) and `ProviderAiService` supporting `gemini` (default), `openai`, and `anthropic` via native `fetch` + strict Zod output validation.
  - **`sanitizeGroundedResearch(raw, allowedSources)`:** cross-checks every cited `sourceUrl` against the real URLs returned by `SearchService`. Any unrecognized competitor link is dropped, and any unsupported trend or pricing claim is rewritten with `sourceUrl: null` and labeled `"No reliable source found"`.

---

## 2. Backend Endpoints & `pg-boss` Background Job

- [`service.ts`](../../apps/api/src/modules/ai/service.ts) & [`routes.ts`](../../apps/api/src/modules/ai/routes.ts):
  - `POST /api/v1/ideas/:id/ai-summary`: founder-only; synthesizes only visible structured review text for the selected round (zero tester PII), upserts `AiSummary`, and surfaces cleanly inside `GET /api/v1/ideas/:id/report` and `/r/:token`.
  - `GET /api/v1/ideas/:id/ai-report`: founder-only; returns the latest `AiReport` (`PENDING | RUNNING | DONE | FAILED`) plus `{ aiConfigured, searchConfigured, dailyLimit: 3, reportsUsedToday }`.
  - `POST /api/v1/ideas/:id/ai-report`: enforces `MAX_AI_REPORTS_PER_IDEA_PER_DAY = 3` (`429 AI_REPORT_RATE_LIMITED`), creates an `AiReport` row (`PENDING`), and dispatches `ai-research-report` via [`boss.ts`](../../apps/api/src/jobs/boss.ts) (falling back to async local execution in serverless/test runs).
- [`researchJob.ts`](../../apps/api/src/modules/ai/researchJob.ts):
  - `processAiResearchReportJob(reportId)` claims `PENDING -> RUNNING` atomically, searches competitors, market size/trends, and pricing benchmarks via `SearchService`, synthesizes the brief via `AiService`, and stores `DONE` (or `FAILED` + error message).

---

## 3. Editorial Report UI (`apps/web`)

- [`IdeaReportPage.tsx`](../../apps/web/src/pages/IdeaReportPage.tsx): added the **Human report | AI research** segmented tab bar synced to `?tab=human|ai` with automatic polling while background jobs are `PENDING` or `RUNNING`.
- [`HumanReportView.tsx`](../../apps/web/src/features/reports/HumanReportView.tsx): added the 2×2 **AI Feedback Synthesis** matrix (_What Resonates_, _Key Doubts & Worries_, _Feature Wishes_, _What To Fix First_).
- [`AiResearchPanel.tsx`](../../apps/web/src/features/reports/AiResearchPanel.tsx): renders the mandatory epistemic disclaimer banner (_"AI estimate based on public web sources. Treat it as a starting point; the human report is the real signal."_), calm not-configured checklist when keys are missing, progress steps during generation, numbered editorial research sections, clickable source domain pills, `"No reliable source found"` labels, and the numbered source index.
