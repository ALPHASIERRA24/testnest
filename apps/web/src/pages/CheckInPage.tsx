import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CHECKIN_FREQUENCIES,
  CHECKIN_FREQUENCY_LABELS,
  DISAPPOINTMENT_LABELS,
  DISAPPOINTMENT_LEVELS,
  REACTION_LABELS,
  REACTION_VALUES,
  submitCheckInSchema,
  type CheckInFrequency,
  type DisappointmentLevel,
  type ReactionValue,
} from '@testnest/shared';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchMyTests, submitCheckIn } from '@/features/checkins/api';
import { ApiClientError } from '@/lib/api';

export function CheckInPage() {
  const { id = '', n = '1' } = useParams<{ id: string; n: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const checkInNumber = Number(n);

  const { data, isLoading, error } = useQuery({
    queryKey: ['me', 'tests'],
    queryFn: fetchMyTests,
  });

  const participation = data?.participations.find((p) => p.ideaId === id) ?? null;
  const checkIn = participation?.checkIns.find((c) => c.number === checkInNumber) ?? null;
  const previousIncomplete =
    participation && checkInNumber > 1
      ? participation.checkIns.some((c) => c.number === checkInNumber - 1 && !c.completedAt)
      : false;

  const [usedThisWeek, setUsedThisWeek] = useState<boolean>(true);
  const [frequency, setFrequency] = useState<CheckInFrequency>('FEW_TIMES_A_WEEK');
  const [reaction, setReaction] = useState<ReactionValue>('USE');
  const [disappointment, setDisappointment] =
    useState<DisappointmentLevel>('SOMEWHAT_DISAPPOINTED');
  const [whatChanged, setWhatChanged] = useState('');
  const [fixFirst, setFixFirst] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleToggleUsed = (used: boolean) => {
    setUsedThisWeek(used);
    if (!used) {
      setFrequency('NOT_AT_ALL');
    } else if (frequency === 'NOT_AT_ALL') {
      setFrequency('ONCE');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkIn) return;
    setFormError(null);

    const parsed = submitCheckInSchema.safeParse({
      usedThisWeek,
      frequency,
      reaction,
      disappointment,
      whatChanged,
      fixFirst,
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setFormError(firstIssue?.message ?? 'Please complete every field.');
      return;
    }

    setSubmitting(true);
    try {
      await submitCheckIn(checkIn.id, parsed.data);
      await queryClient.invalidateQueries({ queryKey: ['me', 'tests'] });
      await queryClient.invalidateQueries({ queryKey: ['ideas', 'feedback', id] });
      await queryClient.invalidateQueries({ queryKey: ['ideas', 'report', id] });
      navigate('/tests');
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Unable to submit check-in.');
    } finally {
      setSubmitting(false);
    }
  };

  const heading =
    checkInNumber === 1
      ? 'Week 1 Check-in (Day 7)'
      : checkInNumber === 2
        ? 'Week 2 Check-in (Day 14)'
        : participation
          ? `Final Check-in (Day ${participation.idea.durationDays})`
          : `Check-in #${checkInNumber}`;

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Link
          to="/tests"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Back to My Tests
        </Link>

        {isLoading ? (
          <Card>
            <CardContent className="py-12 text-sm text-muted">Loading check-in...</CardContent>
          </Card>
        ) : error ? (
          <Card>
            <CardContent className="py-10 text-sm text-red-700">
              {error instanceof ApiClientError ? error.message : 'Unable to load check-in.'}
            </CardContent>
          </Card>
        ) : !participation || !checkIn ? (
          <Card>
            <CardHeader>
              <CardTitle>Check-in not found</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted">
              <p>
                Join this prototype test first to unlock its Day 7, Day 14, and Final check-ins.
              </p>
              <Link to={`/ideas/${id}`} className="font-medium text-accent hover:underline">
                Go to idea page →
              </Link>
            </CardContent>
          </Card>
        ) : checkIn.status === 'COMPLETED' ? (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{heading}</CardTitle>
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                </Badge>
              </div>
              <p className="text-sm text-muted">{participation.idea.title}</p>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>
                <strong>Used this week:</strong> {checkIn.usedThisWeek ? 'Yes' : 'No'}
                {checkIn.frequency ? ` (${CHECKIN_FREQUENCY_LABELS[checkIn.frequency]})` : ''}
              </p>
              {checkIn.disappointment && (
                <p>
                  <strong>If it vanished:</strong> {DISAPPOINTMENT_LABELS[checkIn.disappointment]}
                </p>
              )}
              <p>
                <strong>What changed for you:</strong> {checkIn.whatChanged}
              </p>
              <p>
                <strong>What they should fix first:</strong> {checkIn.fixFirst}
              </p>
            </CardContent>
          </Card>
        ) : previousIncomplete ? (
          <Card>
            <CardHeader>
              <CardTitle>{heading}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted">
              <p>
                Complete Check-in #{checkInNumber - 1} first so your usage progression stays in
                order.
              </p>
              <Link
                to={`/ideas/${id}/checkin/${checkInNumber - 1}`}
                className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90"
              >
                Go to Check-in #{checkInNumber - 1}
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="font-serif text-3xl font-normal">{heading}</CardTitle>
                <Badge variant={checkIn.status === 'DUE' ? 'warning' : 'outline'}>
                  Due {new Date(checkIn.dueAt).toLocaleDateString()}
                </Badge>
              </div>
              <p className="text-sm text-muted">{participation.idea.title}</p>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
                {formError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                  >
                    {formError}
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-sm font-medium text-ink">1. Did you use it this week?</p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={usedThisWeek ? 'default' : 'outline'}
                      onClick={() => handleToggleUsed(true)}
                    >
                      Yes, I used it
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={!usedThisWeek ? 'default' : 'outline'}
                      onClick={() => handleToggleUsed(false)}
                    >
                      No, I didn&apos;t
                    </Button>
                  </div>
                </div>

                {usedThisWeek && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-ink">2. How often did you use it?</p>
                    <div className="flex flex-wrap gap-2">
                      {CHECKIN_FREQUENCIES.filter((f) => f !== 'NOT_AT_ALL').map((freq) => (
                        <Button
                          key={freq}
                          type="button"
                          size="sm"
                          variant={frequency === freq ? 'default' : 'outline'}
                          onClick={() => setFrequency(freq)}
                        >
                          {CHECKIN_FREQUENCY_LABELS[freq]}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-sm font-medium text-ink">3. Updated reaction</p>
                  <div className="flex flex-wrap gap-2">
                    {REACTION_VALUES.map((val) => (
                      <Button
                        key={val}
                        type="button"
                        size="sm"
                        variant={reaction === val ? 'default' : 'outline'}
                        onClick={() => setReaction(val)}
                      >
                        {REACTION_LABELS[val]}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-ink">
                    4. How would you feel if you could no longer use this?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {DISAPPOINTMENT_LEVELS.map((level) => (
                      <Button
                        key={level}
                        type="button"
                        size="sm"
                        variant={disappointment === level ? 'default' : 'outline'}
                        onClick={() => setDisappointment(level)}
                      >
                        {DISAPPOINTMENT_LABELS[level]}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="whatChanged" className="text-sm font-medium text-ink">
                    5. What changed for you this week?
                  </label>
                  <textarea
                    id="whatChanged"
                    rows={3}
                    value={whatChanged}
                    onChange={(e) => setWhatChanged(e.target.value)}
                    placeholder="Did it save time, replace an old habit, or hit friction?"
                    className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="fixFirst" className="text-sm font-medium text-ink">
                    6. What should they fix first?
                  </label>
                  <textarea
                    id="fixFirst"
                    rows={3}
                    value={fixFirst}
                    onChange={(e) => setFixFirst(e.target.value)}
                    placeholder="The #1 bug, confusing step, or missing piece that blocks daily use..."
                    className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? 'Submitting check-in...' : `Submit Check-in #${checkInNumber}`}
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
