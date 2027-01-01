import type { CreateCommentInput } from '@testnest/shared';
import { COMMENT_EDIT_WINDOW_MINUTES, MAX_COMMENTS_PER_HOUR } from '@testnest/shared';
import type { ServerAuthUser } from '../../lib/demo.js';
import {
  getDemoVisibilityWhere,
  getDemoWriteFields,
  getViewerDemoSessionId,
} from '../../lib/demo.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { assertIdeaReadable } from '../feedback/access.js';

const COMMENT_AUTHOR_SELECT = {
  id: true,
  username: true,
  name: true,
  avatarUrl: true,
  linkedinVerified: true,
  reputationTier: true,
} as const;

function extractMentionUsernames(body: string): string[] {
  const matches = body.match(/@([a-z0-9_]{3,30})/gi) ?? [];
  const unique = new Set<string>();
  for (const m of matches) {
    unique.add(m.slice(1).toLowerCase());
  }
  return Array.from(unique);
}

export async function listIdeaComments(
  ideaId: string,
  sort: 'top' | 'new',
  viewer?: ServerAuthUser,
) {
  const idea = await assertIdeaReadable(ideaId, viewer);
  const visibility = getDemoVisibilityWhere(viewer);
  const { demoSessionId } = getDemoWriteFields(viewer);

  const comments = await prisma.comment.findMany({
    where: {
      ideaId: idea.id,
      parentId: null,
      AND: [
        visibility,
        {
          OR: [
            { status: 'VISIBLE' },
            {
              status: 'DELETED',
              replies: { some: { status: 'VISIBLE', ...visibility } },
            },
          ],
        },
      ],
    },
    include: {
      author: { select: COMMENT_AUTHOR_SELECT },
      _count: { select: { votes: { where: visibility } } },
      votes: viewer
        ? {
            where: { userId: viewer.id, demoSessionId },
            select: { id: true },
          }
        : false,
      replies: {
        where: { status: 'VISIBLE', ...visibility },
        orderBy: { createdAt: 'asc' },
        include: {
          author: { select: COMMENT_AUTHOR_SELECT },
          _count: { select: { votes: { where: visibility } } },
          votes: viewer
            ? {
                where: { userId: viewer.id, demoSessionId },
                select: { id: true },
              }
            : false,
        },
      },
    },
  });

  const now = Date.now();
  const editCutoffMs = COMMENT_EDIT_WINDOW_MINUTES * 60 * 1000;

  const formatNode = (c: {
    id: string;
    parentId: string | null;
    body: string;
    status: string;
    editedAt: Date | null;
    createdAt: Date;
    authorId: string;
    author: {
      id: string;
      username: string | null;
      name: string | null;
      avatarUrl: string | null;
      linkedinVerified: boolean;
      reputationTier: string;
    };
    _count: { votes: number };
    votes?: Array<{ id: string }>;
  }) => {
    const isDeleted = c.status === 'DELETED';
    const isAuthor = viewer?.id === c.authorId;
    return {
      id: c.id,
      parentId: c.parentId,
      body: isDeleted ? '[Comment deleted]' : c.body,
      deleted: isDeleted,
      editedAt: c.editedAt?.toISOString() ?? null,
      createdAt: c.createdAt.toISOString(),
      author: c.author,
      isFounder: c.authorId === idea.founderId,
      upvotes: c._count.votes,
      viewerHasUpvoted: Boolean(c.votes && c.votes.length > 0),
      canEdit: !isDeleted && isAuthor && now - c.createdAt.getTime() <= editCutoffMs,
      canDelete: !isDeleted && (isAuthor || Boolean(viewer?.isAdmin)),
    };
  };

  const formatted = comments.map((c) => ({
    ...formatNode(c),
    replies: c.replies.map(formatNode),
  }));

  if (sort === 'top') {
    formatted.sort((a, b) => {
      if (b.upvotes !== a.upvotes) return b.upvotes - a.upvotes;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  } else {
    formatted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  return { comments: formatted };
}

export async function createComment(
  ideaId: string,
  author: ServerAuthUser,
  input: CreateCommentInput,
) {
  const idea = await assertIdeaReadable(ideaId, author);
  const visibility = getDemoVisibilityWhere(author);
  const writeFields = getDemoWriteFields(author);

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentCount = await prisma.comment.count({
    where: {
      authorId: author.id,
      createdAt: { gte: hourAgo },
      ...visibility,
    },
  });
  if (recentCount >= MAX_COMMENTS_PER_HOUR) {
    throw new AppError(
      429,
      'COMMENT_RATE_LIMIT',
      `Hourly limit of ${MAX_COMMENTS_PER_HOUR} comments reached. Please try again later.`,
    );
  }

  let parentComment: { id: string; parentId: string | null; authorId: string } | null = null;
  if (input.parentId) {
    const found = await prisma.comment.findUnique({
      where: { id: input.parentId },
      select: {
        id: true,
        ideaId: true,
        parentId: true,
        authorId: true,
        status: true,
        isDemoContent: true,
        demoSessionId: true,
      },
    });
    if (
      !found ||
      found.ideaId !== idea.id ||
      found.status !== 'VISIBLE' ||
      (found.isDemoContent && found.demoSessionId !== getViewerDemoSessionId(author))
    ) {
      throw new AppError(404, 'PARENT_COMMENT_NOT_FOUND', 'Parent comment not found');
    }

    if (found.parentId !== null) {
      throw new AppError(400, 'NESTING_NOT_ALLOWED', 'Replies are limited to one level deep');
    }
    parentComment = found;
  }

  const mentionNames = extractMentionUsernames(input.body);
  const mentionedUsers =
    mentionNames.length > 0
      ? await prisma.user.findMany({
          where: {
            username: { in: mentionNames },
            deletedAt: null,
            isBanned: false,
          },
          select: { id: true, username: true },
        })
      : [];

  const created = await prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: {
        ideaId: idea.id,
        authorId: author.id,
        parentId: parentComment?.id ?? null,
        body: input.body,
        ...writeFields,
      },
      include: {
        author: { select: COMMENT_AUTHOR_SELECT },
      },
    });

    const notifiedUserIds = new Set<string>([author.id]);

    if (parentComment && !notifiedUserIds.has(parentComment.authorId)) {
      notifiedUserIds.add(parentComment.authorId);
      await tx.notification.create({
        data: {
          userId: parentComment.authorId,
          type: 'COMMENT_REPLY',
          data: {
            ideaId: idea.id,
            ideaTitle: idea.title,
            commentId: comment.id,
            actorUsername: author.username,
          },
          ...writeFields,
        },
      });
    }

    if (!notifiedUserIds.has(idea.founderId)) {
      notifiedUserIds.add(idea.founderId);
      await tx.notification.create({
        data: {
          userId: idea.founderId,
          type: 'NEW_COMMENT',
          data: {
            ideaId: idea.id,
            ideaTitle: idea.title,
            commentId: comment.id,
            actorUsername: author.username,
          },
          ...writeFields,
        },
      });
    }

    for (const mentioned of mentionedUsers) {
      if (notifiedUserIds.has(mentioned.id)) continue;
      notifiedUserIds.add(mentioned.id);
      await tx.notification.create({
        data: {
          userId: mentioned.id,
          type: 'COMMENT_MENTION',
          data: {
            ideaId: idea.id,
            ideaTitle: idea.title,
            commentId: comment.id,
            actorUsername: author.username,
          },
          ...writeFields,
        },
      });
    }

    return comment;
  });

  return {
    id: created.id,
    parentId: created.parentId,
    body: created.body,
    deleted: false,
    editedAt: null,
    createdAt: created.createdAt.toISOString(),
    author: created.author,
    isFounder: created.authorId === idea.founderId,
    upvotes: 0,
    viewerHasUpvoted: false,
    canEdit: true,
    canDelete: true,
    replies: [],
  };
}

