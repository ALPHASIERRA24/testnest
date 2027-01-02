import { Prisma } from '@prisma/client';
import type { ExploreIdeasQuery, IdeaSummary, IdeaUpsertInput } from '@testnest/shared';
import type { ServerAuthUser } from '../../lib/demo.js';
import {
  canViewerAccessIdea,
  getDemoIdeaVisibilityWhere,
  getDemoVisibilityWhere,
  getDemoWriteFields,
  getViewerDemoSessionId,
} from '../../lib/demo.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { MATCH_THRESHOLD } from '../matching/scoreMatch.js';
import { computeMatchesForIdea } from '../matching/service.js';

const IDEA_DETAIL_INCLUDE = {
  founder: {
    select: {
      id: true,
      email: true,
      username: true,
      name: true,
      avatarUrl: true,
      linkedinVerified: true,
    },
  },
  target: true,
  media: { orderBy: { order: 'asc' as const } },
  customQuestions: { orderBy: { order: 'asc' as const } },
  _count: {
    select: {
      reactions: true,
      reviews: true,
      comments: true,
    },
  },
};

function buildSnapshot(input: IdeaUpsertInput) {
  return {
    title: input.title,
    pitch: input.pitch,
    problem: input.problem,
    howItWorks: input.howItWorks,
    category: input.category,
    stage: input.stage,
    track: input.track,
    durationDays: input.durationDays,
    prototypeType: input.prototypeType ?? null,
    prototypeUrl: input.prototypeUrl ?? null,
    visibility: input.visibility,
    payMode: input.payMode,
    media: input.media,
  };
}

function formatIdeaDetail(idea: Prisma.IdeaGetPayload<{ include: typeof IDEA_DETAIL_INCLUDE }>) {
  return {
    id: idea.id,
    founderId: idea.founderId,
    title: idea.title,
    pitch: idea.pitch,
    problem: idea.problem,
    howItWorks: idea.howItWorks,
    category: idea.category,
    stage: idea.stage,
    track: idea.track,
    durationDays: idea.durationDays,
    prototypeType: idea.prototypeType,
    prototypeUrl: idea.prototypeUrl,
    visibility: idea.visibility,
    status: idea.status,
    showToInvestors: idea.showToInvestors,
    payMode: idea.payMode,
    startsAt: idea.startsAt?.toISOString() ?? null,
    endsAt: idea.endsAt?.toISOString() ?? null,
    currentVersion: idea.currentVersion,
    createdAt: idea.createdAt.toISOString(),
    updatedAt: idea.updatedAt.toISOString(),
    founder: {
      id: idea.founder.id,
      username: idea.founder.username,
      name: idea.founder.name,
      avatarUrl: idea.founder.avatarUrl,
      linkedinVerified: idea.founder.linkedinVerified,
    },
    target: idea.target
      ? {
          ageGroups: idea.target.ageGroups,
          professions: idea.target.professions,
          lifeStages: idea.target.lifeStages,
          interests: idea.target.interests,
          problems: idea.target.problems,
          cities: idea.target.cities,
        }
      : {
          ageGroups: [],
          professions: [],
          lifeStages: [],
          interests: [],
          problems: [],
          cities: [],
        },
    media: idea.media.map((m) => ({
      id: m.id,
      type: m.type,
      url: m.url,
      publicId: m.publicId,
      order: m.order,
    })),
    customQuestions: idea.customQuestions.map((q) => ({
      id: q.id,
      order: q.order,
      text: q.text,
      type: q.type,
      options: q.options,
    })),
    counts: {
      reactions: idea._count.reactions,
      reviews: idea._count.reviews,
      comments: idea._count.comments,
    },
  };
}

function formatIdeaSummary(
  idea: Prisma.IdeaGetPayload<{
    include: {
      founder: {
        select: {
          id: true;
          username: true;
          name: true;
          avatarUrl: true;
          linkedinVerified: true;
        };
      };
      media: {
        where: { type: 'IMAGE' };
        orderBy: { order: 'asc' };
        take: 1;
        select: { url: true };
      };
      _count: {
        select: { reactions: true; reviews: true; comments: true };
      };
    };
  }>,
): IdeaSummary {
  return {
    id: idea.id,
    title: idea.title,
    pitch: idea.pitch,
    category: idea.category,
    stage: idea.stage,
    track: idea.track,
    durationDays: idea.durationDays,
    visibility: idea.visibility,
    status: idea.status,
    startsAt: idea.startsAt?.toISOString() ?? null,
    endsAt: idea.endsAt?.toISOString() ?? null,
    createdAt: idea.createdAt.toISOString(),
    founder: {
      id: idea.founder.id,
      username: idea.founder.username,
      name: idea.founder.name,
      avatarUrl: idea.founder.avatarUrl,
      linkedinVerified: idea.founder.linkedinVerified,
    },
    coverImageUrl: idea.media[0]?.url ?? null,
    counts: {
      reactions: idea._count.reactions,
      reviews: idea._count.reviews,
      comments: idea._count.comments,
    },
  };
}

