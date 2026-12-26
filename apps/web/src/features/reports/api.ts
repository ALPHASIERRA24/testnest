import type {
  AiFeedbackSummaryRecord,
  AiResearchReportRecord,
  AiResearchStateResponse,
  FounderDashboardResponse,
  HumanReportData,
} from '@testnest/shared';
import { apiFetch } from '@/lib/api';

export function fetchFounderDashboard(): Promise<FounderDashboardResponse> {
  return apiFetch<FounderDashboardResponse>('/api/v1/me/dashboard');
}

export function fetchIdeaReport(
  id: string,
  version?: number,
): Promise<{ report: HumanReportData }> {
  const qs = version ? `?version=${version}` : '';
  return apiFetch<{ report: HumanReportData }>(`/api/v1/ideas/${id}/report${qs}`);
}

export function generateAiSummary(
  id: string,
  version?: number,
): Promise<{ aiSummary: AiFeedbackSummaryRecord }> {
  const qs = version ? `?version=${version}` : '';
  return apiFetch<{ aiSummary: AiFeedbackSummaryRecord }>(`/api/v1/ideas/${id}/ai-summary${qs}`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function fetchAiResearch(id: string): Promise<AiResearchStateResponse> {
  return apiFetch<AiResearchStateResponse>(`/api/v1/ideas/${id}/ai-report`);
}

export function requestAiResearch(
  id: string,
): Promise<{ report: AiResearchReportRecord; reportsUsedToday: number }> {
  return apiFetch<{ report: AiResearchReportRecord; reportsUsedToday: number }>(
    `/api/v1/ideas/${id}/ai-report`,
    {
      method: 'POST',
      body: JSON.stringify({}),
    },
  );
}

export function createReportShareLink(
  id: string,
): Promise<{ shareLink: { id: string; token: string; createdAt: string } }> {
  return apiFetch(`/api/v1/ideas/${id}/share-link`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function revokeReportShareLink(shareLinkId: string): Promise<{ revoked: boolean }> {
  return apiFetch(`/api/v1/share-links/${shareLinkId}`, {
    method: 'DELETE',
  });
}

export function fetchPublicSharedReport(
  token: string,
  version?: number,
): Promise<{ report: HumanReportData }> {
  const qs = version ? `?version=${version}` : '';
  return apiFetch<{ report: HumanReportData }>(`/api/v1/r/${token}${qs}`);
}
