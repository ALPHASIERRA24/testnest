import { Router } from 'express';
import { submitCheckInSchema } from '@testnest/shared';
import { requireAuth, requireVerifiedEmail } from '../../middleware/auth.js';
import { demoWriteRateLimiter } from '../../middleware/demo.js';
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
  demoWriteRateLimiter,
  requireVerifiedEmail,
  joinPrototypeTestController,
);

meTestsRouter.get('/tests', requireAuth, getMyTestsController);

checkinsRouter.post(
  '/:id',
  writeRateLimiter,
  requireAuth,
  demoWriteRateLimiter,
  requireVerifiedEmail,
  validateBody(submitCheckInSchema),
  submitCheckInController,
);