export async function createIdea(founder: ServerAuthUser, input: IdeaUpsertInput) {
  const writeFields = getDemoWriteFields(founder);
  const idea = await prisma.idea.create({
    data: {
      founderId: founder.id,
      ...writeFields,
      title: input.title,
      pitch: input.pitch,
      problem: input.problem,
      howItWorks: input.howItWorks,
      category: input.category,
      stage: input.stage,
      track: input.track,
      durationDays: input.durationDays,
      prototypeType: input.prototypeType ?? null,
      prototypeUrl: input.prototypeUrl || null,
      visibility: input.visibility,
      status: 'DRAFT',
      showToInvestors: input.showToInvestors,
      payMode: input.payMode,
      currentVersion: 1,
      target: {
        create: {
          ageGroups: input.target.ageGroups,
          professions: input.target.professions,
          lifeStages: input.target.lifeStages,
          interests: input.target.interests,
          problems: input.target.problems,
          cities: input.target.cities,
        },
      },
      media: {
        create: input.media.map((m, idx) => ({
          type: m.type,
          url: m.url,
          publicId: m.publicId,
          order: idx,
        })),
      },
      customQuestions: {
        create: input.customQuestions.map((q, idx) => ({
          order: idx,
          text: q.text,
          type: q.type,
          options: q.type === 'CHOICE' ? q.options : [],
        })),
      },
      versions: {
        create: {
          number: 1,
          snapshot: buildSnapshot(input),
        },
      },
    },
    include: IDEA_DETAIL_INCLUDE,
  });

  return formatIdeaDetail(idea);
}

export async function updateIdea(ideaId: string, founder: ServerAuthUser, input: IdeaUpsertInput) {
  const existing = await prisma.idea.findUnique({
    where: { id: ideaId },
    select: {
      id: true,
      founderId: true,
      status: true,
      currentVersion: true,
      isDemoContent: true,
      demoSessionId: true,
    },
  });

  if (
    !existing ||
    (existing.isDemoContent && existing.demoSessionId !== getViewerDemoSessionId(founder))
  ) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }
  if (existing.founderId !== founder.id) {
    throw new AppError(403, 'FORBIDDEN', 'Only the founder can edit this idea');
  }
  if (founder.isDemo && !existing.isDemoContent) {
    throw new AppError(
      403,
      'DEMO_RESTRICTED',
      'Baseline demo ideas are read-only. Sign up to edit or create your own.',
    );
  }
  if (existing.status !== 'DRAFT') {
    throw new AppError(
      400,
      'IDEA_NOT_DRAFT',
      'Only draft ideas can be edited directly. Create a new round to update a live idea.',
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.ideaMedia.deleteMany({ where: { ideaId } });
    await tx.customQuestion.deleteMany({ where: { ideaId } });

    return tx.idea.update({
      where: { id: ideaId },
      data: {
        title: input.title,
        pitch: input.pitch,
        problem: input.problem,
        howItWorks: input.howItWorks,
        category: input.category,
        stage: input.stage,
        track: input.track,
        durationDays: input.durationDays,
        prototypeType: input.prototypeType ?? null,
        prototypeUrl: input.prototypeUrl || null,
        visibility: input.visibility,
        showToInvestors: input.showToInvestors,
        payMode: input.payMode,
        target: {
          upsert: {
            create: {
              ageGroups: input.target.ageGroups,
              professions: input.target.professions,
              lifeStages: input.target.lifeStages,
              interests: input.target.interests,
              problems: input.target.problems,
              cities: input.target.cities,
            },
            update: {
              ageGroups: input.target.ageGroups,
              professions: input.target.professions,
              lifeStages: input.target.lifeStages,
              interests: input.target.interests,
              problems: input.target.problems,
              cities: input.target.cities,
            },
          },
        },
        media: {
          create: input.media.map((m, idx) => ({
            type: m.type,
            url: m.url,
            publicId: m.publicId,
            order: idx,
          })),
        },
        customQuestions: {
          create: input.customQuestions.map((q, idx) => ({
            order: idx,
            text: q.text,
            type: q.type,
            options: q.type === 'CHOICE' ? q.options : [],
          })),
        },
        versions: {
          upsert: {
            where: {
              ideaId_number: { ideaId, number: existing.currentVersion },
            },
            create: {
              number: existing.currentVersion,
              snapshot: buildSnapshot(input),
            },
            update: {
              snapshot: buildSnapshot(input),
            },
          },
        },
      },
      include: IDEA_DETAIL_INCLUDE,
    });
  });

  return formatIdeaDetail(updated);
}

