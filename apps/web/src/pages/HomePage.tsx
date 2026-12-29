import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bell,
  BookOpen,
  ClipboardCheck,
  Compass,
  FlaskConical,
  Lock,
  MailWarning,
  Plus,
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

  const { data: healthData } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
  });

  const { data: myIdeasData } = useQuery({
    queryKey: ['ideas', 'mine'],
    queryFn: fetchMyIdeas,
    enabled: Boolean(user && user.onboardingCompleted && mode === 'FOUNDER'),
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

      <main className="mx-auto max-w-content px-4 sm:px-6">
        {!authLoading && user ? (
          /* Signed-In Editorial Workspace Home */
          <div className="space-y-10 py-10">
            <section className="flex flex-col justify-between gap-6 border-b border-border pb-8 lg:flex-row lg:items-end">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">
                    {mode === 'FOUNDER' ? 'Founder workspace' : 'Tester workspace'}
                  </Badge>
                  {user.linkedinVerified && (
                    <Badge className="gap-1">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      LinkedIn verified
                    </Badge>
                  )}
                </div>
                <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">
                  Welcome back, {user.name ?? (user.username ? `@${user.username}` : 'builder')}.
                </h1>
                <p className="max-w-xl text-sm text-muted sm:text-base">
                  {mode === 'TESTER'
                    ? 'Explore startups matched to your profile, submit structured reviews, and complete weekly prototype check-ins.'
                    : 'Launch new validation rounds, read Sean Ellis PMF signals, and monitor prototype retention.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {mode === 'TESTER' ? (
                  <>
                    <Link
                      to="/feed"
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90"
                    >
                      <Sparkles className="h-4 w-4" /> Matched feed
                    </Link>
                    <Link
                      to="/tests"
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink hover:bg-canvas"
                    >
                      <ClipboardCheck className="h-4 w-4" /> My tests
                    </Link>
                    <Link
                      to="/explore"
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink hover:bg-canvas"
                    >
                      <Compass className="h-4 w-4" /> Explore
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/dashboard"
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90"
                    >
                      <BarChart3 className="h-4 w-4" /> Founder dashboard
                    </Link>
                    <Link
                      to="/ideas/new"
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink hover:bg-canvas"
                    >
                      <Plus className="h-4 w-4" /> Post idea
                    </Link>
                    <Link
                      to="/explore"
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink hover:bg-canvas"
                    >
                      <Compass className="h-4 w-4" /> Explore
                    </Link>
                  </>
                )}
              </div>
            </section>

            {!user.emailVerified && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <div className="flex items-center gap-2.5">
                  <MailWarning className="h-4 w-4 shrink-0" />
                  <span>
                    Verify your email address before posting ideas, joining prototypes, or
                    reviewing.
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleResend()}
                  disabled={resendState === 'sending' || resendState === 'sent'}
                >
                  {resendState === 'sent'
                    ? 'Verification sent'
                    : resendState === 'sending'
                      ? 'Sending...'
                      : 'Resend verification email'}
                </Button>
              </div>
            )}

            {mode === 'TESTER' ? (
              <section className="grid gap-6 md:grid-cols-3">
                <Card>
                  <CardContent className="space-y-3 pt-6">
                    <Sparkles className="h-5 w-5 text-accent" />
                    <h2 className="font-serif text-2xl">Review matched startups</h2>
                    <p className="text-sm text-muted">
                      Discover ideas matched to your city, profession, and interests.
                    </p>
                    <Link
                      to="/feed"
                      className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                    >
                      Open Matched Feed <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-3 pt-6">
                    <ClipboardCheck className="h-5 w-5 text-accent" />
                    <h2 className="font-serif text-2xl">Prototype check-ins</h2>
                    <p className="text-sm text-muted">
                      Complete Day 7, Day 14, and final-day check-ins on tests you joined.
                    </p>
                    <Link
                      to="/tests"
                      className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                    >
                      Open My Tests <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-3 pt-6">
                    <Bell className="h-5 w-5 text-accent" />
                    <h2 className="font-serif text-2xl">Check-ins &amp; replies</h2>
                    <p className="text-sm text-muted">
                      Stay on top of reminder alerts, comment replies, and mentions.
                    </p>
                    <Link
                      to="/notifications"
                      className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                    >
                      View notifications <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>
              </section>
            ) : myIdeasData && myIdeasData.items.length > 0 ? (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl tracking-tight">Your Ideas &amp; Drafts</h2>
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                  >
                    Open full dashboard <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {myIdeasData.items.map((idea) => (
                    <IdeaCard key={idea.id} idea={idea} />
                  ))}
                </div>
              </section>
            ) : (
              <section className="grid gap-6 md:grid-cols-3">
                <Card>
                  <CardContent className="space-y-3 pt-6">
                    <FlaskConical className="h-5 w-5 text-accent" />
                    <h2 className="font-serif text-2xl">Post your first idea</h2>
                    <p className="text-sm text-muted">
                      Run a 7–14 day Theory test or a 30–60 day Prototype check-in study.
                    </p>
                    <Link
                      to="/ideas/new"
                      className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                    >
                      Post an idea <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-3 pt-6">
                    <BarChart3 className="h-5 w-5 text-accent" />
                    <h2 className="font-serif text-2xl">Track PMF reports</h2>
                    <p className="text-sm text-muted">
                      Monitor Sean Ellis scores, audience segments, and sourced AI research.
                    </p>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                    >
                      Open Founder Dashboard <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-3 pt-6">
                    <Bell className="h-5 w-5 text-accent" />
                    <h2 className="font-serif text-2xl">Comments &amp; activity</h2>
                    <p className="text-sm text-muted">
                      See tester feedback, discussion comments, and moderation updates.
                    </p>
                    <Link
                      to="/notifications"
                      className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                    >
                      View notifications <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>
              </section>
            )}
          </div>
        ) : (
          /* Editorial Landing Page for Visitors */
          <div className="space-y-20 py-12 sm:py-16">
            {/* Hero Split: Left Thesis + Right Authentic Report Specimen */}
            <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="space-y-6 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  Startup validation built for India · Where ideas get tested before they fly
                </div>

                <h1 className="font-serif text-5xl leading-[1.06] tracking-tight text-ink sm:text-6xl">
                  Know if your startup will work before you build it.
                </h1>

                <p className="max-w-lg text-base leading-relaxed text-muted sm:text-lg">
                  Stop relying on polite compliments from friends. Match your idea or prototype with
                  verified target users across India and read real Sean Ellis product-market fit,
                  pricing, and retention data.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to="/signup"
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-6 text-sm font-medium text-surface transition-colors hover:bg-ink/90"
                  >
                    Start validating free <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/explore"
                    className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-6 text-sm font-medium text-ink transition-colors hover:bg-canvas"
                  >
                    Explore live tests
                  </Link>
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-5 text-xs text-muted">
                  <span>40% Sean Ellis PMF benchmark</span>
                  <span>Public or NDA-gated Private tests</span>
                  <span>Day 7 / 14 / Final prototype retention</span>
                </div>
              </div>

              {/* Right: Editorial Specimen of a Live Human Report */}
              <div className="lg:col-span-6">
                <div className="rounded-card border border-border bg-surface p-6 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Live Report Specimen · Round 1
                      </p>
                      <p className="font-serif text-2xl text-ink">
                        KhataSplit — Smart UPI Expense Circles
                      </p>
                    </div>
                    <Badge variant="success">Above 40% PMF</Badge>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted">
                        &ldquo;Very disappointed&rdquo; if removed
                      </p>
                      <div className="flex items-baseline gap-2">
                        <span className="font-serif text-5xl text-ink">75%</span>
                        <span className="text-xs text-emerald-700 font-medium">
                          +35 pts vs benchmark
                        </span>
                      </div>
                      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-canvas border border-border">
                        <div className="h-full bg-emerald-600" style={{ width: '75%' }} />
                        <div className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: '40%' }} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted">Quick reaction &amp; pricing</p>
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between">
                          <span className="text-ink font-medium">Would use</span>
                          <span className="text-muted">75%</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-canvas">
                          <div className="h-full rounded-full bg-accent" style={{ width: '75%' }} />
                        </div>
                        <div className="flex justify-between pt-1">
                          <span className="text-ink font-medium">Top band: ₹100–499/mo</span>
                          <span className="text-muted">50%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border bg-canvas/70 p-3.5 text-xs space-y-1.5">
                    <p className="flex items-center gap-1.5 font-semibold text-ink">
                      <BookOpen className="h-3.5 w-3.5 text-accent" />
                      AI Feedback Synthesis (from verified reviews)
                    </p>
                    <p className="text-muted leading-relaxed">
                      &ldquo;Automates recurring flatmate rent &amp; maid bills without awkward
                      WhatsApp reminders. Top priority: let roommates settle via web UPI link
                      without installing first.&rdquo;
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 01 · 02 · 03 Editorial Process Ledger */}
            <section className="border-t border-border pt-12 space-y-8">
              <div className="max-w-xl space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                  How TestNest works
                </p>
                <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
                  Structured signal instead of scattered opinions.
                </h2>
              </div>

              <div className="grid gap-8 md:grid-cols-3">
                {[
                  {
                    num: '01',
                    title: 'Define your hypothesis & audience',
                    body: 'Choose Theory (7–14 days) or Prototype (30–60 days). Target specific Indian cities, professions, life stages, or keep it open — with optional confidentiality NDA terms for private ideas.',
                  },
                  {
                    num: '02',
                    title: 'Filter out low-effort noise',
                    body: 'Our matching engine scores testers and gates structured reviews against minimum depth, duplicate-answer hashes, 45-second timer floors, and real prototype link clicks.',
                  },
                  {
                    num: '03',
                    title: 'Read PMF & multi-week retention',
                    body: 'Share a clean Human Report (Sean Ellis benchmark, willingness-to-pay bands, demographic segments, Prototype Retention Funnel) alongside sourced market research.',
                  },
                ].map((step) => (
                  <div key={step.num} className="space-y-3 border-t border-ink/20 pt-4">
                    <span className="font-serif text-3xl text-muted">{step.num}</span>
                    <h3 className="text-base font-semibold text-ink">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-muted">{step.body}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Two Validation Tracks */}
            <section className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 font-serif text-2xl font-normal">
                      <Compass className="h-5 w-5 text-accent" />
                      Theory Test
                    </CardTitle>
                    <Badge variant="outline">7 or 14 days</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted">
                  <p>
                    Validate the problem, value proposition, and willingness to pay{' '}
                    <strong className="text-ink">before writing production code</strong>.
                  </p>
                  <ul className="space-y-1.5 text-xs">
                    <li>· Quick USE / MAYBE / PASS reactions</li>
                    <li>· Sean Ellis disappointment benchmark &amp; custom questions</li>
                    <li>· Public or NDA-gated Private viewer tracking</li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 font-serif text-2xl font-normal">
                      <FlaskConical className="h-5 w-5 text-accent" />
                      Prototype Test
                    </CardTitle>
                    <Badge variant="success">30, 45 or 60 days</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted">
                  <p>
                    Measure whether matched users{' '}
                    <strong className="text-ink">actually stick</strong> with your Figma, Android,
                    iOS, or live web MVP over time.
                  </p>
                  <ul className="space-y-1.5 text-xs">
                    <li>· Mandatory prototype-click verification before reviewing</li>
                    <li>· Automated Day 7, Day 14 &amp; Final check-in reminders</li>
                    <li>· Live Prototype Retention Funnel in your Human Report</li>
                  </ul>
                </CardContent>
              </Card>
            </section>

            {/* Bottom Callout + Minimal Footer */}
            <section className="rounded-card border border-border bg-surface p-8 text-center space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                <Lock className="h-3.5 w-3.5 text-accent" />
                Open-source · Segment privacy (min 3 reviews) · India DPDP export &amp; delete
              </div>
              <h2 className="font-serif text-3xl tracking-tight">
                Ready to test your next idea honestly?
              </h2>
              <div className="flex flex-wrap justify-center gap-3 pt-1">
                <Link
                  to="/signup"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-medium text-accent-foreground hover:bg-accent/90"
                >
                  Create free account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/explore"
                  className="inline-flex h-10 items-center rounded-lg border border-border bg-canvas px-5 text-sm font-medium text-ink hover:bg-surface"
                >
                  Browse public ideas
                </Link>
              </div>
            </section>
          </div>
        )}

        {/* Quiet Single-Line Footer */}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted">
          <div className="flex items-center gap-4">
            <span className="font-medium text-ink">TestNest</span>
            <Link to="/explore" className="hover:text-ink">
              Explore
            </Link>
            <Link to="/terms" className="hover:text-ink">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-ink">
              Privacy
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                healthData?.ok ? 'bg-emerald-600' : 'bg-amber-500'
              }`}
            />
            <span>{healthData?.ok ? 'API Connected' : 'Checking API'}</span>
          </div>
        </footer>
      </main>
      <MobileNav />
    </div>
  );
}
