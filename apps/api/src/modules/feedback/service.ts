import type { CreateReviewInput, RateReviewHelpfulInput, ReactionValue } from '@testnest/shared';
import { MAX_REVIEWS_PER_DAY } from '@testnest/shared';
import type { ServerAuthUser } from '../../lib/demo.js';
import {
  getDemoVisibilityWhere,
  getDemoWriteFields,
  getViewerDemoSessionId,
} from '../../lib/demo.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { assertIdeaReadable } from './access.js';
import { validateReviewQuality } from './quality.js';

async function getReactionCounts(ideaId: string, versionNumber: number, viewer?: ServerAuthUser) {
  const rows = await prisma.reaction.groupBy({
    by: ['value'],
    where: { ideaId, versionNumber, ...getDemoVisibilityWhere(viewer) },
    _count: { _all: true },
  });

  const counts: Record<ReactionValue, number> & { total: number } = {
    USE: 0,
    MAYBE: 0,
    PASS: 0,
    total: 0,
  };

  for (const row of rows) {
    counts[row.value] = row._count._all;
    counts.total += row._count._all;
  }

  return counts;
}

export async function getIdeaFeedback(ideaId: string, viewer?: ServerAuthUser) {
  const idea = await assertIdeaReadable(ideaId, viewer);
  const visibility = getDemoVisibilityWhere(viewer);
  const { demoSessionId } = getDemoWriteFields(viewer);

  const [reactionCounts, myReactionRow, viewRow, reviews] = await Promise.all([
    getReactionCounts(idea.id, idea.currentVersion, viewer),
    viewer
      ? prisma.reaction.findUnique({
          where: {
            ideaId_userId_versionNumber_demoSessionId: {
              ideaId: idea.id,
              userId: viewer.id,
              versionNumber: idea.currentVersion,
              demoSessionId,
            },
          },
          select: { value: true },
        })
      : null,
    viewer
      ? prisma.ideaView.findUnique({
          where: {
            ideaId_userId_demoSessionId: { ideaId: idea.id, userId: viewer.id, demoSessionId },
          },
          select: { prototypeClickedAt: true },
        })
      : null,
    prisma.review.findMany({
      where: {
        ideaId: idea.id,
        versionNumber: idea.currentVersion,
        status: 'VISIBLE',
        ...visibility,
      },
      orderBy: [{ helpful: 'desc' }, { createdAt: 'desc' }],
      include: {
        tester: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true,
            linkedinVerified: true,
            reputationTier: true,
          },
        },
        answers: {
          include: {
            question: { select: { id: true, text: true, order: true } },
          },
        },
      },
    }),
  ]);

  const myReview = viewer ? (reviews.find((r) => r.testerId === viewer.id) ?? null) : null;

  return {
    ideaId: idea.id,
    versionNumber: idea.currentVersion,
    reactionCounts,
    myReaction: myReactionRow?.value ?? null,
    prototypeClicked: Boolean(viewRow?.prototypeClickedAt),
    myReviewId: myReview?.id ?? null,
    reviews: reviews.map((r) => ({
      id: r.id,
      versionNumber: r.versionNumber,
      problemSolved: r.problemSolved,
      payBand: r.payBand,
      worry: r.worry,
      disappointment: r.disappointment,
      mainBenefit: r.mainBenefit,
      notifyAtLaunch: r.notifyAtLaunch,
      helpful: r.helpful,
      createdAt: r.createdAt.toISOString(),
      tester: r.tester,
      answers: r.answers
        .sort((a, b) => a.question.order - b.question.order)
        .map((a) => ({
          questionId: a.questionId,
          questionText: a.question.text,
          answer: a.answer,
        })),
    })),
  };
}

export async function upsertReaction(ideaId: string, viewer: ServerAuthUser, value: ReactionValue) {
  const idea = await assertIdeaReadable(ideaId, viewer, { requireLive: true });

  if (idea.founderId === viewer.id) {
    throw new AppError(400, 'SELF_REACTION_FORBIDDEN', 'Founders cannot react to their own idea');
  }

  const writeFields = getDemoWriteFields(viewer);
  const reaction = await prisma.reaction.upsert({
    where: {
      ideaId_userId_versionNumber_demoSessionId: {
        ideaId: idea.id,
        userId: viewer.id,
        versionNumber: idea.currentVersion,
        demoSessionId: writeFields.demoSessionId,
      },
    },
    create: {
      ideaId: idea.id,
      userId: viewer.id,
      versionNumber: idea.currentVersion,
      value,
      ...writeFields,
    },
    update: { value },
  });

  const counts = await getReactionCounts(idea.id, idea.currentVersion, viewer);
  return {
    myReaction: reaction.value,
    reactionCounts: counts,
  };
}

export async function recordPrototypeClick(ideaId: string, viewer: ServerAuthUser) {
  const idea = await assertIdeaReadable(ideaId, viewer, { requireLive: true });
  const now = new Date();
  const writeFields = getDemoWriteFields(viewer);

  const view = await prisma.ideaView.upsert({
    where: {
      ideaId_userId_demoSessionId: {
        ideaId: idea.id,
        userId: viewer.id,
        demoSessionId: writeFields.demoSessionId,
      },
    },
    create: {
      ideaId: idea.id,
      userId: viewer.id,
      viewedAt: now,
      prototypeClickedAt: now,
      ...writeFields,
    },
    update: {
      viewedAt: now,
      prototypeClickedAt: now,
    },
  });

  return { prototypeClickedAt: view.prototypeClickedAt!.toISOString() };
}