export async function publishIdea(ideaId: string, founder: ServerAuthUser) {
  const existing = await prisma.idea.findUnique({
    where: { id: ideaId },
    select: {
      id: true,
      founderId: true,
      status: true,
      durationDays: true,
      isDemoContent: true,
      demoSessionId: true,
    },
  });

  if (
    !existing ||
    (existing.isDemoContent && existing.demoSessionId !== getViewerDemoSessionId(founder))
  ) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }
  if (existing.founderId !== founder.id) {
    throw new AppError(403, 'FORBIDDEN', 'Only the founder can publish this idea');
  }
  if (founder.isDemo && !existing.isDemoContent) {
    throw new AppError(
      403,
      'DEMO_RESTRICTED',
      'Baseline demo ideas are read-only. Sign up to manage your own ideas.',
    );
  }
  if (existing.status !== 'DRAFT') {
    throw new AppError(400, 'ALREADY_PUBLISHED', 'This idea is already published or closed');
  }

  const now = new Date();
  const endsAt = new Date(now.getTime() + existing.durationDays * 24 * 60 * 60 * 1000);

  const published = await prisma.idea.update({
    where: { id: ideaId },
    data: {
      status: 'LIVE',
      startsAt: now,
      endsAt,
    },
    include: IDEA_DETAIL_INCLUDE,
  });

  await computeMatchesForIdea(published.id);

  return formatIdeaDetail(published);
}

export async function closeIdea(ideaId: string, founder: ServerAuthUser) {
  const existing = await prisma.idea.findUnique({
    where: { id: ideaId },
    select: {
      id: true,
      founderId: true,
      status: true,
      isDemoContent: true,
      demoSessionId: true,
    },
  });

  if (
    !existing ||
    (existing.isDemoContent && existing.demoSessionId !== getViewerDemoSessionId(founder))
  ) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }
  if (existing.founderId !== founder.id) {
    throw new AppError(403, 'FORBIDDEN', 'Only the founder can close this idea');
  }
  if (founder.isDemo && !existing.isDemoContent) {
    throw new AppError(
      403,
      'DEMO_RESTRICTED',
      'Baseline demo ideas cannot be closed in demo mode. Sign up to do this for real.',
    );
  }
  if (existing.status !== 'LIVE') {
    throw new AppError(400, 'NOT_LIVE', 'Only live ideas can be closed');
  }

  const closed = await prisma.idea.update({
    where: { id: ideaId },
    data: {
      status: 'CLOSED',
      endsAt: new Date(),
    },
    include: IDEA_DETAIL_INCLUDE,
  });

  return formatIdeaDetail(closed);
}

/** Permanently delete an idea (founder or admin only) and clean up orphan moderation reports. */
export async function deleteIdea(
  ideaId: string,
  actor: ServerAuthUser,
): Promise<{ deletedId: string }> {
  const existing = await prisma.idea.findUnique({
    where: { id: ideaId },
    select: { id: true, founderId: true, isDemoContent: true, demoSessionId: true },
  });

  if (
    !existing ||
    (existing.isDemoContent && existing.demoSessionId !== getViewerDemoSessionId(actor))
  ) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }
  if (existing.founderId !== actor.id && !actor.isAdmin) {
    throw new AppError(403, 'FORBIDDEN', 'Only the founder can delete this idea');
  }
  if (actor.isDemo && !existing.isDemoContent) {
    throw new AppError(
      403,
      'DEMO_RESTRICTED',
      'Sign up to do this for real — you can only delete ideas created in your demo session.',
    );
  }

  await prisma.$transaction([
    prisma.contentReport.deleteMany({
      where: { targetType: 'IDEA', targetId: ideaId },
    }),
    prisma.idea.delete({
      where: { id: ideaId },
    }),
  ]);

  return { deletedId: ideaId };
}

