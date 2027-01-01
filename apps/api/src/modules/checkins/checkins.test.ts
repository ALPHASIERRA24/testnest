import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app.js';
import { runCheckinRemindersJob } from '../../jobs/checkinReminders.js';
import { testOutbox } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';
import { buildHumanReport } from '../reports/buildHumanReport.js';
import { buildCheckInSchedule } from './service.js';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('buildCheckInSchedule (unit)', () => {
  it('computes Day 7, Day 14, and Final-day check-in due timestamps', () => {
    const joinedAt = new Date('2026-01-01T10:00:00.000Z');
    const schedule30 = buildCheckInSchedule(joinedAt, 30);
    expect(schedule30).toHaveLength(3);
    expect(schedule30[0]?.number).toBe(1);
    expect(schedule30[0]?.dueAt.toISOString()).toBe('2026-01-08T10:00:00.000Z');
    expect(schedule30[1]?.dueAt.toISOString()).toBe('2026-01-15T10:00:00.000Z');
    expect(schedule30[2]?.dueAt.toISOString()).toBe('2026-01-31T10:00:00.000Z');

    const schedule45 = buildCheckInSchedule(joinedAt, 45);
    expect(schedule45[2]?.dueAt.toISOString()).toBe('2026-02-15T10:00:00.000Z');
  });
});

describe('buildHumanReport retention funnel (unit)', () => {
  const baseIdea = {
    id: 'idea_1',
    title: 'Proto App',
    pitch: 'Test pitch',
    category: 'SAAS' as const,
    stage: 'PROTOTYPE_READY' as const,
    track: 'PROTOTYPE' as const,
    payMode: 'MONTHLY' as const,
    visibility: 'PUBLIC' as const,
    status: 'LIVE' as const,
    currentVersion: 1,
    availableVersions: [1],
  };

  it('computes retention funnel steps on PROTOTYPE track and omits on THEORY', () => {
    const protoReport = buildHumanReport({
      idea: baseIdea,
      versionNumber: 1,
      reactions: ['USE'],
      reviews: [],
      participations: [
        {
          checkIns: [
            { number: 1, completedAt: new Date() },
            { number: 2, completedAt: new Date() },
            { number: 3, completedAt: new Date() },
          ],
        },
        {
          checkIns: [
            { number: 1, completedAt: new Date() },
            { number: 2, completedAt: null },
            { number: 3, completedAt: null },
          ],
        },
      ],
      anonymize: false,
    });

    expect(protoReport.retention).toEqual({
      startedCount: 2,
      week1CompletedCount: 2,
      week2CompletedCount: 1,
      finalCompletedCount: 1,
      steps: [
        { key: 'STARTED', label: 'Joined prototype test', count: 2, pct: 100 },
        { key: 'WEEK_1', label: 'Week 1 (Day 7)', count: 2, pct: 100 },
        { key: 'WEEK_2', label: 'Week 2 (Day 14)', count: 1, pct: 50 },
        { key: 'FINAL', label: 'Final check-in', count: 1, pct: 50 },
      ],
    });

    const theoryReport = buildHumanReport({
      idea: { ...baseIdea, track: 'THEORY' },
      versionNumber: 1,
      reactions: [],
      reviews: [],
      anonymize: false,
    });
    expect(theoryReport.retention).toBeUndefined();
  });
});

