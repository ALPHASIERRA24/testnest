import { Router } from 'express';
import {
  demoLoginSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  verifyEmailSchema,
} from '@testnest/shared';
import { requireAuth } from '../../middleware/auth.js';
import { blockDemoUsers } from '../../middleware/demo.js';
import { authRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import {
  demoLoginController,
  forgotPasswordController,
  loginController,
  logoutController,
  meController,
  oauthCallbackController,
  oauthStartController,
  providersController,
  refreshController,
  resendVerificationController,
  resetPasswordController,
  signupController,
  verifyEmailController,
} from './controller.js';

export const authRouter = Router();

authRouter.get('/providers', providersController);
authRouter.get('/me', requireAuth, meController);

authRouter.post('/signup', authRateLimiter, validateBody(signupSchema), signupController);
authRouter.post('/login', authRateLimiter, validateBody(loginSchema), loginController);
authRouter.post('/demo-login', authRateLimiter, validateBody(demoLoginSchema), demoLoginController);
authRouter.post('/logout', logoutController);
authRouter.post('/refresh', authRateLimiter, refreshController);
authRouter.post(
  '/verify-email',
  authRateLimiter,
  validateBody(verifyEmailSchema),
  verifyEmailController,
);
authRouter.post(
  '/resend-verification',
  authRateLimiter,
  requireAuth,
  blockDemoUsers,
  resendVerificationController,
);
authRouter.post(
  '/forgot-password',
  authRateLimiter,
  validateBody(forgotPasswordSchema),
  forgotPasswordController,
);
authRouter.post(
  '/reset-password',
  authRateLimiter,
  validateBody(resetPasswordSchema),
  resetPasswordController,
);

authRouter.get('/:provider', authRateLimiter, oauthStartController);
authRouter.get('/:provider/callback', authRateLimiter, oauthCallbackController);
