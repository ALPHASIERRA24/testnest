import { useQuery } from '@tanstack/react-query';
import { Compass, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { fetchMatchedFeed } from '@/features/ideas/api';
import { IdeaCard } from '@/features/ideas/IdeaCard';

export function FeedPage() {
  const [tab, setTab] = useState<'matched' | 'following'>('matched');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['feed', 'matched'],
    queryFn: fetchMatchedFeed,
    enabled: tab === 'matched',
  });

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />
      <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl tracking-tight">Your Tester Feed</h1>
            <p className="mt-1 text-sm text-muted">
              Ideas matched to your profile, sorted by fit and freshness.
            </p>
          </div>
          <Link to="/settings" className="text-sm font-medium text-accent hover:underline">
            Update matching preferences →
          </Link>
        </div>

        <div className="mt-6 flex gap-2 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => setTab('matched')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${
              tab === 'matched'
                ? 'bg-accent text-accent-foreground'
                : 'text-muted hover:bg-surface hover:text-ink'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Matched for you
          </button>
          <button
            type="button"
            onClick={() => setTab('following')}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium ${
              tab === 'following'
                ? 'bg-accent text-accent-foreground'
                : 'text-muted hover:bg-surface hover:text-ink'
            }`}
          >
            Following
          </button>
        </div>

        {tab === 'following' ? (
          <Card className="mt-6">
            <CardContent className="py-12 text-center text-sm text-muted">
              Follow founders and testers to see their new ideas here (coming in Milestone M11).
            </CardContent>
          </Card>
        ) : isLoading ? (
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <Card key={n} className="h-56 animate-pulse bg-surface/60" />
            ))}
          </div>
        ) : isError ? (
          <Card className="mt-6">
            <CardContent className="py-10 text-center text-sm text-red-700">
              Unable to load your matched feed right now.
            </CardContent>
          </Card>
        ) : (
          <div className="mt-6 space-y-10">
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-2xl tracking-tight">
                  Matched for you ({data?.matched.length ?? 0})
                </h2>
                <Badge variant="outline">Match score ≥ {data?.threshold ?? 60}%</Badge>
              </div>

              {data && data.matched.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center text-sm text-muted">
                    No unreviewed matched ideas yet—check out &ldquo;More to explore&rdquo; below or
                    add more interests in{' '}
                    <Link to="/settings" className="text-accent hover:underline">
                      Settings
                    </Link>
                    .
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {data?.matched.map((idea) => (
                    <IdeaCard key={idea.id} idea={idea} matchScore={idea.matchScore} />
                  ))}
                </div>
              )}
            </section>

            {data && data.fallback.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Compass className="h-5 w-5 text-accent" />
                  <h2 className="font-serif text-2xl tracking-tight">More to explore</h2>
                </div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {data.fallback.map((idea) => (
                    <IdeaCard key={idea.id} idea={idea} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>
      <MobileNav />
    </div>
  );
}
