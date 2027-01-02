import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { testOutbox } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';

describe('Matching, Feed & Private Confidentiality (/api/v1/feed, /ideas/:id/*)', () => {
  const app = createApp();
  const createdEmails: string[] = [];

  beforeAll(async () => {
    await prisma.idea.deleteMany({ where: { isDemoContent: false } });
  });

  beforeEach(() => {
    testOutbox.length = 0;
  });

  afterAll(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await prisma.$disconnect();
  });

  async function onboardUser(
    prefix: string,
    profile: {
      role: 'FOUNDER' | 'TESTER' | 'BOTH';
      ageGroup: 'AGE_18_24' | 'AGE_25_34' | 'AGE_45_54';
      city: string;
      state: string;
      profession: 'SOFTWARE_IT' | 'HEALTHCARE';
      lifeStage: 'WORKING_PROFESSIONAL' | 'RETIRED';
      interests: Array<'FINTECH' | 'SAAS' | 'AGRITECH'>;
      problems: Array<'SAVING_MONEY' | 'PRODUCTIVITY' | 'PARENTING'>;
    },
  ) {
    const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@testnest.dev`;
    const username =
      `${prefix.slice(0, 8)}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`.toLowerCase();
    createdEmails.push(email);

    const agent = request.agent(app);
    await agent.post('/api/v1/auth/signup').send({
      name: prefix,
      email,
      password: 'Password123!',
      acceptedTerms: true,
    });

    const outboxMsg = testOutbox.find((m) => m.to === email);
    const token = new URL(outboxMsg!.actionUrl).searchParams.get('token')!;
    await agent.post('/api/v1/auth/verify-email').send({ token });

    const onboard = await agent.put('/api/v1/me/onboarding').send({
      username,
      ...profile,
    });
    expect(onboard.status).toBe(200);

    return { agent, userId: onboard.body.user.id as string, username };
  }

  it('computes matches on publish & profile update, enforces private terms, and tracks viewers', async () => {
    const [founder, matchedTester, mismatchedTester] = await Promise.all([
      onboardUser('match_founder', {
        role: 'FOUNDER',
        ageGroup: 'AGE_25_34',
        city: 'Pune',
        state: 'Maharashtra',
        profession: 'SOFTWARE_IT',
        lifeStage: 'WORKING_PROFESSIONAL',
        interests: ['FINTECH'],
        problems: ['SAVING_MONEY'],
      }),
      onboardUser('matched_tester', {
        role: 'TESTER',
        ageGroup: 'AGE_25_34',
        city: 'Pune',
        state: 'Maharashtra',
        profession: 'SOFTWARE_IT',
        lifeStage: 'WORKING_PROFESSIONAL',
        interests: ['FINTECH', 'SAAS'],
        problems: ['SAVING_MONEY', 'PRODUCTIVITY'],
      }),
      onboardUser('mismatch_tester', {
        role: 'TESTER',
        ageGroup: 'AGE_45_54',
        city: 'Pune',
        state: 'Maharashtra',
        profession: 'HEALTHCARE',
        lifeStage: 'RETIRED',
        interests: ['AGRITECH'],
        problems: ['PARENTING'],
      }),
    ]);

    // Founder creates & publishes a PRIVATE Fintech idea + a PUBLIC Fintech idea
    const createPrivate = await founder.agent.post('/api/v1/ideas').send({
      title: 'SecretFin UPI Vault',
      pitch: 'Confidential automated tax vault for Indian salaried engineers.',
      problem:
        'Salaried engineers forget quarterly advance tax and get hit with penalties every March.',
      howItWorks:
        'Auto-sweeps estimated tax from each UPI salary credit into a liquid mutual fund.',
      category: 'FINTECH',
      stage: 'BUILDING',
      track: 'THEORY',
      durationDays: 14,
      visibility: 'PRIVATE',
      target: {
        ageGroups: ['AGE_25_34'],
        professions: ['SOFTWARE_IT'],
        lifeStages: ['WORKING_PROFESSIONAL'],
        interests: ['FINTECH'],
        problems: ['SAVING_MONEY'],
        cities: ['Pune'],
      },
    });
    expect(createPrivate.status).toBe(201);
    const privateId = createPrivate.body.idea.id as string;
    await founder.agent.post(`/api/v1/ideas/${privateId}/publish`);

    const createPublic = await founder.agent.post('/api/v1/ideas').send({
      title: 'PublicAgri Price Ticker',
      pitch: 'Live mandi rates in Marathi and Hindi for small farms.',
      problem: 'Small farmers sell below mandi rate because they lack real-time price updates.',
      howItWorks: 'Sends daily WhatsApp voice notes with nearby APMC mandi prices.',
      category: 'AGRITECH',
      stage: 'JUST_AN_IDEA',
      track: 'THEORY',
      durationDays: 7,
      visibility: 'PUBLIC',
      target: {
        ageGroups: ['AGE_45_54'],
        professions: ['HEALTHCARE'],
        lifeStages: ['RETIRED'],
        interests: ['AGRITECH'],
        problems: ['PARENTING'],
        cities: ['Pune'],
      },
    });
    const publicId = createPublic.body.idea.id as string;
    await founder.agent.post(`/api/v1/ideas/${publicId}/publish`);

    // 1. Matched tester sees SecretFin in matched feed; PublicAgri appears in fallback ("More to explore")
    const matchedFeed = await matchedTester.agent.get('/api/v1/feed/matched');
    expect(matchedFeed.status).toBe(200);
    const matchedIds = (matchedFeed.body.matched as Array<{ id: string }>).map((i) => i.id);
    const fallbackIds = (matchedFeed.body.fallback as Array<{ id: string }>).map((i) => i.id);
    expect(matchedIds).toContain(privateId);
    expect(matchedIds).not.toContain(publicId);
    expect(fallbackIds).toContain(publicId);

    // 2. Mismatched tester does NOT see SecretFin in feed and gets 403 on detail
    const mismatchFeed = await mismatchedTester.agent.get('/api/v1/feed/matched');
    const mismatchIds = (mismatchFeed.body.matched as Array<{ id: string }>).map((i) => i.id);
    const mismatchFallbackIds = (mismatchFeed.body.fallback as Array<{ id: string }>).map(
      (i) => i.id,
    );
    expect(mismatchIds).not.toContain(privateId);
    expect(mismatchFallbackIds).not.toContain(privateId);

    const forbiddenDetail = await mismatchedTester.agent.get(`/api/v1/ideas/${privateId}`);
    expect(forbiddenDetail.status).toBe(403);

    // 3. Matched tester sees locked preview until accepting confidentiality terms
    const lockedRes = await matchedTester.agent.get(`/api/v1/ideas/${privateId}`);
    expect(lockedRes.status).toBe(200);
    expect(lockedRes.body.locked).toBe(true);
    expect(lockedRes.body.idea).toBeUndefined();
    expect(lockedRes.body.preview.title).toBe('SecretFin UPI Vault');
    const lockedJson = JSON.stringify(lockedRes.body);
    expect(lockedJson).not.toContain('Confidential automated tax vault');
    expect(lockedJson).not.toContain('advance tax');
    expect(lockedJson).not.toContain('Auto-sweeps');

    const acceptRes = await matchedTester.agent.post(`/api/v1/ideas/${privateId}/accept-terms`);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.accepted).toBe(true);

    const unlockedRes = await matchedTester.agent.get(`/api/v1/ideas/${privateId}`);
    expect(unlockedRes.status).toBe(200);
    expect(unlockedRes.body.locked).toBe(false);
    expect(unlockedRes.body.idea.problem).toContain('advance tax');

    // 4. Founder sees viewer list; non-founder gets 403
    const nonFounderViewers = await matchedTester.agent.get(`/api/v1/ideas/${privateId}/viewers`);
    expect(nonFounderViewers.status).toBe(403);

    const viewersRes = await founder.agent.get(`/api/v1/ideas/${privateId}/viewers`);
    expect(viewersRes.status).toBe(200);
    expect(viewersRes.body.viewers).toHaveLength(1);
    expect(viewersRes.body.viewers[0].user.id).toBe(matchedTester.userId);
    expect(viewersRes.body.viewers[0].acceptedTermsAt).toBeTruthy();

    // 5. Updating mismatched tester's profile recomputes matches automatically
    const updateRes = await mismatchedTester.agent.put('/api/v1/me/profile').send({
      role: 'TESTER',
      username: mismatchedTester.username,
      ageGroup: 'AGE_25_34',
      city: 'Pune',
      state: 'Maharashtra',
      profession: 'SOFTWARE_IT',
      lifeStage: 'WORKING_PROFESSIONAL',
      interests: ['FINTECH'],
      problems: ['SAVING_MONEY'],
    });
    expect(updateRes.status).toBe(200);

    const updatedFeed = await mismatchedTester.agent.get('/api/v1/feed/matched');
    const updatedMatchedIds = (updatedFeed.body.matched as Array<{ id: string }>).map((i) => i.id);
    expect(updatedMatchedIds).toContain(privateId);
  }, 45000);
});
