import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@testnest/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getSafeRedirectFromState } from '@/app/redirect';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DemoButtons } from '@/features/auth/DemoButtons';
import { OAuthButtons } from '@/features/auth/OAuthButtons';
import { useAuth } from '@/features/auth/useAuth';
import { ApiClientError } from '@/lib/api';

const OAUTH_ERRORS: Record<string, string> = {
  provider_not_configured: 'That sign-in provider is not configured yet.',
  oauth_state_mismatch: 'Sign-in session expired. Please try again.',
  OAUTH_EMAIL_UNVERIFIED: 'Please verify your email with that provider before signing in.',
  ACCOUNT_UNAVAILABLE: 'This account is suspended or unavailable.',
};

export function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isLoggingIn } = useAuth();
  const redirectTo = getSafeRedirectFromState(location.state);
  const [serverError, setServerError] = useState<string | null>(() => {
    const err = searchParams.get('error');
    return err ? (OAUTH_ERRORS[err] ?? 'Sign-in could not be completed. Please try again.') : null;
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    try {
      const user = await login(values);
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
        setServerError('Unable to log in right now. Please try again.');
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
            <h1 className="text-3xl font-extrabold tracking-tight text-leaf">Welcome back</h1>
            <CardTitle className="text-sm font-normal text-muted">
              Sign in to test ideas or view your startup reports.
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

            <DemoButtons variant="card" />

            <OAuthButtons mode="login" />

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-border" />
              <span className="mx-3 shrink text-xs uppercase tracking-wider text-muted">
                or with email
              </span>
              <div className="flex-grow border-t border-border" />
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  {...register('email')}
                />
                {errors.email && <p className="text-xs text-danger">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="login-password">Password</Label>
                  <Link to="/reset-password" className="text-xs text-accent hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register('password')}
                />
                {errors.password && (
                  <p className="text-xs text-danger">{errors.password.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isLoggingIn}>
                {isLoggingIn ? 'Signing in...' : 'Log in'}
              </Button>
            </form>

            <p className="text-center text-sm text-muted">
              New to TestNest?{' '}
              <Link
                to="/signup"
                state={location.state}
                className="font-medium text-accent hover:underline"
              >
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
