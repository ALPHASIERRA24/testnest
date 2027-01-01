import { Router } from 'express';
import { onboardingSchema, updateProfileSchema } from '@testnest/shared';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { blockDemoUsers } from '../../middleware/demo.js';
import { writeRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import {
  checkUsernameController,
  completeOnboardingController,
  deleteMyAccountController,
  exportMyDataController,
  getMyProfileController,
  getPublicProfileController,
  updateMyProfileController,
} from './controller.js';

export const usersRouter = Router();
usersRouter.get('/check-username', optionalAuth, checkUsernameController);
usersRouter.get('/:username', requireAuth, getPublicProfileController);

export const meRouter = Router();
meRouter.put(
  '/onboarding',
  requireAuth,
  blockDemoUsers,
  writeRateLimiter,
  validateBody(onboardingSchema),
  completeOnboardingController,
);
meRouter.get('/profile', requireAuth, getMyProfileController);
meRouter.put(
  '/profile',
  requireAuth,
  blockDemoUsers,
  writeRateLimiter,
  validateBody(updateProfileSchema),
  updateMyProfileController,
);
meRouter.get('/export', requireAuth, blockDemoUsers, exportMyDataController);
meRouter.delete('/', requireAuth, blockDemoUsers, writeRateLimiter, deleteMyAccountController);
