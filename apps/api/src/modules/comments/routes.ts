import { Router } from 'express';
import { createCommentSchema, updateCommentSchema } from '@testnest/shared';
import { optionalAuth, requireAuth, requireVerifiedEmail } from '../../middleware/auth.js';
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

ideaCommentsRouter.get('/comments', optionalAuth, listCommentsController);

ideaCommentsRouter.post(
  '/comments',
  writeRateLimiter,
  requireAuth,
  requireVerifiedEmail,
  validateBody(createCommentSchema),
  createCommentController,
);

commentsRouter.patch(
  '/:id',
  writeRateLimiter,
  requireAuth,
  validateBody(updateCommentSchema),
  updateCommentController,
);

commentsRouter.delete('/:id', writeRateLimiter, requireAuth, deleteCommentController);

commentsRouter.post('/:id/vote', writeRateLimiter, requireAuth, upvoteCommentController);
commentsRouter.delete('/:id/vote', writeRateLimiter, requireAuth, removeUpvoteCommentController);
