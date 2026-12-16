import { afterAll, describe, expect, it } from 'vitest';
import { CREDITS } from '@testnest/shared';
import { prisma } from './lib/prisma.js';

describe('Database schema & full-text search', () => {
  const testEmail = `schema-test-${Date.now()}@testnest.dev`;
  let createdUserId: string | null = null;

  afterAll(async () => {
    if (createdUserId) {
      await prisma.user.delete({ where: { id: createdUserId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  it('has all core tables migrated in PostgreSQL', async () => {
    const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
    `;
    const tableNames = new Set(tables.map((t) => t.tablename));

    const expectedTables = [
      'User',
      'Account',
      'RefreshToken',
      'EmailToken',
      'Profile',
      'Idea',
      'IdeaTarget',
      'IdeaVersion',
      'IdeaMedia',
      'CustomQuestion',
      'IdeaMatch',
      'IdeaView',
      'ConfidentialityAcceptance',
      'Reaction',
      'Review',
      'CustomAnswer',
      'TestParticipation',
      'CheckIn',
      'IterationUpdate',
      'AiSummary',
      'AiReport',
      'ShareLink',
      'Follow',
      'Notification',
      'Badge',
      'UserBadge',
      'Perk',
      'UserPerk',
      'IdeaOfTheDay',
      'CreditLedger',
      'Payment',
      'InvestorApplication',
      'IntroRequest',
      'Comment',
      'CommentVote',
      'ContentReport',
    ];

    for (const tableName of expectedTables) {
      expect(tableNames.has(tableName)).toBe(true);
    }
  });

  it('creates relational records and populates generated tsvector columns', async () => {
    const user = await prisma.user.create({
      data: {
        email: testEmail,
        username: `schema_user_${Date.now()}`,
        name: 'Vikram Deshmukh',
        role: 'BOTH',
        onboardingCompleted: true,
        profile: {
          create: {
            ageGroup: 'AGE_25_34',
            city: 'Pune',
            state: 'Maharashtra',
            profession: 'SOFTWARE_IT',
            lifeStage: 'WORKING_PROFESSIONAL',
            interests: ['FINTECH', 'SAAS'],
            problems: ['PRODUCTIVITY'],
          },
        },
        creditLedger: {
          create: {
            amount: CREDITS.SIGNUP_BONUS,
            reason: 'SIGNUP_BONUS',
          },
        },
        ideas: {
          create: {
            title: 'SolarGrid Micro-Inverter Monitor',
            pitch: 'Track rooftop solar output in real time for Pune apartments.',
            problem: 'Homeowners lack clear alerts when solar inverters drop efficiency.',
            howItWorks: 'Plugs into inverter telemetry and sends WhatsApp/email alerts.',
            category: 'SUSTAINABILITY',
            stage: 'BUILDING',
            track: 'THEORY',
            durationDays: 14,
          },
        },
      },
      include: {
        profile: true,
        creditLedger: true,
        ideas: true,
      },
    });

    createdUserId = user.id;

    expect(user.profile?.city).toBe('Pune');
    expect(user.creditLedger[0]?.amount).toBe(6);
    expect(user.ideas).toHaveLength(1);

    const matchedUsers = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "User"
      WHERE id = ${user.id}
        AND "searchVector" @@ to_tsquery('simple', 'Vikram')
    `;
    expect(matchedUsers).toHaveLength(1);

    const matchedIdeas = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "Idea"
      WHERE "founderId" = ${user.id}
        AND "searchVector" @@ to_tsquery('english', 'solar & inverter')
    `;
    expect(matchedIdeas).toHaveLength(1);
  });
});
