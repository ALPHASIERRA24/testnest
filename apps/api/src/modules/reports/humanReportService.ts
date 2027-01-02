import type {
  AiFeedbackSummaryContent,
  AuthUser,
  FounderDashboardResponse,
  HumanReportData,
} from '@testnest/shared';
import type { ServerAuthUser } from '../../lib/demo.js';
import { canViewerAccessIdea, getDemoVisibilityWhere } from '../../lib/demo.js';
import { generateOpaqueToken } from '../../lib/jwt.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { buildHumanReport } from './buildHumanReport.js';

export async function getFounderDashboard(
  viewerOrId: ServerAuthUser | string,
): Promise<FounderDashboardResponse> {
  const viewer = typeof viewerOrId === 'string' ? undefined : viewerOrId;
  const userId = typeof viewerOrId === 'string' ? viewerOrId : viewerOrId.id;
  const visibility = getDemoVisibilityWhere(viewer);

  const ideas = await prisma.idea.findMany({
    where: { founderId: userId, ...visibility },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: {
          views: { where: visibility },
          matches: true,
          reactions: { where: visibility },
          reviews: { where: visibility },
          comments: { where: visibility },
        },
      },
      reviews: {
        where: { status: 'VISIBLE', ...visibility },
        select: {
          versionNumber: true,
          disappointment: true,
          notifyAtLaunch: true,
        },
      },
      participations: {
        where: visibility,
        select: {
          versionNumber: true,
          status: true,
        },
      },
    },
  });

  let totalViews = 0;
  let totalReactions = 0;
  let totalReviews = 0;
  let liveIdeas = 0;

  const formattedIdeas = ideas.map((idea) => {
    totalViews += idea._count.views;
    totalReactions += idea._count.reactions;
    totalReviews += idea._count.reviews;
    if (idea.status === 'LIVE') liveIdeas += 1;

    const roundReviews = idea.reviews.filter((r) => r.versionNumber === idea.currentVersion);
    const veryCount = roundReviews.filter((r) => r.disappointment === 'VERY_DISAPPOINTED').length;
    const veryDisappointedPct =
      roundReviews.length > 0 ? Math.round((veryCount / roundReviews.length) * 100) : null;
    const notifyAtLaunchCount = roundReviews.filter((r) => r.notifyAtLaunch).length;
    const roundParticipations = idea.participations.filter(
      (p) => p.versionNumber === idea.currentVersion,
    );
    const joinedTestsCount = roundParticipations.length;
    const completedTestsCount = roundParticipations.filter((p) => p.status === 'COMPLETED').length;

    return {
      id: idea.id,
      title: idea.title,
      category: idea.category,
      stage: idea.stage,
      track: idea.track,
      visibility: idea.visibility,
      status: idea.status,
      currentVersion: idea.currentVersion,
      startsAt: idea.startsAt?.toISOString() ?? null,
      endsAt: idea.endsAt?.toISOString() ?? null,
      createdAt: idea.createdAt.toISOString(),
      stats: {
        views: idea._count.views,
        matches: idea._count.matches,
        reactions: idea._count.reactions,
        reviews: idea._count.reviews,
        comments: idea._count.comments,
        veryDisappointedPct,
        notifyAtLaunchCount,
        ...(idea.track === 'PROTOTYPE' ? { joinedTestsCount, completedTestsCount } : {}),
      },
    };
  });

  return {
    totals: {
      totalIdeas: ideas.length,
      liveIdeas,
      totalViews,
      totalReactions,
      totalReviews,
    },
    ideas: formattedIdeas,
  };
}

