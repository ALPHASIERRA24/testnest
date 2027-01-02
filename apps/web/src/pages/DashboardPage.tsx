import { useQuery } from '@tanstack/react-query';
import { IDEA_STAGE_LABELS, SECTOR_LABELS } from '@testnest/shared';
import { BarChart3, Eye, MessageSquare, Plus, Sparkles, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/features/auth/useAuth';
import { DeleteIdeaButton } from '@/features/ideas/DeleteIdeaButton';
import { fetchFounderDashboard } from '@/features/reports/api';
import { useAppMode } from '@/features/users/useMode';

export function DashboardPage() {
  const { user } = useAuth();
  const { mode, setMode, canSwitch } = useAppMode();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['me', 'dashboard'],
    queryFn: fetchFounderDashboard,
    enabled: mode === 'FOUNDER',
  });

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />
      <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
        {mode !== 'FOUNDER' ? (
          <Card>
            <CardContent className="space-y-4 py-12 text-center">
              <p className="font-serif text-2xl text-ink">Founder Dashboard</p>
              <p className="mx-auto max-w-md text-sm text-muted">
                You are currently in Tester workspace mode. Switch to Founder mode to manage posted
                ideas and analytics.
              </p>
              {canSwitch ? (
                <Button onClick={() => setMode('FOUNDER')}>Switch to Founder mode</Button>
              ) : (
                <Link
                  to="/settings"
                  className="inline-flex h-10 items-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink hover:bg-canvas"
                >
                  Change role in Settings →
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-serif text-4xl tracking-tight">Founder Dashboard</h1>
                <p className="mt-1 text-sm text-muted">
                  Live validation metrics, matches, and feedback reports across your ideas.
                </p>
              </div>
              <Link
                to="/ideas/new"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90"
              >
                <Plus className="h-4 w-4" /> Post new idea
              </Link>
            </div>

            {isLoading ? (
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <Card key={n} className="h-28 animate-pulse bg-surface/60" />
                ))}
              </div>
            ) : isError || !data ? (
              <Card className="mt-8">
                <CardContent className="py-10 text-center text-sm text-danger">
                  Unable to load founder dashboard right now.
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted">
                        Total Ideas
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="font-serif text-3xl">{data.totals.totalIdeas}</p>
                      <p className="mt-1 text-xs text-muted">{data.totals.liveIdeas} live now</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted">
                        Total Views
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="font-serif text-3xl">{data.totals.totalViews}</p>
                      <p className="mt-1 text-xs text-muted">Unique tester opens</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted">
                        Quick Reactions
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="font-serif text-3xl">{data.totals.totalReactions}</p>
                      <p className="mt-1 text-xs text-muted">USE / MAYBE / PASS</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted">
                        Structured Reviews
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="font-serif text-3xl">{data.totals.totalReviews}</p>
                      <p className="mt-1 text-xs text-muted">Across all rounds</p>
                    </CardContent>
                  </Card>
                </div>

                <div className="mt-8 space-y-4">
                  <h2 className="font-serif text-2xl tracking-tight">Your Ideas</h2>

                  {data.ideas.length === 0 ? (
                    <Card>
                      <CardContent className="py-12 text-center text-sm text-muted">
                        You haven&apos;t created any ideas yet.{' '}
                        <Link to="/ideas/new" className="font-medium text-accent hover:underline">
                          Post your first idea →
                        </Link>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-4">
                      {data.ideas.map((item) => (
                        <Card key={item.id}>
                          <CardContent className="flex flex-col justify-between gap-4 pt-6 lg:flex-row lg:items-center">
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant={item.status === 'LIVE' ? 'success' : 'warning'}>
                                  {item.status}
                                </Badge>
                                <Badge>{SECTOR_LABELS[item.category]}</Badge>
                                <Badge variant="outline">{IDEA_STAGE_LABELS[item.stage]}</Badge>
                                <Badge variant="outline">
                                  {item.track === 'PROTOTYPE' ? 'Prototype' : 'Theory'} · Round{' '}
                                  {item.currentVersion}
                                </Badge>
                                {item.stats.veryDisappointedPct !== null && (
                                  <Badge
                                    variant={
                                      item.stats.veryDisappointedPct >= 40 ? 'success' : 'outline'
                                    }
                                  >
                                    {item.stats.veryDisappointedPct}% Very disappointed
                                  </Badge>
                                )}
                              </div>

                              <Link
                                to={`/ideas/${item.id}`}
                                className="block font-serif text-2xl text-ink hover:text-accent"
                              >
                                {item.title}
                              </Link>

                              <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                                <span className="inline-flex items-center gap-1">
                                  <Eye className="h-3.5 w-3.5" /> {item.stats.views} views
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Users className="h-3.5 w-3.5" /> {item.stats.matches} matched
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Sparkles className="h-3.5 w-3.5" /> {item.stats.reactions}{' '}
                                  reactions
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <BarChart3 className="h-3.5 w-3.5" /> {item.stats.reviews} reviews
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare className="h-3.5 w-3.5" /> {item.stats.comments}{' '}
                                  comments
                                </span>
                                {item.stats.notifyAtLaunchCount > 0 && (
                                  <span>{item.stats.notifyAtLaunchCount} launch opt-ins</span>
                                )}
                                {item.track === 'PROTOTYPE' &&
                                  item.stats.joinedTestsCount !== undefined && (
                                    <span>
                                      {item.stats.joinedTestsCount} joined ·{' '}
                                      {item.stats.completedTestsCount ?? 0} completed
                                    </span>
                                  )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {item.status === 'DRAFT' ? (
                                <Link
                                  to={`/ideas/${item.id}/edit`}
                                  className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-ink hover:bg-canvas"
                                >
                                  Edit draft
                                </Link>
                              ) : (
                                <Link
                                  to={`/ideas/${item.id}/report`}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-sm font-medium text-accent-foreground hover:bg-accent/90"
                                >
                                  <BarChart3 className="h-4 w-4" />
                                  View report
                                </Link>
                              )}
                              <Link
                                to={`/ideas/${item.id}`}
                                className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-ink hover:bg-canvas"
                              >
                                Details
                              </Link>
                              {!(
                                user?.isDemo &&
                                (item.id.startsWith('demo_') || item.id.startsWith('seed_'))
                              ) && <DeleteIdeaButton ideaId={item.id} ideaTitle={item.title} />}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </main>
      <MobileNav />
    </div>
  );
}
