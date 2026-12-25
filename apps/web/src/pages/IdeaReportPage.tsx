import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Card, CardContent } from '@/components/ui/card';
import {
  createReportShareLink,
  fetchIdeaReport,
  revokeReportShareLink,
} from '@/features/reports/api';
import { HumanReportView } from '@/features/reports/HumanReportView';
import { ApiClientError } from '@/lib/api';

export function IdeaReportPage() {
  const { id = '' } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const versionParam = searchParams.get('version');
  const selectedVersion = versionParam ? Number(versionParam) : undefined;

  const [shareBusy, setShareBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['ideas', 'report', id, selectedVersion ?? 'current'],
    queryFn: () => fetchIdeaReport(id, selectedVersion),
    enabled: Boolean(id),
  });

  const handleCreateShareLink = async () => {
    setActionError(null);
    setShareBusy(true);
    try {
      await createReportShareLink(id);
      await queryClient.invalidateQueries({ queryKey: ['ideas', 'report', id] });
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to create share link.');
    } finally {
      setShareBusy(false);
    }
  };

  const handleRevokeShareLink = async (shareLinkId: string) => {
    setActionError(null);
    setShareBusy(true);
    try {
      await revokeReportShareLink(shareLinkId);
      await queryClient.invalidateQueries({ queryKey: ['ideas', 'report', id] });
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to revoke share link.');
    } finally {
      setShareBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <div className="print:hidden">
        <SiteHeader />
      </div>
      <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
        {actionError && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {actionError}
          </div>
        )}

        {isLoading ? (
          <Card>
            <CardContent className="py-12 text-sm text-muted">Building report...</CardContent>
          </Card>
        ) : error || !data ? (
          <Card>
            <CardContent className="py-10 text-sm text-red-700">
              {error instanceof ApiClientError
                ? error.message
                : 'Unable to load this report right now.'}
            </CardContent>
          </Card>
        ) : (
          <HumanReportView
            report={data.report}
            onSelectVersion={(ver) => setSearchParams({ version: String(ver) })}
            onCreateShareLink={handleCreateShareLink}
            onRevokeShareLink={handleRevokeShareLink}
            shareBusy={shareBusy}
          />
        )}
      </main>
      <div className="print:hidden">
        <MobileNav />
      </div>
    </div>
  );
}