async function loadIdeaReportData(
  ideaId: string,
  requestedVersion: number | undefined,
  anonymize: boolean,
  viewer?: ServerAuthUser,
): Promise<HumanReportData> {
  const idea = await prisma.idea.findUnique({
    where: { id: ideaId },
    include: {
      founder: {
        select: { email: true },
      },
      versions: {
        orderBy: { number: 'asc' },
        select: { number: true },
      },
      shareLinks: anonymize
        ? false
        : {
            where: { revokedAt: null },
            orderBy: { createdAt: 'desc' },
            select: { id: true, token: true, createdAt: true },
          },
    },
  });

  if (!idea || !canViewerAccessIdea(idea, viewer)) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }

  const versionNumbers = idea.versions.map((v) => v.number);
  const availableVersions = versionNumbers.length > 0 ? versionNumbers : [idea.currentVersion];
  const versionNumber = requestedVersion ?? idea.currentVersion;

  if (!availableVersions.includes(versionNumber)) {
    throw new AppError(404, 'VERSION_NOT_FOUND', `Round ${versionNumber} was not found`);
  }

  const visibility = getDemoVisibilityWhere(viewer);
  const [reactions, reviews, participations, aiSummaryRow] = await Promise.all([
    prisma.reaction.findMany({
      where: { ideaId: idea.id, versionNumber, ...visibility },
      select: { value: true },
    }),
    prisma.review.findMany({
      where: { ideaId: idea.id, versionNumber, status: 'VISIBLE', ...visibility },
      select: {
        id: true,
        mainBenefit: true,
        problemSolved: true,
        worry: true,
        disappointment: true,
        payBand: true,
        notifyAtLaunch: true,
        helpful: true,
        createdAt: true,
        tester: {
          select: {
            username: true,
            name: true,
            reputationTier: true,
            profile: {
              select: {
                ageGroup: true,
                profession: true,
                lifeStage: true,
              },
            },
          },
        },
      },
    }),
    idea.track === 'PROTOTYPE'
      ? prisma.testParticipation.findMany({
          where: { ideaId: idea.id, versionNumber, ...visibility },
          select: {
            checkIns: {
              select: {
                number: true,
                completedAt: true,
              },
            },
          },
        })
      : Promise.resolve([]),
    prisma.aiSummary.findUnique({
      where: {
        ideaId_versionNumber: {
          ideaId: idea.id,
          versionNumber,
        },
      },
    }),
  ]);

  return buildHumanReport({
    idea: {
      id: idea.id,
      title: idea.title,
      pitch: idea.pitch,
      category: idea.category,
      stage: idea.stage,
      track: idea.track,
      payMode: idea.payMode,
      visibility: idea.visibility,
      status: idea.status,
      currentVersion: idea.currentVersion,
      availableVersions,
    },
    versionNumber,
    reactions: reactions.map((r) => r.value),
    reviews,
    participations,
    aiSummary: aiSummaryRow
      ? {
          content: aiSummaryRow.content as unknown as AiFeedbackSummaryContent,
          generatedAt: aiSummaryRow.generatedAt.toISOString(),
        }
      : null,
    shareLinks: Array.isArray(idea.shareLinks) ? idea.shareLinks : undefined,
    anonymize,
  });
}

export async function getFounderIdeaReport(
  ideaId: string,
  viewer: ServerAuthUser,
  requestedVersion?: number,
): Promise<HumanReportData> {
  const idea = await prisma.idea.findUnique({
    where: { id: ideaId },
    select: {
      id: true,
      founderId: true,
      isDemoContent: true,
      demoSessionId: true,
      founder: { select: { email: true } },
    },
  });

  if (!idea || !canViewerAccessIdea(idea, viewer)) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }

  if (idea.founderId !== viewer.id && !viewer.isAdmin) {
    throw new AppError(403, 'FORBIDDEN', 'Only the founder can view this idea report');
  }

  return loadIdeaReportData(idea.id, requestedVersion, false, viewer);
}

export async function createShareLink(ideaId: string, viewer: AuthUser) {
  const idea = await prisma.idea.findUnique({
    where: { id: ideaId },
    select: { id: true, founderId: true, status: true },
  });

  if (!idea) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }

  if (idea.founderId !== viewer.id && !viewer.isAdmin) {
    throw new AppError(403, 'FORBIDDEN', 'Only the founder can create a share link');
  }

  if (idea.status === 'DRAFT') {
    throw new AppError(400, 'IDEA_NOT_PUBLISHED', 'Publish your idea before sharing its report');
  }

  const token = generateOpaqueToken();
  const link = await prisma.shareLink.create({
    data: {
      ideaId: idea.id,
      token,
    },
    select: { id: true, token: true, createdAt: true },
  });

  return {
    id: link.id,
    token: link.token,
    createdAt: link.createdAt.toISOString(),
  };
}

export async function revokeShareLink(shareLinkId: string, viewer: AuthUser) {
  const link = await prisma.shareLink.findUnique({
    where: { id: shareLinkId },
    include: {
      idea: { select: { founderId: true } },
    },
  });

  if (!link) {
    throw new AppError(404, 'SHARE_LINK_NOT_FOUND', 'Share link not found');
  }

  if (link.idea.founderId !== viewer.id && !viewer.isAdmin) {
    throw new AppError(403, 'FORBIDDEN', 'Only the founder can revoke this share link');
  }

  await prisma.shareLink.update({
    where: { id: link.id },
    data: { revokedAt: link.revokedAt ?? new Date() },
  });

  return { revoked: true };
}

export async function getPublicSharedReport(
  token: string,
  requestedVersion?: number,
): Promise<HumanReportData> {
  const link = await prisma.shareLink.findUnique({
    where: { token },
    select: { ideaId: true, revokedAt: true },
  });

  if (!link || link.revokedAt !== null) {
    throw new AppError(404, 'SHARE_LINK_NOT_FOUND', 'Shared report link is invalid or revoked');
  }

  return loadIdeaReportData(link.ideaId, requestedVersion, true);
}
