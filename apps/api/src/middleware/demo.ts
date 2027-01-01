import type { NextFunction, Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { AppError } from './errorHandler.js';

export function blockDemoUsers(req: Request, _res: Response, next: NextFunction): void {
  if (req.authUser?.isDemo) {
    next(new AppError(403, 'DEMO_RESTRICTED', 'Sign up to do this for real.'));
    return;
  }
  next();
}

export const demoWriteRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    !req.authUser?.isDemo ||
    (process.env.NODE_ENV === 'test' && process.env.ENABLE_DEMO_RATE_LIMIT_TEST !== 'true'),
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        'DEMO_RATE_LIMITED',
        'Demo accounts are limited to 10 actions per hour. Sign up free to do more!',
      ),
    );
  },
});
