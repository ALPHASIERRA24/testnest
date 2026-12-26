import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CheckCircle2, EyeOff, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/features/auth/useAuth';
import { fetchAdminReports, fetchAdminStats, resolveAdminReport } from '@/features/launch/api';
import { ApiClientError } from '@/lib/api';

export function AdminPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isAdmin = Boolean(user?.isAdmin);

  const statsQuery = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: fetchAdminStats,
    enabled: isAdmin,
  });

  const reportsQuery = useQuery({
    queryKey: ['admin', 'reports'],
    queryFn: fetchAdminReports,
    enabled: isAdmin,
  });

  const handleResolve = async (id: string, action: 'DISMISS' | 'HIDE_TARGET' | 'BAN_USER') => {
    setErrorMsg(null);
    setBusyId(id);
    try {
      await resolveAdminReport(id, action);
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to resolve report.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />
      <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
        <div className="mb-8 space-y-1">
          <h1 className="font-serif text-4xl tracking-tight">Admin Moderation</h1>
          <p className="text-sm text-muted">
            Review flagged ideas, reviews, comments, and accounts across TestNest.
          </p>
        </div>

        {!isAdmin ? (
          <Card>
            <CardContent className="flex items-center gap-3 py-10 text-sm text-muted">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              This console is restricted to TestNest administrators.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {errorMsg}
              </div>
            )}

            {statsQuery.data && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Active Users', value: statsQuery.data.usersCount },
                  { label: 'Ideas Posted', value: statsQuery.data.ideasCount },
                  { label: 'Reviews Written', value: statsQuery.data.reviewsCount },
                  { label: 'Open Reports', value: statsQuery.data.openReportsCount },
                ].map((stat) => (
                  <Card key={stat.label}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted">
                        {stat.label}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="font-serif text-3xl">{stat.value}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            <section className="space-y-4">
              <h2 className="font-serif text-2xl tracking-tight">Flagged Content Queue</h2>

              {reportsQuery.isLoading ? (
                <Card>
                  <CardContent className="py-10 text-sm text-muted">Loading reports...</CardContent>
                </Card>
              ) : !reportsQuery.data || reportsQuery.data.reports.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-sm text-muted">
                    No content reports submitted yet.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {reportsQuery.data.reports.map((rep) => (
                    <Card key={rep.id}>
                      <CardContent className="flex flex-col justify-between gap-4 pt-5 lg:flex-row lg:items-center">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={rep.status === 'OPEN' ? 'warning' : 'success'}>
                              {rep.status}
                            </Badge>
                            <Badge variant="outline">{rep.targetType}</Badge>
                            {rep.targetUnavailable && (
                              <Badge variant="outline">Hidden / Banned</Badge>
                            )}
                          </div>
                          <p className="text-sm font-medium text-ink">
                            Target: {rep.targetPreview}
                          </p>
                          <p className="text-xs text-muted">
                            Reason: &ldquo;{rep.reason}&rdquo; · Reported by{' '}
                            {rep.reporter.username
                              ? `@${rep.reporter.username}`
                              : (rep.reporter.name ?? rep.reporter.id)}{' '}
                            on {new Date(rep.createdAt).toLocaleDateString()}
                          </p>
                        </div>

                        {rep.status === 'OPEN' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === rep.id}
                              onClick={() => void handleResolve(rep.id, 'HIDE_TARGET')}
                            >
                              <EyeOff className="h-3.5 w-3.5" /> Hide content
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === rep.id}
                              onClick={() => void handleResolve(rep.id, 'BAN_USER')}
                            >
                              <Ban className="h-3.5 w-3.5 text-red-700" /> Ban author
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={busyId === rep.id}
                              onClick={() => void handleResolve(rep.id, 'DISMISS')}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Dismiss
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
      <MobileNav />
    </div>
  );
}
