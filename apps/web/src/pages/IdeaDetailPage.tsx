import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AGE_GROUP_LABELS,
  IDEA_STAGE_LABELS,
  LIFE_STAGE_LABELS,
  PROBLEM_AREA_LABELS,
  PROFESSION_LABELS,
  PROTOTYPE_BUTTON_LABELS,
  SECTOR_LABELS,
} from '@testnest/shared';
import { BadgeCheck, Calendar, ExternalLink, Lock, Pencil, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/features/auth/useAuth';
import { closeIdea, fetchIdeaDetail, publishIdea } from '@/features/ideas/api';
import { ApiClientError } from '@/lib/api';

export function IdeaDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<'publish' | 'close' | null>(null);

  const {
    data: idea,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['ideas', 'detail', id],
    queryFn: () => fetchIdeaDetail(id),
    enabled: Boolean(id),
  });

  const isFounder = Boolean(user && idea && user.id === idea.founderId);

  const handlePublish = async () => {
    if (!idea) return;
    setActionError(null);
    setBusyAction('publish');
    try {
      const updated = await publishIdea(idea.id);
      queryClient.setQueryData(['ideas', 'detail', id], updated);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to publish idea.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleClose = async () => {
    if (!idea) return;
    setActionError(null);
    setBusyAction('close');
    try {
      const updated = await closeIdea(idea.id);
      queryClient.setQueryData(['ideas', 'detail', id], updated);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to close idea.');
    } finally {
      setBusyAction(null);
    }
  };

  const isPrivateError = error instanceof ApiClientError && error.code === 'PRIVATE_IDEA';

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {isLoading && (
          <Card>
            <CardContent className="py-12 text-sm text-muted">Loading idea...</CardContent>
          </Card>
        )}

        {error && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-serif text-2xl font-normal">
                {isPrivateError && <Lock className="h-5 w-5 text-accent" />}
                {isPrivateError ? 'Private Idea' : 'Idea not available'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted">
              <p>
                {isPrivateError
                  ? 'This startup idea is private and only visible to matched testers who accept confidentiality terms.'
                  : 'This idea may be a draft or no longer public.'}
              </p>
              <Link to="/explore" className="font-medium text-accent hover:underline">
                Back to Explore
              </Link>
            </CardContent>
          </Card>
        )}

        {idea && (
          <div className="space-y-6">
            {actionError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {actionError}
              </div>
            )}

            <Card>
              <CardContent className="space-y-5 pt-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{SECTOR_LABELS[idea.category]}</Badge>
                      <Badge variant="outline">{IDEA_STAGE_LABELS[idea.stage]}</Badge>
                      <Badge variant={idea.track === 'PROTOTYPE' ? 'success' : 'outline'}>
                        {idea.track === 'PROTOTYPE' ? 'Prototype Test' : 'Theory Test'} ·{' '}
                        {idea.durationDays} days
                      </Badge>
                      <Badge variant={idea.status === 'LIVE' ? 'success' : 'warning'}>
                        {idea.status}
                      </Badge>
                      {idea.visibility === 'PRIVATE' && (
                        <Badge variant="warning" className="gap-1">
                          <Lock className="h-3 w-3" /> Private
                        </Badge>
                      )}
                    </div>
                    <h1 className="font-serif text-3xl leading-tight tracking-tight sm:text-4xl">
                      {idea.title}
                    </h1>
                    <p className="text-base text-muted">{idea.pitch}</p>
                  </div>

                  {isFounder && (
                    <div className="flex flex-wrap gap-2">
                      {idea.status === 'DRAFT' && (
                        <>
                          <Link
                            to={`/ideas/${idea.id}/edit`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:bg-canvas"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit draft
                          </Link>
                          <Button
                            size="sm"
                            onClick={() => void handlePublish()}
                            disabled={busyAction !== null}
                          >
                            {busyAction === 'publish' ? 'Publishing...' : 'Publish'}
                          </Button>
                        </>
                      )}
                      {idea.status === 'LIVE' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleClose()}
                          disabled={busyAction !== null}
                        >
                          {busyAction === 'close' ? 'Closing...' : 'Close test'}
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {idea.prototypeUrl && idea.prototypeType && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-canvas/70 p-4">
                    <div className="text-sm">
                      <p className="font-medium text-ink">Try the prototype</p>
                      <p className="text-xs text-muted">{idea.prototypeUrl}</p>
                    </div>
                    <a
                      href={idea.prototypeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90"
                    >
                      {PROTOTYPE_BUTTON_LABELS[idea.prototypeType]}
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted">
                  <div className="flex items-center gap-2">
                    <span>Posted by</span>
                    {idea.founder.username ? (
                      <Link
                        to={`/u/${idea.founder.username}`}
                        className="inline-flex items-center gap-1 font-medium text-ink hover:text-accent"
                      >
                        {idea.founder.name ?? `@${idea.founder.username}`}
                        {idea.founder.linkedinVerified && (
                          <BadgeCheck className="h-3.5 w-3.5 text-accent" />
                        )}
                      </Link>
                    ) : (
                      <span className="font-medium text-ink">{idea.founder.name ?? 'Founder'}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {idea.endsAt
                        ? `Ends ${new Date(idea.endsAt).toLocaleDateString()}`
                        : `${idea.durationDays}d duration`}
                    </span>
                    <span>{idea.counts.reviews} reviews</span>
                    <span>{idea.counts.reactions} reactions</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {idea.media.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Media</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  {idea.media.map((item) =>
                    item.type === 'IMAGE' ? (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="overflow-hidden rounded-lg border border-border bg-canvas"
                      >
                        <img src={item.url} alt={idea.title} className="h-56 w-full object-cover" />
                      </a>
                    ) : (
                      <div
                        key={item.id}
                        className="overflow-hidden rounded-lg border border-border bg-black sm:col-span-2"
                      >
                        <video src={item.url} controls className="max-h-96 w-full" />
                      </div>
                    ),
                  )}
                </CardContent>
              </Card>
            )}

            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>The Problem It Solves</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
                    {idea.problem}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>How It Works</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
                    {idea.howItWorks}
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-accent" />
                  Target Audience
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 text-xs">
                {idea.target.ageGroups.length === 0 &&
                idea.target.professions.length === 0 &&
                idea.target.lifeStages.length === 0 &&
                idea.target.interests.length === 0 &&
                idea.target.problems.length === 0 &&
                idea.target.cities.length === 0 ? (
                  <Badge variant="outline">Open to anyone (18+)</Badge>
                ) : (
                  <>
                    {idea.target.ageGroups.map((a) => (
                      <Badge key={a} variant="outline">
                        Age: {AGE_GROUP_LABELS[a]}
                      </Badge>
                    ))}
                    {idea.target.professions.map((p) => (
                      <Badge key={p} variant="outline">
                        {PROFESSION_LABELS[p]}
                      </Badge>
                    ))}
                    {idea.target.lifeStages.map((l) => (
                      <Badge key={l} variant="outline">
                        {LIFE_STAGE_LABELS[l]}
                      </Badge>
                    ))}
                    {idea.target.interests.map((s) => (
                      <Badge key={s} variant="outline">
                        Interest: {SECTOR_LABELS[s]}
                      </Badge>
                    ))}
                    {idea.target.problems.map((pr) => (
                      <Badge key={pr} variant="outline">
                        Problem: {PROBLEM_AREA_LABELS[pr]}
                      </Badge>
                    ))}
                    {idea.target.cities.map((c) => (
                      <Badge key={c} variant="outline">
                        City: {c}
                      </Badge>
                    ))}
                  </>
                )}
              </CardContent>
            </Card>

            {idea.customQuestions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Founder Questions ({idea.customQuestions.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {idea.customQuestions.map((q, idx) => (
                    <div key={q.id} className="rounded-lg border border-border p-3 text-sm">
                      <p className="font-medium">
                        {idx + 1}. {q.text}
                      </p>
                      {q.type === 'CHOICE' && q.options.length > 0 && (
                        <p className="mt-1 text-xs text-muted">Options: {q.options.join(' · ')}</p>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </main>
      <MobileNav />
    </div>
  );
}
