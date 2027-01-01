import type {
  CheckInFrequency,
  CheckInState,
  JoinedCheckInItem,
  MyTestsResponse,
  SubmitCheckInInput,
  TestParticipationItem,
} from '@testnest/shared';
import type { ServerAuthUser } from '../../lib/demo.js';
import {
  getDemoVisibilityWhere,
  getDemoWriteFields,
  getViewerDemoSessionId,
} from '../../lib/demo.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { assertIdeaReadable } from '../feedback/access.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export function buildCheckInSchedule(
  joinedAt: Date,
  durationDays: number,
): Array<{ number: number; dueAt: Date }> {
  const finalDay = Math.max(durationDays, 21);
  return [
    { number: 1, dueAt: new Date(joinedAt.getTime() + 7 * DAY_MS) },
    { number: 2, dueAt: new Date(joinedAt.getTime() + 14 * DAY_MS) },
    { number: 3, dueAt: new Date(joinedAt.getTime() + finalDay * DAY_MS) },
  ];
}

function getCheckInState(completedAt: Date | null, dueAt: Date, now: Date): CheckInState {
  if (completedAt) return 'COMPLETED';
  if (dueAt.getTime() <= now.getTime()) return 'DUE';
  return 'UPCOMING';
}

function formatCheckIn(
  ci: {
    id: string;
    number: number;
    dueAt: Date;
    completedAt: Date | null;
    usedThisWeek: boolean | null;
    frequency: string | null;
    disappointment: JoinedCheckInItem['disappointment'];
    whatChanged: string | null;
    fixFirst: string | null;
  },
  now: Date,
): JoinedCheckInItem {
  return {
    id: ci.id,
    number: ci.number,
    dueAt: ci.dueAt.toISOString(),
    completedAt: ci.completedAt ? ci.completedAt.toISOString() : null,
    status: getCheckInState(ci.completedAt, ci.dueAt, now),
    usedThisWeek: ci.usedThisWeek,
    frequency: (ci.frequency as CheckInFrequency | null) ?? null,
    disappointment: ci.disappointment,
    whatChanged: ci.whatChanged,
    fixFirst: ci.fixFirst,
  };
}

const participationInclude = {
  idea: {
    select: {
      id: true,
      title: true,
      pitch: true,
      category: true,
      stage: true,
      track: true,
      durationDays: true,
      prototypeType: true,
      prototypeUrl: true,
      status: true,
      currentVersion: true,
      founder: {
        select: {
          id: true,
          username: true,
          name: true,
        },
      },
    },
  },
  checkIns: {
    orderBy: { number: 'asc' as const },
  },
};

function formatParticipation(
  row: Awaited<ReturnType<typeof prisma.testParticipation.findFirstOrThrow>> & {
    idea: TestParticipationItem['idea'];
    checkIns: Array<{
      id: string;
      number: number;
      dueAt: Date;
      completedAt: Date | null;
      usedThisWeek: boolean | null;
      frequency: string | null;
      disappointment: JoinedCheckInItem['disappointment'];
      whatChanged: string | null;
      fixFirst: string | null;
    }>;
  },
  now: Date,
): TestParticipationItem {
  return {
    id: row.id,
    ideaId: row.ideaId,
    versionNumber: row.versionNumber,
    status: row.status,
    joinedAt: row.joinedAt.toISOString(),
    idea: row.idea,
    checkIns: row.checkIns.map((ci) => formatCheckIn(ci, now)),
  };
}

export async function joinPrototypeTest(
  ideaId: string,
  viewer: ServerAuthUser,
  options: { now?: Date } = {},
): Promise<{ participation: TestParticipationItem; alreadyJoined: boolean }> {
  const now = options.now ?? new Date();
  const idea = await assertIdeaReadable(ideaId, viewer, { requireLive: true });

  if (idea.track !== 'PROTOTYPE') {
    throw new AppError(
      400,
      'NOT_PROTOTYPE_TEST',
      'Only prototype track ideas support multi-week test check-ins',
    );
  }

  if (idea.founderId === viewer.id) {
    throw new AppError(403, 'SELF_JOIN_FORBIDDEN', 'Founders cannot join their own prototype test');
  }

  const writeFields = getDemoWriteFields(viewer);

  const existing = await prisma.testParticipation.findUnique({
    where: {
      ideaId_testerId_versionNumber_demoSessionId: {
        ideaId: idea.id,
        testerId: viewer.id,
        versionNumber: idea.currentVersion,
        demoSessionId: writeFields.demoSessionId,
      },
    },
    include: participationInclude,
  });

  if (existing) {
    return {
      participation: formatParticipation(existing, now),
      alreadyJoined: true,
    };
  }

  const schedule = buildCheckInSchedule(now, idea.durationDays);

  const created = await prisma.testParticipation.create({
    data: {
      ideaId: idea.id,
      testerId: viewer.id,
      versionNumber: idea.currentVersion,
      joinedAt: now,
      status: 'ACTIVE',
      ...writeFields,
      checkIns: {
        create: schedule.map((slot) => ({
          number: slot.number,
          dueAt: slot.dueAt,
          ...writeFields,
        })),
      },
    },
    include: participationInclude,
  });

  return {
    participation: formatParticipation(created, now),
    alreadyJoined: false,
  };
}

