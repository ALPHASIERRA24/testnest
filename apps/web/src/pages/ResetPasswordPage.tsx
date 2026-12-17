import { zodResolver } from '@hookform/resolvers/zod';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordInput,
  type ResetPasswordInput,
} from '@testnest/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { confirmPasswordReset, requestPasswordReset } from '@/features/auth/api';
import { ApiClientError } from '@/lib/api';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const forgotForm = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const resetForm = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: token ?? '', password: '' },
  });

  const onForgotSubmit = async (values: ForgotPasswordInput) => {
    setServerError(null);
    try {
      await requestPasswordReset(values);
      setDoneMessage(
        'If an account exists for that email, we sent a password reset link. Check your inbox.',
      );
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : 'Something went wrong.');
    }
  };

  const onResetSubmit = async (values: ResetPasswordInput) => {
    setServerError(null);
    try {
      await confirmPasswordReset(values);
      setDoneMessage('Your password has been updated. You can now log in with your new password.');
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : 'Reset failed.');
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SiteHeader />
      <main className="mx-auto flex max-w-md flex-col px-4 py-12 sm:py-16">
        <Card>
          <CardHeader className="space-y-1">
            <h1 className="font-serif text-3xl tracking-tight">
              {token ? 'Choose a new password' : 'Reset your password'}
            </h1>
            <CardTitle className="text-sm font-normal text-muted">
              {token
                ? 'Enter a new password of at least 8 characters.'
                : 'Enter your email and we will send you a reset link.'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
              >
                {serverError}
              </div>
            )}

            {doneMessage ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
                  {doneMessage}
                </div>
                <Link
                  to="/login"
                  className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90"
                >
                  Back to log in
                </Link>
              </div>
            ) : token ? (
              <form
                onSubmit={resetForm.handleSubmit(onResetSubmit)}
                className="space-y-4"
                noValidate
              >
                <input type="hidden" {...resetForm.register('token')} />
                <div className="space-y-1.5">
                  <Label htmlFor="new-password">New password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    {...resetForm.register('password')}
                  />
                  {resetForm.formState.errors.password && (
                    <p className="text-xs text-red-700">
                      {resetForm.formState.errors.password.message}
                    </p>
                  )}
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={resetForm.formState.isSubmitting}
                >
                  {resetForm.formState.isSubmitting ? 'Updating...' : 'Update password'}
                </Button>
              </form>
            ) : (
              <form
                onSubmit={forgotForm.handleSubmit(onForgotSubmit)}
                className="space-y-4"
                noValidate
              >
                <div className="space-y-1.5">
                  <Label htmlFor="forgot-email">Email</Label>
                  <Input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    {...forgotForm.register('email')}
                  />
                  {forgotForm.formState.errors.email && (
                    <p className="text-xs text-red-700">
                      {forgotForm.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={forgotForm.formState.isSubmitting}
                >
                  {forgotForm.formState.isSubmitting ? 'Sending...' : 'Send reset link'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
