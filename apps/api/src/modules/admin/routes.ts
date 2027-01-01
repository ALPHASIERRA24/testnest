import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  adminResolveReportSchema,
  type AdminReportItem,
  type AdminResolveReportInput,
  type AdminStatsResponse,
} from '@testnest/shared';
import { resetDemoData } from '../../lib/demoSeed.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { blockDemoUsers } from '../../middleware/demo.js';
import { AppError } from '../../middleware/errorHandler.js';
import { writeRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';

function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.authUser?.isAdmin) {
    next(new AppError(403, 'FORBIDDEN', 'Admin privileges required'));
    return;
  }
  next();
}

export const adminRouter = Router();
adminRouter.use(requireAuth, blockDemoUsers, requireAdmin);

adminRouter.get('/stats', async (_req, res, next) => {
  try {
    const [usersCount, ideasCount, reviewsCount, openReportsCount] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null, isDemo: false } }),
      prisma.idea.count({ where: { isDemoContent: false } }),
      prisma.review.count({ where: { isDemoContent: false } }),
      prisma.contentReport.count({ where: { status: 'OPEN' } }),
    ]);

    const payload: AdminStatsResponse = {
      usersCount,
      ideasCount,
      reviewsCount,
      openReportsCount,
    };
    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/reports', async (_req, res, next) => {
  try {
    const rawReports = await prisma.contentReport.findMany({
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 50,
      include: {
        reporter: {
          select: { id: true, username: true, name: true },
        },
      },
    });

    const ideaIds = rawReports.filter((r) => r.targetType === 'IDEA').map((r) => r.targetId);
    const reviewIds = rawReports.filter((r) => r.targetType === 'REVIEW').map((r) => r.targetId);
    const commentIds = rawReports.filter((r) => r.targetType === 'COMMENT').map((r) => r.targetId);
    const userIds = rawReports.filter((r) => r.targetType === 'USER').map((r) => r.targetId);

    const [ideas, reviews, comments, users] = await Promise.all([
      ideaIds.length > 0
        ? prisma.idea.findMany({
            where: { id: { in: ideaIds } },
            select: { id: true, title: true, status: true },
          })
        : [],
      reviewIds.length > 0
        ? prisma.review.findMany({
            where: { id: { in: reviewIds } },
            select: { id: true, mainBenefit: true, status: true },
          })
        : [],
      commentIds.length > 0
        ? prisma.comment.findMany({
            where: { id: { in: commentIds } },
            select: { id: true, body: true, status: true },
          })
        : [],
      userIds.length > 0
        ? prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, username: true, name: true, isBanned: true },
          })
        : [],
    ]);

    const ideaMap = new Map(ideas.map((i) => [i.id, i]));
    const reviewMap = new Map(reviews.map((r) => [r.id, r]));
    const commentMap = new Map(comments.map((c) => [c.id, c]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    const reports: AdminReportItem[] = rawReports.map((rep) => {
      let targetPreview = `[Deleted ${rep.targetType}]`;
      let targetUnavailable = true;

      if (rep.targetType === 'IDEA') {
        const idea = ideaMap.get(rep.targetId);
        if (idea) {
          targetPreview = idea.title;
          targetUnavailable = idea.status === 'HIDDEN';
        }
      } else if (rep.targetType === 'REVIEW') {
        const rev = reviewMap.get(rep.targetId);
        if (rev) {
          targetPreview = rev.mainBenefit;
          targetUnavailable = rev.status === 'HIDDEN';
        }
      } else if (rep.targetType === 'COMMENT') {
        const c = commentMap.get(rep.targetId);
        if (c) {
          targetPreview = c.body.slice(0, 140);
          targetUnavailable = c.status !== 'VISIBLE';
        }
      } else if (rep.targetType === 'USER') {
        const u = userMap.get(rep.targetId);
        if (u) {
          targetPreview = u.username ? `@${u.username}` : (u.name ?? u.id);
          targetUnavailable = u.isBanned;
        }
      }

      return {
        id: rep.id,
        targetType: rep.targetType,
        targetId: rep.targetId,
        reason: rep.reason,
        status: rep.status,
        createdAt: rep.createdAt.toISOString(),
        reporter: rep.reporter,
        targetPreview,
        targetUnavailable,
      };
    });

    res.status(200).json({ reports });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/reports/:id',
  writeRateLimiter,
  validateBody(adminResolveReportSchema),
  async (req, res, next) => {
    try {
      const reportId = String(req.params.id ?? '');
      const { action } = req.body as AdminResolveReportInput;

      const report = await prisma.contentReport.findUnique({ where: { id: reportId } });
      if (!report) {
        throw new AppError(404, 'REPORT_NOT_FOUND', 'Content report not found');
      }

      await prisma.$transaction(async (tx) => {
        if (action === 'HIDE_TARGET') {
          if (report.targetType === 'IDEA') {
            await tx.idea.updateMany({
              where: { id: report.targetId },
              data: { status: 'HIDDEN' },
            });
          } else if (report.targetType === 'REVIEW') {
            await tx.review.updateMany({
              where: { id: report.targetId },
              data: { status: 'HIDDEN' },
            });
          } else if (report.targetType === 'COMMENT') {
            await tx.comment.updateMany({
              where: { id: report.targetId },
              data: { status: 'HIDDEN' },
            });
          } else if (report.targetType === 'USER') {
            await tx.user.updateMany({
              where: { id: report.targetId },
              data: { isBanned: true },
            });
          }
        } else if (action === 'BAN_USER') {
          let targetUserId: string | null = null;
          if (report.targetType === 'USER') {
            targetUserId = report.targetId;
          } else if (report.targetType === 'IDEA') {
            targetUserId =
              (
                await tx.idea.findUnique({
                  where: { id: report.targetId },
                  select: { founderId: true },
                })
              )?.founderId ?? null;
          } else if (report.targetType === 'REVIEW') {
            targetUserId =
              (
                await tx.review.findUnique({
                  where: { id: report.targetId },
                  select: { testerId: true },
                })
              )?.testerId ?? null;
          } else if (report.targetType === 'COMMENT') {
            targetUserId =
              (
                await tx.comment.findUnique({
                  where: { id: report.targetId },
                  select: { authorId: true },
                })
              )?.authorId ?? null;
          }

          if (targetUserId && targetUserId !== req.authUser!.id) {
            await tx.user.updateMany({
              where: { id: targetUserId },
              data: { isBanned: true },
            });
          }
        }

        await tx.contentReport.update({
          where: { id: report.id },
          data: { status: 'RESOLVED' },
        });
      });

      res.status(200).json({ resolved: true, action });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.post('/demo-reset', writeRateLimiter, async (_req, res, next) => {
  try {
    const result = await resetDemoData(prisma);
    res.status(200).json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});