export async function createReview(
  ideaId: string,
  viewer: ServerAuthUser,
  input: CreateReviewInput,
) {
  const idea = await assertIdeaReadable(ideaId, viewer, { requireLive: true });

  if (idea.founderId === viewer.id) {
    throw new AppError(403, 'CANNOT_REVIEW_OWN_IDEA', 'Founders cannot review their own idea');
  }

  const writeFields = getDemoWriteFields(viewer);
  const visibility = getDemoVisibilityWhere(viewer);

  const existing = await prisma.review.findUnique({
    where: {
      ideaId_testerId_versionNumber_demoSessionId: {
        ideaId: idea.id,
        testerId: viewer.id,
        versionNumber: idea.currentVersion,
        demoSessionId: writeFields.demoSessionId,
      },
    },
    select: { id: true },
  });
  if (existing) {
    throw new AppError(
      409,
      'ALREADY_REVIEWED',
      'You have already submitted a review for this round',
    );
  }

  // Daily per-user rate cap (30 reviews / 24h)
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentCount = await prisma.review.count({
    where: {
      testerId: viewer.id,
      createdAt: { gte: dayAgo },
      ...visibility,
    },
  });
  if (recentCount >= MAX_REVIEWS_PER_DAY) {
    throw new AppError(
      429,
      'REVIEW_RATE_LIMIT',
      `Daily limit of ${MAX_REVIEWS_PER_DAY} reviews reached. Please try again tomorrow.`,
    );
  }

  // Prototype click check before reviewing PROTOTYPE track ideas
  if (idea.track === 'PROTOTYPE') {
    const view = await prisma.ideaView.findUnique({
      where: {
        ideaId_userId_demoSessionId: {
          ideaId: idea.id,
          userId: viewer.id,
          demoSessionId: writeFields.demoSessionId,
        },
      },
      select: { prototypeClickedAt: true },
    });
    if (!view?.prototypeClickedAt) {
      throw new AppError(
        400,
        'PROTOTYPE_NOT_OPENED',
        'Please open the prototype link before submitting your structured review',
      );
    }
  }

  const { contentHash } = validateReviewQuality({
    problemSolved: input.problemSolved,
    worry: input.worry,
    mainBenefit: input.mainBenefit,
    durationSeconds: input.durationSeconds,
  });

  // Reject copy-pasted identical reviews from the same tester
  const duplicate = await prisma.review.findFirst({
    where: {
      testerId: viewer.id,
      contentHash,
      ...visibility,
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new AppError(
      400,
      'DUPLICATE_REVIEW',
      'This review is identical to a previous submission. Please write fresh feedback for this idea.',
    );
  }

  // Validate custom question answers match this idea's questions
  const validQuestionIds = new Set(idea.customQuestions.map((q) => q.id));
  const answerMap = new Map<string, string>();
  for (const ans of input.answers) {
    if (!validQuestionIds.has(ans.questionId)) {
      throw new AppError(400, 'INVALID_CUSTOM_QUESTION', 'Invalid custom question ID');
    }
    answerMap.set(ans.questionId, ans.answer);
  }
  for (const q of idea.customQuestions) {
    if (!answerMap.has(q.id)) {
      throw new AppError(
        400,
        'MISSING_CUSTOM_ANSWER',
        `Please answer founder question: "${q.text}"`,
      );
    }
  }

  const created = await prisma.$transaction(async (tx) => {
    const review = await tx.review.create({
      data: {
        ideaId: idea.id,
        testerId: viewer.id,
        versionNumber: idea.currentVersion,
        problemSolved: input.problemSolved,
        payBand: input.payBand,
        worry: input.worry,
        disappointment: input.disappointment,
        mainBenefit: input.mainBenefit,
        notifyAtLaunch: input.notifyAtLaunch,
        durationSeconds: input.durationSeconds,
        contentHash,
        ...writeFields,
      },
    });

    if (answerMap.size > 0) {
      await tx.customAnswer.createMany({
        data: Array.from(answerMap.entries()).map(([questionId, answer]) => ({
          reviewId: review.id,
          questionId,
          answer,
        })),
      });
    }

    return review;
  });

  return {
    id: created.id,
    ideaId: created.ideaId,
    versionNumber: created.versionNumber,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function rateReviewHelpful(
  reviewId: string,
  founder: ServerAuthUser,
  input: RateReviewHelpfulInput,
) {
  if (founder.isDemo && input.flagReason) {
    throw new AppError(403, 'DEMO_RESTRICTED', 'Sign up to do this for real.');
  }

  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    include: {
      idea: {
        select: { id: true, title: true, founderId: true },
      },
    },
  });

  if (!review) {
    throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found');
  }

  if (review.isDemoContent && review.demoSessionId !== getViewerDemoSessionId(founder)) {
    throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found');
  }

  if (review.idea.founderId !== founder.id && !founder.isAdmin) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Only the idea founder can rate whether a review is helpful',
    );
  }

  const writeFields = getDemoWriteFields(founder);
  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.review.update({
      where: { id: review.id },
      data: { helpful: input.helpful },
      select: { id: true, helpful: true },
    });

    if (input.flagReason) {
      await tx.contentReport.create({
        data: {
          reporterId: founder.id,
          targetType: 'REVIEW',
          targetId: review.id,
          reason: input.flagReason,
        },
      });
    }

    if (input.helpful === true && review.helpful !== true) {
      await tx.notification.create({
        data: {
          userId: review.testerId,
          type: 'REVIEW_HELPFUL',
          data: {
            ideaId: review.idea.id,
            ideaTitle: review.idea.title,
            reviewId: review.id,
          },
          ...writeFields,
        },
      });
    }

    return res;
  });

  return updated;
}
