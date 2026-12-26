import type { AiResearchStateResponse } from '@testnest/shared';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface AiResearchPanelProps {
  state: AiResearchStateResponse | undefined;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  requestBusy: boolean;
  requestError: string | null;
  onRunResearch: () => Promise<void>;
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function SourcePill({ url }: { url: string | null }) {
  if (!url) {
    return (
      <span className="inline-flex items-center rounded-md border border-border bg-canvas px-2 py-0.5 text-[11px] font-medium text-muted">
        No reliable source found
      </span>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-accent transition-colors hover:border-accent/40 hover:bg-canvas"
    >
      {getHostname(url)}
      <ExternalLink className="h-2.5 w-2.5" />
    </a>
  );
}

export function AiResearchPanel({
  state,
  isLoading,
  isError,
  errorMessage,
  requestBusy,
  requestError,
  onRunResearch,
}: AiResearchPanelProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Card className="h-24 animate-pulse bg-surface/60" />
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="h-44 animate-pulse bg-surface/60" />
          <Card className="h-44 animate-pulse bg-surface/60" />
        </div>
      </div>
    );
  }

  if (isError || !state) {
    return (
      <Card>
        <CardContent className="py-10 text-sm text-red-700">
          {errorMessage ?? 'Unable to load AI research status right now.'}
        </CardContent>
      </Card>
    );
  }

  const { latestReport, config } = state;
  const bothConfigured = config.aiConfigured && config.searchConfigured;
  const quotaReached = config.reportsUsedToday >= config.dailyLimit;
  const isInFlight = latestReport?.status === 'PENDING' || latestReport?.status === 'RUNNING';

  return (
    <div className="space-y-6">
      {/* Mandatory Epistemic Disclaimer Masthead */}
      <div className="flex flex-col justify-between gap-4 rounded-card border border-border bg-surface p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-canvas text-accent">
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-ink">
              AI estimate based on public web sources. Treat it as a starting point; the human
              report is the real signal.
            </p>
            <p className="text-xs text-muted">
              {config.reportsUsedToday} of {config.dailyLimit} daily market research runs used for
              this idea
            </p>
          </div>
        </div>

        <Button
          onClick={() => void onRunResearch()}
          disabled={!bothConfigured || quotaReached || requestBusy || isInFlight}
          className="shrink-0"
        >
          <Search className={`h-4 w-4 ${isInFlight || requestBusy ? 'animate-pulse' : ''}`} />
          {isInFlight
            ? 'Researching...'
            : quotaReached
              ? 'Daily limit reached'
              : latestReport?.status === 'DONE'
                ? 'Run updated research'
                : 'Generate AI research report'}
        </Button>
      </div>

      {requestError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {requestError}
        </div>
      )}

      {/* Friendly Not-Configured State */}
      {!bothConfigured && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Compass className="h-5 w-5 text-accent" />
              Market Research Not Configured Yet
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted">
            <p>
              To keep TestNest free until you opt in, live web search and LLM synthesis stay turned
              off unless API keys are set in <code className="font-mono">apps/api/.env</code>.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-border bg-canvas/70 px-3.5 py-2.5">
                <div>
                  <p className="font-medium text-ink">AI Provider (`AI_API_KEY`)</p>
                  <p className="text-xs text-muted">Gemini AI Studio free tier supported</p>
                </div>
                <Badge variant={config.aiConfigured ? 'success' : 'outline'}>
                  {config.aiConfigured ? 'Configured' : 'Not configured'}
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border bg-canvas/70 px-3.5 py-2.5">
                <div>
                  <p className="font-medium text-ink">Web Search (`TAVILY_API_KEY`)</p>
                  <p className="text-xs text-muted">1,000 free monthly searches</p>
                </div>
                <Badge variant={config.searchConfigured ? 'success' : 'outline'}>
                  {config.searchConfigured ? 'Configured' : 'Not configured'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* In-Progress Background Job State */}
      {isInFlight && (
        <Card>
          <CardContent className="space-y-4 py-8">
            <div className="flex items-center gap-3">
              <RefreshCw className="h-5 w-5 animate-spin text-accent" />
              <div>
                <p className="font-medium text-ink">
                  {latestReport.status === 'PENDING'
                    ? 'Queued background research job...'
                    : 'Searching web sources and verifying citations...'}
                </p>
                <p className="text-xs text-muted">
                  This page updates automatically as soon as the research brief is ready.
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="flex items-center gap-2 rounded-lg border border-border bg-canvas/60 px-3 py-2 text-ink">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                1. Scanning competitors, market size &amp; pricing via SearchService
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-canvas/60 px-3 py-2 text-muted">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                2. Synthesizing grounded claims with source URLs
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Failed Job State */}
      {latestReport?.status === 'FAILED' && (
        <Card className="border-amber-200">
          <CardContent className="flex items-start gap-3 py-6 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="space-y-1">
              <p className="font-medium">Previous research attempt did not complete</p>
              <p className="text-xs text-amber-800">
                {latestReport.errorMessage ?? 'Unexpected error while fetching external sources.'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State (Configured, no run yet) */}
      {bothConfigured && !latestReport && (
        <Card>
          <CardContent className="space-y-2 py-12 text-center">
            <p className="font-serif text-2xl text-ink">No AI market brief generated yet</p>
            <p className="mx-auto max-w-md text-sm text-muted">
              Click &ldquo;Generate AI research report&rdquo; to find real competitors, market
              trends, pricing benchmarks, and positioning — every claim linked to its source URL.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Completed Research Brief */}
      {latestReport?.status === 'DONE' && latestReport.content && (
        <div className="space-y-6">
          {/* 01 · Positioning Lead */}
          <Card>
            <CardContent className="space-y-2 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                  01 · Suggested Positioning
                </span>
                <span className="text-xs text-muted">
                  Generated {new Date(latestReport.updatedAt).toLocaleString()}
                </span>
              </div>
              <p className="font-serif text-2xl leading-snug text-ink sm:text-[26px]">
                {latestReport.content.suggestedPositioning}
              </p>
            </CardContent>
          </Card>

          {/* 02 · Competitors */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold tracking-tight">
                02 · Similar Products &amp; Competitors ({latestReport.content.competitors.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {latestReport.content.competitors.length === 0 ? (
                <p className="text-sm text-muted">
                  No direct competitors with verifiable source links found.
                </p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {latestReport.content.competitors.map((comp, idx) => (
                    <div
                      key={`${comp.name}-${idx}`}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-canvas/50 p-4"
                    >
                      <div className="space-y-1">
                        <p className="font-medium text-ink">{comp.name}</p>
                        <p className="text-sm leading-relaxed text-muted">{comp.summary}</p>
                      </div>
                      <div>
                        <SourcePill url={comp.sourceUrl} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 03 · Market Trends & Pricing Benchmarks */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold tracking-tight">
                  03 · Market Size &amp; Trends
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {latestReport.content.marketTrends.length === 0 ? (
                  <p className="text-sm text-muted">No reliable source found.</p>
                ) : (
                  latestReport.content.marketTrends.map((trend, idx) => (
                    <div
                      key={idx}
                      className="space-y-1.5 border-b border-border/70 pb-3 last:border-b-0 last:pb-0"
                    >
                      <p className="text-sm leading-relaxed text-ink">{trend.finding}</p>
                      <SourcePill url={trend.sourceUrl} />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold tracking-tight">
                  04 · Pricing Benchmarks
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {latestReport.content.pricingBenchmarks.length === 0 ? (
                  <p className="text-sm text-muted">No reliable source found.</p>
                ) : (
                  latestReport.content.pricingBenchmarks.map((item, idx) => (
                    <div
                      key={idx}
                      className="space-y-1.5 border-b border-border/70 pb-3 last:border-b-0 last:pb-0"
                    >
                      <p className="text-sm leading-relaxed text-ink">{item.insight}</p>
                      <SourcePill url={item.sourceUrl} />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* 05 · Key Risks */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold tracking-tight">
                05 · Key Risks to Validate
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {latestReport.content.keyRisks.map((r, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border bg-canvas/40 px-4 py-3 text-sm"
                >
                  <p className="flex-1 text-ink">{r.risk}</p>
                  <SourcePill url={r.sourceUrl} />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* 06 · Full Citations Index */}
          {latestReport.sources.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold tracking-tight">
                  06 · Sources Consulted ({latestReport.sources.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-2.5 text-xs">
                  {latestReport.sources.map((src, idx) => (
                    <li key={src.url} className="flex items-start gap-2.5">
                      <span className="mt-0.5 font-mono text-muted">[{idx + 1}]</span>
                      <div className="min-w-0 flex-1">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                        >
                          {src.title}
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                        <p className="truncate font-mono text-[11px] text-muted">{src.url}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
