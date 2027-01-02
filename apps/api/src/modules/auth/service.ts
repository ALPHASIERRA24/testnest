import bcrypt from 'bcryptjs';
import {
  CREDITS,
  type AuthUser,
  type LoginInput,
  type ResetPasswordInput,
  type SignupInput,
} from '@testnest/shared';
import { isDemoModeEnabled } from '../../config/env.js';
import { generateOpaqueToken, hashToken, signAccessToken } from '../../lib/jwt.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';
import { toAuthUser, USER_SELECT } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import type { OAuthProfile } from './oauth.js';

const BCRYPT_COST = 12;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

export interface SessionResult {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

async function issueSessionTokens(user: AuthUser): Promise<SessionResult> {
  const accessToken = signAccessToken(user.id, user.role);
  const rawRefreshToken = generateOpaqueToken();

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawRefreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });

  return {
    user,
    accessToken,
    refreshToken: rawRefreshToken,
  };
}

async function createAndSendVerifyToken(userId: string, email: string, name: string | null) {
  const rawToken = generateOpaqueToken();
  await prisma.emailToken.create({
    data: {
      userId,
      type: 'VERIFY',
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
    },
  });
  await sendVerificationEmail(email, name, rawToken);
}

export async function signup(input: SignupInput): Promise<SessionResult> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true, deletedAt: true },
  });

  if (existing && !existing.deletedAt) {
    throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

  const createdUser = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash,
      emailVerified: false,
      consentAt: new Date(),
      creditLedger: {
        create: {
          amount: CREDITS.SIGNUP_BONUS,
          reason: 'SIGNUP_BONUS',
        },
      },
    },
    select: USER_SELECT,
  });

  await createAndSendVerifyToken(createdUser.id, createdUser.email, createdUser.name);

  return issueSessionTokens(toAuthUser(createdUser));
}

export async function login(input: LoginInput): Promise<SessionResult> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      ...USER_SELECT,
      passwordHash: true,
    },
  });

  if (!user || user.deletedAt || !user.passwordHash) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const passwordOk = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordOk) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (user.isBanned) {
    throw new AppError(403, 'ACCOUNT_BANNED', 'This account has been suspended');
  }

  return issueSessionTokens(toAuthUser(user));
}

export async function refreshSession(rawRefreshToken: string | undefined): Promise<SessionResult> {
  if (!rawRefreshToken) {
    throw new AppError(401, 'UNAUTHORIZED', 'Refresh token missing');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const existingToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: USER_SELECT,
      },
    },
  });

  if (!existingToken) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Invalid refresh token');
  }

  if (existingToken.expiresAt.getTime() <= Date.now()) {
    throw new AppError(401, 'EXPIRED_REFRESH_TOKEN', 'Refresh token expired');
  }

  if (existingToken.user.deletedAt || existingToken.user.isBanned) {
    throw new AppError(403, 'ACCOUNT_UNAVAILABLE', 'Account is suspended or deleted');
  }

  // Atomically claim & revoke this token; count === 0 signals prior or concurrent reuse.
  const claimResult = await prisma.refreshToken.updateMany({
    where: { id: existingToken.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  if (claimResult.count === 0) {
    await prisma.refreshToken.updateMany({
      where: { userId: existingToken.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token was already used');
  }

  return issueSessionTokens(toAuthUser(existingToken.user));
}

export async function logout(rawRefreshToken: string | undefined): Promise<void> {
  if (!rawRefreshToken) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(rawRefreshToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function verifyEmail(rawToken: string): Promise<AuthUser> {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.emailToken.findUnique({
    where: { tokenHash },
    include: {
      user: { select: USER_SELECT },
    },
  });

  if (!record || record.type !== 'VERIFY' || record.usedAt) {
    throw new AppError(400, 'INVALID_TOKEN', 'Verification link is invalid or already used');
  }

  if (record.expiresAt.getTime() <= Date.now()) {
    throw new AppError(400, 'EXPIRED_TOKEN', 'Verification link has expired');
  }

  const [, updatedUser] = await prisma.$transaction([
    prisma.emailToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerified: true },
      select: USER_SELECT,
    }),
  ]);

  return toAuthUser(updatedUser);
}

export async function resendVerification(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, emailVerified: true },
  });

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }
  if (user.emailVerified) {
    return;
  }

  await createAndSendVerifyToken(user.id, user.email, user.name);
}

