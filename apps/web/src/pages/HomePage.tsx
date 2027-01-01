import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bell,
  ClipboardCheck,
  Compass,
  FlaskConical,
  MailWarning,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DemoButtons } from '@/features/auth/DemoButtons';
import { resendVerificationEmail } from '@/features/auth/api';
import { useAuth } from '@/features/auth/useAuth';
import { fetchMyIdeas } from '@/features/ideas/api';
import { IdeaCard } from '@/features/ideas/IdeaCard';
import { useAppMode } from '@/features/users/useMode';
import { fetchHealth } from '@/lib/api';

const HERO_WORDS: Array<{ word: string; durationMs: number }> = [
  { word: 'shared', durationMs: 1000 },
  { word: 'doubted', durationMs: 1000 },
  { word: 'debated', durationMs: 1000 },
  { word: 'tested', durationMs: 4000 },
];

const HOW_IT_WORKS = [
  {
    num: '1. Post',
    copy: 'Share an idea (Theory) or build (Prototype) and pick your target users.',
  },
  { num: '2. Match', copy: 'TestNest shows it only to testers whose profile fits your audience.' },
  { num: '3. Test', copy: 'Testers tap Use, Maybe or Pass and write anti-spam checked reasons.' },
  {
    num: '4. Return',
    copy: 'Prototype testers check back on Day 7, Day 14, and at the final day.',
  },
  {
    num: '5. Report',
    copy: 'Read your 40% Sean Ellis PMF score, retention, and sourced AI brief.',
  },
];

