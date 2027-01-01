import { Prisma } from '@prisma/client';
import type {
  AiFeedbackSummaryRecord,
  AiResearchReportContent,
  AiResearchReportRecord,
  AiResearchSource,
  AiResearchStateResponse,
  AuthUser,
} from '@testnest/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { enqueueAiResearchReport } from '../../jobs/boss.js';
import { getAiRuntimeAdapters, processAiResearchReportJob } from './researchJob.js';

export const MAX_AI_REPORTS_PER_IDEA_PER_DAY = 3;

function getUtcDayStart(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

async function assertFounderOwnership(ideaId: string, viewer: AuthUser) {
  const idea = await prisma.idea.findUnique({
    where: { id: ideaId },
    select: {
      id: true,
      founderId: true,
      title: true,
      pitch: true,
      status: true,
      currentVersion: true,
      versions: {
        select: { number: true },
      },
    },
  });

  if (!idea) {
    throw new AppError(404, 'IDEA_NOT_FOUND', 'Idea not found');
  }

  if (idea.founderId !== viewer.id && !viewer.isAdmin) {
    throw new AppError(403, 'FORBIDDEN', 'Only the founder can access AI tools for this idea');
  }

  return idea;
}

export async function generateIdeaAiSummary(
  ideaId: string,
  viewer: AuthUser,
  requestedVersion?: number,
): Promise<{ aiSummary: AiFeedbackSummaryRecord }> {
  const idea = await assertFounderOwnership(ideaId, viewer);
  const { aiService } = getAiRuntimeAdapters();

  if (!aiService.isConfigured()) {
    throw new AppError(
      503,
      'AI_NOT_CONFIGURED',
      'AI feedback summary is not configured yet. Add AI_API_KEY and AI_MODEL in apps/api/.env.',
    );
  }

  const versionNumber = requestedVersion ?? idea.currentVersion;
  const availableVersions = idea.versions.map((v) => v.number);
  if (availableVersions.length > 0 && !availableVersions.includes(versionNumber)) {
    throw new AppError(404, 'VERSION_NOT_FOUND', `Round ${versionNumber} was not found`);
  }

  const reviews = await prisma.review.findMany({
    where: {
      ideaId: idea.id,
      versionNumber,
      status: 'VISIBLE',
    },
    orderBy: [{ helpful: 'desc' }, { createdAt: 'desc' }],
    take: 40,
    select: {
      mainBenefit: true,
      problemSolved: true,
      worry: true,
      disappointment: true,
      payBand: true,
    },
  });

  if (reviews.length === 0) {
    throw new AppError(
      400,
      'NO_REVIEWS_TO_SUMMARIZE',
      'Collect at least one structured review before generating an AI summary',
    );
  }

  const content = await aiService.summarizeFeedback({
    ideaTitle: idea.title,
    pitch: idea.pitch,
    reviews,
  });

  const now = new Date();
  const saved = await prisma.aiSummary.upsert({
    where: {
      ideaId_versionNumber: {
        ideaId: idea.id,
        versionNumber,
      },
    },
    update: {
      content: content as unknown as Prisma.InputJsonValue,
      generatedAt: now,
    },
    create: {
      ideaId: idea.id,
      versionNumber,
      content: content as unknown as Prisma.InputJsonValue,
      generatedAt: now,
    },
  });

  return {
    aiSummary: {
      content,
      generatedAt: saved.generatedAt.toISOString(),
    },
  };
}

function formatAiReport(row: {
  id: string;
  ideaId: string;
  status: AiResearchReportRecord['status'];
  content: Prisma.JsonValue | null;
  sources: Prisma.JsonValue | null;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
}): AiResearchReportRecord {
  return {
    id: row.id,
    ideaId: row.ideaId,
    status: row.status,
    content: (row.content as unknown as AiResearchReportContent | null) ?? null,
    sources: Array.isArray(row.sources) ? (row.sources as unknown as AiResearchSource[]) : [],
    errorMessage: row.errorMessage,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getIdeaAiResearchState(
  ideaId: string,
  viewer: AuthUser,
  now: Date = new Date(),
): Promise<AiResearchStateResponse> {
  const idea = await assertFounderOwnership(ideaId, viewer);
  const { aiService, searchService } = getAiRuntimeAdapters();
  const dayStart = getUtcDayStart(now);

  const [latest, usedToday] = await Promise.all([
    prisma.aiReport.findFirst({
      where: { ideaId: idea.id },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.aiReport.count({
      where: {
        ideaId: idea.id,
        createdAt: { gte: dayStart },
      },
    }),
  ]);

  return {
    latestReport: latest ? formatAiReport(latest) : null,
    config: {
      aiConfigured: aiService.isConfigured(),
      searchConfigured: searchService.isConfigured(),
      dailyLimit: MAX_AI_REPORTS_PER_IDEA_PER_DAY,
      reportsUsedToday: usedToday,
    },
  };
}

export async function requestIdeaAiResearchReport(
  ideaId: string,
  viewer: AuthUser,
  options: { now?: Date; awaitCompletion?: boolean } = {},
): Promise<{ report: AiResearchReportRecord; reportsUsedToday: number }> {
  const now = options.now ?? new Date();
  const idea = await assertFounderOwnership(ideaId, viewer);
  const { aiService, searchService } = getAiRuntimeAdapters();

  if (!aiService.isConfigured() || !searchService.isConfigured()) {
    throw new AppError(
      503,
      'AI_RESEARCH_NOT_CONFIGURED',
      'AI research requires AI_API_KEY, AI_MODEL, and TAVILY_API_KEY in apps/api/.env.',
    );
  }

  const dayStart = getUtcDayStart(now);
  const usedToday = await prisma.aiReport.count({
    where: {
      ideaId: idea.id,
      createdAt: { gte: dayStart },
    },
  });

  if (usedToday >= MAX_AI_REPORTS_PER_IDEA_PER_DAY) {
    throw new AppError(
      429,
      'AI_REPORT_RATE_LIMITED',
      `Daily limit of ${MAX_AI_REPORTS_PER_IDEA_PER_DAY} AI research reports per idea reached`,
    );
  }

  const created = await prisma.aiReport.create({
    data: {
      ideaId: idea.id,
      status: 'PENDING',
      createdAt: now,
    },
  });

  if (options.awaitCompletion) {
    await processAiResearchReportJob(created.id);
    const completed = await prisma.aiReport.findUniqueOrThrow({ where: { id: created.id } });
    return {
      report: formatAiReport(completed),
      reportsUsedToday: usedToday + 1,
    };
  }

  const enqueued = await enqueueAiResearchReport(created.id);
  if (!enqueued && env.NODE_ENV !== 'test') {
    // Fallback when pg-boss daemon isn't running (non-test environments): execute async in background
    void processAiResearchReportJob(created.id);
  }

  return {
    report: formatAiReport(created),
    reportsUsedToday: usedToday + 1,
  };
}
