import { Router } from 'express';
import { ideaUpsertSchema } from '@testnest/shared';
import { requireAuth, requireVerifiedEmail } from '../../middleware/auth.js';
import { demoWriteRateLimiter } from '../../middleware/demo.js';
import { writeRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import {
  acceptTermsController,
  closeIdeaController,
  createIdeaController,
  deleteIdeaController,
  exploreIdeasController,
  getIdeaDetailController,
  getIdeaViewersController,
  listMyIdeasController,
  publishIdeaController,
  updateIdeaController,
} from './controller.js';

export const ideasRouter = Router();

ideasRouter.get('/', requireAuth, exploreIdeasController);
ideasRouter.get('/mine', requireAuth, listMyIdeasController);
ideasRouter.get('/:id', requireAuth, getIdeaDetailController);

ideasRouter.post(
  '/',
  requireAuth,
  demoWriteRateLimiter,
  requireVerifiedEmail,
  writeRateLimiter,
  validateBody(ideaUpsertSchema),
  createIdeaController,
);
ideasRouter.put(
  '/:id',
  requireAuth,
  demoWriteRateLimiter,
  writeRateLimiter,
  validateBody(ideaUpsertSchema),
  updateIdeaController,
);
ideasRouter.post(
  '/:id/publish',
  requireAuth,
  demoWriteRateLimiter,
  requireVerifiedEmail,
  writeRateLimiter,
  publishIdeaController,
);
ideasRouter.post(
  '/:id/close',
  requireAuth,
  demoWriteRateLimiter,
  writeRateLimiter,
  closeIdeaController,
);
ideasRouter.delete(
  '/:id',
  requireAuth,
  demoWriteRateLimiter,
  writeRateLimiter,
  deleteIdeaController,
);
ideasRouter.post(
  '/:id/accept-terms',
  requireAuth,
  demoWriteRateLimiter,
  writeRateLimiter,
  acceptTermsController,
);
ideasRouter.get('/:id/viewers', requireAuth, getIdeaViewersController);
