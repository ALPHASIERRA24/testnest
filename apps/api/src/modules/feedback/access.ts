import type { ServerAuthUser } from '../../lib/demo.js';
import { getDemoWriteFields, getViewerDemoSessionId } from '../../lib/demo.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { MATCH_THRESHOLD } from '../matching/scoreMatch.js';

export async function assertIdeaReadable(
  ideaId: string,
  viewer?: ServerAuthUser,
  options: { requireLive?: boolean } = {},
) {
  const idea = await prisma.idea.findUnique({
    where: { id: ideaId },
    include: {
      customQuestions: {
        orderBy: { order: 'asc' },
      },
    },
  });

  if (!idea) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }

  if (idea.isDemoContent && idea.demoSessionId !== getViewerDemoSessionId(viewer)) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }

  const isFounder = viewer?.id === idea.founderId;
  const isAdmin = Boolean(viewer?.isAdmin);

  if ((idea.status === 'DRAFT' || idea.status === 'HIDDEN') && !isFounder && !isAdmin) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }

  if (options.requireLive && idea.status !== 'LIVE') {
    throw new AppError(400, 'IDEA_NOT_LIVE', 'Feedback is only open while an idea is LIVE');
  }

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

    const { demoSessionId } = getDemoWriteFields(viewer);
    const acceptance = await prisma.confidentialityAcceptance.findUnique({
      where: {
        ideaId_userId_demoSessionId: {
          ideaId: idea.id,
          userId: viewer.id,
          demoSessionId,
        },
      },
      select: { acceptedAt: true },
    });

    if (!acceptance) {
      throw new AppError(
        403,
        'TERMS_NOT_ACCEPTED',
        'Accept confidentiality terms before interacting with this private idea',
      );
    }
  }

  return idea;
}
