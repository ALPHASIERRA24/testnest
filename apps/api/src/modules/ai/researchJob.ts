import { Prisma } from '@prisma/client';
import { SECTOR_LABELS } from '@testnest/shared';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { defaultAiService, type AiService } from './aiService.js';
import {
  defaultSearchService,
  type SearchResultItem,
  type SearchService,
} from './searchService.js';

export interface AiRuntimeAdapters {
  aiService: AiService;
  searchService: SearchService;
}

const runtimeAdapters: AiRuntimeAdapters = {
  aiService: defaultAiService,
  searchService: defaultSearchService,
};

export function getAiRuntimeAdapters(): AiRuntimeAdapters {
  return runtimeAdapters;
}

export function setAiRuntimeAdaptersForTest(overrides: Partial<AiRuntimeAdapters>): void {
  if (overrides.aiService) runtimeAdapters.aiService = overrides.aiService;
  if (overrides.searchService) runtimeAdapters.searchService = overrides.searchService;
}

export function resetAiRuntimeAdapters(): void {
  runtimeAdapters.aiService = defaultAiService;
  runtimeAdapters.searchService = defaultSearchService;
}

function dedupeSources(groups: SearchResultItem[][]): SearchResultItem[] {
  const seen = new Set<string>();
  const merged: SearchResultItem[] = [];
  for (const list of groups) {
    for (const item of list) {
      if (!item.url || seen.has(item.url)) continue;
      seen.add(item.url);
      merged.push(item);
    }
  }
  return merged.slice(0, 12);
}

export async function processAiResearchReportJob(
  reportId: string,
  adapters: AiRuntimeAdapters = runtimeAdapters,
): Promise<void> {
  const report = await prisma.aiReport.findUnique({
    where: { id: reportId },
    include: {
      idea: {
        select: {
          id: true,
          title: true,
          pitch: true,
          problem: true,
          howItWorks: true,
          category: true,
          payMode: true,
        },
      },
    },
  });

  if (!report) {
    return;
  }

  if (report.status === 'DONE') {
    return;
  }

  // Idempotent atomic claim from PENDING -> RUNNING.
  const claimed = await prisma.aiReport.updateMany({
    where: { id: report.id, status: 'PENDING' },
    data: { status: 'RUNNING', errorMessage: null },
  });

  if (claimed.count === 0) {
    return;
  }

  try {
    const sector = SECTOR_LABELS[report.idea.category];
    const [competitorResults, trendResults, pricingResults] = await Promise.all([
      adapters.searchService.search(
        `${report.idea.title} ${sector} alternatives competitors India`,
        4,
      ),
      adapters.searchService.search(`${sector} India market size trends startup`, 4),
      adapters.searchService.search(
        `${sector} pricing SaaS consumer India benchmark ${report.idea.payMode === 'MONTHLY' ? 'subscription' : 'one time'}`,
        4,
      ),
    ]);

    const sources = dedupeSources([competitorResults, trendResults, pricingResults]);
    const content = await adapters.aiService.writeResearchReport({
      idea: report.idea,
      sources,
    });

    await prisma.aiReport.updateMany({
      where: { id: report.id },
      data: {
        status: 'DONE',
        content: content as unknown as Prisma.InputJsonValue,
        sources: sources as unknown as Prisma.InputJsonValue,
        errorMessage: null,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to complete AI research report';
    logger.warn({ err, reportId: report.id }, 'AI research report job failed');
    await prisma.aiReport.updateMany({
      where: { id: report.id },
      data: {
        status: 'FAILED',
        errorMessage: message.slice(0, 500),
      },
    });
  }
}