export async function listMyIdeas(founder: ServerAuthUser): Promise<IdeaSummary[]> {
  const visibility = getDemoVisibilityWhere(founder);
  const ideas = await prisma.idea.findMany({
    where: { founderId: founder.id, ...visibility },
    orderBy: { updatedAt: 'desc' },
    include: {
      founder: {
        select: {
          id: true,
          username: true,
          name: true,
          avatarUrl: true,
          linkedinVerified: true,
        },
      },
      media: {
        where: { type: 'IMAGE' },
        orderBy: { order: 'asc' },
        take: 1,
        select: { url: true },
      },
      _count: {
        select: {
          reactions: { where: visibility },
          reviews: { where: visibility },
          comments: { where: visibility },
        },
      },
    },
  });

  return ideas.map(formatIdeaSummary);
}

export async function exploreIdeas(query: ExploreIdeasQuery, viewer?: ServerAuthUser) {
  const visibility = getDemoVisibilityWhere(viewer);
  const ideaVisibility = getDemoIdeaVisibilityWhere(viewer);
  const where: Prisma.IdeaWhereInput = {
    visibility: 'PUBLIC',
    status: { in: ['LIVE', 'CLOSED'] },
    ...ideaVisibility,
    ...(query.category ? { category: query.category } : {}),
    ...(query.stage ? { stage: query.stage } : {}),
    ...(query.track ? { track: query.track } : {}),
  };

  let orderBy: Prisma.IdeaOrderByWithRelationInput[];
  if (query.sort === 'most_needed') {
    orderBy = [{ reviews: { _count: 'asc' } }, { createdAt: 'desc' }];
  } else if (query.sort === 'trending') {
    orderBy = [
      { reviews: { _count: 'desc' } },
      { reactions: { _count: 'desc' } },
      { createdAt: 'desc' },
    ];
  } else {
    orderBy = [{ startsAt: 'desc' }, { createdAt: 'desc' }];
  }

  const rows = await prisma.idea.findMany({
    where,
    orderBy,
    take: query.limit + 1,
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    include: {
      founder: {
        select: {
          id: true,
          username: true,
          name: true,
          avatarUrl: true,
          linkedinVerified: true,
        },
      },
      media: {
        where: { type: 'IMAGE' },
        orderBy: { order: 'asc' },
        take: 1,
        select: { url: true },
      },
      _count: {
        select: {
          reactions: { where: visibility },
          reviews: { where: visibility },
          comments: { where: visibility },
        },
      },
    },
  });

  const hasMore = rows.length > query.limit;
  const pageItems = hasMore ? rows.slice(0, query.limit) : rows;
  const nextCursor = hasMore ? (pageItems[pageItems.length - 1]?.id ?? null) : null;

  return {
    items: pageItems.map(formatIdeaSummary),
    nextCursor,
  };
}

export async function getIdeaDetail(ideaId: string, viewer?: ServerAuthUser) {
  const visibility = getDemoVisibilityWhere(viewer);
  const idea = await prisma.idea.findUnique({
    where: { id: ideaId },
    include: {
      ...IDEA_DETAIL_INCLUDE,
      _count: {
        select: {
          reactions: { where: visibility },
          reviews: { where: visibility },
          comments: { where: visibility },
        },
      },
    },
  });

  if (!idea || !canViewerAccessIdea(idea, viewer)) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }

  const isFounder = viewer?.id === idea.founderId;
  const isAdmin = Boolean(viewer?.isAdmin);

  if ((idea.status === 'DRAFT' || idea.status === 'HIDDEN') && !isFounder && !isAdmin) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }

  let matchScore: number | null = null;

  if (idea.visibility === 'PRIVATE' && !isFounder && !isAdmin) {
    if (!viewer) {
      throw new AppError(
        403,
        'PRIVATE_IDEA',
        'This idea is private and only visible to matched testers',
      );
    }

    const match = await prisma.ideaMatch.findUnique({
      where: {
        ideaId_testerId: { ideaId: idea.id, testerId: viewer.id },
      },
      select: { score: true },
    });

    if (!match || match.score < MATCH_THRESHOLD) {
      throw new AppError(
        403,
        'PRIVATE_IDEA',
        'This idea is private and only visible to matched testers',
      );
    }

    matchScore = match.score;

    const { demoSessionId } = getDemoWriteFields(viewer);
    const acceptance = await prisma.confidentialityAcceptance.findUnique({
      where: {
        ideaId_userId_demoSessionId: { ideaId: idea.id, userId: viewer.id, demoSessionId },
      },
      select: { acceptedAt: true },
    });

    if (!acceptance) {
      return {
        locked: true as const,
        matchScore,
        preview: {
          id: idea.id,
          title: idea.title,
          category: idea.category,
          stage: idea.stage,
          track: idea.track,
          durationDays: idea.durationDays,
          visibility: idea.visibility,
          status: idea.status,
          founder: {
            id: idea.founder.id,
            username: idea.founder.username,
            name: idea.founder.name,
            avatarUrl: idea.founder.avatarUrl,
            linkedinVerified: idea.founder.linkedinVerified,
          },
        },
      };
    }
  }

  if (viewer && !isFounder && idea.status !== 'DRAFT') {
    const writeFields = getDemoWriteFields(viewer);
    await prisma.ideaView.upsert({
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
        viewedAt: new Date(),
        ...writeFields,
      },
      update: {
        viewedAt: new Date(),
      },
    });
  }

  return {
    locked: false as const,
    matchScore,
    idea: formatIdeaDetail(idea),
  };
}

