import { Router } from 'express';
import type { ServerAuthUser } from '../../lib/demo.js';
import { getDemoIdeaVisibilityWhere, getDemoVisibilityWhere } from '../../lib/demo.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { MATCH_THRESHOLD } from '../matching/scoreMatch.js';

const MIN_MATCHED_BEFORE_FALLBACK = 5;

function buildFeedIdeaInclude(visibility: ReturnType<typeof getDemoVisibilityWhere>) {
  return {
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
      where: { type: 'IMAGE' as const },
      orderBy: { order: 'asc' as const },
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
  };
}

function toSummary(
  idea: {
    id: string;
    title: string;
    pitch: string;
    category: string;
    stage: string;
    track: string;
    durationDays: number;
    visibility: string;
    status: string;
    startsAt: Date | null;
    endsAt: Date | null;
    createdAt: Date;
    founder: {
      id: string;
      username: string | null;
      name: string | null;
      avatarUrl: string | null;
      linkedinVerified: boolean;
    };
    media: Array<{ url: string }>;
    _count: { reactions: number; reviews: number; comments: number };
  },
  matchScore?: number,
) {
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
    founder: idea.founder,
    coverImageUrl: idea.media[0]?.url ?? null,
    counts: idea._count,
    ...(matchScore !== undefined ? { matchScore } : {}),
  };
}

export async function getMatchedFeed(viewerOrId: ServerAuthUser | string) {
  const viewer = typeof viewerOrId === 'string' ? undefined : viewerOrId;
  const userId = typeof viewerOrId === 'string' ? viewerOrId : viewerOrId.id;
  const visibility = getDemoVisibilityWhere(viewer);
  const ideaVisibility = getDemoIdeaVisibilityWhere(viewer);
  const feedIdeaInclude = buildFeedIdeaInclude(visibility);

  const matches = await prisma.ideaMatch.findMany({
    where: {
      testerId: userId,
      score: { gte: MATCH_THRESHOLD },
      idea: {
        status: 'LIVE',
        founderId: { not: userId },
        ...ideaVisibility,
        reviews: {
          none: { testerId: userId, ...visibility },
        },
      },
    },
    include: {
      idea: {
        include: feedIdeaInclude,
      },
    },
  });

  // Sort by: match score desc -> freshness (startsAt/createdAt desc) -> fewest reviews asc
  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const aTime = (a.idea.startsAt ?? a.idea.createdAt).getTime();
    const bTime = (b.idea.startsAt ?? b.idea.createdAt).getTime();
    if (bTime !== aTime) return bTime - aTime;
    return a.idea._count.reviews - b.idea._count.reviews;
  });

  const matched = matches.map((m) => toSummary(m.idea, m.score));
  const matchedIds = matched.map((m) => m.id);

  let fallback: ReturnType<typeof toSummary>[] = [];
  if (matched.length < MIN_MATCHED_BEFORE_FALLBACK) {
    const needed = MIN_MATCHED_BEFORE_FALLBACK - matched.length;
    const publicIdeas = await prisma.idea.findMany({
      where: {
        visibility: 'PUBLIC',
        status: 'LIVE',
        founderId: { not: userId },
        id: { notIn: matchedIds },
        ...ideaVisibility,
        reviews: {
          none: { testerId: userId, ...visibility },
        },
      },
      orderBy: [{ reviews: { _count: 'asc' } }, { startsAt: 'desc' }, { createdAt: 'desc' }],
      take: Math.max(needed, 5),
      include: feedIdeaInclude,
    });
    fallback = publicIdeas.map((idea) => toSummary(idea));
  }

  return {
    threshold: MATCH_THRESHOLD,
    matched,
    fallback,
  };
}

export const feedRouter = Router();

feedRouter.get('/matched', requireAuth, async (req, res, next) => {
  try {
    const feed = await getMatchedFeed(req.authUser!);
    res.status(200).json(feed);
  } catch (err) {
    next(err);
  }
});
