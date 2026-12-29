import { zodResolver } from '@hookform/resolvers/zod';
import { signupSchema, type SignupInput } from '@testnest/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getSafeRedirectFromState } from '@/app/redirect';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OAuthButtons } from '@/features/auth/OAuthButtons';
import { useAuth } from '@/features/auth/useAuth';
import { ApiClientError } from '@/lib/api';

export function SignupPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signup, isSigningUp } = useAuth();
  const redirectTo = getSafeRedirectFromState(location.state);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (values: SignupInput) => {
    setServerError(null);
    try {
      const user = await signup(values);
      if (user.onboardingCompleted) {
        navigate(redirectTo ?? '/', { replace: true });
      } else {
        navigate('/onboarding', {
          state: redirectTo ? { from: redirectTo } : undefined,
          replace: true,
        });
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
      } else {
        setServerError('Unable to create account right now. Please try again.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SiteHeader />
      <main className="mx-auto flex max-w-md flex-col px-4 py-12 sm:py-16">
        <Card>
          <CardHeader className="space-y-3">
            <img
              src="/brand/testnest-name-logo.svg"
              alt="TestNest"
              className="h-7 w-auto self-start object-contain"
            />
            <h1 className="text-3xl font-extrabold tracking-tight text-leaf">Join TestNest</h1>
            <CardTitle className="text-sm font-normal text-muted">
              Get honest feedback on your startup — or test ideas built for you.
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-danger bg-white px-3.5 py-2.5 text-sm text-danger"
              >
                {serverError}
              </div>
            )}

            <OAuthButtons mode="signup" />

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-border" />
              <span className="mx-3 shrink text-xs uppercase tracking-wider text-muted">
                or sign up with email
              </span>
              <div className="flex-grow border-t border-border" />
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="signup-name">Full name</Label>
                <Input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Aditya Shelar"
                  {...register('name')}
                />
                {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-email">Email</Label>
                <Input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  {...register('email')}
                />
                {errors.email && <p className="text-xs text-danger">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-password">Password (min 8 characters)</Label>
                <Input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  {...register('password')}
                />
                {errors.password && (
                  <p className="text-xs text-danger">{errors.password.message}</p>
                )}
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-start gap-2.5 text-sm text-muted">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 rounded border-border accent-accent"
                    {...register('acceptedTerms')}
                  />
                  <span>
                    I confirm I am 18 or older and agree to TestNest&apos;s{' '}
                    <Link to="/terms" className="font-medium text-accent hover:underline">
                      Terms &amp; Conditions
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" className="font-medium text-accent hover:underline">
                      Privacy Notice
                    </Link>
                    .
                  </span>
                </label>
                {errors.acceptedTerms && (
                  <p className="text-xs text-danger">{errors.acceptedTerms.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isSigningUp}>
                {isSigningUp ? 'Creating account...' : 'Create account'}
              </Button>
            </form>

            <p className="text-center text-sm text-muted">
              Already have an account?{' '}
              <Link
                to="/login"
                state={location.state}
                className="font-medium text-accent hover:underline"
              >
                Log in
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
