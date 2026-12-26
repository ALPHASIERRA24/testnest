import crypto from 'node:crypto';
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { CREDITS } from '@testnest/shared';
import { computeMatchesForIdea } from '../src/modules/matching/service.js';

const prisma = new PrismaClient();

export async function runSeed(db: PrismaClient = prisma) {
  const demoPasswordHash = await bcrypt.hash('TestNestDemo123!', 10);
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
    update: { passwordHash: demoPasswordHash },
    create: {
      id: 'seed_founder_1',
      email: 'founder@testnest.dev',
      emailVerified: true,
      passwordHash: demoPasswordHash,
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
    update: { passwordHash: demoPasswordHash },
    create: {
      id: 'seed_tester_1',
      email: 'tester@testnest.dev',
      emailVerified: true,
      passwordHash: demoPasswordHash,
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

  await db.user.upsert({
    where: { email: 'admin@testnest.dev' },
    update: { passwordHash: demoPasswordHash, isAdmin: true },
    create: {
      id: 'seed_admin_1',
      email: 'admin@testnest.dev',
      emailVerified: true,
      passwordHash: demoPasswordHash,
      username: 'demo_admin',
      name: 'TestNest Moderator',
      role: 'BOTH',
      isAdmin: true,
      onboardingCompleted: true,
      consentAt: new Date(),
      profile: {
        create: {
          ageGroup: 'AGE_25_34',
          city: 'Mumbai',
          state: 'Maharashtra',
          profession: 'SOFTWARE_IT',
          lifeStage: 'WORKING_PROFESSIONAL',
          interests: ['FINTECH', 'SAAS'],
          problems: ['SAFETY', 'PRODUCTIVITY'],
          bio: 'Platform moderation & community safety.',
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

  const extraTesters = [
    {
      id: 'seed_tester_2',
      email: 'tester2@testnest.dev',
      username: 'rohan_fin',
      name: 'Rohan Kulkarni',
      city: 'Pune',
      state: 'Maharashtra',
      ageGroup: 'AGE_25_34' as const,
      profession: 'SOFTWARE_IT' as const,
      lifeStage: 'WORKING_PROFESSIONAL' as const,
      reaction: 'USE' as const,
      disappointment: 'VERY_DISAPPOINTED' as const,
      payBand: 'INR_100_499' as const,
      helpful: true as boolean | null,
      notifyAtLaunch: true,
      mainBenefit: 'Cuts out awkward WhatsApp chasing with roommates every month.',
      problemSolved:
        'Tracking shared groceries, electricity, and maid bills across four roommates usually takes 40 minutes of spreadsheet work.',
      worry: 'All roommates need to accept the split link without friction on day one.',
    },
    {
      id: 'seed_tester_3',
      email: 'tester3@testnest.dev',
      username: 'ananya_dev',
      name: 'Ananya Deshmukh',
      city: 'Mumbai',
      state: 'Maharashtra',
      ageGroup: 'AGE_25_34' as const,
      profession: 'SOFTWARE_IT' as const,
      lifeStage: 'WORKING_PROFESSIONAL' as const,
      reaction: 'USE' as const,
      disappointment: 'VERY_DISAPPOINTED' as const,
      payBand: 'INR_100_499' as const,
      helpful: true as boolean | null,
      notifyAtLaunch: true,
      mainBenefit: 'One-tap monthly UPI settlement for recurring flat expenses.',
      problemSolved:
        'Manually remembering who paid the Wi-Fi and water purifier bills leads to missed reimbursements every month.',
      worry: 'Auto-parsing SMS or UPI receipts must respect privacy and avoid false positives.',
    },
    {
      id: 'seed_tester_4',
      email: 'tester4@testnest.dev',
      username: 'vikram_mba',
      name: 'Vikram Rao',
      city: 'Bengaluru',
      state: 'Karnataka',
      ageGroup: 'AGE_25_34' as const,
      profession: 'BUSINESS_SALES' as const,
      lifeStage: 'WORKING_PROFESSIONAL' as const,
      reaction: 'MAYBE' as const,
      disappointment: 'SOMEWHAT_DISAPPOINTED' as const,
      payBand: 'FREE_ONLY' as const,
      helpful: null as boolean | null,
      notifyAtLaunch: false,
      mainBenefit: 'Cleaner UI than Splitwise for recurring Indian UPI households.',
      problemSolved:
        'Splitwise works fine for trips, though recurring monthly flat rent and maid expenses feel cluttered.',
      worry:
        'Switching our existing flat group off Splitwise requires an easy import or clear speed win.',
    },
  ];

  for (const t of extraTesters) {
    const user = await db.user.upsert({
      where: { email: t.email },
      update: {},
      create: {
        id: t.id,
        email: t.email,
        emailVerified: true,
        username: t.username,
        name: t.name,
        role: 'TESTER',
        onboardingCompleted: true,
        consentAt: new Date(),
        profile: {
          create: {
            ageGroup: t.ageGroup,
            city: t.city,
            state: t.state,
            profession: t.profession,
            lifeStage: t.lifeStage,
            interests: ['FINTECH', 'SAAS'],
            problems: ['SAVING_MONEY', 'PRODUCTIVITY'],
          },
        },
      },
    });

    await db.reaction.upsert({
      where: {
        ideaId_userId_versionNumber: {
          ideaId: idea.id,
          userId: user.id,
          versionNumber: 1,
        },
      },
      update: {},
      create: {
        ideaId: idea.id,
        userId: user.id,
        versionNumber: 1,
        value: t.reaction,
      },
    });

    const contentHash = crypto
      .createHash('sha256')
      .update(`${t.problemSolved}||${t.worry}`)
      .digest('hex');

    await db.review.upsert({
      where: {
        ideaId_testerId_versionNumber: {
          ideaId: idea.id,
          testerId: user.id,
          versionNumber: 1,
        },
      },
      update: {},
      create: {
        ideaId: idea.id,
        testerId: user.id,
        versionNumber: 1,
        problemSolved: t.problemSolved,
        payBand: t.payBand,
        worry: t.worry,
        disappointment: t.disappointment,
        mainBenefit: t.mainBenefit,
        notifyAtLaunch: t.notifyAtLaunch,
        durationSeconds: 95,
        contentHash,
        helpful: t.helpful,
      },
    });
  }

  // Also ensure demo_tester has a seeded reaction + review on seed_idea_1
  await db.reaction.upsert({
    where: {
      ideaId_userId_versionNumber: {
        ideaId: idea.id,
        userId: tester.id,
        versionNumber: 1,
      },
    },
    update: {},
    create: {
      ideaId: idea.id,
      userId: tester.id,
      versionNumber: 1,
      value: 'USE',
    },
  });

  const priyaHash = crypto
    .createHash('sha256')
    .update('priya-seed-khatasplit-review')
    .digest('hex');
  await db.review.upsert({
    where: {
      ideaId_testerId_versionNumber: {
        ideaId: idea.id,
        testerId: tester.id,
        versionNumber: 1,
      },
    },
    update: {},
    create: {
      ideaId: idea.id,
      testerId: tester.id,
      versionNumber: 1,
      problemSolved:
        'Splitting recurring apartment rent and utility UPI transfers with flatmates takes tedious manual follow-up.',
      payBand: 'INR_1_99',
      worry:
        'I want clarity on whether all flatmates need to install the app or can pay via UPI link.',
      disappointment: 'VERY_DISAPPOINTED',
      mainBenefit: 'Automated recurring UPI circles built specifically for Indian flatmates.',
      notifyAtLaunch: true,
      durationSeconds: 110,
      contentHash: priyaHash,
      helpful: true,
    },
  });

  await computeMatchesForIdea(idea.id);

  await db.aiSummary.upsert({
    where: {
      ideaId_versionNumber: {
        ideaId: idea.id,
        versionNumber: 1,
      },
    },
    update: {},
    create: {
      ideaId: idea.id,
      versionNumber: 1,
      content: {
        topLikes: [
          'Recurring flat expense automation removes monthly WhatsApp reminders.',
          'One-tap monthly UPI settlement fits Indian roommate workflows.',
          'Feels cleaner than generic trip splitters for rent, Wi-Fi, and maid bills.',
        ],
        topWorries: [
          'Every flatmate must join early without friction on day one.',
          'Auto-parsing UPI/SMS alerts needs strict privacy guardrails.',
          'Migrating existing Splitwise balances into a flat circle must be effortless.',
        ],
        topFeatureWishes: [
          'Pay via UPI web link for roommates who have not installed the app.',
          'CSV or screenshot import from existing Splitwise groups.',
          'Auto-reminder scheduling on salary day (1st–5th of the month).',
        ],
        whatToFixFirst: [
          'Let roommates settle split requests via a lightweight UPI link without mandatory signup.',
          'Add clear privacy controls explaining what transaction text stays on-device.',
          'Include a 60-second Splitwise balance import flow during flat circle creation.',
        ],
        reviewCountUsed: 4,
      },
    },
  });

  const existingAiReport = await db.aiReport.findFirst({
    where: { ideaId: idea.id, status: 'DONE' },
  });
  if (!existingAiReport) {
    await db.aiReport.create({
      data: {
        ideaId: idea.id,
        status: 'DONE',
        sources: [
          {
            title: 'NPCI UPI Product Statistics',
            url: 'https://www.npci.org.in/what-we-do/upi/product-statistics',
            snippet: 'Monthly UPI transaction volumes and P2P adoption metrics across India.',
          },
          {
            title: 'Splitwise Pricing & Free Tier Limits Overview',
            url: 'https://www.splitwise.com/pro',
            snippet: 'Splitwise introduced daily expense caps for non-Pro users globally.',
          },
        ],
        content: {
          disclaimer:
            'AI estimate based on public web sources. Treat it as a starting point; the human report is the real signal.',
          suggestedPositioning:
            'Position KhataSplit as the UPI-native replacement for Splitwise built exclusively for recurring flatmate bills — settle once on salary day via UPI link with zero daily entry caps.',
          competitors: [
            {
              name: 'Splitwise',
              summary:
                'Dominant global expense tracker, now gating unlimited daily entries behind a paid subscription tier.',
              sourceUrl: 'https://www.splitwise.com/pro',
            },
          ],
          marketTrends: [
            {
              finding:
                'UPI continues rapid P2P adoption among urban Indian renters who already settle rent and utilities over instant bank transfers.',
              sourceUrl: 'https://www.npci.org.in/what-we-do/upi/product-statistics',
            },
            {
              finding:
                'Exact metro flatmate-circle churn rate for Indian shared housing apps. (No reliable source found)',
              sourceUrl: null,
            },
          ],
          pricingBenchmarks: [
            {
              insight:
                'Global split-expense tools charge monthly subscriptions, creating resistance among cost-sensitive Indian students and early-career roommates.',
              sourceUrl: 'https://www.splitwise.com/pro',
            },
          ],
          keyRisks: [
            {
              risk: 'Roommate network effect: if even one flatmate refuses another app, the group reverts to WhatsApp + GPay.',
              sourceUrl: null,
            },
          ],
        },
      },
    });
  }

  // Seed a PROTOTYPE track idea so check-ins, /tests, and Retention Funnel work out of the box
  const protoJoinedAt = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
  const protoDayMs = 24 * 60 * 60 * 1000;

  const prototypeIdea = await db.idea.upsert({
    where: { id: 'seed_idea_2' },
    update: {},
    create: {
      id: 'seed_idea_2',
      founderId: founder.id,
      title: 'PulseStandup — 60-Second Async Voice Standups',
      pitch: 'Replace daily 15-minute video calls with crisp 60-second async voice check-ins.',
      problem:
        'Distributed engineering squads lose deep-work blocks every morning to timezone-heavy sync standups.',
      howItWorks:
        'Record a 60-second update in Slack or web; AI groups blockers for the team lead before noon.',
      category: 'SAAS',
      stage: 'PROTOTYPE_READY',
      track: 'PROTOTYPE',
      durationDays: 30,
      prototypeType: 'WEBSITE',
      prototypeUrl: 'https://example.com/pulsestandup-demo',
      visibility: 'PUBLIC',
      status: 'LIVE',
      payMode: 'MONTHLY',
      startsAt: new Date(Date.now() - 20 * protoDayMs),
      endsAt: new Date(Date.now() + 10 * protoDayMs),
      target: {
        create: {
          ageGroups: ['AGE_25_34', 'AGE_35_44'],
          professions: ['SOFTWARE_IT', 'DESIGN_CREATIVE', 'BUSINESS_SALES'],
          lifeStages: ['EARLY_CAREER', 'WORKING_PROFESSIONAL'],
          interests: ['SAAS', 'AI_ML'],
          problems: ['PRODUCTIVITY'],
          cities: ['Pune', 'Bengaluru', 'Mumbai'],
        },
      },
      versions: {
        create: {
          number: 1,
          snapshot: {
            title: 'PulseStandup — 60-Second Async Voice Standups',
            pitch:
              'Replace daily 15-minute video calls with crisp 60-second async voice check-ins.',
          },
        },
      },
    },
  });

  await computeMatchesForIdea(prototypeIdea.id);

  // Demo tester joined 8 days ago -> Week 1 check-in is DUE right now in /tests
  const demoJoinedAt = new Date(Date.now() - 8 * protoDayMs);
  await db.testParticipation.upsert({
    where: {
      ideaId_testerId_versionNumber: {
        ideaId: prototypeIdea.id,
        testerId: tester.id,
        versionNumber: 1,
      },
    },
    update: {},
    create: {
      ideaId: prototypeIdea.id,
      testerId: tester.id,
      versionNumber: 1,
      joinedAt: demoJoinedAt,
      status: 'ACTIVE',
      checkIns: {
        create: [
          { number: 1, dueAt: new Date(demoJoinedAt.getTime() + 7 * protoDayMs) },
          { number: 2, dueAt: new Date(demoJoinedAt.getTime() + 14 * protoDayMs) },
          { number: 3, dueAt: new Date(demoJoinedAt.getTime() + 30 * protoDayMs) },
        ],
      },
    },
  });

  // seed_tester_2 completed Week 1 + Week 2; seed_tester_3 completed Week 1
  await db.testParticipation.upsert({
    where: {
      ideaId_testerId_versionNumber: {
        ideaId: prototypeIdea.id,
        testerId: 'seed_tester_2',
        versionNumber: 1,
      },
    },
    update: {},
    create: {
      ideaId: prototypeIdea.id,
      testerId: 'seed_tester_2',
      versionNumber: 1,
      joinedAt: protoJoinedAt,
      status: 'ACTIVE',
      checkIns: {
        create: [
          {
            number: 1,
            dueAt: new Date(protoJoinedAt.getTime() + 7 * protoDayMs),
            completedAt: new Date(protoJoinedAt.getTime() + 7 * protoDayMs),
            usedThisWeek: true,
            frequency: 'DAILY',
            disappointment: 'VERY_DISAPPOINTED',
            whatChanged: 'Saved two hours of morning calendar clutter across our 6-person pod.',
            fixFirst: 'Add keyboard shortcut to record directly from the browser popup.',
          },
          {
            number: 2,
            dueAt: new Date(protoJoinedAt.getTime() + 14 * protoDayMs),
            completedAt: new Date(protoJoinedAt.getTime() + 14 * protoDayMs),
            usedThisWeek: true,
            frequency: 'FEW_TIMES_A_WEEK',
            disappointment: 'VERY_DISAPPOINTED',
            whatChanged: 'Blockers digest in Slack kept async handoffs clear without a call.',
            fixFirst: 'Allow 1.5x playback speed for long voice notes.',
          },
          {
            number: 3,
            dueAt: new Date(protoJoinedAt.getTime() + 30 * protoDayMs),
          },
        ],
      },
    },
  });

  await db.testParticipation.upsert({
    where: {
      ideaId_testerId_versionNumber: {
        ideaId: prototypeIdea.id,
        testerId: 'seed_tester_3',
        versionNumber: 1,
      },
    },
    update: {},
    create: {
      ideaId: prototypeIdea.id,
      testerId: 'seed_tester_3',
      versionNumber: 1,
      joinedAt: protoJoinedAt,
      status: 'ACTIVE',
      checkIns: {
        create: [
          {
            number: 1,
            dueAt: new Date(protoJoinedAt.getTime() + 7 * protoDayMs),
            completedAt: new Date(protoJoinedAt.getTime() + 8 * protoDayMs),
            usedThisWeek: true,
            frequency: 'ONCE',
            disappointment: 'SOMEWHAT_DISAPPOINTED',
            whatChanged: 'Recorded one Friday recap instead of typing bullet points.',
            fixFirst: 'Improve transcript accuracy for Indian English product terms.',
          },
          {
            number: 2,
            dueAt: new Date(protoJoinedAt.getTime() + 14 * protoDayMs),
          },
          {
            number: 3,
            dueAt: new Date(protoJoinedAt.getTime() + 30 * protoDayMs),
          },
        ],
      },
    },
  });

  console.info('Seed skeleton completed:', {
    badges: badges.length,
    founder: founder.username,
    tester: tester.username,
    idea: idea.id,
    prototypeIdea: prototypeIdea.id,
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
