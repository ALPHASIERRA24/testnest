import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
import { blockDemoUsers } from '../../middleware/demo.js';
import { AppError } from '../../middleware/errorHandler.js';
import { writeRateLimiter } from '../../middleware/rateLimit.js';
import * as reportService from './humanReportService.js';

const versionQuerySchema = z.object({
  version: z.coerce.number().int().positive().optional(),
});

export const dashboardRouter = Router();
export const ideaReportsRouter = Router({ mergeParams: true });
export const shareLinksRouter = Router();
export const publicShareRouter = Router();

dashboardRouter.get('/dashboard', requireAuth, async (req, res, next) => {
  try {
    const dashboard = await reportService.getFounderDashboard(req.authUser!);
    res.status(200).json(dashboard);
  } catch (err) {
    next(err);
  }
});

ideaReportsRouter.get('/report', requireAuth, async (req, res, next) => {
  try {
    const parsed = versionQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(new AppError(400, 'VALIDATION_ERROR', 'Invalid version number'));
      return;
    }
    const report = await reportService.getFounderIdeaReport(
      String((req.params as { id?: string }).id ?? ''),
      req.authUser!,
      parsed.data.version,
    );
    res.status(200).json({ report });
  } catch (err) {
    next(err);
  }
});

ideaReportsRouter.post(
  '/share-link',
  writeRateLimiter,
  requireAuth,
  blockDemoUsers,
  async (req, res, next) => {
    try {
      const shareLink = await reportService.createShareLink(
        String((req.params as { id?: string }).id ?? ''),
        req.authUser!,
      );
      res.status(201).json({ shareLink });
    } catch (err) {
      next(err);
    }
  },
);

shareLinksRouter.delete(
  '/:id',
  writeRateLimiter,
  requireAuth,
  blockDemoUsers,
  async (req, res, next) => {
    try {
      const result = await reportService.revokeShareLink(
        String(req.params.id ?? ''),
        req.authUser!,
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

publicShareRouter.get('/:token', async (req, res, next) => {
  try {
    const parsed = versionQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(new AppError(400, 'VALIDATION_ERROR', 'Invalid version number'));
      return;
    }
    const report = await reportService.getPublicSharedReport(
      String(req.params.token ?? ''),
      parsed.data.version,
    );
    res.status(200).json({ report });
  } catch (err) {
    next(err);
  }
});
