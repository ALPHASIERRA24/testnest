import { Router } from 'express';
import { createContentReportSchema, type CreateContentReportInput } from '@testnest/shared';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { blockDemoUsers } from '../../middleware/demo.js';
import { AppError } from '../../middleware/errorHandler.js';
import { writeRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';

async function assertTargetExists(
  targetType: CreateContentReportInput['targetType'],
  targetId: string,
) {
  let exists = false;
  if (targetType === 'IDEA') {
    exists = Boolean(
      await prisma.idea.findUnique({ where: { id: targetId }, select: { id: true } }),
    );
  } else if (targetType === 'REVIEW') {
    exists = Boolean(
      await prisma.review.findUnique({ where: { id: targetId }, select: { id: true } }),
    );
  } else if (targetType === 'COMMENT') {
    exists = Boolean(
      await prisma.comment.findUnique({ where: { id: targetId }, select: { id: true } }),
    );
  } else if (targetType === 'USER') {
    exists = Boolean(
      await prisma.user.findUnique({ where: { id: targetId }, select: { id: true } }),
    );
  }

  if (!exists) {
    throw new AppError(404, 'TARGET_NOT_FOUND', 'Reported item was not found');
  }
}

export const contentReportsRouter = Router();

contentReportsRouter.post(
  '/',
  writeRateLimiter,
  requireAuth,
  blockDemoUsers,
  validateBody(createContentReportSchema),
  async (req, res, next) => {
    try {
      const { targetType, targetId, reason } = req.body as CreateContentReportInput;
      await assertTargetExists(targetType, targetId);

      const existing = await prisma.contentReport.findFirst({
        where: {
          reporterId: req.authUser!.id,
          targetType,
          targetId,
          status: 'OPEN',
        },
        select: { id: true, status: true, createdAt: true },
      });

      if (existing) {
        res.status(200).json({ report: existing, duplicate: true });
        return;
      }

      const report = await prisma.contentReport.create({
        data: {
          reporterId: req.authUser!.id,
          targetType,
          targetId,
          reason,
        },
        select: { id: true, targetType: true, targetId: true, status: true, createdAt: true },
      });

      res.status(201).json({ report });
    } catch (err) {
      next(err);
    }
  },
);
