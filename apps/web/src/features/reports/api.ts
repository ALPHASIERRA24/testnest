import type { FounderDashboardResponse, HumanReportData } from '@testnest/shared';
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
