import { PgBoss } from 'pg-boss';
import { env, getActiveDatabaseUrl } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { runCheckinRemindersJob } from './checkinReminders.js';

export const CHECKIN_REMINDERS_QUEUE = 'checkin-reminders';

let bossInstance: PgBoss | null = null;

export async function startJobQueue(): Promise<PgBoss | null> {
  if (env.NODE_ENV === 'test') {
    return null;
  }

  if (bossInstance) {
    return bossInstance;
  }

  const connectionString = env.DIRECT_URL ?? getActiveDatabaseUrl();
  const boss = new PgBoss({
    connectionString,
    schema: 'pgboss',
  });

  boss.on('error', (error) => {
    logger.error({ err: error }, 'pg-boss runtime error');
  });

  await boss.start();
  await boss.createQueue(CHECKIN_REMINDERS_QUEUE);
  await boss.schedule(CHECKIN_REMINDERS_QUEUE, '0 * * * *', null, {
    tz: 'Asia/Kolkata',
  });
  await boss.work(CHECKIN_REMINDERS_QUEUE, async () => {
    await runCheckinRemindersJob();
  });

  bossInstance = boss;
  logger.info(
    { queue: CHECKIN_REMINDERS_QUEUE },
    'pg-boss started and checkin-reminders scheduled',
  );
  return boss;
}

export async function stopJobQueue(): Promise<void> {
  if (!bossInstance) return;
  try {
    await bossInstance.stop();
  } catch (err) {
    logger.warn({ err }, 'Error stopping pg-boss');
  } finally {
    bossInstance = null;
  }
}
