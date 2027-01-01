import type {
  AdminReportItem,
  AdminResolveReportInput,
  AdminStatsResponse,
  NotificationsResponse,
} from '@testnest/shared';
import { apiFetch } from '@/lib/api';

export function fetchNotifications(): Promise<NotificationsResponse> {
  return apiFetch<NotificationsResponse>('/api/v1/notifications');
}

export function markNotificationsRead(
  notificationIds?: string[],
): Promise<{ unreadCount: number }> {
  return apiFetch<{ unreadCount: number }>('/api/v1/notifications/read', {
    method: 'POST',
    body: JSON.stringify(notificationIds ? { notificationIds } : {}),
  });
}

export function exportMyData(): Promise<{ exportedAt: string; account: Record<string, unknown> }> {
  return apiFetch('/api/v1/me/export');
}

export function deleteMyAccount(): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>('/api/v1/me', {
    method: 'DELETE',
  });
}

export function fetchAdminStats(): Promise<AdminStatsResponse> {
  return apiFetch<AdminStatsResponse>('/api/v1/admin/stats');
}

export function fetchAdminReports(): Promise<{ reports: AdminReportItem[] }> {
  return apiFetch<{ reports: AdminReportItem[] }>('/api/v1/admin/reports');
}

export function resolveAdminReport(
  reportId: string,
  action: AdminResolveReportInput['action'],
): Promise<{ resolved: boolean; action: AdminResolveReportInput['action'] }> {
  return apiFetch(`/api/v1/admin/reports/${encodeURIComponent(reportId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ action }),
  });
}

export function triggerAdminDemoReset(): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>('/api/v1/admin/demo-reset', {
    method: 'POST',
  });
}
