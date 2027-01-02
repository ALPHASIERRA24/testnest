import {
  notificationPrefsSchema,
  usernameSchema,
  type NotificationPrefs,
  type OnboardingInput,
  type PublicProfile,
  type UpdateProfileInput,
} from '@testnest/shared';
import type { ServerAuthUser } from '../../lib/demo.js';
import { getDemoVisibilityWhere, isSeededDemoUserEmail } from '../../lib/demo.js';
import { prisma } from '../../lib/prisma.js';
import { toAuthUser, USER_SELECT } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import { computeMatchesForTester } from '../matching/service.js';

const RESERVED_USERNAMES = new Set([
  'admin',
  'api',
  'auth',
  'login',
  'signup',
  'onboarding',
  'settings',
  'explore',
  'feed',
  'search',
  'leaderboard',
  'notifications',
  'credits',
  'investors',
  'terms',
  'privacy',
  'tests',
  'dashboard',
  'ideas',
  'testnest',
]);

const PROFILE_SELECT = {
  ageGroup: true,
  city: true,
  state: true,
  profession: true,
  lifeStage: true,
  interests: true,
  problems: true,
  bio: true,
  college: true,
  company: true,
  linkedinUrl: true,
} as const;

export async function checkUsernameAvailability(
  rawUsername: string,
  currentUserId?: string,
): Promise<{ available: boolean; username: string; reason?: string }> {
  const parsed = usernameSchema.safeParse(rawUsername);
  if (!parsed.success) {
    return {
      available: false,
      username: rawUsername.trim().toLowerCase(),
      reason: parsed.error.issues[0]?.message ?? 'Invalid username',
    };
  }

  const username = parsed.data;
  if (RESERVED_USERNAMES.has(username)) {
    return {
      available: false,
      username,
      reason: 'This username is reserved',
    };
  }

  const existing = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });

  if (existing && existing.id !== currentUserId) {
    return {
      available: false,
      username,
      reason: 'Username is already taken',
    };
  }

  return { available: true, username };
}

async function assertUsernameAvailable(username: string, currentUserId: string) {
  const check = await checkUsernameAvailability(username, currentUserId);
  if (!check.available) {
    throw new AppError(409, 'USERNAME_TAKEN', check.reason ?? 'Username is not available');
  }
}

export async function completeOnboarding(userId: string, input: OnboardingInput) {
  await assertUsernameAvailable(input.username, userId);

  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { consentAt: true },
  });

  if (!existingUser) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const notificationPrefs: NotificationPrefs = {
    emailMatches: input.emailNotifications,
    emailCheckins: input.emailNotifications,
    emailReplies: input.emailNotifications,
    emailDigest: input.emailNotifications ? 'WEEKLY' : 'NONE',
  };

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: userId },
      data: {
        role: input.role,
        username: input.username,
        onboardingCompleted: true,
        consentAt: existingUser.consentAt ?? new Date(),
        notificationPrefs,
      },
      select: USER_SELECT,
    });

    const profile = await tx.profile.upsert({
      where: { userId },
      create: {
        userId,
        ageGroup: input.ageGroup,
        city: input.city,
        state: input.state,
        profession: input.profession,
        lifeStage: input.lifeStage,
        interests: input.interests,
        problems: input.problems,
        bio: input.bio ?? null,
        college: input.college ?? null,
        company: input.company ?? null,
        linkedinUrl: input.linkedinUrl ?? null,
      },
      update: {
        ageGroup: input.ageGroup,
        city: input.city,
        state: input.state,
        profession: input.profession,
        lifeStage: input.lifeStage,
        interests: input.interests,
        problems: input.problems,
        bio: input.bio ?? null,
        college: input.college ?? null,
        company: input.company ?? null,
        linkedinUrl: input.linkedinUrl ?? null,
      },
      select: PROFILE_SELECT,
    });

    return { user: toAuthUser(user), profile, notificationPrefs };
  });

  await computeMatchesForTester(userId);
  return updated;
}

export async function getMyProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...USER_SELECT,
      notificationPrefs: true,
      profile: { select: PROFILE_SELECT },
    },
  });

  if (!user || user.deletedAt) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const parsedPrefs = notificationPrefsSchema.safeParse(user.notificationPrefs);

  return {
    user: toAuthUser(user),
    profile: user.profile,
    notificationPrefs: parsedPrefs.success ? parsedPrefs.data : notificationPrefsSchema.parse({}),
  };
}

export async function updateMyProfile(userId: string, input: UpdateProfileInput) {
  await assertUsernameAvailable(input.username, userId);

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: userId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        role: input.role,
        username: input.username,
        ...(input.notificationPrefs !== undefined
          ? { notificationPrefs: input.notificationPrefs }
          : {}),
      },
      select: {
        ...USER_SELECT,
        notificationPrefs: true,
      },
    });

    const profile = await tx.profile.upsert({
      where: { userId },
      create: {
        userId,
        ageGroup: input.ageGroup,
        city: input.city,
        state: input.state,
        profession: input.profession,
        lifeStage: input.lifeStage,
        interests: input.interests,
        problems: input.problems,
        bio: input.bio ?? null,
        college: input.college ?? null,
        company: input.company ?? null,
        linkedinUrl: input.linkedinUrl ?? null,
      },
      update: {
        ageGroup: input.ageGroup,
        city: input.city,
        state: input.state,
        profession: input.profession,
        lifeStage: input.lifeStage,
        interests: input.interests,
        problems: input.problems,
        bio: input.bio ?? null,
        college: input.college ?? null,
        company: input.company ?? null,
        linkedinUrl: input.linkedinUrl ?? null,
      },
      select: PROFILE_SELECT,
    });

    const parsedPrefs = notificationPrefsSchema.safeParse(user.notificationPrefs);

    return {
      user: toAuthUser(user),
      profile,
      notificationPrefs: parsedPrefs.success ? parsedPrefs.data : notificationPrefsSchema.parse({}),
    };
  });

  await computeMatchesForTester(userId);
  return updated;
}