export async function getMyTests(
  viewerOrId: ServerAuthUser | string,
  options: { now?: Date } = {},
): Promise<MyTestsResponse> {
  const now = options.now ?? new Date();
  const viewer = typeof viewerOrId === 'string' ? undefined : viewerOrId;
  const viewerId = typeof viewerOrId === 'string' ? viewerOrId : viewerOrId.id;
  const visibility = getDemoVisibilityWhere(viewer);

  const [participationsRaw, reviewsRaw] = await Promise.all([
    prisma.testParticipation.findMany({
      where: { testerId: viewerId, ...visibility },
      orderBy: { joinedAt: 'desc' },
      include: participationInclude,
    }),
    prisma.review.findMany({
      where: { testerId: viewerId, status: 'VISIBLE', ...visibility },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        ideaId: true,
        versionNumber: true,
        disappointment: true,
        helpful: true,
        createdAt: true,
        idea: {
          select: { title: true },
        },
      },
    }),
  ]);

  const participations = participationsRaw.map((row) => formatParticipation(row, now));

  let activeTests = 0;
  let completedTests = 0;
  let dueCheckIns = 0;

  for (const p of participations) {
    if (p.status === 'ACTIVE') activeTests += 1;
    if (p.status === 'COMPLETED') completedTests += 1;
    for (const ci of p.checkIns) {
      if (ci.status === 'DUE') dueCheckIns += 1;
    }
  }

  return {
    counts: {
      activeTests,
      completedTests,
      dueCheckIns,
    },
    participations,
    myReviews: reviewsRaw.map((r) => ({
      id: r.id,
      ideaId: r.ideaId,
      ideaTitle: r.idea.title,
      versionNumber: r.versionNumber,
      disappointment: r.disappointment,
      helpful: r.helpful,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function submitCheckIn(
  checkInId: string,
  viewer: ServerAuthUser,
  input: SubmitCheckInInput,
  options: { now?: Date } = {},
): Promise<{
  checkIn: JoinedCheckInItem;
  participationStatus: 'ACTIVE' | 'COMPLETED' | 'DROPPED';
}> {
  const now = options.now ?? new Date();

  const existing = await prisma.checkIn.findUnique({
    where: { id: checkInId },
    include: {
      participation: {
        include: {
          checkIns: { orderBy: { number: 'asc' } },
        },
      },
    },
  });

  if (
    !existing ||
    (existing.isDemoContent && existing.demoSessionId !== getViewerDemoSessionId(viewer))
  ) {
    throw new AppError(404, 'CHECKIN_NOT_FOUND', 'Check-in not found');
  }

  if (existing.participation.testerId !== viewer.id) {
    throw new AppError(403, 'FORBIDDEN', 'You can only complete your own prototype check-ins');
  }

  if (existing.completedAt) {
    throw new AppError(
      409,
      'CHECKIN_ALREADY_COMPLETED',
      'This check-in has already been submitted',
    );
  }

  if (existing.number > 1) {
    const previous = existing.participation.checkIns.find((c) => c.number === existing.number - 1);
    if (previous && !previous.completedAt) {
      throw new AppError(
        400,
        'PREVIOUS_CHECKIN_PENDING',
        `Complete Check-in #${existing.number - 1} before submitting Check-in #${existing.number}`,
      );
    }
  }

  const allOthersCompleted = existing.participation.checkIns
    .filter((c) => c.id !== existing.id)
    .every((c) => c.completedAt !== null);

  const nextParticipationStatus = allOthersCompleted ? 'COMPLETED' : existing.participation.status;

  const writeFields = getDemoWriteFields(viewer);
  const updated = await prisma.$transaction(async (tx) => {
    const ci = await tx.checkIn.update({
      where: { id: existing.id },
      data: {
        completedAt: now,
        usedThisWeek: input.usedThisWeek,
        frequency: input.frequency,
        disappointment: input.disappointment,
        whatChanged: input.whatChanged,
        fixFirst: input.fixFirst,
      },
    });

    await tx.reaction.upsert({
      where: {
        ideaId_userId_versionNumber_demoSessionId: {
          ideaId: existing.participation.ideaId,
          userId: viewer.id,
          versionNumber: existing.participation.versionNumber,
          demoSessionId: writeFields.demoSessionId,
        },
      },
      update: { value: input.reaction },
      create: {
        ideaId: existing.participation.ideaId,
        userId: viewer.id,
        versionNumber: existing.participation.versionNumber,
        value: input.reaction,
        ...writeFields,
      },
    });

    if (allOthersCompleted && existing.participation.status !== 'COMPLETED') {
      await tx.testParticipation.update({
        where: { id: existing.participationId },
        data: { status: 'COMPLETED' },
      });
    }

    return ci;
  });

  return {
    checkIn: formatCheckIn(updated, now),
    participationStatus: nextParticipationStatus,
  };
}
