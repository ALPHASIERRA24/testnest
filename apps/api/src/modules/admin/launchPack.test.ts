import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { testOutbox } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';

describe('v1 Launch Pack: Notifications, Admin Moderation & DPDP Export/Delete', () => {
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

  async function onboardUser(prefix: string, role: 'FOUNDER' | 'TESTER', isAdmin = false) {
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
      interests: ['SAAS', 'FINTECH'],
      problems: ['PRODUCTIVITY'],
    });
    expect(onboard.status).toBe(200);
    const userId = onboard.body.user.id as string;

    if (isAdmin) {
      await prisma.user.update({ where: { id: userId }, data: { isAdmin: true } });
    }

    return { agent, userId, username, email };
  }

  it('handles in-app notifications, admin report resolution, and DPDP data export + deletion', async () => {
    const [founder, tester, admin] = await Promise.all([
      onboardUser('v1_fnd', 'FOUNDER'),
      onboardUser('v1_tst', 'TESTER'),
      onboardUser('v1_adm', 'TESTER', true),
    ]);

    const createRes = await founder.agent.post('/api/v1/ideas').send({
      title: 'LaunchPack Idea',
      pitch: 'Testing notifications, moderation queue, and DPDP export cleanly.',
      problem: 'Founders need clean safety & privacy controls before inviting beta users.',
      howItWorks: 'Combines moderation queue, notifications bell, and JSON export.',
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
    expect(createRes.status).toBe(201);
    const ideaId = createRes.body.idea.id as string;
    await founder.agent.post(`/api/v1/ideas/${ideaId}/publish`);

    // 1. Tester comments on idea -> creates NEW_COMMENT notification for founder
    const commentRes = await tester.agent.post(`/api/v1/ideas/${ideaId}/comments`).send({
      body: 'Really practical concept for early teams!',
    });
    expect(commentRes.status).toBe(201);

    const notifsRes = await founder.agent.get('/api/v1/notifications');
    expect(notifsRes.status).toBe(200);
    expect(notifsRes.body.unreadCount).toBe(1);
    expect(notifsRes.body.notifications[0].type).toBe('NEW_COMMENT');

    const readRes = await founder.agent.post('/api/v1/notifications/read').send({});
    expect(readRes.status).toBe(200);
    expect(readRes.body.unreadCount).toBe(0);

    // 2. Tester submits a structured review & reports the idea -> Admin hides idea cleanly
    const reviewRes = await tester.agent.post(`/api/v1/ideas/${ideaId}/reviews`).send({
      problemSolved:
        'Organizing early validation feedback and compliance exports in one unified workflow.',
      payBand: 'INR_100_499',
      worry: 'Moderation tools should stay responsive as user signups scale up.',
      disappointment: 'VERY_DISAPPOINTED',
      mainBenefit: 'All-in-one launch readiness.',
      notifyAtLaunch: false,
      durationSeconds: 65,
      answers: [],
    });
    expect(reviewRes.status).toBe(201);

    const reportRes = await tester.agent.post('/api/v1/content-reports').send({
      targetType: 'IDEA',
      targetId: ideaId,
      reason: 'Testing moderation queue workflow',
    });
    expect(reportRes.status).toBe(201);
    const reportId = reportRes.body.report.id as string;

    // Non-admin cannot access /admin
    const nonAdminRes = await tester.agent.get('/api/v1/admin/reports');
    expect(nonAdminRes.status).toBe(403);

    const adminStats = await admin.agent.get('/api/v1/admin/stats');
    expect(adminStats.status).toBe(200);
    expect(adminStats.body.openReportsCount).toBeGreaterThanOrEqual(1);

    const adminQueue = await admin.agent.get('/api/v1/admin/reports');
    expect(adminQueue.status).toBe(200);
    expect((adminQueue.body.reports as Array<{ id: string }>).some((r) => r.id === reportId)).toBe(
      true,
    );

    const hideRes = await admin.agent.patch(`/api/v1/admin/reports/${reportId}`).send({
      action: 'HIDE_TARGET',
    });
    expect(hideRes.status).toBe(200);

    const hiddenIdea = await prisma.idea.findUnique({ where: { id: ideaId } });
    expect(hiddenIdea?.status).toBe('HIDDEN');

    // 3. DPDP Export & Account Deletion (hard-deletes personal data, anonymizes reviews)
    const exportRes = await tester.agent.get('/api/v1/me/export');
    expect(exportRes.status).toBe(200);
    expect(exportRes.body.account.email).toBe(tester.email);
    expect(exportRes.body.account.passwordHash).toBeUndefined();
    expect(exportRes.body.account.reviews).toHaveLength(1);

    const deleteRes = await tester.agent.delete('/api/v1/me');
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.deleted).toBe(true);

    const wipedUser = await prisma.user.findUnique({ where: { id: tester.userId } });
    expect(wipedUser?.deletedAt).toBeTruthy();
    expect(wipedUser?.name).toBe('Deleted User');
    expect(wipedUser?.username).toBeNull();
    expect(await prisma.profile.findUnique({ where: { userId: tester.userId } })).toBeNull();

    // Preserved anonymized review
    const preservedReviews = await prisma.review.findMany({ where: { testerId: tester.userId } });
    expect(preservedReviews).toHaveLength(1);
  }, 45000);
});