export async function getPublicProfile(
  rawUsername: string,
  viewerOrId?: ServerAuthUser | string,
): Promise<PublicProfile> {
  const username = rawUsername.trim().toLowerCase();
  const viewer = typeof viewerOrId === 'string' ? undefined : viewerOrId;
  const viewerId = typeof viewerOrId === 'string' ? viewerOrId : viewerOrId?.id;
  const visibility = getDemoVisibilityWhere(viewer);

  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      email: true,
      username: true,
      name: true,
      avatarUrl: true,
      role: true,
      linkedinVerified: true,
      reputation: true,
      reputationTier: true,
      currentStreak: true,
      longestStreak: true,
      createdAt: true,
      deletedAt: true,
      isBanned: true,
      profile: { select: PROFILE_SELECT },
      userBadges: {
        orderBy: { awardedAt: 'desc' },
        include: {
          badge: {
            select: { code: true, name: true, description: true },
          },
        },
      },
      ideas: {
        where: {
          visibility: 'PUBLIC',
          status: { in: ['LIVE', 'CLOSED'] },
          ...visibility,
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          id: true,
          title: true,
          pitch: true,
          category: true,
          track: true,
          status: true,
          createdAt: true,
        },
      },
      _count: {
        select: {
          followers: true,
          following: true,
          reviews: { where: visibility },
        },
      },
    },
  });

  if (
    !user ||
    user.deletedAt ||
    user.isBanned ||
    !user.username ||
    (viewer?.isDemo && !isSeededDemoUserEmail(user.email))
  ) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  let isFollowing = false;
  if (viewerId && viewerId !== user.id) {
    const follow = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: viewerId,
          followingId: user.id,
        },
      },
      select: { id: true },
    });
    isFollowing = Boolean(follow);
  }

  return {
    id: user.id,
    username: user.username,
    name: user.name,
    avatarUrl: user.avatarUrl,
    role: user.role,
    linkedinVerified: user.linkedinVerified,
    reputation: user.reputation,
    reputationTier: user.reputationTier,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    createdAt: user.createdAt.toISOString(),
    profile: user.profile,
    badges: user.userBadges.map((ub) => ({
      code: ub.badge.code,
      name: ub.badge.name,
      description: ub.badge.description,
      awardedAt: ub.awardedAt.toISOString(),
    })),
    ideas: user.ideas.map((idea) => ({
      id: idea.id,
      title: idea.title,
      pitch: idea.pitch,
      category: idea.category,
      track: idea.track,
      status: idea.status,
      createdAt: idea.createdAt.toISOString(),
    })),
    counts: {
      followers: user._count.followers,
      following: user._count.following,
      reviews: user._count.reviews,
    },
    isFollowing,
  };
}

export async function exportMyData(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      emailVerified: true,
      username: true,
      name: true,
      role: true,
      linkedinVerified: true,
      reputation: true,
      reputationTier: true,
      consentAt: true,
      notificationPrefs: true,
      createdAt: true,
      deletedAt: true,
      profile: { select: PROFILE_SELECT },
      ideas: {
        select: {
          id: true,
          title: true,
          pitch: true,
          category: true,
          stage: true,
          track: true,
          status: true,
          visibility: true,
          createdAt: true,
        },
      },
      reviews: {
        select: {
          id: true,
          ideaId: true,
          versionNumber: true,
          problemSolved: true,
          payBand: true,
          worry: true,
          disappointment: true,
          mainBenefit: true,
          notifyAtLaunch: true,
          createdAt: true,
        },
      },
      comments: {
        select: {
          id: true,
          ideaId: true,
          body: true,
          status: true,
          createdAt: true,
        },
      },
      testParticipations: {
        select: {
          id: true,
          ideaId: true,
          versionNumber: true,
          status: true,
          joinedAt: true,
          checkIns: {
            select: {
              number: true,
              dueAt: true,
              completedAt: true,
              usedThisWeek: true,
              frequency: true,
              disappointment: true,
              whatChanged: true,
              fixFirst: true,
            },
          },
        },
      },
    },
  });

  if (!user || user.deletedAt) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const { deletedAt: _deletedAt, ...safeUser } = user;
  return {
    exportedAt: new Date().toISOString(),
    account: safeUser,
  };
}

export async function deleteMyAccount(userId: string) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, deletedAt: true },
  });

  if (!existing || existing.deletedAt) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.profile.deleteMany({ where: { userId } });
    await tx.account.deleteMany({ where: { userId } });
    await tx.refreshToken.deleteMany({ where: { userId } });
    await tx.emailToken.deleteMany({ where: { userId } });
    await tx.notification.deleteMany({ where: { userId } });
    await tx.ideaMatch.deleteMany({ where: { testerId: userId } });
    await tx.ideaView.deleteMany({ where: { userId } });
    await tx.confidentialityAcceptance.deleteMany({ where: { userId } });
    await tx.follow.deleteMany({
      where: { OR: [{ followerId: userId }, { followingId: userId }] },
    });

    await tx.user.update({
      where: { id: userId },
      data: {
        email: `deleted+${userId}@deleted.testnest.local`,
        emailVerified: false,
        passwordHash: null,
        username: null,
        name: 'Deleted User',
        avatarUrl: null,
        linkedinVerified: false,
        onboardingCompleted: false,
        notificationPrefs: {},
        deletedAt: now,
      },
    });
  });

  return { deleted: true };
}
