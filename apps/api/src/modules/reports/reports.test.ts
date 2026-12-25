import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { testOutbox } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';

describe('M7 Founder Dashboard, Human Report & Public Share Links', () => {
  const app = createApp();
  const createdEmails: string[] = [];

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

  async function onboardUser(prefix: string, role: 'FOUNDER' | 'TESTER') {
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

    const msg = testOutbox.find((m) => m.to === email);
    const token = new URL(msg!.actionUrl).searchParams.get('token')!;
    await agent.post('/api/v1/auth/verify-email').send({ token });

    const onboard = await agent.put('/api/v1/me/onboarding').send({
      role,
      username,
      ageGroup: 'AGE_25_34',
      city: 'Pune',
      state: 'Maharashtra',
      profession: 'SOFTWARE_IT',
      lifeStage: 'WORKING_PROFESSIONAL',
      interests: ['FINTECH'],
      problems: ['SAVING_MONEY'],
    });
    expect(onboard.status).toBe(200);

    return { agent, userId: onboard.body.user.id as string, username };
  }

  it('serves founder dashboard, human report, and anonymous public share links with revocation', async () => {
    const [founder, tester] = await Promise.all([
      onboardUser('m7_fnd', 'FOUNDER'),
      onboardUser('m7_tst', 'TESTER'),
    ]);

    const createRes = await founder.agent.post('/api/v1/ideas').send({
      title: 'SplitCircle M7',
      pitch: 'Shared UPI ledger for flatmates and study groups.',
      problem: 'Flatmates lose track of shared monthly bills across cash and UPI.',
      howItWorks: 'Tracks recurring splits and sends a single monthly UPI settle link.',
      category: 'FINTECH',
      stage: 'BUILDING',
      track: 'THEORY',
      durationDays: 14,
      visibility: 'PUBLIC',
      target: {
        ageGroups: [],
        professions: [],
        lifeStages: [],
        interests: [],
        problems: [],
        cities: [],
      },
    });
    expect(createRes.status).toBe(201);
    const ideaId = createRes.body.idea.id as string;
    await founder.agent.post(`/api/v1/ideas/${ideaId}/publish`);

    await tester.agent.post(`/api/v1/ideas/${ideaId}/reactions`).send({ value: 'USE' });
    const revRes = await tester.agent.post(`/api/v1/ideas/${ideaId}/reviews`).send({
      problemSolved:
        'Tracking shared groceries, electricity, and maid bills across roommates every month.',
      payBand: 'INR_100_499',
      worry: 'Roommates need a fast settle flow without downloading a heavy mobile app.',
      disappointment: 'VERY_DISAPPOINTED',
      mainBenefit: 'Zero-effort monthly bill reconciliation',
      notifyAtLaunch: true,
      durationSeconds: 75,
      answers: [],
    });
    expect(revRes.status).toBe(201);

    // 1. Founder dashboard shows live stats
    const dashRes = await founder.agent.get('/api/v1/me/dashboard');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.totals.totalReviews).toBe(1);
    const dashIdea = (
      dashRes.body.ideas as Array<{
        id: string;
        stats: { veryDisappointedPct: number; notifyAtLaunchCount: number };
      }>
    ).find((i) => i.id === ideaId);
    expect(dashIdea?.stats.veryDisappointedPct).toBe(100);
    expect(dashIdea?.stats.notifyAtLaunchCount).toBe(1);

    // 2. Non-founder blocked from private founder report; founder gets full report with tester names
    const forbiddenReport = await tester.agent.get(`/api/v1/ideas/${ideaId}/report`);
    expect(forbiddenReport.status).toBe(403);

    const reportRes = await founder.agent.get(`/api/v1/ideas/${ideaId}/report`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.report.headline.veryDisappointedPct).toBe(100);
    expect(reportRes.body.report.topQuotes[0].tester.username).toBe(tester.username);

    // 3. Public share link works without auth and hides tester identities until revoked
    const createLinkRes = await founder.agent.post(`/api/v1/ideas/${ideaId}/share-link`).send({});
    expect(createLinkRes.status).toBe(201);
    const { id: linkId, token } = createLinkRes.body.shareLink as { id: string; token: string };

    const publicRes = await request(app).get(`/api/v1/r/${token}`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.report.topQuotes[0].tester).toBeNull();
    expect(publicRes.body.report.shareLinks).toBeUndefined();

    const revokeRes = await founder.agent.delete(`/api/v1/share-links/${linkId}`);
    expect(revokeRes.status).toBe(200);

    const afterRevoke = await request(app).get(`/api/v1/r/${token}`);
    expect(afterRevoke.status).toBe(404);
  }, 45000);
});
