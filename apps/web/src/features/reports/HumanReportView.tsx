import {
  DISAPPOINTMENT_LABELS,
  IDEA_STAGE_LABELS,
  PAY_BAND_LABELS,
  REACTION_LABELS,
  SECTOR_LABELS,
  type HumanReportData,
} from '@testnest/shared';
import {
  ArrowLeft,
  BellRing,
  Check,
  Copy,
  Link2,
  Printer,
  Quote,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface HumanReportViewProps {
  report: HumanReportData;
  isPublicShare?: boolean;
  onSelectVersion?: (version: number) => void;
  onCreateShareLink?: () => Promise<void>;
  onRevokeShareLink?: (id: string) => Promise<void>;
  onGenerateAiSummary?: () => Promise<void>;
  shareBusy?: boolean;
  summaryBusy?: boolean;
  summaryError?: string | null;
}

const DIMENSION_LABELS: Record<'lifeStage' | 'profession' | 'ageGroup', string> = {
  lifeStage: 'Life stage',
  profession: 'Profession',
  ageGroup: 'Age group',
};

export function HumanReportView({
  report,
  isPublicShare = false,
  onSelectVersion,
  onCreateShareLink,
  onRevokeShareLink,
  onGenerateAiSummary,
  shareBusy = false,
  summaryBusy = false,
  summaryError = null,
}: HumanReportViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { idea, headline, reactionSplit, payBandDistribution, topQuotes, segments } = report;

  const reactionRows: Array<{ key: 'USE' | 'MAYBE' | 'PASS'; count: number; color: string }> = [
    { key: 'USE', count: reactionSplit.USE, color: 'bg-leaf' },
    { key: 'MAYBE', count: reactionSplit.MAYBE, color: 'bg-lime' },
    { key: 'PASS', count: reactionSplit.PASS, color: 'bg-lotus' },
  ];

  const handleCopy = async (id: string, token: string) => {
    const shareUrl = `${window.location.origin}/r/${token}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          {!isPublicShare && (
            <Link
              to={`/ideas/${idea.id}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink print:hidden"
            >
              <ArrowLeft className="h-4 w-4" /> Back to idea
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{SECTOR_LABELS[idea.category]}</Badge>
            <Badge variant="outline">{IDEA_STAGE_LABELS[idea.stage]}</Badge>
            <Badge variant="outline">
              {idea.track === 'PROTOTYPE' ? 'Prototype Test' : 'Theory Test'}
            </Badge>
            <Badge variant={idea.status === 'LIVE' ? 'success' : 'warning'}>{idea.status}</Badge>
            {isPublicShare && <Badge variant="outline">Shared Read-Only Report</Badge>}
          </div>
          <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">{idea.title}</h1>
          <p className="max-w-2xl text-sm text-muted">{idea.pitch}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {idea.availableVersions.length > 1 && onSelectVersion && (
            <div className="flex items-center gap-1 rounded-lg border border-border bg-surface p-1 text-xs">
              {idea.availableVersions.map((ver) => (
                <button
                  key={ver}
                  type="button"
                  onClick={() => onSelectVersion(ver)}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    report.versionNumber === ver
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Round {ver}
                </button>
              ))}
            </div>
          )}

          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print / PDF
          </Button>
        </div>
      </div>

      {/* Headline Sean Ellis 40% PMF Signal */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Product-Market Fit Signal (Round {report.versionNumber})</CardTitle>
            <Badge variant="outline" className="gap-1.5">
              <BellRing className="h-3.5 w-3.5 text-accent" />
              {report.commitmentSignals.notifyAtLaunchCount} launch notification opt-ins
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-5xl font-extrabold text-leaf">
              {headline.veryDisappointedPct}%
            </span>
            <span className="text-sm font-medium text-muted">
              would be &ldquo;Very disappointed&rdquo; ({headline.veryDisappointedCount} of{' '}
              {headline.totalReviews} {headline.totalReviews === 1 ? 'review' : 'reviews'})
            </span>
          </div>

          <p className="text-sm text-ink">{headline.verdict}</p>

          {/* Benchmark bar with 40% line */}
          <div className="space-y-1.5">
            <div className="relative h-5 w-full overflow-hidden rounded-full border border-border bg-petal">
              <div
                className={`h-full transition-all ${
                  headline.veryDisappointedPct >= headline.benchmarkPct ? 'bg-lime' : 'bg-leaf'
                }`}
                style={{ width: `${Math.min(100, headline.veryDisappointedPct)}%` }}
              />
              <div
                className="absolute inset-y-0 w-0.5 bg-raspberry"
                style={{ left: `${headline.benchmarkPct}%` }}
                title="40% Sean Ellis PMF benchmark"
              />
            </div>
            <div className="flex justify-between text-xs text-muted">
              <span>0%</span>
              <span className="font-medium text-ink">40% PMF benchmark</span>
              <span>100%</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 border-t border-border pt-3 text-xs text-muted">
            <span>Very disappointed: {headline.veryDisappointedPct}%</span>
            <span>Somewhat disappointed: {headline.somewhatDisappointedPct}%</span>
            <span>Not disappointed: {headline.notDisappointedPct}%</span>
          </div>
        </CardContent>
      </Card>

      {/* Reaction Split & Willingness to Pay Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Reaction Split ({reactionSplit.total})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {reactionSplit.total === 0 ? (
              <p className="text-sm text-muted">No quick reactions yet.</p>
            ) : (
              reactionRows.map((row) => {
                const pct =
                  reactionSplit.total > 0 ? Math.round((row.count / reactionSplit.total) * 100) : 0;
                return (
                  <div key={row.key} className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-ink">{REACTION_LABELS[row.key]}</span>
                      <span className="text-muted">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                      <div className={`h-full ${row.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              Willingness to Pay ({idea.payMode === 'MONTHLY' ? 'Monthly' : 'One-time'})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {headline.totalReviews === 0 ? (
              <p className="text-sm text-muted">No pricing data yet.</p>
            ) : (
              payBandDistribution.map((row, idx) => {
                const barColors = ['bg-leaf', 'bg-lime', 'bg-raspberry', 'bg-lotus'];
                const barClass = barColors[idx % barColors.length] ?? 'bg-leaf';
                return (
                  <div key={row.band} className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-ink">{row.label}</span>
                      <span className="text-muted">
                        {row.count} ({row.pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-petal">
                      <div className={`h-full ${barClass}`} style={{ width: `${row.pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Retention Funnel (Prototype track only) */}
      {report.retention && (
        <Card>
          <CardHeader>
            <CardTitle>Prototype Retention Funnel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {report.retention.startedCount === 0 ? (
              <p className="text-sm text-muted">
                No testers have joined this prototype test round yet.
              </p>
            ) : (
              report.retention.steps.map((step, idx) => {
                const funnelColors = ['bg-leaf', 'bg-lime', 'bg-raspberry', 'bg-lotus'];
                const barClass = funnelColors[idx % funnelColors.length] ?? 'bg-leaf';
                return (
                  <div key={step.key} className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-ink">{step.label}</span>
                      <span className="text-muted">
                        {step.count} of {report.retention!.startedCount} ({step.pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-petal">
                      <div className={`h-full ${barClass}`} style={{ width: `${step.pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      )}

      {/* AI Synthesis of Tester Reviews */}
      {(report.aiSummary || (!isPublicShare && onGenerateAiSummary)) && (
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b border-border/80 bg-canvas/40 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-accent" />
                <CardTitle>AI Feedback Synthesis</CardTitle>
              </div>
              <p className="text-xs text-muted">
                {report.aiSummary
                  ? `Distilled strictly from ${report.aiSummary.content.reviewCountUsed} verified tester reviews · ${new Date(report.aiSummary.generatedAt).toLocaleDateString()}`
                  : 'Distills submitted tester reviews into themes, doubts, wishes, and first fixes.'}
              </p>
            </div>

            {!isPublicShare && onGenerateAiSummary && (
              <Button
                size="sm"
                variant={report.aiSummary ? 'outline' : 'default'}
                disabled={summaryBusy || headline.totalReviews === 0}
                onClick={() => void onGenerateAiSummary()}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${summaryBusy ? 'animate-spin' : ''}`} />
                {summaryBusy
                  ? 'Synthesizing...'
                  : report.aiSummary
                    ? 'Refresh synthesis'
                    : 'Generate AI summary'}
              </Button>
            )}
          </CardHeader>

          <CardContent className="pt-5">
            {summaryError && (
              <div className="mb-4 rounded-lg border border-border bg-canvas px-4 py-3 text-xs text-muted">
                {summaryError}
              </div>
            )}

            {!report.aiSummary ? (
              <p className="text-sm text-muted">
                {headline.totalReviews === 0
                  ? 'Collect at least one structured review first to synthesize feedback themes.'
                  : 'Click "Generate AI summary" to organize tester quotes into top likes, worries, feature wishes, and priority fixes.'}
              </p>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {[
                  {
                    title: 'What Resonates (Top Likes)',
                    items: report.aiSummary.content.topLikes,
                    accentClass: 'border-lime',
                  },
                  {
                    title: 'Key Doubts & Worries',
                    items: report.aiSummary.content.topWorries,
                    accentClass: 'border-raspberry',
                  },
                  {
                    title: 'Feature Wishes',
                    items: report.aiSummary.content.topFeatureWishes,
                    accentClass: 'border-lotus',
                  },
                  {
                    title: 'What To Fix First',
                    items: report.aiSummary.content.whatToFixFirst,
                    accentClass: 'border-leaf',
                  },
                ].map((col) => (
                  <div key={col.title} className={`border-l-2 ${col.accentClass} pl-4 space-y-2`}>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                      {col.title}
                    </h3>
                    <ul className="space-y-1.5 text-sm leading-relaxed text-ink">
                      {col.items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Top Helpful Quotes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Quote className="h-5 w-5 text-accent" />
            Top Tester Quotes ({topQuotes.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {topQuotes.length === 0 ? (
            <p className="text-sm text-muted">No review quotes yet for this round.</p>
          ) : (
            topQuotes.map((q) => (
              <div
                key={q.id}
                className="rounded-lg border border-border bg-canvas/50 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    {q.tester ? (
                      <span className="font-medium text-ink">
                        {q.tester.name ?? (q.tester.username ? `@${q.tester.username}` : 'Tester')}
                      </span>
                    ) : (
                      <span className="font-medium text-muted">Anonymous Tester</span>
                    )}
                    <Badge variant="outline">{DISAPPOINTMENT_LABELS[q.disappointment]}</Badge>
                    <Badge variant="outline">{PAY_BAND_LABELS[q.payBand]}</Badge>
                    {q.helpful === true && <Badge variant="success">Marked Helpful</Badge>}
                  </div>
                  <span className="text-muted">{new Date(q.createdAt).toLocaleDateString()}</span>
                </div>

                <p className="text-sm font-medium text-ink">&ldquo;{q.mainBenefit}&rdquo;</p>
                <p className="text-xs text-muted">
                  <strong className="text-ink">Problem solved:</strong> {q.problemSolved}
                </p>
                <p className="text-xs text-muted">
                  <strong className="text-ink">Key worry:</strong> {q.worry}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Audience Segment Breakdown (privacy threshold >= 3 reviews) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-accent" />
            Breakdown by Audience Segment
          </CardTitle>
        </CardHeader>
        <CardContent>
          {segments.length === 0 ? (
            <p className="text-sm text-muted">
              Segments appear once at least 3 testers in a demographic group (life stage,
              profession, or age group) submit reviews to protect tester anonymity.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted">
                    <th className="py-2 pr-4">Dimension</th>
                    <th className="py-2 pr-4">Segment</th>
                    <th className="py-2 pr-4">Reviews</th>
                    <th className="py-2 pr-4">Very Disappointed</th>
                    <th className="py-2">Top Price Band</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {segments.map((seg) => (
                    <tr key={`${seg.dimension}-${seg.key}`}>
                      <td className="py-2.5 pr-4 text-xs text-muted">
                        {DIMENSION_LABELS[seg.dimension]}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-ink">{seg.label}</td>
                      <td className="py-2.5 pr-4">{seg.count}</td>
                      <td className="py-2.5 pr-4 font-medium">{seg.veryDisappointedPct}%</td>
                      <td className="py-2.5">{PAY_BAND_LABELS[seg.topPayBand]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Shareable Report Link Manager (Founder only) */}
      {!isPublicShare && onCreateShareLink && onRevokeShareLink && (
        <Card className="print:hidden">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Link2 className="h-5 w-5 text-accent" />
                Shareable Read-Only Links
              </CardTitle>
              <p className="mt-1 text-xs text-muted">
                Public links show aggregated metrics and anonymized quotes with no tester names.
              </p>
            </div>
            <Button size="sm" onClick={() => void onCreateShareLink()} disabled={shareBusy}>
              Create share link
            </Button>
          </CardHeader>
          <CardContent>
            {!report.shareLinks || report.shareLinks.length === 0 ? (
              <p className="text-sm text-muted">No active share links yet.</p>
            ) : (
              <ul className="space-y-2">
                {report.shareLinks.map((link) => (
                  <li
                    key={link.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2 text-xs"
                  >
                    <Link
                      to={`/r/${link.token}`}
                      className="truncate font-mono text-accent hover:underline"
                    >
                      /r/{link.token}
                    </Link>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleCopy(link.id, link.token)}
                      >
                        {copiedId === link.id ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy URL
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={shareBusy}
                        onClick={() => void onRevokeShareLink(link.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" /> Revoke
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