export async function acceptConfidentialityTerms(ideaId: string, viewer: ServerAuthUser) {
  const idea = await prisma.idea.findUnique({
    where: { id: ideaId },
    select: {
      id: true,
      founderId: true,
      visibility: true,
      status: true,
      isDemoContent: true,
      demoSessionId: true,
      founder: { select: { email: true } },
    },
  });

  if (
    !idea ||
    idea.status === 'DRAFT' ||
    idea.status === 'HIDDEN' ||
    !canViewerAccessIdea(idea, viewer)
  ) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }

  if (idea.visibility !== 'PRIVATE') {
    return { accepted: true };
  }

  if (idea.founderId !== viewer.id) {
    const match = await prisma.ideaMatch.findUnique({
      where: { ideaId_testerId: { ideaId, testerId: viewer.id } },
      select: { score: true },
    });
    if (!match || match.score < MATCH_THRESHOLD) {
      throw new AppError(403, 'PRIVATE_IDEA', 'Only matched testers can access this private idea');
    }
  }

  const now = new Date();
  const writeFields = getDemoWriteFields(viewer);
  await prisma.$transaction([
    prisma.confidentialityAcceptance.upsert({
      where: {
        ideaId_userId_demoSessionId: {
          ideaId,
          userId: viewer.id,
          demoSessionId: writeFields.demoSessionId,
        },
      },
      create: { ideaId, userId: viewer.id, acceptedAt: now, ...writeFields },
      update: { acceptedAt: now },
    }),
    prisma.ideaView.upsert({
      where: {
        ideaId_userId_demoSessionId: {
          ideaId,
          userId: viewer.id,
          demoSessionId: writeFields.demoSessionId,
        },
      },
      create: { ideaId, userId: viewer.id, viewedAt: now, ...writeFields },
      update: { viewedAt: now },
    }),
  ]);

  return { accepted: true };
}

export async function getIdeaViewers(ideaId: string, viewer: ServerAuthUser) {
  const idea = await prisma.idea.findUnique({
    where: { id: ideaId },
    select: { id: true, founderId: true, isDemoContent: true, demoSessionId: true },
  });

  if (!idea || !canViewerAccessIdea(idea, viewer)) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }

  if (idea.founderId !== viewer.id && !viewer.isAdmin) {
    throw new AppError(403, 'FORBIDDEN', 'Only the founder can view the viewer list');
  }

  const visibility = getDemoVisibilityWhere(viewer);
  const [views, acceptances] = await Promise.all([
    prisma.ideaView.findMany({
      where: { ideaId, ...visibility },
      orderBy: { viewedAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true,
            linkedinVerified: true,
            reputationTier: true,
          },
        },
      },
    }),
    prisma.confidentialityAcceptance.findMany({
      where: { ideaId, ...visibility },
      select: { userId: true, acceptedAt: true },
    }),
  ]);

  const acceptedMap = new Map(acceptances.map((a) => [a.userId, a.acceptedAt.toISOString()]));

  return views.map((v) => ({
    user: v.user,
    viewedAt: v.viewedAt.toISOString(),
    acceptedTermsAt: acceptedMap.get(v.userId) ?? null,
  }));
}
