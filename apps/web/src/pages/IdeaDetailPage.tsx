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
import {
  BadgeCheck,
  BarChart3,
  Calendar,
  Eye,
  ExternalLink,
  Flag,
  Lock,
  Pencil,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/features/auth/useAuth';
import {
  fetchIdeaFeedback,
  markPrototypeClicked,
  submitContentReport,
} from '@/features/feedback/api';
import { CommentsSection } from '@/features/feedback/CommentsSection';
import { ReviewsSection } from '@/features/feedback/ReviewsSection';
import {
  acceptConfidentialityTerms,
  closeIdea,
  fetchIdeaDetail,
  fetchIdeaViewers,
  publishIdea,
} from '@/features/ideas/api';
import { fetchMyTests, joinPrototypeTest } from '@/features/checkins/api';
import { ApiClientError } from '@/lib/api';

export function IdeaDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<
    'publish' | 'close' | 'accept' | 'report' | 'join' | null
  >(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  const {
    data: detailRes,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['ideas', 'detail', id],
    queryFn: () => fetchIdeaDetail(id),
    enabled: Boolean(id),
  });

  const idea = detailRes && !detailRes.locked ? detailRes.idea : null;
  const isFounder = Boolean(user && idea && user.id === idea.founderId);

  const { data: viewersData } = useQuery({
    queryKey: ['ideas', 'viewers', id],
    queryFn: () => fetchIdeaViewers(id),
    enabled: Boolean(isFounder && idea && idea.status !== 'DRAFT'),
  });

  const { data: feedbackData } = useQuery({
    queryKey: ['ideas', 'feedback', id],
    queryFn: () => fetchIdeaFeedback(id),
    enabled: Boolean(idea && idea.status !== 'DRAFT'),
  });

  const { data: myTestsData } = useQuery({
    queryKey: ['me', 'tests'],
    queryFn: fetchMyTests,
    enabled: Boolean(user && idea && idea.track === 'PROTOTYPE' && idea.status !== 'DRAFT'),
  });

  const myParticipation = myTestsData?.participations.find((p) => p.ideaId === id) ?? null;

  const handleJoinPrototype = async () => {
    if (!idea) return;
    setActionError(null);
    setBusyAction('join');
    try {
      await joinPrototypeTest(idea.id);
      await queryClient.invalidateQueries({ queryKey: ['me', 'tests'] });
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'Unable to join prototype test.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleReportIdea = async () => {
    if (!idea) return;
    if (reportReason.trim().length < 5) {
      setActionError('Please enter at least 5 characters explaining your report.');
      return;
    }
    setActionError(null);
    setBusyAction('report');
    try {
      await submitContentReport({
        targetType: 'IDEA',
        targetId: idea.id,
        reason: reportReason.trim(),
      });
      setReportOpen(false);
      setReportReason('');
      setReportNotice('Idea reported for moderator review.');
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to report idea.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePublish = async () => {
    if (!idea) return;
    setActionError(null);
    setBusyAction('publish');
    try {
      const updated = await publishIdea(idea.id);
      queryClient.setQueryData(['ideas', 'detail', id], {
        locked: false,
        matchScore: null,
        idea: updated,
      });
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
      queryClient.setQueryData(['ideas', 'detail', id], {
        locked: false,
        matchScore: null,
        idea: updated,
      });
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to close idea.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAcceptTerms = async () => {
    setActionError(null);
    setBusyAction('accept');
    try {
      await acceptConfidentialityTerms(id);
      await refetch();
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'Unable to accept confidentiality terms.',
      );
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
                  ? 'This startup idea is private and only visible to matched testers.'
                  : 'This idea may be a draft or no longer public.'}
              </p>
              <Link to="/explore" className="font-medium text-accent hover:underline">
                Back to Explore
              </Link>
            </CardContent>
          </Card>
        )}

        {detailRes && detailRes.locked && (
          <Card>
            <CardHeader className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="warning" className="gap-1">
                  <Lock className="h-3 w-3" /> Private Idea
                </Badge>
                {detailRes.matchScore !== null && (
                  <Badge variant="success">{detailRes.matchScore}% match</Badge>
                )}
                <Badge>{SECTOR_LABELS[detailRes.preview.category]}</Badge>
                <Badge variant="outline">{IDEA_STAGE_LABELS[detailRes.preview.stage]}</Badge>
              </div>
              <h1 className="font-serif text-3xl tracking-tight">{detailRes.preview.title}</h1>
            </CardHeader>
            <CardContent className="space-y-5">
              {actionError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {actionError}
                </div>
              )}

              <div className="rounded-lg border border-border bg-canvas/70 p-4 text-sm space-y-2">
                <p className="flex items-center gap-2 font-semibold text-ink">
                  <ShieldCheck className="h-4 w-4 text-accent" />
                  Confidentiality Agreement
                </p>
                <p className="text-muted">
                  You were matched to this private idea. Before viewing the pitch, details, and
                  media, confirm that you will not copy, redistribute, or publicly share this idea.
                  The founder will see that you viewed it.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Button onClick={() => void handleAcceptTerms()} disabled={busyAction !== null}>
                  {busyAction === 'accept'
                    ? 'Unlocking...'
                    : 'I won’t copy or share this idea — View details'}
                </Button>
                <Link to="/feed" className="text-sm text-muted hover:text-ink">
                  Back to feed
                </Link>
              </div>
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
                      {detailRes?.matchScore !== null && detailRes?.matchScore !== undefined && (
                        <Badge variant="success">{detailRes.matchScore}% match</Badge>
                      )}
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
                      {idea.status !== 'DRAFT' && (
                        <Link
                          to={`/ideas/${idea.id}/report`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3 text-sm font-medium text-accent-foreground hover:bg-accent/90"
                        >
                          <BarChart3 className="h-3.5 w-3.5" /> View report
                        </Link>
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
                      onClick={() => {
                        if (user) {
                          void markPrototypeClicked(idea.id).catch(() => {});
                        }
                      }}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90"
                    >
                      {PROTOTYPE_BUTTON_LABELS[idea.prototypeType]}
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                )}

                {idea.track === 'PROTOTYPE' && idea.status === 'LIVE' && user && !isFounder && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
                    {myParticipation ? (
                      <>
                        <div className="text-sm">
                          <p className="font-medium text-ink">
                            Joined {idea.durationDays}-day prototype study
                          </p>
                          <p className="text-xs text-muted">
                            {
                              myParticipation.checkIns.filter((c) => c.status === 'COMPLETED')
                                .length
                            }{' '}
                            of {myParticipation.checkIns.length} check-ins completed (Day 7, Day 14,
                            Day {idea.durationDays})
                          </p>
                        </div>
                        <Link
                          to="/tests"
                          className="inline-flex h-9 items-center rounded-lg border border-border bg-canvas px-3.5 text-sm font-medium text-ink hover:bg-surface"
                        >
                          Manage check-ins →
                        </Link>
                      </>
                    ) : (
                      <>
                        <div className="text-sm">
                          <p className="font-medium text-ink">Join the multi-week prototype test</p>
                          <p className="text-xs text-muted">
                            Get gentle Day 7, Day 14, and Day {idea.durationDays} check-in reminders
                            and help shape the product.
                          </p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => void handleJoinPrototype()}
                          disabled={busyAction !== null}
                        >
                          {busyAction === 'join' ? 'Joining...' : 'Join prototype test'}
                        </Button>
                      </>
                    )}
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
                    {user && !isFounder && (
                      <button
                        type="button"
                        onClick={() => setReportOpen((v) => !v)}
                        className="inline-flex items-center gap-1 hover:text-red-700"
                      >
                        <Flag className="h-3.5 w-3.5" /> Report idea
                      </button>
                    )}
                  </div>
                </div>

                {reportNotice && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    {reportNotice}
                  </div>
                )}

                {reportOpen && (
                  <div className="space-y-2 rounded-lg border border-border bg-canvas p-3">
                    <input
                      type="text"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Reason for reporting this idea..."
                      className="w-full rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyAction !== null}
                        onClick={() => void handleReportIdea()}
                      >
                        Submit report
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setReportOpen(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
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

            {idea.status !== 'DRAFT' && (
              <>
                <ReviewsSection idea={idea} feedback={feedbackData} isFounder={isFounder} />
                <CommentsSection ideaId={idea.id} />
              </>
            )}

            {isFounder && viewersData && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5 text-accent" />
                    Who Viewed This Idea ({viewersData.viewers.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {viewersData.viewers.length === 0 ? (
                    <p className="text-sm text-muted">No testers have viewed this idea yet.</p>
                  ) : (
                    <ul className="divide-y divide-border text-sm">
                      {viewersData.viewers.map((v) => (
                        <li
                          key={v.user.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                        >
                          <div className="flex items-center gap-2">
                            {v.user.username ? (
                              <Link
                                to={`/u/${v.user.username}`}
                                className="font-medium text-ink hover:text-accent"
                              >
                                {v.user.name ?? `@${v.user.username}`}
                              </Link>
                            ) : (
                              <span className="font-medium">{v.user.name ?? 'Tester'}</span>
                            )}
                            {v.user.linkedinVerified && (
                              <BadgeCheck className="h-4 w-4 text-accent" />
                            )}
                            <Badge variant="outline">{v.user.reputationTier}</Badge>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted">
                            {v.acceptedTermsAt && <Badge variant="success">Accepted terms</Badge>}
                            <span>{new Date(v.viewedAt).toLocaleString()}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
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
