import { Router } from 'express';
import { submitCheckInSchema } from '@testnest/shared';
import { requireAuth, requireVerifiedEmail } from '../../middleware/auth.js';
import { writeRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import {
  getMyTestsController,
  joinPrototypeTestController,
  submitCheckInController,
} from './controller.js';

export const ideaCheckinsRouter = Router({ mergeParams: true });
export const meTestsRouter = Router();
export const checkinsRouter = Router();

ideaCheckinsRouter.post(
  '/join',
  writeRateLimiter,
  requireAuth,
  requireVerifiedEmail,
  joinPrototypeTestController,
);

meTestsRouter.get('/tests', requireAuth, getMyTestsController);

checkinsRouter.post(
  '/:id',
  writeRateLimiter,
  requireAuth,
  requireVerifiedEmail,
  validateBody(submitCheckInSchema),
  submitCheckInController,
);