export function HomePage() {
  const { user, isLoading: authLoading } = useAuth();
  const { mode } = useAppMode();
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [wordIndex, setWordIndex] = useState(3); // Start directly on "tested"

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setWordIndex(3);
      return;
    }

    const current = HERO_WORDS[wordIndex] ?? HERO_WORDS[3]!;
    const timer = window.setTimeout(() => {
      setWordIndex((prev) => (prev + 1) % HERO_WORDS.length);
    }, current.durationMs);

    return () => window.clearTimeout(timer);
  }, [wordIndex]);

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

  const activeWord = HERO_WORDS[wordIndex]?.word ?? 'tested';

  return (
    <div className="flex min-h-screen flex-col bg-petal text-ink">
      <SiteHeader />

      <main className="flex-1 pb-20 md:pb-12">
        {!authLoading && user ? (
          /* Signed-In Mode-Scoped Workspace Home */
          <div className="mx-auto max-w-content space-y-10 px-4 py-10 sm:px-6">
            <section className="flex flex-col justify-between gap-6 border-b border-border pb-8 lg:flex-row lg:items-end">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">
                    {mode === 'FOUNDER' ? 'Founder workspace' : 'Tester workspace'}
                  </Badge>
                  {user.linkedinVerified && (
                    <Badge variant="success" className="gap-1">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      LinkedIn verified
                    </Badge>
                  )}
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight text-leaf sm:text-5xl">
                  Welcome back, {user.name ?? (user.username ? `@${user.username}` : 'builder')}.
                </h1>
                <p className="max-w-xl text-base text-ink/85">
                  {mode === 'TESTER'
                    ? 'Test ideas built for your profile and complete Day 7, Day 14, and Final check-ins.'
                    : 'Track how target users react, measure your 40% PMF signal, and follow prototype retention.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                {mode === 'TESTER' ? (
                  <>
                    <Link
                      to="/feed"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-control bg-leaf px-5 py-2.5 text-sm font-bold text-white hover:bg-ink"
                    >
                      <Sparkles className="h-4 w-4" /> Matched feed
                    </Link>
                    <Link
                      to="/tests"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-control bg-lotus px-5 py-2.5 text-sm font-bold text-ink hover:bg-lotus/80"
                    >
                      <ClipboardCheck className="h-4 w-4" /> My tests
                    </Link>
                    <Link
                      to="/explore"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-control border border-border bg-white px-5 py-2.5 text-sm font-bold text-ink hover:bg-petal"
                    >
                      <Compass className="h-4 w-4" /> Explore
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/dashboard"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-control bg-leaf px-5 py-2.5 text-sm font-bold text-white hover:bg-ink"
                    >
                      <BarChart3 className="h-4 w-4" /> Founder dashboard
                    </Link>
                    <Link
                      to="/ideas/new"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-control bg-lotus px-5 py-2.5 text-sm font-bold text-ink hover:bg-lotus/80"
                    >
                      <Plus className="h-4 w-4" /> Post an idea
                    </Link>
                    <Link
                      to="/explore"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-control border border-border bg-white px-5 py-2.5 text-sm font-bold text-ink hover:bg-petal"
                    >
                      <Compass className="h-4 w-4" /> Explore
                    </Link>
                  </>
                )}
              </div>
            </section>

            {!user.emailVerified && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-leaf/25 bg-lotus/60 p-5 text-sm text-ink">
                <div className="flex items-center gap-2.5">
                  <MailWarning className="h-4 w-4 shrink-0 text-leaf" />
                  <span>
                    Verify your email address before posting ideas, joining prototypes, or
                    reviewing.
                  </span>
                </div>
                <Button
                  size="sm"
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
                    <Sparkles className="h-5 w-5 text-leaf" />
                    <h2 className="text-xl font-bold text-ink">Review matched startups</h2>
                    <p className="text-sm text-muted">
                      Discover ideas matched to your city, profession, and interests.
                    </p>
                    <Link
                      to="/feed"
                      className="inline-flex items-center gap-1 text-sm font-bold text-leaf hover:underline"
                    >
                      Open Matched Feed <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-3 pt-6">
                    <ClipboardCheck className="h-5 w-5 text-leaf" />
                    <h2 className="text-xl font-bold text-ink">Prototype check-ins</h2>
                    <p className="text-sm text-muted">
                      Complete Day 7, Day 14, and final-day check-ins on tests you joined.
                    </p>
                    <Link
                      to="/tests"
                      className="inline-flex items-center gap-1 text-sm font-bold text-leaf hover:underline"
                    >
                      Open My Tests <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-3 pt-6">
                    <Bell className="h-5 w-5 text-leaf" />
                    <h2 className="text-xl font-bold text-ink">Check-ins &amp; replies</h2>
                    <p className="text-sm text-muted">
                      Stay on top of reminder alerts, comment replies, and mentions.
                    </p>
                    <Link
                      to="/notifications"
                      className="inline-flex items-center gap-1 text-sm font-bold text-leaf hover:underline"
                    >
                      View notifications <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>
              </section>
            ) : myIdeasData && myIdeasData.items.length > 0 ? (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-extrabold tracking-tight text-leaf">
                    Your Ideas &amp; Drafts
                  </h2>
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-1 text-sm font-bold text-leaf hover:underline"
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
                    <FlaskConical className="h-5 w-5 text-leaf" />
                    <h2 className="text-xl font-bold text-ink">Post your first idea</h2>
                    <p className="text-sm text-muted">
                      Run a Theory test (7–14 days) or a Prototype check-in study (30–60 days).
                    </p>
                    <Link
                      to="/ideas/new"
                      className="inline-flex items-center gap-1 text-sm font-bold text-leaf hover:underline"
                    >
                      Post an idea <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-3 pt-6">
                    <BarChart3 className="h-5 w-5 text-leaf" />
                    <h2 className="text-xl font-bold text-ink">Track PMF reports</h2>
                    <p className="text-sm text-muted">
                      Monitor Sean Ellis scores, audience segments, and sourced market research.
                    </p>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center gap-1 text-sm font-bold text-leaf hover:underline"
                    >
                      Open Founder Dashboard <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-3 pt-6">
                    <Bell className="h-5 w-5 text-leaf" />
                    <h2 className="text-xl font-bold text-ink">Comments &amp; activity</h2>
                    <p className="text-sm text-muted">
                      See tester feedback, discussion comments, and moderation updates.
                    </p>
                    <Link
                      to="/notifications"
                      className="inline-flex items-center gap-1 text-sm font-bold text-leaf hover:underline"
                    >
                      View notifications <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>
              </section>
            )}
          </div>
        ) : (
          /* Public Landing Page following TESTNEST_BRAND.md Section 7 */
          <div>
            {/* 1. Hero: Petal background, headline on left, opening-picture.svg on right */}
            <section className="mx-auto max-w-content px-4 pt-8 pb-12 sm:px-6 lg:py-14">
              <div className="relative overflow-hidden rounded-card bg-petal">
                <div className="grid items-center gap-6 lg:grid-cols-12">
                  {/* Left column: Hero headline + actions */}
                  <div className="relative z-10 space-y-6 lg:col-span-6">
                    <img
                      src="/brand/testnest-logo.svg"
                      alt="TestNest"
                      className="h-12 w-auto object-contain sm:h-14"
                    />

                    {/* Fixed sentence for screen readers */}
                    <h1 className="text-[40px] font-extrabold leading-[1.06] tracking-tight text-leaf sm:text-[52px] lg:text-[68px]">
                      <span className="sr-only">Where ideas get tested before they fly</span>
                      <span aria-hidden="true">
                        Where ideas get{' '}
                        <span className="inline-grid items-center rounded-control bg-leaf px-3 py-0.5 align-baseline text-lime-light">
                          {HERO_WORDS.map((item) => (
                            <span
                              key={item.word}
                              className={`col-start-1 row-start-1 text-center transition-opacity duration-200 ${
                                activeWord === item.word ? 'opacity-100' : 'invisible opacity-0'
                              }`}
                            >
                              {item.word}
                            </span>
                          ))}
                        </span>{' '}
                        before they{' '}
                        <span className="inline-flex whitespace-nowrap">
                          <span className="tn-fly-letter">f</span>
                          <span className="tn-fly-letter tn-fly-letter-2">l</span>
                          <span className="tn-fly-letter tn-fly-letter-3">y</span>
                        </span>
                      </span>
                    </h1>

                    <p className="max-w-md text-base leading-relaxed text-ink sm:text-lg">
                      Put an idea or early build in front of the people it is meant for — and find
                      out whether they would really use it.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link
                        to="/ideas/new"
                        className="inline-flex min-h-[44px] items-center justify-center rounded-control bg-leaf px-6 py-3 text-base font-bold text-white transition-colors hover:bg-ink"
                      >
                        Post an idea
                      </Link>
                      <Link
                        to="/explore"
                        className="inline-flex min-h-[44px] items-center justify-center rounded-control bg-lotus px-6 py-3 text-base font-bold text-ink transition-colors hover:bg-lotus/80"
                      >
                        Test an idea
                      </Link>
                    </div>

                    <DemoButtons variant="hero" />
                  </div>

                  {/* Right column: opening-picture.svg */}
                  <div className="lg:col-span-6">
                    <div className="overflow-hidden rounded-card">
                      <img
                        src="/brand/opening-picture.svg"
                        alt="A bird with lotus-petal wings lifts off from a woven nest that still holds two eggs"
                        className="h-[280px] w-full object-cover object-[76%_50%] sm:h-[360px] lg:h-[460px] lg:object-[88%_50%]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Five-Step How It Works Band */}
            <section className="mx-auto max-w-content px-4 py-12 sm:px-6">
              <div className="mb-8 max-w-2xl space-y-2">
                <span className="inline-block rounded-full bg-lotus px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink">
                  How TestNest works
                </span>
                <h2 className="text-[28px] font-extrabold leading-tight tracking-tight text-leaf sm:text-[42px]">
                  Clear signal instead of polite compliments.
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {HOW_IT_WORKS.map((step) => (
                  <Card key={step.num} className="bg-white">
                    <CardContent className="space-y-2 pt-6">
                      <p className="text-lg font-extrabold text-leaf">{step.num}</p>
                      <p className="text-sm leading-relaxed text-ink">{step.copy}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>

            {/* 3. Matched Testers Section with mid-page-picture.svg */}
            <section className="mx-auto max-w-content px-4 py-12 sm:px-6">
              <div className="grid items-center gap-8 rounded-card bg-white p-6 sm:p-10 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-5">
                  <Badge variant="default">Audience matching</Badge>
                  <h2 className="text-[28px] font-extrabold leading-tight tracking-tight text-leaf sm:text-[40px]">
                    The right people, not random votes
                  </h2>
                  <p className="text-base leading-relaxed text-ink">
                    Matched to Indian target users by city, age, profession, and real problems —
                    plus anti-spam checks that filter out low-effort answers.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Badge variant="success">40% Sean Ellis PMF</Badge>
                    <Badge variant="outline">Anti-spam checked</Badge>
                    <Badge variant="spark">Day 7 · 14 · Final</Badge>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="overflow-hidden rounded-card border border-border bg-petal">
                    <img
                      src="/brand/mid-page-picture.svg"
                      alt="Matched testers, each joined by a coloured thread; the threads weave into one nest holding an egg"
                      className="h-auto w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* 4. Two Tracks Comparison */}
            <section className="mx-auto max-w-content px-4 py-12 sm:px-6">
              <div className="grid gap-6 md:grid-cols-2">
                <Card className="bg-white">
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2 text-2xl font-bold text-leaf">
                        <Compass className="h-5 w-5" />
                        Theory Track
                      </CardTitle>
                      <Badge variant="default">7 or 14 days</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-base text-ink">
                    <p>Test raw startup ideas before writing production code.</p>
                    <ul className="space-y-1.5 text-sm text-muted">
                      <li>· Quick Use / Maybe / Pass split</li>
                      <li>· Sean Ellis disappointment benchmark &amp; willingness to pay</li>
                      <li>· Public or NDA-gated Private tester access</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card className="bg-lotus/55 border-lotus">
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2 text-2xl font-bold text-leaf">
                        <FlaskConical className="h-5 w-5" />
                        Prototype Track
                      </CardTitle>
                      <Badge variant="success">30, 45 or 60 days</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-base text-ink">
                    <p>Measure whether real users keep coming back to your early build.</p>
                    <ul className="space-y-1.5 text-sm text-ink/90">
                      <li>· Requires trying your prototype link before reviewing</li>
                      <li>· Automated Day 7, Day 14 &amp; Final retention check-ins</li>
                      <li>· Retention funnel + sourced AI competitor brief</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Deep Leaf Footer with testnest-name-logo-on-dark.svg */}
      <footer className="on-dark-leaf mt-auto bg-leaf text-white">
        <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-6 px-4 py-8 sm:px-6">
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/" className="rounded-control p-1" aria-label="TestNest">
              <img
                src="/brand/testnest-name-logo-on-dark.svg"
                alt="TestNest"
                className="h-7 w-auto object-contain"
              />
            </Link>
            <nav className="flex items-center gap-5 text-sm font-medium text-white/90">
              {user && (
                <Link to="/explore" className="hover:text-lime-light">
                  Explore
                </Link>
              )}
              <Link to="/terms" className="hover:text-lime-light">
                Terms
              </Link>
              <Link to="/privacy" className="hover:text-lime-light">
                Privacy
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-lime-light">
            <span
              className={`h-2.5 w-2.5 rounded-full ${healthData?.ok ? 'bg-lime' : 'bg-lotus'}`}
            />
            <span>{healthData?.ok ? 'API Connected' : 'Checking API'}</span>
          </div>
        </div>
      </footer>

      <MobileNav />
    </div>
  );
}
