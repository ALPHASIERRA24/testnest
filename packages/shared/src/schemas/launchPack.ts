import { z } from 'zod';
import type { ContentReportStatus, ContentTargetType, NotificationType } from '../enums.js';

export const markNotificationsReadSchema = z.object({
  notificationIds: z.array(z.string().min(1)).max(100).optional(),
});
export type MarkNotificationsReadInput = z.infer<typeof markNotificationsReadSchema>;

export interface NotificationItem {
  id: string;
  type: NotificationType;
  data: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsResponse {
  unreadCount: number;
  notifications: NotificationItem[];
}

export const adminResolveReportSchema = z.object({
  action: z.enum(['DISMISS', 'HIDE_TARGET', 'BAN_USER']),
});
export type AdminResolveReportInput = z.infer<typeof adminResolveReportSchema>;

export interface AdminReportItem {
  id: string;
  targetType: ContentTargetType;
  targetId: string;
  reason: string;
  status: ContentReportStatus;
  createdAt: string;
  reporter: {
    id: string;
    username: string | null;
    name: string | null;
  };
  targetPreview: string;
  targetUnavailable: boolean;
}

export interface AdminStatsResponse {
  usersCount: number;
  ideasCount: number;
  reviewsCount: number;
  openReportsCount: number;
}
