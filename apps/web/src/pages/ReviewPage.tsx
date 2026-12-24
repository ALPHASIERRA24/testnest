import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DISAPPOINTMENT_LABELS,
  DISAPPOINTMENT_LEVELS,
  MIN_PROBLEM_SOLVED_LENGTH,
  MIN_REVIEW_DURATION_SECONDS,
  MIN_WORRY_LENGTH,
  PAY_BANDS,
  PAY_BAND_LABELS,
  PROTOTYPE_BUTTON_LABELS,
  type DisappointmentLevel,
  type PayBand,
} from '@testnest/shared';
import { ArrowLeft, Clock, ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { fetchIdeaFeedback, markPrototypeClicked, submitReview } from '@/features/feedback/api';
import { fetchIdeaDetail } from '@/features/ideas/api';
import { ApiClientError } from '@/lib/api';

export function ReviewPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const openedAtRef = useRef<number>(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [problemSolved, setProblemSolved] = useState('');
  const [payBand, setPayBand] = useState<PayBand>('INR_100_499');
  const [worry, setWorry] = useState('');
  const [disappointment, setDisappointment] = useState<DisappointmentLevel>('VERY_DISAPPOINTED');
  const [mainBenefit, setMainBenefit] = useState('');
  const [notifyAtLaunch, setNotifyAtLaunch] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [prototypeOpened, setPrototypeOpened] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - openedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const { data: detailRes, isLoading: detailLoading } = useQuery({
    queryKey: ['ideas', 'detail', id],
    queryFn: () => fetchIdeaDetail(id),
    enabled: Boolean(id),
  });

  const idea = detailRes && !detailRes.locked ? detailRes.idea : null;

  const { data: feedback } = useQuery({
    queryKey: ['ideas', 'feedback', id],
    queryFn: () => fetchIdeaFeedback(id),
    enabled: Boolean(idea),
  });

  const hasClickedPrototype = prototypeOpened || Boolean(feedback?.prototypeClicked);

  const handleOpenPrototype = async () => {
    if (!idea?.prototypeUrl) return;
    window.open(idea.prototypeUrl, '_blank', 'noopener,noreferrer');
    try {
      await markPrototypeClicked(idea.id);
      setPrototypeOpened(true);
    } catch {
      // Ignore transient network errors; submit will validate server state
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idea) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const durationSeconds = Math.max(
        elapsedSeconds,
        Math.floor((Date.now() - openedAtRef.current) / 1000),
      );

      await submitReview(idea.id, {
        problemSolved: problemSolved.trim(),
        payBand,
        worry: worry.trim(),
        disappointment,
        mainBenefit: mainBenefit.trim(),
        notifyAtLaunch,
        durationSeconds,
        answers: idea.customQuestions.map((q) => ({
          questionId: q.id,
          answer: (answers[q.id] ?? '').trim(),
        })),
      });

      await queryClient.invalidateQueries({ queryKey: ['ideas', 'feedback', idea.id] });
      await queryClient.invalidateQueries({ queryKey: ['ideas', 'detail', idea.id] });
      navigate(`/ideas/${idea.id}`);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link
          to={`/ideas/${id}`}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Back to idea
        </Link>

        {detailLoading ? (
          <Card>
            <CardContent className="py-12 text-sm text-muted">Loading review form...</CardContent>
          </Card>
        ) : !idea ? (
          <Card>
            <CardContent className="py-10 text-sm text-muted">
              Open the idea details (and accept confidentiality terms if private) before reviewing.
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="font-serif text-3xl font-normal">
                  Review: {idea.title}
                </CardTitle>
                <Badge
                  variant={elapsedSeconds >= MIN_REVIEW_DURATION_SECONDS ? 'success' : 'outline'}
                  className="gap-1.5"
                >
                  <Clock className="h-3.5 w-3.5" />
                  {elapsedSeconds}s / {MIN_REVIEW_DURATION_SECONDS}s min
                </Badge>
              </div>
              <p className="text-sm text-muted">{idea.pitch}</p>
            </CardHeader>

            <CardContent>
              {idea.track === 'PROTOTYPE' && idea.prototypeUrl && idea.prototypeType && (
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-canvas p-4">
                  <div className="text-sm">
                    <p className="font-medium text-ink">Prototype required before reviewing</p>
                    <p className="text-xs text-muted">
                      {hasClickedPrototype
                        ? 'Prototype opened — you can submit your review below.'
                        : 'Open and try the prototype first before submitting.'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleOpenPrototype()}
                  >
                    {PROTOTYPE_BUTTON_LABELS[idea.prototypeType]}
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="problemSolved">
                    1. What problem would this solve for you? (min {MIN_PROBLEM_SOLVED_LENGTH}{' '}
                    chars)
                  </Label>
                  <textarea
                    id="problemSolved"
                    rows={3}
                    value={problemSolved}
                    onChange={(e) => setProblemSolved(e.target.value)}
                    required
                    className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                  <p className="text-xs text-muted">
                    {problemSolved.trim().length}/{MIN_PROBLEM_SOLVED_LENGTH} characters minimum
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="payBand">
                    2. What would you pay ({idea.payMode === 'MONTHLY' ? 'per month' : 'one-time'})?
                  </Label>
                  <select
                    id="payBand"
                    value={payBand}
                    onChange={(e) => setPayBand(e.target.value as PayBand)}
                    className="h-10 w-full rounded-lg border border-border bg-canvas px-3 text-sm text-ink"
                  >
                    {PAY_BANDS.map((band) => (
                      <option key={band} value={band}>
                        {PAY_BAND_LABELS[band]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="worry">
                    3. What&apos;s your biggest worry or doubt? (min {MIN_WORRY_LENGTH} chars)
                  </Label>
                  <textarea
                    id="worry"
                    rows={3}
                    value={worry}
                    onChange={(e) => setWorry(e.target.value)}
                    required
                    className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                  <p className="text-xs text-muted">
                    {worry.trim().length}/{MIN_WORRY_LENGTH} characters minimum
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label>4. How would you feel if you could no longer use this?</Label>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {DISAPPOINTMENT_LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setDisappointment(lvl)}
                        className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                          disappointment === lvl
                            ? 'border-accent bg-accent/10 font-medium text-accent'
                            : 'border-border bg-canvas text-ink hover:bg-surface'
                        }`}
                      >
                        {DISAPPOINTMENT_LABELS[lvl]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mainBenefit">5. Main benefit for you (one short line)</Label>
                  <input
                    id="mainBenefit"
                    type="text"
                    value={mainBenefit}
                    onChange={(e) => setMainBenefit(e.target.value)}
                    maxLength={300}
                    required
                    className="h-10 w-full rounded-lg border border-border bg-canvas px-3 text-sm text-ink"
                  />
                </div>

                {idea.customQuestions.map((q, idx) => (
                  <div key={q.id} className="space-y-1.5">
                    <Label>
                      Founder question {idx + 1}: {q.text}
                    </Label>
                    {q.type === 'CHOICE' && q.options.length > 0 ? (
                      <div className="space-y-1.5">
                        {q.options.map((opt) => (
                          <label key={opt} className="flex items-center gap-2 text-sm">
                            <input
                              type="radio"
                              name={`cq-${q.id}`}
                              checked={answers[q.id] === opt}
                              onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                              required
                            />
                            {opt}
                          </label>
                        ))}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={answers[q.id] ?? ''}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        required
                        className="h-10 w-full rounded-lg border border-border bg-canvas px-3 text-sm text-ink"
                      />
                    )}
                  </div>
                ))}

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={notifyAtLaunch}
                    onChange={(e) => setNotifyAtLaunch(e.target.checked)}
                  />
                  Notify me when this launches
                </label>

                <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                  {submitting ? 'Submitting...' : 'Submit structured review'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </main>
      <MobileNav />
    </div>
  );
}
