import { useQueryClient } from '@tanstack/react-query';
import {
  DISAPPOINTMENT_LABELS,
  PAY_BAND_LABELS,
  REACTION_LABELS,
  REACTION_VALUES,
  type ReactionValue,
} from '@testnest/shared';
import {
  BadgeCheck,
  ClipboardCheck,
  Flag,
  HelpCircle,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/features/auth/useAuth';
import {
  rateReviewHelpful,
  submitContentReport,
  submitReaction,
  type IdeaFeedbackResponse,
} from '@/features/feedback/api';
import type { IdeaDetail } from '@/features/ideas/api';
import { ApiClientError } from '@/lib/api';

interface ReviewsSectionProps {
  idea: IdeaDetail;
  feedback: IdeaFeedbackResponse | undefined;
  isFounder: boolean;
}

export function ReviewsSection({ idea, feedback, isFounder }: ReviewsSectionProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [busyReaction, setBusyReaction] = useState<ReactionValue | null>(null);
  const [busyReviewId, setBusyReviewId] = useState<string | null>(null);
  const [flagReviewId, setFlagReviewId] = useState<string | null>(null);
  const [flagReason, setFlagReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleReact = async (value: ReactionValue) => {
    setErrorMsg(null);
    setBusyReaction(value);
    try {
      await submitReaction(idea.id, value);
      await queryClient.invalidateQueries({ queryKey: ['ideas', 'feedback', idea.id] });
      await queryClient.invalidateQueries({ queryKey: ['ideas', 'detail', idea.id] });
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to save reaction.');
    } finally {
      setBusyReaction(null);
    }
  };

  const handleRate = async (reviewId: string, helpful: boolean, reason?: string) => {
    setErrorMsg(null);
    setNotice(null);
    setBusyReviewId(reviewId);
    try {
      await rateReviewHelpful(reviewId, {
        helpful,
        ...(reason ? { flagReason: reason } : {}),
      });
      setFlagReviewId(null);
      setFlagReason('');
      if (reason) setNotice('Review rated and flagged for moderation.');
      await queryClient.invalidateQueries({ queryKey: ['ideas', 'feedback', idea.id] });
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to rate review.');
    } finally {
      setBusyReviewId(null);
    }
  };

  const handleReportReview = async (reviewId: string) => {
    if (flagReason.trim().length < 5) {
      setErrorMsg('Please enter at least 5 characters for the report reason.');
      return;
    }
    setErrorMsg(null);
    setBusyReviewId(reviewId);
    try {
      await submitContentReport({
        targetType: 'REVIEW',
        targetId: reviewId,
        reason: flagReason.trim(),
      });
      setFlagReviewId(null);
      setFlagReason('');
      setNotice('Review reported for moderator review.');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to submit report.');
    } finally {
      setBusyReviewId(null);
    }
  };

  const counts = feedback?.reactionCounts ?? { USE: 0, MAYBE: 0, PASS: 0, total: 0 };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-ink">Quick reaction</p>
            <div className="flex flex-wrap gap-2">
              {REACTION_VALUES.map((val) => {
                const selected = feedback?.myReaction === val;
                const Icon = val === 'USE' ? ThumbsUp : val === 'MAYBE' ? HelpCircle : X;
                const styleClass =
                  val === 'USE'
                    ? selected
                      ? 'bg-leaf text-white border-leaf'
                      : 'bg-lime text-ink border-lime hover:bg-lime/90'
                    : val === 'MAYBE'
                      ? selected
                        ? 'bg-leaf text-white border-leaf'
                        : 'bg-lotus text-ink border-lotus hover:bg-lotus/80'
                      : selected
                        ? 'bg-leaf text-white border-leaf'
                        : 'bg-white text-ink border-border hover:bg-petal';
                return (
                  <Button
                    key={val}
                    size="sm"
                    variant="outline"
                    disabled={!user || isFounder || idea.status !== 'LIVE' || busyReaction !== null}
                    onClick={() => void handleReact(val)}
                    className={styleClass}
                  >
                    <Icon className="h-4 w-4" />
                    {REACTION_LABELS[val]} ({counts[val]})
                  </Button>
                );
              })}
            </div>
            {!user && (
              <p className="text-xs text-muted">
                <Link to="/login" className="text-accent hover:underline">
                  Log in
                </Link>{' '}
                to react or write a structured review.
              </p>
            )}
          </div>

          {user && !isFounder && idea.status === 'LIVE' && (
            <div>
              {feedback?.myReviewId ? (
                <Badge variant="success" className="gap-1.5 px-3 py-1.5 text-xs">
                  <ClipboardCheck className="h-4 w-4" />
                  Review submitted
                </Badge>
              ) : (
                <Link
                  to={`/ideas/${idea.id}/review`}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Start review
                </Link>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Structured Reviews ({feedback?.reviews.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-danger bg-white px-3 py-2 text-xs text-danger"
            >
              {errorMsg}
            </div>
          )}
          {notice && (
            <div className="rounded-lg border border-lime bg-lime/25 px-3 py-2 text-xs text-ink">
              {notice}
            </div>
          )}

          {!feedback || feedback.reviews.length === 0 ? (
            <p className="text-sm text-muted">No structured reviews for this round yet.</p>
          ) : (
            <div className="space-y-4">
              {feedback.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-lg border border-border bg-canvas/50 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {rev.tester.username ? (
                        <Link
                          to={`/u/${rev.tester.username}`}
                          className="inline-flex items-center gap-1 font-medium text-ink hover:text-accent"
                        >
                          {rev.tester.name ?? `@${rev.tester.username}`}
                          {rev.tester.linkedinVerified && (
                            <BadgeCheck className="h-3.5 w-3.5 text-accent" />
                          )}
                        </Link>
                      ) : (
                        <span className="font-medium text-ink">{rev.tester.name ?? 'Tester'}</span>
                      )}
                      <Badge variant="outline">{rev.tester.reputationTier}</Badge>
                      <Badge variant="outline">{DISAPPOINTMENT_LABELS[rev.disappointment]}</Badge>
                      <Badge variant="outline">{PAY_BAND_LABELS[rev.payBand]}</Badge>
                      {rev.helpful === true && <Badge variant="success">Helpful</Badge>}
                      {rev.helpful === false && <Badge variant="warning">Not helpful</Badge>}
                    </div>
                    <span className="text-muted">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm">
                    <p>
                      <span className="font-medium text-ink">Main benefit: </span>
                      <span className="text-muted">{rev.mainBenefit}</span>
                    </p>
                    <p>
                      <span className="font-medium text-ink">Problem it solves: </span>
                      <span className="text-muted">{rev.problemSolved}</span>
                    </p>
                    <p>
                      <span className="font-medium text-ink">Biggest worry: </span>
                      <span className="text-muted">{rev.worry}</span>
                    </p>
                    {rev.answers.length > 0 && (
                      <div className="space-y-1 border-t border-border pt-2">
                        {rev.answers.map((ans) => (
                          <p key={ans.questionId} className="text-xs">
                            <span className="font-medium text-ink">{ans.questionText}: </span>
                            <span className="text-muted">{ans.answer}</span>
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2 text-xs">
                    {isFounder && (
                      <>
                        <Button
                          size="sm"
                          variant={rev.helpful === true ? 'default' : 'outline'}
                          disabled={busyReviewId === rev.id}
                          onClick={() => void handleRate(rev.id, true)}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" /> Helpful
                        </Button>
                        <Button
                          size="sm"
                          variant={rev.helpful === false ? 'default' : 'outline'}
                          disabled={busyReviewId === rev.id}
                          onClick={() => void handleRate(rev.id, false)}
                        >
                          <ThumbsDown className="h-3.5 w-3.5" /> Not helpful
                        </Button>
                      </>
                    )}

                    {user && user.id !== rev.tester.id && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setFlagReviewId(flagReviewId === rev.id ? null : rev.id);
                          setFlagReason('');
                        }}
                      >
                        <Flag className="h-3.5 w-3.5" /> Flag
                      </Button>
                    )}
                  </div>

                  {flagReviewId === rev.id && (
                    <div className="space-y-2 rounded-lg border border-border bg-surface p-3">
                      <input
                        type="text"
                        value={flagReason}
                        onChange={(e) => setFlagReason(e.target.value)}
                        placeholder="Flag reason (e.g. spam, abusive, unrelated)..."
                        className="w-full rounded-md border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink"
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyReviewId === rev.id}
                          onClick={() =>
                            isFounder
                              ? void handleRate(rev.id, false, flagReason.trim() || 'spam')
                              : void handleReportReview(rev.id)
                          }
                        >
                          Submit flag
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setFlagReviewId(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
