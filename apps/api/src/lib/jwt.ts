import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { UserRole } from '@testnest/shared';
import { env } from '../config/env.js';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
}

function getAccessSecret(): string {
  const secret = env.JWT_ACCESS_SECRET;
  if (secret) return secret;
  if (env.NODE_ENV === 'test') {
    return 'testnest-ci-fallback-access-secret-32chars';
  }
  throw new Error('JWT_ACCESS_SECRET is not configured in environment');
}

export function signAccessToken(userId: string, role: UserRole): string {
  return jwt.sign({ sub: userId, role }, getAccessSecret(), {
    expiresIn: '15m',
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, getAccessSecret());
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof (decoded as { role?: unknown }).role !== 'string'
  ) {
    throw new Error('Invalid access token payload');
  }

  return {
    sub: decoded.sub,
    role: (decoded as { role: UserRole }).role,
  };
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}
