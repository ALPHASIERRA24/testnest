import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Card, CardContent } from '@/components/ui/card';
import { fetchPublicSharedReport } from '@/features/reports/api';
import { HumanReportView } from '@/features/reports/HumanReportView';

export function SharedReportPage() {
  const { token = '' } = useParams<{ token: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const versionParam = searchParams.get('version');
  const selectedVersion = versionParam ? Number(versionParam) : undefined;

  const { data, isLoading, isError } = useQuery({
    queryKey: ['shared-report', token, selectedVersion ?? 'current'],
    queryFn: () => fetchPublicSharedReport(token, selectedVersion),
    enabled: Boolean(token),
    retry: false,
  });

  return (
    <div className="min-h-screen bg-canvas pb-16 text-ink">
      <div className="print:hidden">
        <SiteHeader />
      </div>
      <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
        {isLoading ? (
          <Card>
            <CardContent className="py-12 text-sm text-muted">Loading shared report...</CardContent>
          </Card>
        ) : isError || !data ? (
          <Card>
            <CardContent className="space-y-3 py-12 text-center">
              <p className="font-serif text-2xl text-ink">Shared report unavailable</p>
              <p className="text-sm text-muted">
                This share link is invalid or was revoked by the founder.
              </p>
              <Link to="/" className="inline-block text-sm font-medium text-accent hover:underline">
                Go to TestNest home →
              </Link>
            </CardContent>
          </Card>
        ) : (
          <HumanReportView
            report={data.report}
            isPublicShare
            onSelectVersion={(ver) => setSearchParams({ version: String(ver) })}
          />
        )}
      </main>
    </div>
  );
}
