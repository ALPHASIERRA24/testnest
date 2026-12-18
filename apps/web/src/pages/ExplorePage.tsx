import { useInfiniteQuery } from '@tanstack/react-query';
import {
  IDEA_STAGES,
  IDEA_STAGE_LABELS,
  IDEA_TRACKS,
  SECTORS,
  SECTOR_LABELS,
  type IdeaStage,
  type IdeaTrack,
  type Sector,
} from '@testnest/shared';
import { Compass } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { fetchExploreIdeas } from '@/features/ideas/api';
import { IdeaCard } from '@/features/ideas/IdeaCard';

export function ExplorePage() {
  const [category, setCategory] = useState<Sector | ''>('');
  const [stage, setStage] = useState<IdeaStage | ''>('');
  const [track, setTrack] = useState<IdeaTrack | ''>('');
  const [sort, setSort] = useState<'newest' | 'trending' | 'most_needed'>('newest');

  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['ideas', 'explore', { category, stage, track, sort }],
      queryFn: ({ pageParam }) =>
        fetchExploreIdeas({
          category: category || undefined,
          stage: stage || undefined,
          track: track || undefined,
          sort,
          cursor: pageParam,
          limit: 12,
        }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    });

  const ideas = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />
      <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl tracking-tight">Explore Ideas</h1>
            <p className="mt-1 text-sm text-muted">
              Browse public startup ideas and prototypes open for honest feedback.
            </p>
          </div>
          <Link
            to="/ideas/new"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90"
          >
            Post an idea
          </Link>
        </div>

        <section className="mt-6 grid gap-3 rounded-card border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label="Filter by sector"
            value={category}
            onChange={(e) => setCategory(e.target.value as Sector | '')}
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
          >
            <option value="">All sectors</option>
            {SECTORS.map((s) => (
              <option key={s} value={s}>
                {SECTOR_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by stage"
            value={stage}
            onChange={(e) => setStage(e.target.value as IdeaStage | '')}
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
          >
            <option value="">All stages</option>
            {IDEA_STAGES.map((st) => (
              <option key={st} value={st}>
                {IDEA_STAGE_LABELS[st]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by track"
            value={track}
            onChange={(e) => setTrack(e.target.value as IdeaTrack | '')}
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
          >
            <option value="">All tracks</option>
            {IDEA_TRACKS.map((t) => (
              <option key={t} value={t}>
                {t === 'THEORY' ? 'Theory test' : 'Prototype test'}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort ideas"
            value={sort}
            onChange={(e) => setSort(e.target.value as 'newest' | 'trending' | 'most_needed')}
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
          >
            <option value="newest">Sort: Newest</option>
            <option value="trending">Sort: Trending</option>
            <option value="most_needed">Sort: Most needed</option>
          </select>
        </section>

        <section className="mt-8">
          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <Card key={n} className="h-56 animate-pulse bg-surface/60" />
              ))}
            </div>
          ) : isError ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-red-700">
                Could not load ideas right now. Please try again.
              </CardContent>
            </Card>
          ) : ideas.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
                <Compass className="h-8 w-8 text-muted" />
                <p className="font-medium text-ink">No ideas match these filters yet.</p>
                <p className="text-sm text-muted">
                  Try clearing a filter or be the first founder to post in this sector.
                </p>
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCategory('');
                      setStage('');
                      setTrack('');
                    }}
                  >
                    Clear filters
                  </Button>
                  <Link
                    to="/ideas/new"
                    className="inline-flex h-9 items-center justify-center rounded-lg bg-accent px-3 text-sm font-medium text-accent-foreground"
                  >
                    Post an idea
                  </Link>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {ideas.map((idea) => (
                  <IdeaCard key={idea.id} idea={idea} />
                ))}
              </div>
              {hasNextPage && (
                <div className="mt-8 flex justify-center">
                  <Button
                    variant="outline"
                    onClick={() => void fetchNextPage()}
                    disabled={isFetchingNextPage}
                  >
                    {isFetchingNextPage ? 'Loading more...' : 'Load more ideas'}
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
      <MobileNav />
    </div>
  );
}
