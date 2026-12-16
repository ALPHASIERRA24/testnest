import { useQuery } from '@tanstack/react-query';
import { Activity, CheckCircle2, Compass, FlaskConical, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchHealth } from '@/lib/api';

export function HomePage() {
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
  });

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-border bg-surface/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-content items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="font-serif text-2xl tracking-tight text-ink">TestNest</span>
            <span className="hidden text-sm text-muted sm:inline">
              Where ideas get tested before they fly.
            </span>
          </div>
          <Badge variant="outline">Milestone M0</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-content px-4 py-12 sm:px-6 sm:py-16">
        <section className="max-w-2xl space-y-5">
          <Badge>Honest startup validation for India</Badge>
          <h1 className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
            Know if your startup will work before you build it.
          </h1>
          <p className="text-base leading-relaxed text-muted sm:text-lg">
            Post a startup idea or prototype, match with real target users, and collect structured
            feedback alongside sourced market research.
          </p>
        </section>

        <section className="mt-10 grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-accent" />
                  Platform Health
                </CardTitle>
                {isLoading ? (
                  <Badge variant="outline">Checking...</Badge>
                ) : isError ? (
                  <Badge variant="warning">Offline</Badge>
                ) : (
                  <Badge variant="success">Connected</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading && (
                <p className="text-sm text-muted">Connecting to Express API and Neon Postgres...</p>
              )}
              {isError && (
                <p className="text-sm text-amber-800">
                  Unable to reach the API at <code className="font-mono">/api/v1/health</code>. Make
                  sure <code className="font-mono">npm run dev</code> is running.
                </p>
              )}
              {data && (
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-muted">Service</dt>
                    <dd className="font-medium">{data.service}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Database</dt>
                    <dd className="flex items-center gap-1.5 font-medium text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      {data.database}
                    </dd>
                  </div>
                </dl>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refetch()}
                disabled={isFetching}
              >
                <RefreshCw className={isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
                Re-check API
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-accent" />
                Two Validation Tracks
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted">
              <div className="flex items-start gap-2.5">
                <Compass className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <div>
                  <p className="font-medium text-ink">Theory Test (7–14 days)</p>
                  <p>Test raw startup pitches with matched audience members before writing code.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <div>
                  <p className="font-medium text-ink">Prototype Test (30–60 days)</p>
                  <p>Track real usage across Day 7, Day 14, and final retention check-ins.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
