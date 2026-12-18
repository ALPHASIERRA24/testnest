import { useQuery } from '@tanstack/react-query';
import { IDEA_STAGE_LABELS, SECTOR_LABELS } from '@testnest/shared';
import { BadgeCheck, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { searchPlatform } from '@/features/ideas/api';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') ?? '';
  const [inputValue, setInputValue] = useState(initialQ);
  const [tab, setTab] = useState<'all' | 'ideas' | 'people'>('all');

  const activeQ = initialQ.trim();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['search', activeQ, tab],
    queryFn: () => searchPlatform(activeQ, tab),
    enabled: activeQ.length > 0,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams({ q: inputValue.trim() });
  };

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="font-serif text-3xl tracking-tight">Search TestNest</h1>
        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Search startup ideas, problems, or @usernames..."
              className="pl-9"
            />
          </div>
          <Button type="submit">Search</Button>
        </form>

        <div className="mt-5 flex gap-2">
          {(['all', 'ideas', 'people'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-full border px-3.5 py-1 text-xs font-medium capitalize ${
                tab === t
                  ? 'border-accent bg-accent text-accent-foreground'
                  : 'border-border bg-surface text-muted hover:text-ink'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-6">
          {!activeQ && (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted">
                Enter a keyword to search public ideas and verified TestNest members.
              </CardContent>
            </Card>
          )}

          {activeQ && isLoading && (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted">
                Searching for &ldquo;{activeQ}&rdquo;...
              </CardContent>
            </Card>
          )}

          {isError && (
            <Card>
              <CardContent className="py-10 text-center text-sm text-red-700">
                Search failed. Please try again.
              </CardContent>
            </Card>
          )}

          {data && (
            <>
              {(tab === 'all' || tab === 'ideas') && (
                <section className="space-y-3">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
                    Ideas ({data.ideas.length})
                  </h2>
                  {data.ideas.length === 0 ? (
                    <p className="text-sm text-muted">No matching public ideas found.</p>
                  ) : (
                    <div className="grid gap-3">
                      {data.ideas.map((idea) => (
                        <Link key={idea.id} to={`/ideas/${idea.id}`}>
                          <Card className="transition-colors hover:border-accent/50">
                            <CardContent className="space-y-2 pt-5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="font-serif text-xl">{idea.title}</h3>
                                <div className="flex gap-1.5">
                                  <Badge>{SECTOR_LABELS[idea.category]}</Badge>
                                  <Badge variant="outline">{IDEA_STAGE_LABELS[idea.stage]}</Badge>
                                </div>
                              </div>
                              <p className="text-sm text-muted">{idea.pitch}</p>
                            </CardContent>
                          </Card>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {(tab === 'all' || tab === 'people') && (
                <section className="space-y-3">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
                    People ({data.people.length})
                  </h2>
                  {data.people.length === 0 ? (
                    <p className="text-sm text-muted">No matching members found.</p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {data.people.map((person) => (
                        <Link key={person.id} to={`/u/${person.username}`}>
                          <Card className="transition-colors hover:border-accent/50">
                            <CardContent className="flex items-center justify-between pt-5">
                              <div>
                                <p className="flex items-center gap-1.5 font-medium text-ink">
                                  {person.name ?? `@${person.username}`}
                                  {person.linkedinVerified && (
                                    <BadgeCheck className="h-4 w-4 text-accent" />
                                  )}
                                </p>
                                <p className="text-xs text-muted">@{person.username}</p>
                              </div>
                              <Badge variant="outline">{person.role}</Badge>
                            </CardContent>
                          </Card>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </main>
      <MobileNav />
    </div>
  );
}
