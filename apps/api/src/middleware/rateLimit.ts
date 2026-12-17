import { rateLimit } from 'express-rate-limit';
import type { ApiErrorResponse } from '@testnest/shared';
import { env } from '../config/env.js';

export function createAuthRateLimiter(maxPerMinute = 10) {
  return rateLimit({
    windowMs: 60 * 1000,
    max: maxPerMinute,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test' && process.env.ENABLE_RATE_LIMIT_TEST !== 'true',
    handler: (_req, res) => {
      const body: ApiErrorResponse = {
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Please wait a minute and try again.',
        },
      };
      res.status(429).json(body);
    },
  });
}

export const authRateLimiter = createAuthRateLimiter(10);

export const writeRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: (_req, res) => {
    const body: ApiErrorResponse = {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please slow down and try again.',
      },
    };
    res.status(429).json(body);
  },
});
