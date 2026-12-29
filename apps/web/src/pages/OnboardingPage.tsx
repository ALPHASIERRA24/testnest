import { useQueryClient } from '@tanstack/react-query';
import { onboardingSchema, type OnboardingInput, type UserRole } from '@testnest/shared';
import { CheckCircle2, Compass, Loader2, Rocket, Sparkles, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getSafeRedirectFromState } from '@/app/redirect';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AUTH_QUERY_KEY, useAuth } from '@/features/auth/useAuth';
import { checkUsername, completeOnboarding, type UsernameCheckResult } from '@/features/users/api';
import {
  ProfileMatchingFields,
  type ProfileFieldValues,
} from '@/features/users/ProfileMatchingFields';
import { ApiClientError } from '@/lib/api';

const ROLE_OPTIONS: Array<{
  value: UserRole;
  title: string;
  description: string;
  icon: typeof Rocket;
}> = [
  {
    value: 'FOUNDER',
    title: 'Founder',
    description: 'Post startup ideas or prototypes and get structured feedback reports.',
    icon: Rocket,
  },
  {
    value: 'TESTER',
    title: 'Tester',
    description: 'Test products built for you, earn credits & reputation, and shape startups.',
    icon: Compass,
  },
  {
    value: 'BOTH',
    title: 'Both Founder & Tester',
    description: 'Switch modes anytime—earn credits by testing and spend them on your ideas.',
    icon: Sparkles,
  },
];

export function OnboardingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const redirectTo = getSafeRedirectFromState(location.state);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<UserRole>(user?.role ?? 'BOTH');
  const [username, setUsername] = useState(user?.username ?? '');
  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'available' | 'unavailable'
  >('idle');
  const [usernameReason, setUsernameReason] = useState<string | null>(null);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [profile, setProfile] = useState<ProfileFieldValues>({
    ageGroup: 'AGE_25_34',
    city: '',
    state: '',
    profession: 'SOFTWARE_IT',
    lifeStage: 'WORKING_PROFESSIONAL',
    interests: [],
    problems: [],
    bio: '',
    college: '',
    company: '',
    linkedinUrl: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ProfileFieldValues, string>>>(
    {},
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const trimmed = username.trim().toLowerCase();
    if (!trimmed) {
      setUsernameStatus('idle');
      setUsernameReason(null);
      return;
    }

    setUsernameStatus('checking');
    const timer = window.setTimeout(() => {
      checkUsername(trimmed)
        .then((res: UsernameCheckResult) => {
          setUsernameStatus(res.available ? 'available' : 'unavailable');
          setUsernameReason(res.reason ?? null);
        })
        .catch(() => {
          setUsernameStatus('unavailable');
          setUsernameReason('Unable to verify username right now');
        });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [username]);

  const updateField = <K extends keyof ProfileFieldValues>(
    field: K,
    value: ProfileFieldValues[K],
  ) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleStep2Next = () => {
    if (usernameStatus !== 'available') {
      setUsernameReason(usernameReason ?? 'Please choose an available username');
      return;
    }
    setStep(3);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const payload: OnboardingInput = {
      role,
      username: username.trim().toLowerCase(),
      ...profile,
      emailNotifications,
    };

    const parsed = onboardingSchema.safeParse(payload);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        city: flat.city?.[0],
        state: flat.state?.[0],
        interests: flat.interests?.[0],
        problems: flat.problems?.[0],
        bio: flat.bio?.[0],
        linkedinUrl: flat.linkedinUrl?.[0],
      });
      setSubmitError('Please complete all required matching fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await completeOnboarding(parsed.data);
      queryClient.setQueryData(AUTH_QUERY_KEY, result.user);
      navigate(redirectTo ?? '/', { replace: true });
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not save your profile. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-accent">
              Step {step} of 3
            </p>
            <h1 className="font-serif text-3xl tracking-tight">Set up your TestNest profile</h1>
          </div>
          <div className="flex gap-1.5" aria-label="Onboarding progress">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`h-2 w-8 rounded-full ${step >= n ? 'bg-accent' : 'bg-border'}`}
              />
            ))}
          </div>
        </div>

        <Card>
          <CardHeader>
            {step === 1 && (
              <p className="text-sm text-muted">
                How do you plan to use TestNest? You can switch or change this anytime in Settings.
              </p>
            )}
            {step === 2 && (
              <p className="text-sm text-muted">
                Pick a unique handle (3–30 characters: lowercase letters, numbers, underscores).
              </p>
            )}
            {step === 3 && (
              <p className="text-sm text-muted">
                These matching fields ensure you see ideas meant for your real background—never
                random spam.
              </p>
            )}
          </CardHeader>

          <CardContent>
            {step === 1 && (
              <div className="space-y-4">
                <div className="grid gap-3">
                  {ROLE_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    const active = role === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setRole(option.value)}
                        className={`flex items-start gap-4 rounded-card border p-4 text-left transition-colors ${
                          active
                            ? 'border-accent bg-accent/5'
                            : 'border-border bg-surface hover:bg-canvas'
                        }`}
                      >
                        <div className="mt-0.5 rounded-lg bg-accent/10 p-2 text-accent">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-ink">{option.title}</p>
                          <p className="text-sm text-muted">{option.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-end pt-2">
                  <Button type="button" onClick={() => setStep(2)}>
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="onboarding-username">Username</Label>
                  <div className="relative">
                    <Input
                      id="onboarding-username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase())}
                      placeholder="e.g. aditya_builds"
                      autoComplete="username"
                    />
                  </div>
                  <div className="flex min-h-[20px] items-center gap-1.5 text-xs">
                    {usernameStatus === 'checking' && (
                      <span className="flex items-center gap-1 text-muted">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking availability...
                      </span>
                    )}
                    {usernameStatus === 'available' && (
                      <span className="flex items-center gap-1 text-leaf">
                        <CheckCircle2 className="h-3.5 w-3.5" /> @{username.trim().toLowerCase()} is
                        available!
                      </span>
                    )}
                    {usernameStatus === 'unavailable' && (
                      <span className="flex items-center gap-1 text-danger">
                        <XCircle className="h-3.5 w-3.5" />{' '}
                        {usernameReason ?? 'Username unavailable'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button
                    type="button"
                    onClick={handleStep2Next}
                    disabled={usernameStatus !== 'available'}
                  >
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                {submitError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-danger bg-white px-3.5 py-2.5 text-sm text-danger"
                  >
                    {submitError}
                  </div>
                )}

                <ProfileMatchingFields
                  values={profile}
                  onChange={updateField}
                  errors={fieldErrors}
                />

                <label className="flex items-start gap-2.5 rounded-lg border border-border bg-canvas/60 p-3 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={emailNotifications}
                    onChange={(e) => setEmailNotifications(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-border accent-accent"
                  />
                  <span>
                    Send me email notifications for matched ideas, prototype check-in reminders, and
                    weekly digests (you can change this anytime).
                  </span>
                </label>

                <div className="flex items-center justify-between pt-2">
                  <Button type="button" variant="outline" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Saving profile...' : 'Finish setup'}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
