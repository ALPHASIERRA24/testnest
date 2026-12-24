import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { CREDITS } from '@testnest/shared';
import { computeMatchesForIdea } from '../src/modules/matching/service.js';

const prisma = new PrismaClient();

export async function runSeed(db: PrismaClient = prisma) {
  const badges = [
    {
      code: 'FIRST_10_REVIEWS',
      name: 'First 10 Reviews',
      description: 'Completed 10 structured reviews on TestNest.',
    },
    {
      code: 'TOP_TESTER_FINTECH',
      name: 'Top Tester in Fintech',
      description: 'Recognized for helpful structured reviews in Fintech.',
    },
    {
      code: 'STREAK_30',
      name: '30-Day Streak',
      description: 'Contributed feedback for 30 consecutive days.',
    },
    {
      code: 'HELPFUL_REVIEWER',
      name: 'Helpful Reviewer',
      description: 'Earned 5+ helpful ratings from founders.',
    },
  ];

  for (const badge of badges) {
    await db.badge.upsert({
      where: { code: badge.code },
      update: { name: badge.name, description: badge.description },
      create: badge,
    });
  }

  const founder = await db.user.upsert({
    where: { email: 'founder@testnest.dev' },
    update: {},
    create: {
      id: 'seed_founder_1',
      email: 'founder@testnest.dev',
      emailVerified: true,
      username: 'demo_founder',
      name: 'Aarav Mehta',
      role: 'FOUNDER',
      onboardingCompleted: true,
      consentAt: new Date(),
      profile: {
        create: {
          ageGroup: 'AGE_25_34',
          city: 'Pune',
          state: 'Maharashtra',
          profession: 'SOFTWARE_IT',
          lifeStage: 'WORKING_PROFESSIONAL',
          interests: ['FINTECH', 'SAAS', 'AI_ML'],
          problems: ['PRODUCTIVITY', 'STARTING_BUSINESS'],
          bio: 'Building tools for Indian indie founders.',
        },
      },
      creditLedger: {
        create: {
          amount: CREDITS.SIGNUP_BONUS,
          reason: 'SIGNUP_BONUS',
        },
      },
    },
  });

  const tester = await db.user.upsert({
    where: { email: 'tester@testnest.dev' },
    update: {},
    create: {
      id: 'seed_tester_1',
      email: 'tester@testnest.dev',
      emailVerified: true,
      username: 'demo_tester',
      name: 'Priya Nair',
      role: 'TESTER',
      onboardingCompleted: true,
      consentAt: new Date(),
      profile: {
        create: {
          ageGroup: 'AGE_25_34',
          city: 'Bengaluru',
          state: 'Karnataka',
          profession: 'FINANCE',
          lifeStage: 'EARLY_CAREER',
          interests: ['FINTECH', 'D2C', 'EDTECH'],
          problems: ['SAVING_MONEY', 'CAREER_GROWTH'],
          bio: 'Fintech analyst who loves testing early products.',
        },
      },
      creditLedger: {
        create: {
          amount: CREDITS.SIGNUP_BONUS,
          reason: 'SIGNUP_BONUS',
        },
      },
    },
  });

  const idea = await db.idea.upsert({
    where: { id: 'seed_idea_1' },
    update: {},
    create: {
      id: 'seed_idea_1',
      founderId: founder.id,
      title: 'KhataSplit — Smart UPI Expense Circles for Roommates',
      pitch: 'Auto-split recurring UPI rent, groceries, and Wi-Fi bills without awkward reminders.',
      problem:
        'Flatmates in Indian metros lose track of small UPI payments and settle late every month.',
      howItWorks:
        'Create a shared flat circle, tag UPI receipts or recurring bills, and settle once a month in one tap.',
      category: 'FINTECH',
      stage: 'JUST_AN_IDEA',
      track: 'THEORY',
      durationDays: 14,
      visibility: 'PUBLIC',
      status: 'LIVE',
      payMode: 'MONTHLY',
      startsAt: new Date(),
      endsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      target: {
        create: {
          ageGroups: ['AGE_18_24', 'AGE_25_34'],
          professions: ['STUDENT', 'SOFTWARE_IT', 'FINANCE'],
          lifeStages: ['STUDENT', 'EARLY_CAREER', 'WORKING_PROFESSIONAL'],
          interests: ['FINTECH'],
          problems: ['SAVING_MONEY'],
          cities: ['Pune', 'Bengaluru', 'Mumbai'],
        },
      },
      versions: {
        create: {
          number: 1,
          snapshot: {
            title: 'KhataSplit — Smart UPI Expense Circles for Roommates',
            pitch:
              'Auto-split recurring UPI rent, groceries, and Wi-Fi bills without awkward reminders.',
          },
        },
      },
    },
  });

  await computeMatchesForIdea(idea.id);

  console.info('Seed skeleton completed:', {
    badges: badges.length,
    founder: founder.username,
    tester: tester.username,
    idea: idea.id,
  });
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('seed.ts')
) {
  runSeed()
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
