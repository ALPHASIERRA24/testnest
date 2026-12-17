import { zodResolver } from '@hookform/resolvers/zod';
import { signupSchema, type SignupInput } from '@testnest/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OAuthButtons } from '@/features/auth/OAuthButtons';
import { useAuth } from '@/features/auth/useAuth';
import { ApiClientError } from '@/lib/api';

export function SignupPage() {
  const navigate = useNavigate();
  const { signup, isSigningUp } = useAuth();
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
      await signup(values);
      navigate('/');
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
          <CardHeader className="space-y-1">
            <h1 className="font-serif text-3xl tracking-tight">Join TestNest</h1>
            <CardTitle className="text-sm font-normal text-muted">
              Get honest feedback on your startup — or test ideas built for you.
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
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
                {errors.name && <p className="text-xs text-red-700">{errors.name.message}</p>}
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
                {errors.email && <p className="text-xs text-red-700">{errors.email.message}</p>}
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
                  <p className="text-xs text-red-700">{errors.password.message}</p>
                )}
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-start gap-2.5 text-sm text-ink">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 rounded border-border accent-accent"
                    {...register('isAdult')}
                  />
                  <span>I confirm I am 18 or older.</span>
                </label>
                {errors.isAdult && <p className="text-xs text-red-700">{errors.isAdult.message}</p>}

                <label className="flex items-start gap-2.5 text-sm text-muted">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 rounded border-border accent-accent"
                    {...register('consentAccepted')}
                  />
                  <span>
                    I agree to TestNest&apos;s Terms and Privacy Notice (your profile data is used
                    only for matching ideas and anonymised reports).
                  </span>
                </label>
                {errors.consentAccepted && (
                  <p className="text-xs text-red-700">{errors.consentAccepted.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isSigningUp}>
                {isSigningUp ? 'Creating account...' : 'Create account'}
              </Button>
            </form>

            <p className="text-center text-sm text-muted">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-accent hover:underline">
                Log in
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
