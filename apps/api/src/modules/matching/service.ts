import { prisma } from '../../lib/prisma.js';
import { MATCH_THRESHOLD, scoreMatch } from './scoreMatch.js';

export async function computeMatchesForIdea(ideaId: string): Promise<number> {
  const idea = await prisma.idea.findUnique({
    where: { id: ideaId },
    include: { target: true },
  });

  if (!idea || idea.status !== 'LIVE') {
    return 0;
  }

  const target = {
    category: idea.category,
    ageGroups: idea.target?.ageGroups ?? [],
    professions: idea.target?.professions ?? [],
    lifeStages: idea.target?.lifeStages ?? [],
    interests: idea.target?.interests ?? [],
    problems: idea.target?.problems ?? [],
    cities: idea.target?.cities ?? [],
  };

  const testers = await prisma.user.findMany({
    where: {
      id: { not: idea.founderId },
      onboardingCompleted: true,
      deletedAt: null,
      isBanned: false,
      ...(idea.isDemoContent ? { isDemo: true } : {}),
      profile: { isNot: null },
    },
    select: {
      id: true,
      profile: {
        select: {
          ageGroup: true,
          city: true,
          profession: true,
          lifeStage: true,
          interests: true,
          problems: true,
        },
      },
    },
  });

  const matchedRows: Array<{ ideaId: string; testerId: string; score: number }> = [];

  for (const tester of testers) {
    if (!tester.profile) continue;
    const score = scoreMatch(tester.profile, target);
    if (score >= MATCH_THRESHOLD) {
      matchedRows.push({ ideaId: idea.id, testerId: tester.id, score });
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.ideaMatch.deleteMany({ where: { ideaId: idea.id } });
    if (matchedRows.length > 0) {
      await tx.ideaMatch.createMany({ data: matchedRows });
    }
  });

  return matchedRows.length;
}

export async function computeMatchesForTester(testerId: string): Promise<number> {
  const tester = await prisma.user.findUnique({
    where: { id: testerId },
    select: {
      id: true,
      onboardingCompleted: true,
      deletedAt: true,
      isBanned: true,
      profile: {
        select: {
          ageGroup: true,
          city: true,
          profession: true,
          lifeStage: true,
          interests: true,
          problems: true,
        },
      },
    },
  });

  if (
    !tester ||
    !tester.onboardingCompleted ||
    tester.deletedAt ||
    tester.isBanned ||
    !tester.profile
  ) {
    await prisma.ideaMatch.deleteMany({ where: { testerId } });
    return 0;
  }

  const liveIdeas = await prisma.idea.findMany({
    where: {
      status: 'LIVE',
      isDemoContent: false,
      founderId: { not: testerId },
    },
    include: { target: true },
  });

  const matchedRows: Array<{ ideaId: string; testerId: string; score: number }> = [];

  for (const idea of liveIdeas) {
    const score = scoreMatch(tester.profile, {
      category: idea.category,
      ageGroups: idea.target?.ageGroups ?? [],
      professions: idea.target?.professions ?? [],
      lifeStages: idea.target?.lifeStages ?? [],
      interests: idea.target?.interests ?? [],
      problems: idea.target?.problems ?? [],
      cities: idea.target?.cities ?? [],
    });

    if (score >= MATCH_THRESHOLD) {
      matchedRows.push({ ideaId: idea.id, testerId, score });
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.ideaMatch.deleteMany({ where: { testerId } });
    if (matchedRows.length > 0) {
      await tx.ideaMatch.createMany({ data: matchedRows });
    }
  });

  return matchedRows.length;
}
