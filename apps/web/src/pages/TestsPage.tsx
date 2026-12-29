import { useQuery } from '@tanstack/react-query';
import { CHECKIN_MILESTONE_LABELS, DISAPPOINTMENT_LABELS, SECTOR_LABELS } from '@testnest/shared';
import { Calendar, CheckCircle2, ClipboardCheck, Clock, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchMyTests } from '@/features/checkins/api';
import { ApiClientError } from '@/lib/api';

export function TestsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['me', 'tests'],
    queryFn: fetchMyTests,
  });

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />
      <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl tracking-tight">My Tests &amp; Check-ins</h1>
            <p className="mt-1 text-sm text-muted">
              Track prototype studies you joined, complete due check-ins, and revisit your reviews.
            </p>
          </div>
          <Link
            to="/explore?track=PROTOTYPE"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink hover:bg-canvas"
          >
            Browse prototype tests
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <Card key={n} className="h-24 animate-pulse bg-surface/60" />
            ))}
          </div>
        ) : error || !data ? (
          <Card className="mt-8">
            <CardContent className="py-10 text-center text-sm text-danger">
              {error instanceof ApiClientError
                ? error.message
                : 'Unable to load your tests right now.'}
            </CardContent>
          </Card>
        ) : (
          <div className="mt-8 space-y-8">
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted">
                    Check-ins Due
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-serif text-3xl">{data.counts.dueCheckIns}</p>
                  <p className="mt-1 text-xs text-muted">Waiting for your weekly update</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted">
                    Active Prototype Tests
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-serif text-3xl">{data.counts.activeTests}</p>
                  <p className="mt-1 text-xs text-muted">Day 7, Day 14 &amp; Final schedules</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted">
                    Completed Studies
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-serif text-3xl">{data.counts.completedTests}</p>
                  <p className="mt-1 text-xs text-muted">Finished all 3 check-ins</p>
                </CardContent>
              </Card>
            </div>

            <section className="space-y-4">
              <h2 className="font-serif text-2xl tracking-tight">Joined Prototype Tests</h2>

              {data.participations.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-muted">
                    You haven&apos;t joined any prototype tests yet. Open a Prototype track idea and
                    click &ldquo;Join prototype test&rdquo; to start your Day 7 / Day 14 / Final
                    check-in schedule.{' '}
                    <Link
                      to="/explore?track=PROTOTYPE"
                      className="font-medium text-accent hover:underline"
                    >
                      Explore prototypes →
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {data.participations.map((p) => {
                    const completedCount = p.checkIns.filter(
                      (c) => c.status === 'COMPLETED',
                    ).length;
                    return (
                      <Card key={p.id}>
                        <CardContent className="space-y-4 pt-6">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant={p.status === 'COMPLETED' ? 'success' : 'default'}>
                                  {p.status}
                                </Badge>
                                <Badge>{SECTOR_LABELS[p.idea.category]}</Badge>
                                <Badge variant="outline">
                                  Round {p.versionNumber} · {completedCount}/{p.checkIns.length}{' '}
                                  check-ins done
                                </Badge>
                              </div>
                              <Link
                                to={`/ideas/${p.ideaId}`}
                                className="block font-serif text-2xl text-ink hover:text-accent"
                              >
                                {p.idea.title}
                              </Link>
                              <p className="text-xs text-muted">
                                Joined {new Date(p.joinedAt).toLocaleDateString()} ·{' '}
                                {p.idea.durationDays}-day study
                              </p>
                            </div>

                            {p.idea.prototypeUrl && (
                              <a
                                href={p.idea.prototypeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink hover:bg-canvas"
                              >
                                Open prototype <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-medium text-muted">
                              <span>Day 7</span>
                              <span>Day 14</span>
                              <span>Final</span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full border border-border bg-petal">
                              <div
                                className="h-full rounded-full bg-lime transition-all"
                                style={{
                                  width: `${Math.round((completedCount / p.checkIns.length) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="grid gap-3 md:grid-cols-3">
                            {p.checkIns.map((ci, idx) => {
                              const prevDone =
                                idx === 0 || p.checkIns[idx - 1]?.status === 'COMPLETED';
                              const label =
                                ci.number === 3
                                  ? `Final check-in (Day ${p.idea.durationDays})`
                                  : (CHECKIN_MILESTONE_LABELS[ci.number] ??
                                    `Check-in #${ci.number}`);
                              return (
                                <div
                                  key={ci.id}
                                  className={`flex flex-col justify-between gap-3 rounded-control border p-3.5 text-sm ${
                                    ci.status === 'DUE'
                                      ? 'border-leaf bg-lotus/40'
                                      : ci.status === 'COMPLETED'
                                        ? 'border-lime bg-lime/20'
                                        : 'border-border bg-petal/50'
                                  }`}
                                >
                                  <div className="space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-medium text-ink">{label}</span>
                                      {ci.status === 'COMPLETED' ? (
                                        <Badge variant="success" className="gap-1">
                                          <CheckCircle2 className="h-3 w-3" /> Done
                                        </Badge>
                                      ) : ci.status === 'DUE' ? (
                                        <Badge variant="warning" className="gap-1">
                                          <Clock className="h-3 w-3" /> Due
                                        </Badge>
                                      ) : (
                                        <Badge variant="outline" className="gap-1">
                                          <Calendar className="h-3 w-3" /> Upcoming
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="text-xs text-muted">
                                      {ci.completedAt
                                        ? `Completed ${new Date(ci.completedAt).toLocaleDateString()}`
                                        : `Due ${new Date(ci.dueAt).toLocaleDateString()}`}
                                    </p>
                                    {ci.disappointment && (
                                      <p className="text-xs text-ink">
                                        {DISAPPOINTMENT_LABELS[ci.disappointment]}
                                      </p>
                                    )}
                                  </div>

                                  {ci.status === 'COMPLETED' ? (
                                    <Link
                                      to={`/ideas/${p.ideaId}/checkin/${ci.number}`}
                                      className="text-xs font-medium text-accent hover:underline"
                                    >
                                      View check-in summary →
                                    </Link>
                                  ) : ci.status === 'DUE' && prevDone ? (
                                    <Link
                                      to={`/ideas/${p.ideaId}/checkin/${ci.number}`}
                                      className="inline-flex h-8 items-center justify-center rounded-md bg-accent px-3 text-xs font-medium text-accent-foreground hover:bg-accent/90"
                                    >
                                      Start Check-in #{ci.number}
                                    </Link>
                                  ) : prevDone ? (
                                    <Link
                                      to={`/ideas/${p.ideaId}/checkin/${ci.number}`}
                                      className="text-xs font-medium text-muted hover:text-ink hover:underline"
                                    >
                                      Submit early →
                                    </Link>
                                  ) : (
                                    <span className="text-xs text-muted">
                                      Complete Check-in #{ci.number - 1} first
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <h2 className="font-serif text-2xl tracking-tight">My Structured Reviews</h2>
              {data.myReviews.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-sm text-muted">
                    You haven&apos;t submitted any structured reviews yet.
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {data.myReviews.map((rev) => (
                    <Card key={rev.id}>
                      <CardContent className="flex items-start justify-between gap-3 pt-5">
                        <div className="space-y-1">
                          <Link
                            to={`/ideas/${rev.ideaId}`}
                            className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-accent"
                          >
                            <ClipboardCheck className="h-4 w-4 text-accent" />
                            {rev.ideaTitle}
                          </Link>
                          <p className="text-xs text-muted">
                            Round {rev.versionNumber} · {DISAPPOINTMENT_LABELS[rev.disappointment]}{' '}
                            · {new Date(rev.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        {rev.helpful === true && <Badge variant="success">Marked Helpful</Badge>}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
      <MobileNav />
    </div>
  );
}