export async function demoLogin(as: 'founder' | 'tester'): Promise<SessionResult> {
  if (!isDemoModeEnabled()) {
    throw new AppError(404, 'NOT_FOUND', 'Demo mode is not enabled');
  }

  const username = as === 'founder' ? 'demo_founder' : 'demo_tester';
  const email =
    as === 'founder' ? 'demo_founder@demo.testnest.local' : 'demo_tester@demo.testnest.local';

  const expectedRole = as === 'founder' ? 'FOUNDER' : 'TESTER';
  let user = await prisma.user.findUnique({
    where: { username },
    select: USER_SELECT,
  });

  if (!user || user.deletedAt || !user.isDemo || user.role !== expectedRole) {
    const profileData =
      as === 'founder'
        ? {
            ageGroup: 'AGE_25_34' as const,
            city: 'Bengaluru',
            state: 'Karnataka',
            profession: 'BUSINESS_SALES' as const,
            lifeStage: 'BUSINESS_OWNER' as const,
            interests: ['FINTECH', 'AI_ML', 'SAAS', 'EDTECH'] as Array<
              'FINTECH' | 'AI_ML' | 'SAAS' | 'EDTECH'
            >,
            problems: ['STARTING_BUSINESS', 'PRODUCTIVITY', 'SAVING_MONEY'] as Array<
              'STARTING_BUSINESS' | 'PRODUCTIVITY' | 'SAVING_MONEY'
            >,
            bio: 'Demo founder exploring TestNest startup validation reports.',
            company: 'TestNest Demo Labs',
          }
        : {
            ageGroup: 'AGE_18_24' as const,
            city: 'Pune',
            state: 'Maharashtra',
            profession: 'SOFTWARE_IT' as const,
            lifeStage: 'EARLY_CAREER' as const,
            interests: ['FINTECH', 'SAAS', 'EDTECH', 'HEALTHTECH', 'AI_ML'] as Array<
              'FINTECH' | 'SAAS' | 'EDTECH' | 'HEALTHTECH' | 'AI_ML'
            >,
            problems: ['SAVING_MONEY', 'PRODUCTIVITY', 'CAREER_GROWTH'] as Array<
              'SAVING_MONEY' | 'PRODUCTIVITY' | 'CAREER_GROWTH'
            >,
            bio: 'Demo product tester trying early Indian startup prototypes.',
          };

    user = await prisma.user.upsert({
      where: { email },
      update: {
        username,
        isDemo: true,
        emailVerified: true,
        onboardingCompleted: true,
        isBanned: false,
        deletedAt: null,
        role: as === 'founder' ? 'FOUNDER' : 'TESTER',
      },
      create: {
        email,
        username,
        name: as === 'founder' ? 'Aarav Mehta (Demo Founder)' : 'Riya Nair (Demo Tester)',
        role: as === 'founder' ? 'FOUNDER' : 'TESTER',
        isDemo: true,
        emailVerified: true,
        onboardingCompleted: true,
        linkedinVerified: as === 'founder',
        consentAt: new Date(),
        reputation: as === 'founder' ? 85 : 64,
        reputationTier: as === 'founder' ? 'TOP' : 'TRUSTED',
        currentStreak: 4,
        longestStreak: 7,
        profile: {
          create: profileData,
        },
        creditLedger: {
          create: {
            amount: CREDITS.SIGNUP_BONUS,
            reason: 'SIGNUP_BONUS',
          },
        },
      },
      select: USER_SELECT,
    });
  }

  return issueSessionTokens(toAuthUser(user));
}

