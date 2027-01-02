import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { resetDemoData } from '../../lib/demoSeed.js';
import { testOutbox } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';

describe('L3 Security, Write-Route Auth & Demo Mode Isolation', () => {
  const app = createApp();
  const createdEmails: string[] = [];
  const createdIdeaIds: string[] = [];
  let prevDemoMode: string | undefined;

  beforeAll(async () => {
    // Wake Neon compute cleanly before timed test cases run.
    await prisma.$queryRaw`SELECT 1`;
  }, 45000);

  beforeEach(() => {
    testOutbox.length = 0;
    prevDemoMode = process.env.DEMO_MODE;
  });

  afterEach(() => {
    if (prevDemoMode === undefined) {
      delete process.env.DEMO_MODE;
    } else {
      process.env.DEMO_MODE = prevDemoMode;
    }
    delete process.env.ENABLE_DEMO_RATE_LIMIT_TEST;
  });

  afterAll(async () => {
    await prisma.idea.deleteMany({
      where: {
        OR: [{ isDemoContent: true }, { id: { in: createdIdeaIds } }],
      },
    });
    await prisma.user.deleteMany({
      where: {
        OR: [{ email: { in: createdEmails } }, { isDemo: true }],
      },
    });
    await prisma.$disconnect();
  });

  async function signupUser(prefix: string, verify = true, onboard = true) {
    const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@testnest.dev`;
    const username =
      `${prefix.slice(0, 7)}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`.toLowerCase();
    createdEmails.push(email);

    const agent = request.agent(app);
    const signupRes = await agent.post('/api/v1/auth/signup').send({
      name: prefix,
      email,
      password: 'Password123!',
      acceptedTerms: true,
    });
    expect(signupRes.status).toBe(201);

    if (verify) {
      const msg = testOutbox.find((m) => m.to === email);
      const token = new URL(msg!.actionUrl).searchParams.get('token')!;
      const verRes = await agent.post('/api/v1/auth/verify-email').send({ token });
      expect(verRes.status).toBe(200);
    }

    if (onboard && verify) {
      const onboardRes = await agent.put('/api/v1/me/onboarding').send({
        role: 'BOTH',
        username,
        ageGroup: 'AGE_25_34',
        city: 'Bengaluru',
        state: 'Karnataka',
        profession: 'SOFTWARE_IT',
        lifeStage: 'WORKING_PROFESSIONAL',
        interests: ['SAAS', 'FINTECH'],
        problems: ['PRODUCTIVITY', 'SAVING_MONEY'],
      });
      expect(onboardRes.status).toBe(200);
    }

    return { agent, email, username, userId: signupRes.body.user.id as string };
  }

  it('rejects unauthenticated guests with 401 on every protected write and Choice 1 gated read route', async () => {
    const writeRoutes: Array<{ method: 'post' | 'put' | 'patch' | 'delete'; path: string }> = [
      { method: 'post', path: '/api/v1/auth/resend-verification' },
      { method: 'put', path: '/api/v1/me/onboarding' },
      { method: 'put', path: '/api/v1/me/profile' },
      { method: 'delete', path: '/api/v1/me' },
      { method: 'post', path: '/api/v1/uploads/sign' },
      { method: 'post', path: '/api/v1/ideas' },
      { method: 'put', path: '/api/v1/ideas/fake-id' },
      { method: 'post', path: '/api/v1/ideas/fake-id/publish' },
      { method: 'post', path: '/api/v1/ideas/fake-id/close' },
      { method: 'delete', path: '/api/v1/ideas/fake-id' },
      { method: 'post', path: '/api/v1/ideas/fake-id/accept-terms' },
      { method: 'post', path: '/api/v1/ideas/fake-id/reactions' },
      { method: 'post', path: '/api/v1/ideas/fake-id/prototype-click' },
      { method: 'post', path: '/api/v1/ideas/fake-id/reviews' },
      { method: 'patch', path: '/api/v1/reviews/fake-id/helpful' },
      { method: 'post', path: '/api/v1/ideas/fake-id/comments' },
      { method: 'patch', path: '/api/v1/comments/fake-id' },
      { method: 'delete', path: '/api/v1/comments/fake-id' },
      { method: 'post', path: '/api/v1/comments/fake-id/vote' },
      { method: 'delete', path: '/api/v1/comments/fake-id/vote' },
      { method: 'post', path: '/api/v1/ideas/fake-id/join' },
      { method: 'post', path: '/api/v1/checkins/fake-id' },
      { method: 'post', path: '/api/v1/ideas/fake-id/ai-summary' },
      { method: 'post', path: '/api/v1/ideas/fake-id/ai-report' },
      { method: 'post', path: '/api/v1/ideas/fake-id/share-link' },
      { method: 'delete', path: '/api/v1/share-links/fake-id' },
      { method: 'post', path: '/api/v1/content-reports' },
      { method: 'post', path: '/api/v1/notifications/read' },
      { method: 'patch', path: '/api/v1/admin/reports/fake-id' },
      { method: 'post', path: '/api/v1/admin/demo-reset' },
    ];

    for (const route of writeRoutes) {
      const res = await request(app)[route.method](route.path).send({});
      expect(res.status, `${route.method.toUpperCase()} ${route.path} should return 401`).toBe(401);
    }

    // Choice 1 login-gated read routes
    for (const getPath of [
      '/api/v1/ideas',
      '/api/v1/ideas/fake-id',
      '/api/v1/search?q=upi',
      '/api/v1/users/demo_founder',
      '/api/v1/feed/matched',
    ]) {
      const res = await request(app).get(getPath);
      expect(res.status, `GET ${getPath} should return 401`).toBe(401);
    }
  });

  it('requires verified email on all content-creation write routes', async () => {
    const unverified = await signupUser('l3_unver', false, false);

    const ideaPayload = {
      title: 'Unverified Founder Idea',
      pitch: 'Testing email verification guard cleanly across routes.',
      problem: 'Unverified accounts must verify before creating platform content.',
      howItWorks: 'Verified gate rejects unverified content creation writes.',
      category: 'SAAS',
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
    };

    const gatedCalls: Array<Promise<request.Response>> = [
      unverified.agent.post('/api/v1/uploads/sign').send({ resourceType: 'image' }),
      unverified.agent.post('/api/v1/ideas').send(ideaPayload),
      unverified.agent.post('/api/v1/ideas/fake-id/publish').send({}),
      unverified.agent.post('/api/v1/ideas/fake-id/reactions').send({ value: 'USE' }),
      unverified.agent.post('/api/v1/ideas/fake-id/reviews').send({
        problemSolved: 'Long enough valid problem solved explanation over forty chars.',
        payBand: 'INR_100_499',
        worry: 'Long enough valid worry explanation over forty characters total.',
        disappointment: 'VERY_DISAPPOINTED',
        mainBenefit: 'Helpful clear benefit summary.',
        notifyAtLaunch: false,
        durationSeconds: 60,
        answers: [],
      }),
      unverified.agent.post('/api/v1/ideas/fake-id/comments').send({ body: 'Should be blocked' }),
      unverified.agent.post('/api/v1/ideas/fake-id/join').send({}),
      unverified.agent.post('/api/v1/checkins/fake-id').send({
        usedThisWeek: true,
        frequency: 'DAILY',
        disappointment: 'VERY_DISAPPOINTED',
        whatChanged: 'Updated cleanly',
        fixFirst: 'Nothing major',
        reaction: 'USE',
      }),
    ];

    const responses = await Promise.all(gatedCalls);
    for (const res of responses) {
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('EMAIL_NOT_VERIFIED');
    }
  });

  it('locks demo-login when DEMO_MODE is false and blocks restricted demo endpoints when true', async () => {
    process.env.DEMO_MODE = 'false';
    const providersOff = await request(app).get('/api/v1/auth/providers');
    expect(providersOff.status).toBe(200);
    expect(providersOff.body.demoMode).toBe(false);

    const offLogin = await request(app).post('/api/v1/auth/demo-login').send({ as: 'founder' });
    expect(offLogin.status).toBe(404);

    process.env.DEMO_MODE = 'true';
    const providersOn = await request(app).get('/api/v1/auth/providers');
    expect(providersOn.status).toBe(200);
    expect(providersOn.body.demoMode).toBe(true);

    const founderAgent = request.agent(app);
    const demoRes = await founderAgent.post('/api/v1/auth/demo-login').send({ as: 'founder' });
    expect(demoRes.status).toBe(200);
    expect(demoRes.body.user.isDemo).toBe(true);
    expect(demoRes.body.user.username).toBe('demo_founder');

    const restrictedCalls: Array<Promise<request.Response>> = [
      founderAgent.put('/api/v1/me/onboarding').send({}),
      founderAgent.put('/api/v1/me/profile').send({}),
      founderAgent.get('/api/v1/me/export'),
      founderAgent.delete('/api/v1/me'),
      founderAgent.post('/api/v1/auth/resend-verification').send({}),
      founderAgent.get('/api/v1/admin/stats'),
      founderAgent.post('/api/v1/admin/demo-reset').send({}),
      founderAgent.post('/api/v1/uploads/sign').send({ resourceType: 'image' }),
      founderAgent.post('/api/v1/ideas/fake-id/ai-summary').send({}),
      founderAgent.post('/api/v1/ideas/fake-id/ai-report').send({}),
      founderAgent.post('/api/v1/ideas/fake-id/share-link').send({}),
      founderAgent.delete('/api/v1/share-links/fake-id'),
      founderAgent.post('/api/v1/content-reports').send({}),
    ];

    const blockedResponses = await Promise.all(restrictedCalls);
    for (const res of blockedResponses) {
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('DEMO_RESTRICTED');
      expect(res.body.error.message).toBe('Sign up to do this for real.');
    }
    expect(testOutbox.length).toBe(0);
  });

  it('isolates demo-session writes between concurrent visitors and real users, enforces 10/hr demo write cap, and resets cleanly', async () => {
    process.env.DEMO_MODE = 'true';

    // Real founder creates & publishes one real idea (and one private idea)
    const realFounder = await signupUser('l3_real', true, true);
    const realCreate = await realFounder.agent.post('/api/v1/ideas').send({
      title: 'Real Founder SaaS Tool',
      pitch: 'A real startup concept created by a signed-up founder account.',
      problem: 'Real users need their data isolated from ephemeral demo sessions.',
      howItWorks: 'Verified real rows persist across daily demo reset cycles.',
      category: 'SAAS',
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
    expect(realCreate.status).toBe(201);
    const realIdeaId = realCreate.body.idea.id as string;
    createdIdeaIds.push(realIdeaId);
    await realFounder.agent.post(`/api/v1/ideas/${realIdeaId}/publish`);

    const privateCreate = await realFounder.agent.post('/api/v1/ideas').send({
      title: 'Secret Private NDA Venture',
      pitch: 'Private idea that only matched testers should see after NDA.',
      problem: 'Confidential ideas must remain locked to non-matched testers.',
      howItWorks: 'Matches score below threshold receive 403 PRIVATE_IDEA.',
      category: 'AGRITECH',
      stage: 'JUST_AN_IDEA',
      track: 'THEORY',
      durationDays: 14,
      visibility: 'PRIVATE',
      target: {
        ageGroups: ['AGE_55_PLUS'],
        professions: ['HEALTHCARE'],
        lifeStages: ['RETIRED'],
        interests: ['AGRITECH'],
        problems: ['PARENTING'],
        cities: ['Shillong'],
      },
    });
    expect(privateCreate.status).toBe(201);
    const privateIdeaId = privateCreate.body.idea.id as string;
    createdIdeaIds.push(privateIdeaId);
    await realFounder.agent.post(`/api/v1/ideas/${privateIdeaId}/publish`);

    // Demo Visitor 1 creates an ephemeral demo idea
    const visitor1Founder = request.agent(app);
    await visitor1Founder.post('/api/v1/auth/demo-login').send({ as: 'founder' });

    const demoIdeaRes = await visitor1Founder.post('/api/v1/ideas').send({
      title: 'Ephemeral Visitor1 Idea',
      pitch: 'Only Visitor 1 session should see this experimental demo idea.',
      problem: 'Shared demo accounts must not leak one visitor edits to another.',
      howItWorks: 'Scoped by tn_demo_sid httpOnly cookie and isDemoContent flag.',
      category: 'FINTECH',
      stage: 'JUST_AN_IDEA',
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
    expect(demoIdeaRes.status).toBe(201);
    const demoIdeaId = demoIdeaRes.body.idea.id as string;
    await visitor1Founder.post(`/api/v1/ideas/${demoIdeaId}/publish`);

    // Visitor 1 sees their own demo idea
    expect((await visitor1Founder.get(`/api/v1/ideas/${demoIdeaId}`)).status).toBe(200);

    // Visitor 2 (different tn_demo_sid) and realFounder do NOT see Visitor 1's demo idea
    const visitor2Founder = request.agent(app);
    await visitor2Founder.post('/api/v1/auth/demo-login').send({ as: 'founder' });
    expect((await visitor2Founder.get(`/api/v1/ideas/${demoIdeaId}`)).status).toBe(404);
    expect((await realFounder.agent.get(`/api/v1/ideas/${demoIdeaId}`)).status).toBe(404);

    // Demo tester cannot see or browse real founders' public ideas, private ideas, search, or profiles!
    const tester1 = request.agent(app);
    await tester1.post('/api/v1/auth/demo-login').send({ as: 'tester' });
    expect((await tester1.get(`/api/v1/ideas/${realIdeaId}`)).status).toBe(404);
    expect((await tester1.get(`/api/v1/ideas/${privateIdeaId}`)).status).toBe(404);
    expect((await tester1.get(`/api/v1/users/${realFounder.username}`)).status).toBe(404);

    const demoExplore = await tester1.get('/api/v1/ideas');
    expect(demoExplore.status).toBe(200);
    expect((demoExplore.body.items as Array<{ id: string }>).some((i) => i.id === realIdeaId)).toBe(
      false,
    );

    const demoSearch = await tester1.get('/api/v1/search?q=Real');
    expect(demoSearch.status).toBe(200);
    expect((demoSearch.body.ideas as Array<{ id: string }>).some((i) => i.id === realIdeaId)).toBe(
      false,
    );
    expect(
      (demoSearch.body.people as Array<{ username: string }>).some(
        (p) => p.username === realFounder.username,
      ),
    ).toBe(false);

    // Real non-demo user still receives 403 PRIVATE_IDEA on unmatched real private ideas
    const otherRealUser = await signupUser('l3_other', true, true);
    const privAttempt = await otherRealUser.agent.get(`/api/v1/ideas/${privateIdeaId}`);
    expect(privAttempt.status).toBe(403);
    expect(privAttempt.body.error.code).toBe('PRIVATE_IDEA');

    // Seed one baseline demo idea under demo_founder to verify read-only protection & dual-tester isolation
    const seededDemoIdea = await prisma.idea.create({
      data: {
        founderId: demoIdeaRes.body.idea.founderId as string,
        title: 'Seeded Baseline Demo Idea',
        pitch: 'Baseline demo startup for isolation and read-only delete testing.',
        problem: 'Demo visitors should never delete baseline showcase startups for everyone.',
        howItWorks: 'Baseline rows have isDemoContent=false with demo founder email.',
        category: 'FINTECH',
        stage: 'PROTOTYPE_READY',
        track: 'THEORY',
        durationDays: 14,
        visibility: 'PUBLIC',
        status: 'LIVE',
        isDemoContent: false,
        demoSessionId: '',
        startsAt: new Date(),
        endsAt: new Date(Date.now() + 14 * 86400000),
      },
      select: { id: true },
    });
    createdIdeaIds.push(seededDemoIdea.id);

    // Demo founder cannot delete baseline seeded demo ideas (403 DEMO_RESTRICTED)
    const delBaselineRes = await visitor1Founder.delete(`/api/v1/ideas/${seededDemoIdea.id}`);
    expect(delBaselineRes.status).toBe(403);
    expect(delBaselineRes.body.error.code).toBe('DEMO_RESTRICTED');

    // Two different demo_tester visitors can both review the seeded demo idea independently!
    const tester2 = request.agent(app);
    await tester2.post('/api/v1/auth/demo-login').send({ as: 'tester' });

    const r1 = await tester1.post(`/api/v1/ideas/${seededDemoIdea.id}/reviews`).send({
      problemSolved: 'Visitor 1 verified review feedback that only Visitor 1 should ever read.',
      payBand: 'INR_100_499',
      worry: 'Visitor 1 wants responsive mobile dashboards for fast founder checking.',
      disappointment: 'VERY_DISAPPOINTED',
      mainBenefit: 'Fast mobile reporting workflow.',
      notifyAtLaunch: false,
      durationSeconds: 60,
      answers: [],
    });
    expect(r1.status).toBe(201);

    const r2 = await tester2.post(`/api/v1/ideas/${seededDemoIdea.id}/reviews`).send({
      problemSolved: 'Visitor 2 independent review feedback isolated cleanly per demo session.',
      payBand: 'INR_1_99',
      worry: 'Visitor 2 prefers automated alerts before weekend usage spikes begin.',
      disappointment: 'SOMEWHAT_DISAPPOINTED',
      mainBenefit: 'Clean pricing comparisons.',
      notifyAtLaunch: false,
      durationSeconds: 62,
      answers: [],
    });
    expect(r2.status).toBe(201);

    // Enforce 10/hr demo write rate limit per IP when enabled
    process.env.ENABLE_DEMO_RATE_LIMIT_TEST = 'true';
    for (let i = 0; i < 10; i++) {
      const okRes = await tester2
        .post(`/api/v1/ideas/${seededDemoIdea.id}/reactions`)
        .set('X-Forwarded-For', '198.51.100.77')
        .send({ value: i % 2 === 0 ? 'USE' : 'MAYBE' });
      expect(okRes.status).toBe(200);
    }
    const eleventh = await tester2
      .post(`/api/v1/ideas/${seededDemoIdea.id}/reactions`)
      .set('X-Forwarded-For', '198.51.100.77')
      .send({ value: 'USE' });
    expect(eleventh.status).toBe(429);
    expect(eleventh.body.error.code).toBe('DEMO_RATE_LIMITED');
    delete process.env.ENABLE_DEMO_RATE_LIMIT_TEST;

    // Daily demo reset deletes all isDemoContent=true rows while keeping real idea intact
    const resetResult = await resetDemoData(prisma, { reseed: false });
    expect(resetResult.deleted.ideas).toBeGreaterThanOrEqual(1);
    expect(resetResult.deleted.reviews).toBeGreaterThanOrEqual(2);
    expect((await realFounder.agent.get(`/api/v1/ideas/${realIdeaId}`)).status).toBe(200);
    expect((await visitor1Founder.get(`/api/v1/ideas/${demoIdeaId}`)).status).toBe(404);
  }, 60000);
});
