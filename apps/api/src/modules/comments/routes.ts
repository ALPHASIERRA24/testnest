import { Router } from 'express';
import { createCommentSchema, updateCommentSchema } from '@testnest/shared';
import { requireAuth, requireVerifiedEmail } from '../../middleware/auth.js';
import { demoWriteRateLimiter } from '../../middleware/demo.js';
import { writeRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import {
  createCommentController,
  deleteCommentController,
  listCommentsController,
  removeUpvoteCommentController,
  updateCommentController,
  upvoteCommentController,
} from './controller.js';

export const ideaCommentsRouter = Router({ mergeParams: true });
export const commentsRouter = Router();

ideaCommentsRouter.get('/comments', requireAuth, listCommentsController);

ideaCommentsRouter.post(
  '/comments',
  writeRateLimiter,
  requireAuth,
  demoWriteRateLimiter,
  requireVerifiedEmail,
  validateBody(createCommentSchema),
  createCommentController,
);

commentsRouter.patch(
  '/:id',
  writeRateLimiter,
  requireAuth,
  demoWriteRateLimiter,
  validateBody(updateCommentSchema),
  updateCommentController,
);

commentsRouter.delete(
  '/:id',
  writeRateLimiter,
  requireAuth,
  demoWriteRateLimiter,
  deleteCommentController,
);

commentsRouter.post(
  '/:id/vote',
  writeRateLimiter,
  requireAuth,
  demoWriteRateLimiter,
  upvoteCommentController,
);
commentsRouter.delete(
  '/:id/vote',
  writeRateLimiter,
  requireAuth,
  demoWriteRateLimiter,
  removeUpvoteCommentController,
);
