import { Router } from 'express';
import {
  markNotificationsReadSchema,
  type MarkNotificationsReadInput,
  type NotificationsResponse,
} from '@testnest/shared';
import { getDemoVisibilityWhere } from '../../lib/demo.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { demoWriteRateLimiter } from '../../middleware/demo.js';
import { writeRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';

export const notificationsRouter = Router();

notificationsRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const userId = req.authUser!.id;
    const visibility = getDemoVisibilityWhere(req.authUser);
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId, ...visibility },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      prisma.notification.count({
        where: { userId, readAt: null, ...visibility },
      }),
    ]);

    const payload: NotificationsResponse = {
      unreadCount,
      notifications: notifications.map((n) => ({
        id: n.id,
        type: n.type,
        data: (n.data as Record<string, unknown>) ?? {},
        readAt: n.readAt ? n.readAt.toISOString() : null,
        createdAt: n.createdAt.toISOString(),
      })),
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
});

notificationsRouter.post(
  '/read',
  writeRateLimiter,
  requireAuth,
  demoWriteRateLimiter,
  validateBody(markNotificationsReadSchema),
  async (req, res, next) => {
    try {
      const userId = req.authUser!.id;
      const visibility = getDemoVisibilityWhere(req.authUser);
      const { notificationIds } = req.body as MarkNotificationsReadInput;
      const now = new Date();

      await prisma.notification.updateMany({
        where: {
          userId,
          readAt: null,
          ...visibility,
          ...(notificationIds && notificationIds.length > 0 ? { id: { in: notificationIds } } : {}),
        },
        data: { readAt: now },
      });

      const unreadCount = await prisma.notification.count({
        where: { userId, readAt: null, ...visibility },
      });

      res.status(200).json({ unreadCount });
    } catch (err) {
      next(err);
    }
  },
);