export async function forgotPassword(email: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, deletedAt: true, isBanned: true, isDemo: true },
  });

  // Always succeed silently to prevent account enumeration and block demo emails.
  if (!user || user.deletedAt || user.isBanned || user.isDemo) {
    return;
  }

  const rawToken = generateOpaqueToken();
  await prisma.emailToken.create({
    data: {
      userId: user.id,
      type: 'RESET',
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    },
  });

  await sendPasswordResetEmail(user.email, user.name, rawToken);
}

export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  const tokenHash = hashToken(input.token);
  const record = await prisma.emailToken.findUnique({
    where: { tokenHash },
    include: { user: { select: { isDemo: true } } },
  });

  if (!record || record.type !== 'RESET' || record.usedAt) {
    throw new AppError(400, 'INVALID_TOKEN', 'Reset link is invalid or already used');
  }

  if (record.user.isDemo) {
    throw new AppError(403, 'DEMO_RESTRICTED', 'Sign up to do this for real.');
  }

  if (record.expiresAt.getTime() <= Date.now()) {
    throw new AppError(400, 'EXPIRED_TOKEN', 'Reset link has expired');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

  await prisma.$transaction([
    prisma.emailToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}

export async function handleOAuthLogin(profile: OAuthProfile): Promise<SessionResult> {
  const existingAccount = await prisma.account.findUnique({
    where: {
      provider_providerAccountId: {
        provider: profile.provider,
        providerAccountId: profile.providerAccountId,
      },
    },
    include: {
      user: { select: USER_SELECT },
    },
  });

  if (existingAccount) {
    if (existingAccount.user.deletedAt || existingAccount.user.isBanned) {
      throw new AppError(403, 'ACCOUNT_UNAVAILABLE', 'Account is suspended or deleted');
    }

    let user = existingAccount.user;
    if (profile.provider === 'LINKEDIN' && !user.linkedinVerified) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { linkedinVerified: true, emailVerified: true },
        select: USER_SELECT,
      });
    }

    return issueSessionTokens(toAuthUser(user));
  }

  if (!profile.emailVerified) {
    throw new AppError(
      400,
      'OAUTH_EMAIL_UNVERIFIED',
      'Your OAuth provider email must be verified to sign in',
    );
  }

  // Link by verified email if an account already exists.
  const existingUser = await prisma.user.findUnique({
    where: { email: profile.email },
    select: USER_SELECT,
  });

  if (existingUser) {
    if (existingUser.deletedAt || existingUser.isBanned) {
      throw new AppError(403, 'ACCOUNT_UNAVAILABLE', 'Account is suspended or deleted');
    }

    const updatedUser = await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        emailVerified: true,
        ...(profile.provider === 'LINKEDIN' ? { linkedinVerified: true } : {}),
        avatarUrl: existingUser.avatarUrl ?? profile.avatarUrl,
        name: existingUser.name ?? profile.name,
        accounts: {
          create: {
            provider: profile.provider,
            providerAccountId: profile.providerAccountId,
          },
        },
      },
      select: USER_SELECT,
    });

    return issueSessionTokens(toAuthUser(updatedUser));
  }

  // Otherwise create a brand-new user with signup bonus credits.
  const newUser = await prisma.user.create({
    data: {
      email: profile.email,
      emailVerified: true,
      name: profile.name,
      avatarUrl: profile.avatarUrl,
      linkedinVerified: profile.provider === 'LINKEDIN',
      consentAt: new Date(),
      accounts: {
        create: {
          provider: profile.provider,
          providerAccountId: profile.providerAccountId,
        },
      },
      creditLedger: {
        create: {
          amount: CREDITS.SIGNUP_BONUS,
          reason: 'SIGNUP_BONUS',
        },
      },
    },
    select: USER_SELECT,
  });

  return issueSessionTokens(toAuthUser(newUser));
}
