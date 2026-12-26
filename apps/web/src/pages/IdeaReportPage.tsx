import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Card, CardContent } from '@/components/ui/card';
import { AiResearchPanel } from '@/features/reports/AiResearchPanel';
import {
  createReportShareLink,
  fetchAiResearch,
  fetchIdeaReport,
  generateAiSummary,
  requestAiResearch,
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
  const activeTab = searchParams.get('tab') === 'ai' ? 'ai' : 'human';

  const [shareBusy, setShareBusy] = useState(false);
  const [summaryBusy, setSummaryBusy] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [researchBusy, setResearchBusy] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['ideas', 'report', id, selectedVersion ?? 'current'],
    queryFn: () => fetchIdeaReport(id, selectedVersion),
    enabled: Boolean(id),
  });

  const aiQuery = useQuery({
    queryKey: ['ideas', 'ai-report', id],
    queryFn: () => fetchAiResearch(id),
    enabled: Boolean(id && activeTab === 'ai'),
    refetchInterval: (query) => {
      const status = query.state.data?.latestReport?.status;
      return status === 'PENDING' || status === 'RUNNING' ? 2000 : false;
    },
  });

  const setTab = (tab: 'human' | 'ai') => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'ai') {
      next.set('tab', 'ai');
    } else {
      next.delete('tab');
    }
    setSearchParams(next);
  };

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

  const handleGenerateAiSummary = async () => {
    setSummaryError(null);
    setSummaryBusy(true);
    try {
      await generateAiSummary(id, selectedVersion);
      await queryClient.invalidateQueries({ queryKey: ['ideas', 'report', id] });
    } catch (err) {
      setSummaryError(
        err instanceof ApiClientError ? err.message : 'Unable to generate AI summary.',
      );
    } finally {
      setSummaryBusy(false);
    }
  };

  const handleRunResearch = async () => {
    setResearchError(null);
    setResearchBusy(true);
    try {
      await requestAiResearch(id);
      await queryClient.invalidateQueries({ queryKey: ['ideas', 'ai-report', id] });
    } catch (err) {
      setResearchError(
        err instanceof ApiClientError ? err.message : 'Unable to start AI research report.',
      );
    } finally {
      setResearchBusy(false);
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

        {/* Editorial Segmented Tab Bar: Human report | AI research */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div
            role="tablist"
            aria-label="Report views"
            className="inline-flex rounded-lg border border-border bg-surface p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'human'}
              onClick={() => setTab('human')}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'human'
                  ? 'bg-ink text-surface shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Human report
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ai'}
              onClick={() => setTab('ai')}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'ai' ? 'bg-ink text-surface shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              AI research
            </button>
          </div>
        </div>

        {activeTab === 'ai' ? (
          <AiResearchPanel
            state={aiQuery.data}
            isLoading={aiQuery.isLoading}
            isError={aiQuery.isError}
            errorMessage={
              aiQuery.error instanceof ApiClientError ? aiQuery.error.message : undefined
            }
            requestBusy={researchBusy}
            requestError={researchError}
            onRunResearch={handleRunResearch}
          />
        ) : isLoading ? (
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
            onSelectVersion={(ver) => {
              const next = new URLSearchParams(searchParams);
              next.set('version', String(ver));
              setSearchParams(next);
            }}
            onCreateShareLink={handleCreateShareLink}
            onRevokeShareLink={handleRevokeShareLink}
            onGenerateAiSummary={handleGenerateAiSummary}
            shareBusy={shareBusy}
            summaryBusy={summaryBusy}
            summaryError={summaryError}
          />
        )}
      </main>
      <div className="print:hidden">
        <MobileNav />
      </div>
    </div>
  );
}