describe('M8 Prototype Check-ins, Reminders & Retention Funnel (integration)', () => {
  const app = createApp();
  const createdEmails: string[] = [];

  beforeEach(() => {
    testOutbox.length = 0;
  });

  afterAll(async () => {
    vi.useRealTimers();
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await prisma.$disconnect();
  });

  async function onboardUser(prefix: string, role: 'FOUNDER' | 'TESTER' | 'BOTH') {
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
      interests: ['SAAS', 'AI_ML'],
      problems: ['PRODUCTIVITY'],
    });
    expect(onboard.status).toBe(200);

    return { agent, userId: onboard.body.user.id as string, email };
  }

  async function reloginUser(user: { agent: ReturnType<typeof request.agent>; email: string }) {
    const res = await user.agent.post('/api/v1/auth/login').send({
      email: user.email,
      password: 'Password123!',
    });
    expect(res.status).toBe(200);
  }

  it('moves a tester through Day 7, Day 14, and Final check-ins using simulated time and updates retention funnel', async () => {
    const [founder, tester] = await Promise.all([
      onboardUser('m8_fnd', 'FOUNDER'),
      onboardUser('m8_tst', 'TESTER'),
    ]);

    const createProto = await founder.agent.post('/api/v1/ideas').send({
      title: 'M8 Prototype Study',
      pitch: 'Async voice standups prototype for distributed squads.',
      problem: 'Remote squads spend too long in daily morning status calls.',
      howItWorks: 'Drop a 60s voice note and get a crisp blocker summary.',
      category: 'SAAS',
      stage: 'PROTOTYPE_READY',
      track: 'PROTOTYPE',
      durationDays: 30,
      prototypeType: 'WEBSITE',
      prototypeUrl: 'https://example.com/m8-proto',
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
    expect(createProto.status).toBe(201);
    const protoIdeaId = createProto.body.idea.id as string;
    expect((await founder.agent.post(`/api/v1/ideas/${protoIdeaId}/publish`)).status).toBe(200);

    // Founder cannot join their own prototype test
    const selfJoin = await founder.agent.post(`/api/v1/ideas/${protoIdeaId}/join`);
    expect(selfJoin.status).toBe(403);

    // Theory track rejects /join
    const createTheory = await founder.agent.post('/api/v1/ideas').send({
      title: 'M8 Theory Idea',
      pitch: 'Theory-only idea that should reject prototype check-in enrollment.',
      problem: 'Validating concept before building anything yet.',
      howItWorks: 'Simple landing concept page.',
      category: 'SAAS',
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
    const theoryId = createTheory.body.idea.id as string;
    await founder.agent.post(`/api/v1/ideas/${theoryId}/publish`);
    const joinTheory = await tester.agent.post(`/api/v1/ideas/${theoryId}/join`);
    expect(joinTheory.status).toBe(400);
    expect(joinTheory.body.error.code).toBe('NOT_PROTOTYPE_TEST');

    // Use real base timestamp as Day 0 and advance via simulated time helper
    const day0 = new Date();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(day0);

    const joinRes = await tester.agent.post(`/api/v1/ideas/${protoIdeaId}/join`);
    expect(joinRes.status).toBe(201);
    expect(joinRes.body.alreadyJoined).toBe(false);
    expect(joinRes.body.participation.checkIns).toHaveLength(3);

    // Re-joining is idempotent
    const rejoinRes = await tester.agent.post(`/api/v1/ideas/${protoIdeaId}/join`);
    expect(rejoinRes.status).toBe(200);
    expect(rejoinRes.body.alreadyJoined).toBe(true);

    const checkIns = joinRes.body.participation.checkIns as Array<{ id: string; number: number }>;
    const ci1 = checkIns[0]!;
    const ci2 = checkIns[1]!;
    const ci3 = checkIns[2]!;

    // Day 0: nothing due, 0 reminders sent
    const myTestsDay0 = await tester.agent.get('/api/v1/me/tests');
    expect(myTestsDay0.status).toBe(200);
    expect(myTestsDay0.body.counts.activeTests).toBe(1);
    expect(myTestsDay0.body.counts.dueCheckIns).toBe(0);

    testOutbox.length = 0;
    await runCheckinRemindersJob({ now: day0 });
    expect(testOutbox.some((m) => m.to === tester.email)).toBe(false);

    // Day 6 (24h before Day 7): DAY_BEFORE reminder fires once cleanly (idempotent)
    const day6 = new Date(day0.getTime() + 6 * DAY_MS + 1000);
    await runCheckinRemindersJob({ now: day6 });
    expect(testOutbox.filter((m) => m.to === tester.email)).toHaveLength(1);
    expect(testOutbox.find((m) => m.to === tester.email)?.subject).toContain('tomorrow');

    await runCheckinRemindersJob({ now: day6 });
    expect(testOutbox.filter((m) => m.to === tester.email)).toHaveLength(1);

    // Cannot skip Check-in #1 to submit Check-in #2 early
    const skipRes = await tester.agent.post(`/api/v1/checkins/${ci2.id}`).send({
      usedThisWeek: true,
      frequency: 'DAILY',
      reaction: 'USE',
      disappointment: 'VERY_DISAPPOINTED',
      whatChanged: 'Tried skipping straight to check-in two.',
      fixFirst: 'Enforce sequential order cleanly.',
    });
    expect(skipRes.status).toBe(400);
    expect(skipRes.body.error.code).toBe('PREVIOUS_CHECKIN_PENDING');

    // Day 7: Check-in #1 becomes DUE and DUE_DAY reminder fires once
    const day7 = new Date(day0.getTime() + 7 * DAY_MS);
    vi.setSystemTime(day7);
    await reloginUser(tester);

    testOutbox.length = 0;
    await runCheckinRemindersJob({ now: day7 });
    expect(testOutbox.filter((m) => m.to === tester.email)).toHaveLength(1);
    expect(testOutbox.find((m) => m.to === tester.email)?.subject).toContain('due today');

    const notifsAfterDay7 = await prisma.notification.findMany({
      where: { userId: tester.userId, type: 'CHECKIN_DUE' },
    });
    expect(notifsAfterDay7).toHaveLength(2);

    const myTestsDay7 = await tester.agent.get('/api/v1/me/tests');
    expect(myTestsDay7.body.counts.dueCheckIns).toBe(1);
    expect(myTestsDay7.body.participations[0].checkIns[0].status).toBe('DUE');

    // Submit Check-in #1
    const submit1 = await tester.agent.post(`/api/v1/checkins/${ci1.id}`).send({
      usedThisWeek: true,
      frequency: 'FEW_TIMES_A_WEEK',
      reaction: 'USE',
      disappointment: 'VERY_DISAPPOINTED',
      whatChanged: 'Cut daily Slack standup threads down to 2 voice notes.',
      fixFirst: 'Speed up mobile microphone permissions.',
    });
    expect(submit1.status).toBe(200);
    expect(submit1.body.checkIn.status).toBe('COMPLETED');
    expect(submit1.body.participationStatus).toBe('ACTIVE');

    // Advance simulated time to Day 13 -> Day 14 -> submit Check-in #2
    const day13 = new Date(day0.getTime() + 13 * DAY_MS + 1000);
    testOutbox.length = 0;
    await runCheckinRemindersJob({ now: day13 });
    expect(testOutbox.filter((m) => m.to === tester.email)).toHaveLength(1);

    const day14 = new Date(day0.getTime() + 14 * DAY_MS);
    vi.setSystemTime(day14);
    await reloginUser(tester);
    const submit2 = await tester.agent.post(`/api/v1/checkins/${ci2.id}`).send({
      usedThisWeek: true,
      frequency: 'DAILY',
      reaction: 'USE',
      disappointment: 'VERY_DISAPPOINTED',
      whatChanged: 'Our 4-person design squad adopted it every morning.',
      fixFirst: 'Add thread replies inside the Slack digest.',
    });
    expect(submit2.status).toBe(200);
    expect(submit2.body.participationStatus).toBe('ACTIVE');

    // Advance simulated time to Day 30 -> submit Final Check-in #3 -> COMPLETED
    const day30 = new Date(day0.getTime() + 30 * DAY_MS);
    vi.setSystemTime(day30);
    await reloginUser(tester);
    await reloginUser(founder);
    const submit3 = await tester.agent.post(`/api/v1/checkins/${ci3.id}`).send({
      usedThisWeek: false,
      frequency: 'NOT_AT_ALL',
      reaction: 'MAYBE',
      disappointment: 'SOMEWHAT_DISAPPOINTED',
      whatChanged: 'Team travelled this week so we paused async standups.',
      fixFirst: 'Allow pausing notifications on company holidays.',
    });
    expect(submit3.status).toBe(200);
    expect(submit3.body.participationStatus).toBe('COMPLETED');

    const myTestsFinal = await tester.agent.get('/api/v1/me/tests');
    expect(myTestsFinal.body.counts.activeTests).toBe(0);
    expect(myTestsFinal.body.counts.completedTests).toBe(1);
    expect(myTestsFinal.body.counts.dueCheckIns).toBe(0);

    // Founder checks Human Report -> Retention Funnel shows 100% across all stages
    const reportRes = await founder.agent.get(`/api/v1/ideas/${protoIdeaId}/report`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.report.retention).toEqual({
      startedCount: 1,
      week1CompletedCount: 1,
      week2CompletedCount: 1,
      finalCompletedCount: 1,
      steps: [
        { key: 'STARTED', label: 'Joined prototype test', count: 1, pct: 100 },
        { key: 'WEEK_1', label: 'Week 1 (Day 7)', count: 1, pct: 100 },
        { key: 'WEEK_2', label: 'Week 2 (Day 14)', count: 1, pct: 100 },
        { key: 'FINAL', label: 'Final check-in', count: 1, pct: 100 },
      ],
    });

    // Founder dashboard also includes check-in progress stats for prototype ideas
    const dashRes = await founder.agent.get('/api/v1/me/dashboard');
    expect(dashRes.status).toBe(200);
    const protoDashItem = (
      dashRes.body.ideas as Array<{
        id: string;
        stats: { joinedTestsCount?: number; completedTestsCount?: number };
      }>
    ).find((i) => i.id === protoIdeaId);
    expect(protoDashItem?.stats.joinedTestsCount).toBe(1);
    expect(protoDashItem?.stats.completedTestsCount).toBe(1);
  }, 90000);
});
