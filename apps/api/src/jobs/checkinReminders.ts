import { sendCheckinReminderEmail } from '../lib/mailer.js';
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/prisma.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface CheckinReminderJobResult {
  scanned: number;
  dayBeforeSent: number;
  dueDaySent: number;
}

export async function runCheckinRemindersJob(
  options: { now?: Date } = {},
): Promise<CheckinReminderJobResult> {
  const now = options.now ?? new Date();
  const in24Hours = new Date(now.getTime() + DAY_MS);

  const candidates = await prisma.checkIn.findMany({
    where: {
      completedAt: null,
      dueAt: { lte: in24Hours },
      OR: [{ remindedDueDay: false }, { remindedDayBefore: false }],
      participation: {
        status: 'ACTIVE',
        idea: { status: 'LIVE' },
      },
    },
    include: {
      participation: {
        include: {
          tester: {
            select: {
              id: true,
              email: true,
              name: true,
              deletedAt: true,
              isBanned: true,
            },
          },
          idea: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      },
    },
  });

  let dayBeforeSent = 0;
  let dueDaySent = 0;

  for (const ci of candidates) {
    const tester = ci.participation.tester;
    const idea = ci.participation.idea;
    if (tester.deletedAt || tester.isBanned) {
      continue;
    }

    const isDueDay = ci.dueAt.getTime() <= now.getTime();

    if (isDueDay) {
      if (ci.remindedDueDay) continue;

      // Atomic conditional update prevents duplicate reminders across concurrent workers.
      const claimed = await prisma.checkIn.updateMany({
        where: { id: ci.id, remindedDueDay: false, completedAt: null },
        data: { remindedDueDay: true },
      });

      if (claimed.count === 1) {
        await prisma.notification.create({
          data: {
            userId: tester.id,
            type: 'CHECKIN_DUE',
            data: {
              ideaId: idea.id,
              ideaTitle: idea.title,
              checkInId: ci.id,
              checkInNumber: ci.number,
              timing: 'DUE_DAY',
              dueAt: ci.dueAt.toISOString(),
              actionUrl: `/ideas/${idea.id}/checkin/${ci.number}`,
            },
          },
        });

        await sendCheckinReminderEmail({
          to: tester.email,
          name: tester.name,
          ideaId: idea.id,
          ideaTitle: idea.title,
          checkInNumber: ci.number,
          kind: 'DUE_DAY',
        });

        dueDaySent += 1;
      }
      continue;
    }

    if (!ci.remindedDayBefore) {
      const claimed = await prisma.checkIn.updateMany({
        where: { id: ci.id, remindedDayBefore: false, completedAt: null },
        data: { remindedDayBefore: true },
      });

      if (claimed.count === 1) {
        await prisma.notification.create({
          data: {
            userId: tester.id,
            type: 'CHECKIN_DUE',
            data: {
              ideaId: idea.id,
              ideaTitle: idea.title,
              checkInId: ci.id,
              checkInNumber: ci.number,
              timing: 'DAY_BEFORE',
              dueAt: ci.dueAt.toISOString(),
              actionUrl: `/ideas/${idea.id}/checkin/${ci.number}`,
            },
          },
        });

        await sendCheckinReminderEmail({
          to: tester.email,
          name: tester.name,
          ideaId: idea.id,
          ideaTitle: idea.title,
          checkInNumber: ci.number,
          kind: 'DAY_BEFORE',
        });

        dayBeforeSent += 1;
      }
    }
  }

  logger.info(
    { scanned: candidates.length, dayBeforeSent, dueDaySent },
    'Completed checkin-reminders job run',
  );

  return {
    scanned: candidates.length,
    dayBeforeSent,
    dueDaySent,
  };
}
