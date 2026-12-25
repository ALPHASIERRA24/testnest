import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BadgeCheck,
  BarChart3,
  CheckCircle2,
  Compass,
  FlaskConical,
  MailWarning,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { resendVerificationEmail } from '@/features/auth/api';
import { useAuth } from '@/features/auth/useAuth';
import { fetchMyIdeas } from '@/features/ideas/api';
import { IdeaCard } from '@/features/ideas/IdeaCard';
import { useAppMode } from '@/features/users/useMode';
import { fetchHealth } from '@/lib/api';

export function HomePage() {
  const { user, isLoading: authLoading } = useAuth();
  const { mode } = useAppMode();
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
  });

  const { data: myIdeasData } = useQuery({
    queryKey: ['ideas', 'mine'],
    queryFn: fetchMyIdeas,
    enabled: Boolean(user && user.onboardingCompleted),
  });

  const handleResend = async () => {
    setResendState('sending');
    try {
      await resendVerificationEmail();
      setResendState('sent');
    } catch {
      setResendState('error');
    }
  };

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />

      <main className="mx-auto max-w-content px-4 py-12 sm:px-6 sm:py-16">
        <section className="max-w-2xl space-y-5">
          <Badge>Honest startup validation for India</Badge>
          <p className="text-sm font-medium text-accent">Where ideas get tested before they fly.</p>
          <h1 className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
            Know if your startup will work before you build it.
          </h1>
          <p className="text-base leading-relaxed text-muted sm:text-lg">
            Post a startup idea or prototype, match with real target users, and collect structured
            feedback alongside sourced market research.
          </p>
          {!authLoading && !user ? (
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/signup"
                className="inline-flex h-11 items-center justify-center rounded-lg bg-accent px-6 text-sm font-medium text-accent-foreground hover:bg-accent/90"
              >
                Get started free
              </Link>
              <Link
                to="/explore"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-6 text-sm font-medium text-ink hover:bg-canvas"
              >
                Explore ideas
              </Link>
            </div>
          ) : (
            user && (
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/feed"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-medium text-accent-foreground hover:bg-accent/90"
                >
                  <Sparkles className="h-4 w-4" /> Matched feed
                </Link>
                <Link
                  to="/ideas/new"
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-surface px-5 text-sm font-medium text-ink hover:bg-canvas"
                >
                  <Plus className="h-4 w-4" /> Post an idea
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-surface px-5 text-sm font-medium text-ink hover:bg-canvas"
                >
                  <BarChart3 className="h-4 w-4" /> Founder dashboard
                </Link>
                <Link
                  to="/explore"
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-surface px-5 text-sm font-medium text-ink hover:bg-canvas"
                >
                  <Compass className="h-4 w-4" /> Explore ideas
                </Link>
              </div>
            )
          )}
        </section>

        {user && (
          <section className="mt-8 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    Welcome, {user.name ?? user.email}
                    {user.linkedinVerified && (
                      <Badge className="gap-1">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Verified
                      </Badge>
                    )}
                  </CardTitle>
                  <Badge variant="success">
                    {mode === 'FOUNDER' ? 'Founder Mode' : 'Tester Mode'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-muted">
                  <span>
                    Handle:{' '}
                    {user.username ? (
                      <Link
                        to={`/u/${user.username}`}
                        className="font-medium text-accent hover:underline"
                      >
                        @{user.username}
                      </Link>
                    ) : (
                      'Not set'
                    )}
                  </span>
                  <Link to="/settings" className="font-medium text-ink hover:text-accent">
                    Edit profile &amp; preferences →
                  </Link>
                </div>

                {!user.emailVerified && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
                    <div className="flex items-center gap-2">
                      <MailWarning className="h-4 w-4 shrink-0" />
                      <span>
                        Please verify your email address before posting ideas or submitting reviews.
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleResend()}
                      disabled={resendState === 'sending' || resendState === 'sent'}
                    >
                      {resendState === 'sent'
                        ? 'Verification sent!'
                        : resendState === 'sending'
                          ? 'Sending...'
                          : 'Resend verification email'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {myIdeasData && myIdeasData.items.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-serif text-2xl tracking-tight">Your Ideas &amp; Drafts</h2>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {myIdeasData.items.map((idea) => (
                    <IdeaCard key={idea.id} idea={idea} />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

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
      <MobileNav />
    </div>
  );
}
