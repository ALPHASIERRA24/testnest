import { Router } from 'express';
import { createReviewSchema, rateReviewHelpfulSchema, reactionInputSchema } from '@testnest/shared';
import { optionalAuth, requireAuth, requireVerifiedEmail } from '../../middleware/auth.js';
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

ideaFeedbackRouter.get('/feedback', optionalAuth, getIdeaFeedbackController);

ideaFeedbackRouter.post(
  '/reactions',
  writeRateLimiter,
  requireAuth,
  requireVerifiedEmail,
  validateBody(reactionInputSchema),
  upsertReactionController,
);

ideaFeedbackRouter.post(
  '/prototype-click',
  writeRateLimiter,
  requireAuth,
  recordPrototypeClickController,
);

ideaFeedbackRouter.post(
  '/reviews',
  writeRateLimiter,
  requireAuth,
  requireVerifiedEmail,
  validateBody(createReviewSchema),
  createReviewController,
);

reviewsRouter.patch(
  '/:id/helpful',
  writeRateLimiter,
  requireAuth,
  validateBody(rateReviewHelpfulSchema),
  rateReviewHelpfulController,
);
