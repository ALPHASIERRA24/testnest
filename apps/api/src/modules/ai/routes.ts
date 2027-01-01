import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
import { blockDemoUsers } from '../../middleware/demo.js';
import { AppError } from '../../middleware/errorHandler.js';
import { writeRateLimiter } from '../../middleware/rateLimit.js';
import * as aiReportService from './service.js';

const versionQuerySchema = z.object({
  version: z.coerce.number().int().positive().optional(),
});

export const ideaAiRouter = Router({ mergeParams: true });

ideaAiRouter.post(
  '/ai-summary',
  writeRateLimiter,
  requireAuth,
  blockDemoUsers,
  async (req, res, next) => {
    try {
      const parsed = versionQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        next(new AppError(400, 'VALIDATION_ERROR', 'Invalid version number'));
        return;
      }
      const result = await aiReportService.generateIdeaAiSummary(
        String((req.params as { id?: string }).id ?? ''),
        req.authUser!,
        parsed.data.version,
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

ideaAiRouter.get('/ai-report', requireAuth, async (req, res, next) => {
  try {
    const result = await aiReportService.getIdeaAiResearchState(
      String((req.params as { id?: string }).id ?? ''),
      req.authUser!,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

ideaAiRouter.post(
  '/ai-report',
  writeRateLimiter,
  requireAuth,
  blockDemoUsers,
  async (req, res, next) => {
    try {
      const result = await aiReportService.requestIdeaAiResearchReport(
        String((req.params as { id?: string }).id ?? ''),
        req.authUser!,
      );
      res.status(202).json(result);
    } catch (err) {
      next(err);
    }
  },
);
