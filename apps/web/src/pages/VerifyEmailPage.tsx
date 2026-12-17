import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { verifyEmailToken } from '@/features/auth/api';
import { AUTH_QUERY_KEY } from '@/features/auth/useAuth';
import { ApiClientError } from '@/lib/api';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    token ? 'loading' : 'error',
  );
  const [message, setMessage] = useState<string>(
    token ? 'Verifying your email...' : 'Missing verification token.',
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    verifyEmailToken(token)
      .then((user) => {
        if (!active) return;
        queryClient.setQueryData(AUTH_QUERY_KEY, user);
        setStatus('success');
        setMessage('Your email is verified! You are ready to use TestNest.');
      })
      .catch((err: unknown) => {
        if (!active) return;
        setStatus('error');
        setMessage(
          err instanceof ApiClientError
            ? err.message
            : 'Verification link is invalid or has expired.',
        );
      });

    return () => {
      active = false;
    };
  }, [token, queryClient]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SiteHeader />
      <main className="mx-auto flex max-w-md flex-col px-4 py-16">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-serif text-2xl font-normal">
              {status === 'success' && <CheckCircle2 className="h-6 w-6 text-emerald-600" />}
              {status === 'error' && <XCircle className="h-6 w-6 text-red-600" />}
              Email Verification
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted">{message}</p>
            <Link
              to="/"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90"
            >
              Go to TestNest
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
