import { Router } from 'express';
import { createReviewSchema, rateReviewHelpfulSchema, reactionInputSchema } from '@testnest/shared';
import { requireAuth, requireVerifiedEmail } from '../../middleware/auth.js';
import { demoWriteRateLimiter } from '../../middleware/demo.js';
import { writeRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import {
  createReviewController,
  getIdeaFeedbackController,
  rateReviewHelpfulController,
  recordPrototypeClickController,
  upsertReactionController,
} from './controller.js';

export const ideaFeedbackRouter = Router({ mergeParams: true });
export const reviewsRouter = Router();

ideaFeedbackRouter.get('/feedback', requireAuth, getIdeaFeedbackController);

ideaFeedbackRouter.post(
  '/reactions',
  writeRateLimiter,
  requireAuth,
  demoWriteRateLimiter,
  requireVerifiedEmail,
  validateBody(reactionInputSchema),
  upsertReactionController,
);

ideaFeedbackRouter.post(
  '/prototype-click',
  writeRateLimiter,
  requireAuth,
  demoWriteRateLimiter,
  recordPrototypeClickController,
);

ideaFeedbackRouter.post(
  '/reviews',
  writeRateLimiter,
  requireAuth,
  demoWriteRateLimiter,
  requireVerifiedEmail,
  validateBody(createReviewSchema),
  createReviewController,
);

reviewsRouter.patch(
  '/:id/helpful',
  writeRateLimiter,
  requireAuth,
  demoWriteRateLimiter,
  validateBody(rateReviewHelpfulSchema),
  rateReviewHelpfulController,
);