export async function updateComment(commentId: string, viewer: ServerAuthUser, body: string) {
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: {
      id: true,
      authorId: true,
      status: true,
      createdAt: true,
      isDemoContent: true,
      demoSessionId: true,
    },
  });

  if (
    !comment ||
    comment.status === 'DELETED' ||
    (comment.isDemoContent && comment.demoSessionId !== getViewerDemoSessionId(viewer))
  ) {
    throw new AppError(404, 'COMMENT_NOT_FOUND', 'Comment not found');
  }

  if (comment.authorId !== viewer.id) {
    throw new AppError(403, 'FORBIDDEN', 'You can only edit your own comments');
  }

  const elapsedMs = Date.now() - comment.createdAt.getTime();
  if (elapsedMs > COMMENT_EDIT_WINDOW_MINUTES * 60 * 1000) {
    throw new AppError(
      400,
      'EDIT_WINDOW_EXPIRED',
      `Comments can only be edited within ${COMMENT_EDIT_WINDOW_MINUTES} minutes of posting`,
    );
  }

  const updated = await prisma.comment.update({
    where: { id: comment.id },
    data: {
      body,
      editedAt: new Date(),
    },
    select: {
      id: true,
      body: true,
      editedAt: true,
    },
  });

  return {
    id: updated.id,
    body: updated.body,
    editedAt: updated.editedAt!.toISOString(),
  };
}

export async function deleteComment(commentId: string, viewer: ServerAuthUser) {
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: { id: true, authorId: true, status: true, isDemoContent: true, demoSessionId: true },
  });

  if (
    !comment ||
    comment.status === 'DELETED' ||
    (comment.isDemoContent && comment.demoSessionId !== getViewerDemoSessionId(viewer))
  ) {
    throw new AppError(404, 'COMMENT_NOT_FOUND', 'Comment not found');
  }

  if (comment.authorId !== viewer.id && !viewer.isAdmin) {
    throw new AppError(403, 'FORBIDDEN', 'You can only delete your own comments');
  }

  await prisma.comment.update({
    where: { id: comment.id },
    data: { status: 'DELETED' },
  });

  return { deleted: true };
}

export async function voteComment(commentId: string, viewer: ServerAuthUser, upvote: boolean) {
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: { id: true, ideaId: true, status: true, isDemoContent: true, demoSessionId: true },
  });

  if (
    !comment ||
    comment.status !== 'VISIBLE' ||
    (comment.isDemoContent && comment.demoSessionId !== getViewerDemoSessionId(viewer))
  ) {
    throw new AppError(404, 'COMMENT_NOT_FOUND', 'Comment not found');
  }

  await assertIdeaReadable(comment.ideaId, viewer);
  const writeFields = getDemoWriteFields(viewer);
  const visibility = getDemoVisibilityWhere(viewer);

  if (upvote) {
    await prisma.commentVote.upsert({
      where: {
        commentId_userId_demoSessionId: {
          commentId: comment.id,
          userId: viewer.id,
          demoSessionId: writeFields.demoSessionId,
        },
      },
      create: {
        commentId: comment.id,
        userId: viewer.id,
        ...writeFields,
      },
      update: {},
    });
  } else {
    await prisma.commentVote.deleteMany({
      where: { commentId: comment.id, userId: viewer.id, demoSessionId: writeFields.demoSessionId },
    });
  }

  const upvotes = await prisma.commentVote.count({
    where: { commentId: comment.id, ...visibility },
  });

  return {
    commentId: comment.id,
    upvotes,
    viewerHasUpvoted: upvote,
  };
}
