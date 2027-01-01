import type { NextFunction, Request, Response } from 'express';
import type { AuthUser } from '@testnest/shared';
import type { ServerAuthUser } from '../lib/demo.js';
import { DEMO_SESSION_COOKIE_NAME } from '../lib/demo.js';
import { verifyAccessToken } from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from './errorHandler.js';

export const ACCESS_COOKIE_NAME = 'tn_access';
export const REFRESH_COOKIE_NAME = 'tn_refresh';
export const OAUTH_STATE_COOKIE_NAME = 'tn_oauth_state';

export const USER_SELECT = {
  id: true,
  email: true,
  emailVerified: true,
  username: true,
  name: true,
  avatarUrl: true,
  role: true,
  onboardingCompleted: true,
  isAdmin: true,
  isDemo: true,
  isBanned: true,
  linkedinVerified: true,
  reputation: true,
  reputationTier: true,
  currentStreak: true,
  longestStreak: true,
  deletedAt: true,
} as const;

export type SelectedUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  username: string | null;
  name: string | null;
  avatarUrl: string | null;
  role: AuthUser['role'];
  onboardingCompleted: boolean;
  isAdmin: boolean;
  isDemo: boolean;
  isBanned: boolean;
  linkedinVerified: boolean;
  reputation: number;
  reputationTier: AuthUser['reputationTier'];
  currentStreak: number;
  longestStreak: number;
  deletedAt: Date | null;
};

export function toAuthUser(user: SelectedUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
    username: user.username,
    name: user.name,
    avatarUrl: user.avatarUrl,
    role: user.role,
    onboardingCompleted: user.onboardingCompleted,
    isAdmin: user.isAdmin,
    isDemo: user.isDemo,
    linkedinVerified: user.linkedinVerified,
    reputation: user.reputation,
    reputationTier: user.reputationTier,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
  };
}

function attachDemoSession(req: Request, user: SelectedUser): ServerAuthUser {
  const authUser = toAuthUser(user);
  if (!user.isDemo) return authUser;
  const rawSid = req.cookies?.[DEMO_SESSION_COOKIE_NAME];
  const demoSessionId =
    typeof rawSid === 'string' && rawSid.trim().length > 0 ? rawSid.trim() : 'demo-shared';
  return { ...authUser, demoSessionId };
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authUser?: ServerAuthUser;
    }
  }
}

function extractAccessToken(req: Request): string | null {
  const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }

  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }

  return null;
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      next();
      return;
    }

    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: USER_SELECT,
    });

    if (user && !user.deletedAt && !user.isBanned) {
      req.authUser = attachDemoSession(req, user);
    }
    next();
  } catch {
    next();
  }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    let payload: ReturnType<typeof verifyAccessToken>;
    try {
      payload = verifyAccessToken(token);
    } catch {
      next(new AppError(401, 'INVALID_TOKEN', 'Session expired or invalid'));
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: USER_SELECT,
    });

    if (!user || user.deletedAt) {
      next(new AppError(401, 'UNAUTHORIZED', 'Account not found'));
      return;
    }

    if (user.isBanned) {
      next(new AppError(403, 'ACCOUNT_BANNED', 'This account has been suspended'));
      return;
    }

    req.authUser = attachDemoSession(req, user);
    next();
  } catch (err) {
    next(err);
  }
}

export function requireVerifiedEmail(req: Request, _res: Response, next: NextFunction): void {
  if (!req.authUser) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    return;
  }
  if (!req.authUser.emailVerified) {
    next(
      new AppError(403, 'EMAIL_NOT_VERIFIED', 'Please verify your email address before doing this'),
    );
    return;
  }
  next();
}
