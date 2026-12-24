import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { testOutbox } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';

describe('M6 Feedback, Structured Reviews, Comments & Reports', () => {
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
      interests: ['FINTECH', 'SAAS'],
      problems: ['SAVING_MONEY', 'PRODUCTIVITY'],
    });
    expect(onboard.status).toBe(200);

    return { agent, userId: onboard.body.user.id as string, username };
  }

  it('handles quick reactions, review anti-spam rules, founder rating, comments, mentions & reports', async () => {
    const [founder, tester, bystander] = await Promise.all([
      onboardUser('m6_fnd', 'FOUNDER'),
      onboardUser('m6_tst', 'TESTER'),
      onboardUser('m6_bys', 'TESTER'),
    ]);

    const createProto = await founder.agent.post('/api/v1/ideas').send({
      title: 'SplitBot Prototype',
      pitch: 'Automated UPI bill splitting for shared apartments with instant reminders.',
      problem: 'Housemates waste hours tallying rent, Wi-Fi, and groceries every month.',
      howItWorks: 'Parses shared expenses and triggers recurring UPI split requests.',
      category: 'FINTECH',
      stage: 'PROTOTYPE_READY',
      track: 'PROTOTYPE',
      durationDays: 30,
      prototypeType: 'WEBSITE',
      prototypeUrl: 'https://example.com/splitbot',
      visibility: 'PUBLIC',
      customQuestions: [
        { text: 'Would you connect your bank?', type: 'CHOICE', options: ['Yes', 'No'] },
      ],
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
    const ideaId = createProto.body.idea.id as string;
    const questionId = createProto.body.idea.customQuestions[0].id as string;
    await founder.agent.post(`/api/v1/ideas/${ideaId}/publish`);

    const createSecond = await founder.agent.post('/api/v1/ideas').send({
      title: 'RentLedger Theory',
      pitch: 'Simple digital rent receipts and reminders for tenants.',
      problem: 'Tenants lose receipts needed for annual HRA tax filing.',
      howItWorks: 'Generates signed monthly PDF receipts when rent is paid.',
      category: 'FINTECH',
      stage: 'JUST_AN_IDEA',
      track: 'THEORY',
      durationDays: 7,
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
    const secondIdeaId = createSecond.body.idea.id as string;
    await founder.agent.post(`/api/v1/ideas/${secondIdeaId}/publish`);

    // 1. Quick reactions (founder cannot react to own idea; tester can toggle reaction)
    const selfReact = await founder.agent.post(`/api/v1/ideas/${ideaId}/reactions`).send({
      value: 'USE',
    });
    expect(selfReact.status).toBe(400);

    const reactUse = await tester.agent.post(`/api/v1/ideas/${ideaId}/reactions`).send({
      value: 'USE',
    });
    expect(reactUse.status).toBe(200);
    expect(reactUse.body.reactionCounts.USE).toBe(1);

    const reactMaybe = await tester.agent.post(`/api/v1/ideas/${ideaId}/reactions`).send({
      value: 'MAYBE',
    });
    expect(reactMaybe.body.reactionCounts.USE).toBe(0);
    expect(reactMaybe.body.reactionCounts.MAYBE).toBe(1);

    const validReviewPayload = {
      problemSolved:
        'Reconciling electricity, maid, and grocery expenses with three flatmates takes me 45 minutes monthly.',
      payBand: 'INR_100_499',
      worry: 'Some flatmates might resist linking their primary UPI handle automatically.',
      disappointment: 'VERY_DISAPPOINTED',
      mainBenefit: 'Zero-effort monthly bill reconciliation',
      notifyAtLaunch: true,
      durationSeconds: 70,
      answers: [{ questionId, answer: 'Yes' }],
    };

    // 2. Prototype review blocked until prototype link is clicked
    const noClickRes = await tester.agent
      .post(`/api/v1/ideas/${ideaId}/reviews`)
      .send(validReviewPayload);
    expect(noClickRes.status).toBe(400);
    expect(noClickRes.body.error.code).toBe('PROTOTYPE_NOT_OPENED');

    const clickRes = await tester.agent.post(`/api/v1/ideas/${ideaId}/prototype-click`).send({});
    expect(clickRes.status).toBe(200);

    // 3. Reject fast (< 45s) and repeated-char spam reviews
    const fastRes = await tester.agent
      .post(`/api/v1/ideas/${ideaId}/reviews`)
      .send({ ...validReviewPayload, durationSeconds: 12 });
    expect(fastRes.status).toBe(400);
    expect(fastRes.body.error.code).toBe('REVIEW_TOO_FAST');

    const spamRes = await tester.agent.post(`/api/v1/ideas/${ideaId}/reviews`).send({
      ...validReviewPayload,
      problemSolved: 'aaaaaaaaaa bbbbbbbbbb cccccccccc dddddddddd eeeeeeeeee',
    });
    expect(spamRes.status).toBe(400);
    expect(spamRes.body.error.code).toBe('LOW_EFFORT_REVIEW');

    // 4. Valid review succeeds; copy-paste on second idea is rejected
    const createdReview = await tester.agent
      .post(`/api/v1/ideas/${ideaId}/reviews`)
      .send(validReviewPayload);
    expect(createdReview.status).toBe(201);
    const reviewId = createdReview.body.review.id as string;

    const dupRes = await tester.agent.post(`/api/v1/ideas/${secondIdeaId}/reviews`).send({
      ...validReviewPayload,
      answers: [],
    });
    expect(dupRes.status).toBe(400);
    expect(dupRes.body.error.code).toBe('DUPLICATE_REVIEW');

    // 5. Founder rates review helpful (non-founder gets 403)
    const nonFounderRate = await bystander.agent
      .patch(`/api/v1/reviews/${reviewId}/helpful`)
      .send({ helpful: true });
    expect(nonFounderRate.status).toBe(403);

    const rateRes = await founder.agent
      .patch(`/api/v1/reviews/${reviewId}/helpful`)
      .send({ helpful: true });
    expect(rateRes.status).toBe(200);
    expect(rateRes.body.review.helpful).toBe(true);

    const helpfulNotif = await prisma.notification.findFirst({
      where: { userId: tester.userId, type: 'REVIEW_HELPFUL' },
    });
    expect(helpfulNotif).toBeTruthy();

    // 6. Comments: mention notification, 1-level reply, nesting block, edit, upvote, delete, report
    const topCommentRes = await tester.agent.post(`/api/v1/ideas/${ideaId}/comments`).send({
      body: `Great UX flow! Tagging @${bystander.username} to check this out.`,
    });
    expect(topCommentRes.status).toBe(201);
    const commentId = topCommentRes.body.comment.id as string;

    const mentionNotif = await prisma.notification.findFirst({
      where: { userId: bystander.userId, type: 'COMMENT_MENTION' },
    });
    expect(mentionNotif).toBeTruthy();

    const replyRes = await founder.agent.post(`/api/v1/ideas/${ideaId}/comments`).send({
      body: 'Thanks! Let us know what bank flow you prefer.',
      parentId: commentId,
    });
    expect(replyRes.status).toBe(201);
    expect(replyRes.body.comment.isFounder).toBe(true);
    const replyId = replyRes.body.comment.id as string;

    const replyNotif = await prisma.notification.findFirst({
      where: { userId: tester.userId, type: 'COMMENT_REPLY' },
    });
    expect(replyNotif).toBeTruthy();

    // 2nd-level nesting blocked
    const nestedFail = await tester.agent.post(`/api/v1/ideas/${ideaId}/comments`).send({
      body: 'Trying to nest deeper',
      parentId: replyId,
    });
    expect(nestedFail.status).toBe(400);
    expect(nestedFail.body.error.code).toBe('NESTING_NOT_ALLOWED');

    // Edit within 15 min + upvote toggle
    const editRes = await tester.agent
      .patch(`/api/v1/comments/${commentId}`)
      .send({ body: `Edited comment tagging @${bystander.username}` });
    expect(editRes.status).toBe(200);

    const voteRes = await bystander.agent.post(`/api/v1/comments/${commentId}/vote`).send({});
    expect(voteRes.status).toBe(200);
    expect(voteRes.body.upvotes).toBe(1);

    const listComments = await bystander.agent.get(`/api/v1/ideas/${ideaId}/comments?sort=top`);
    expect(listComments.status).toBe(200);
    expect(listComments.body.comments).toHaveLength(1);
    expect(listComments.body.comments[0].replies).toHaveLength(1);

    // Content report
    const reportRes = await bystander.agent.post('/api/v1/content-reports').send({
      targetType: 'IDEA',
      targetId: ideaId,
      reason: 'Testing moderation report submission flow.',
    });
    expect(reportRes.status).toBe(201);
  }, 45000);
});
