import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { testOutbox } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';
import { AI_RESEARCH_DISCLAIMER, sanitizeGroundedResearch, type AiService } from './aiService.js';
import {
  processAiResearchReportJob,
  resetAiRuntimeAdapters,
  setAiRuntimeAdaptersForTest,
} from './researchJob.js';
import type { SearchService } from './searchService.js';

describe('sanitizeGroundedResearch (unit)', () => {
  it('removes hallucinated competitor URLs and labels unsupported findings cleanly', () => {
    const allowed = [
      {
        title: 'Official Competitor',
        url: 'https://example.com/competitor',
        snippet: 'Real source snippet',
      },
    ];

    const sanitized = sanitizeGroundedResearch(
      {
        competitors: [
          {
            name: 'Real',
            summary: 'Backed by source',
            sourceUrl: 'https://example.com/competitor',
          },
          { name: 'Fake', summary: 'Hallucinated URL', sourceUrl: 'https://fake.invalid/nope' },
        ],
        marketTrends: [
          { finding: 'Backed trend', sourceUrl: 'https://example.com/competitor' },
          { finding: 'Unbacked trend', sourceUrl: 'https://invented.example/404' },
        ],
        pricingBenchmarks: [{ insight: 'No source estimate', sourceUrl: null }],
        keyRisks: [{ risk: 'Execution risk', sourceUrl: null }],
        suggestedPositioning: 'Clear positioning statement for Indian founders.',
      },
      allowed,
    );

    expect(sanitized.disclaimer).toBe(AI_RESEARCH_DISCLAIMER);
    expect(sanitized.competitors).toHaveLength(1);
    expect(sanitized.competitors[0]?.name).toBe('Real');
    expect(sanitized.marketTrends[0]?.sourceUrl).toBe('https://example.com/competitor');
    expect(sanitized.marketTrends[1]?.sourceUrl).toBeNull();
    expect(sanitized.marketTrends[1]?.finding).toContain('No reliable source found');
    expect(sanitized.pricingBenchmarks[0]?.insight).toContain('No reliable source found');
  });
});

describe('M9 AI Feedback Summary & Grounded AI Research Report (integration)', () => {
  const app = createApp();
  const createdEmails: string[] = [];

  beforeEach(() => {
    testOutbox.length = 0;
    resetAiRuntimeAdapters();
  });

  afterAll(async () => {
    resetAiRuntimeAdapters();
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await prisma.$disconnect();
  });

  async function onboardUser(prefix: string, role: 'FOUNDER' | 'TESTER') {
    const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@testnest.dev`;
    const username =
      `${prefix.slice(0, 8)}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`.toLowerCase();
    createdEmails.push(email);

    const agent = request.agent(app);
    await agent.post('/api/v1/auth/signup').send({
      name: prefix,
      email,
      password: 'Password123!',
      acceptedTerms: true,
    });

    const msg = testOutbox.find((m) => m.to === email);
    const token = new URL(msg!.actionUrl).searchParams.get('token')!;
    await agent.post('/api/v1/auth/verify-email').send({ token });

    const onboard = await agent.put('/api/v1/me/onboarding').send({
      role,
      username,
      ageGroup: 'AGE_25_34',
      city: 'Pune',
      state: 'Maharashtra',
      profession: 'SOFTWARE_IT',
      lifeStage: 'WORKING_PROFESSIONAL',
      interests: ['FINTECH', 'SAAS'],
      problems: ['SAVING_MONEY', 'PRODUCTIVITY'],
    });
    expect(onboard.status).toBe(200);

    return { agent, userId: onboard.body.user.id as string };
  }

  it('handles unconfigured state, generates review-only AI summary, runs sourced research job, and enforces 3/day cap', async () => {
    const [founder, tester] = await Promise.all([
      onboardUser('m9_fnd', 'FOUNDER'),
      onboardUser('m9_tst', 'TESTER'),
    ]);

    const createIdea = await founder.agent.post('/api/v1/ideas').send({
      title: 'TaxCircle India',
      pitch: 'Automated quarterly advance tax reminders and UPI savings for freelancers.',
      problem: 'Freelancers forget advance tax deadlines and get hit with interest penalties.',
      howItWorks: 'Estimates quarterly tax liability from invoices and schedules UPI transfers.',
      category: 'FINTECH',
      stage: 'BUILDING',
      track: 'THEORY',
      durationDays: 14,
      visibility: 'PUBLIC',
      target: {
        ageGroups: [],
        professions: [],
        lifeStages: [],
        interests: [],
        problems: [],
        cities: [],
      },
    });
    expect(createIdea.status).toBe(201);
    const ideaId = createIdea.body.idea.id as string;
    expect((await founder.agent.post(`/api/v1/ideas/${ideaId}/publish`)).status).toBe(200);

    // Submit 1 valid review so AI summary has data to synthesize
    const reviewRes = await tester.agent.post(`/api/v1/ideas/${ideaId}/reviews`).send({
      problemSolved:
        'Tracking quarterly advance tax across three freelance client retainers is error-prone.',
      payBand: 'INR_100_499',
      worry: 'I want exact CA-verified tax slab math before relying on reminders.',
      disappointment: 'VERY_DISAPPOINTED',
      mainBenefit: 'Never miss a 15th June/Sep/Dec/Mar advance tax installment.',
      notifyAtLaunch: true,
      durationSeconds: 70,
      answers: [],
    });
    expect(reviewRes.status).toBe(201);

    // Non-founder is blocked
    const nonFounderGet = await tester.agent.get(`/api/v1/ideas/${ideaId}/ai-report`);
    expect(nonFounderGet.status).toBe(403);

    // Without keys configured, GET returns calm config flags & POST returns 503 not configured
    const unconfiguredAi: AiService = {
      isConfigured: () => false,
      summarizeFeedback: async () => {
        throw new Error('should not be called');
      },
      writeResearchReport: async () => {
        throw new Error('should not be called');
      },
    };
    const unconfiguredSearch: SearchService = {
      isConfigured: () => false,
      search: async () => [],
    };
    setAiRuntimeAdaptersForTest({
      aiService: unconfiguredAi,
      searchService: unconfiguredSearch,
    });

    const statusRes = await founder.agent.get(`/api/v1/ideas/${ideaId}/ai-report`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.config.aiConfigured).toBe(false);
    expect(statusRes.body.config.searchConfigured).toBe(false);

    const postUnconfigured = await founder.agent.post(`/api/v1/ideas/${ideaId}/ai-report`);
    expect(postUnconfigured.status).toBe(503);
    expect(postUnconfigured.body.error.code).toBe('AI_RESEARCH_NOT_CONFIGURED');

    // Now configure mock SearchService + AiService
    let summaryCallReviewsCount = 0;
    const mockSearch: SearchService = {
      isConfigured: () => true,
      search: async (query) => [
        {
          title: `Search result for ${query.slice(0, 20)}`,
          url: 'https://incometaxindia.gov.in/advance-tax-guide',
          snippet: 'Quarterly advance tax due dates in India.',
        },
        {
          title: 'Cleartax Freelancer Pricing',
          url: 'https://cleartax.in/pricing',
          snippet: 'Assisted tax plans in India.',
        },
      ],
    };

    const mockAi: AiService = {
      isConfigured: () => true,
      summarizeFeedback: async ({ reviews }) => {
        summaryCallReviewsCount = reviews.length;
        return {
          topLikes: ['Saves freelancers from late advance-tax penalties.'],
          topWorries: ['Needs CA-verified slab calculation clarity.'],
          topFeatureWishes: ['Automatic GST + invoice sync.'],
          whatToFixFirst: ['Show transparent formula breakdown on reminders.'],
          reviewCountUsed: reviews.length,
        };
      },
      writeResearchReport: async ({ sources }) =>
        sanitizeGroundedResearch(
          {
            competitors: [
              {
                name: 'ClearTax',
                summary: 'Assisted ITR & tax filing platform.',
                sourceUrl: 'https://cleartax.in/pricing',
              },
            ],
            marketTrends: [
              {
                finding:
                  'Indian freelancers pay quarterly advance tax on the 15th of quarter-end months.',
                sourceUrl: 'https://incometaxindia.gov.in/advance-tax-guide',
              },
            ],
            pricingBenchmarks: [
              {
                insight: 'Assisted plans anchor annual pricing.',
                sourceUrl: 'https://cleartax.in/pricing',
              },
            ],
            keyRisks: [
              {
                risk: 'Tax rule changes each Union Budget require prompt updates.',
                sourceUrl: null,
              },
            ],
            suggestedPositioning:
              'Position as a calm, year-round advance tax co-pilot rather than once-a-year ITR filing.',
          },
          sources,
        ),
    };

    setAiRuntimeAdaptersForTest({ aiService: mockAi, searchService: mockSearch });

    // 1. Generate AI Feedback Summary from reviews only
    const summaryRes = await founder.agent.post(`/api/v1/ideas/${ideaId}/ai-summary`);
    expect(summaryRes.status).toBe(200);
    expect(summaryCallReviewsCount).toBe(1);
    expect(summaryRes.body.aiSummary.content.topLikes[0]).toContain('advance-tax penalties');

    // Appears inside Human Report as well
    const humanReportRes = await founder.agent.get(`/api/v1/ideas/${ideaId}/report`);
    expect(humanReportRes.status).toBe(200);
    expect(humanReportRes.body.report.aiSummary.content.whatToFixFirst).toHaveLength(1);

    // 2. Request AI Research Report & execute job processor cleanly
    const run1 = await founder.agent.post(`/api/v1/ideas/${ideaId}/ai-report`);
    expect(run1.status).toBe(202);
    const reportId = run1.body.report.id as string;

    await processAiResearchReportJob(reportId, { aiService: mockAi, searchService: mockSearch });

    const afterRun1 = await founder.agent.get(`/api/v1/ideas/${ideaId}/ai-report`);
    expect(afterRun1.status).toBe(200);
    expect(afterRun1.body.latestReport.status).toBe('DONE');
    expect(afterRun1.body.latestReport.content.disclaimer).toBe(AI_RESEARCH_DISCLAIMER);
    expect(afterRun1.body.latestReport.content.competitors[0].sourceUrl).toBe(
      'https://cleartax.in/pricing',
    );
    expect(afterRun1.body.latestReport.sources.length).toBeGreaterThanOrEqual(2);
    expect(afterRun1.body.config.reportsUsedToday).toBe(1);

    // 3. Enforce 3 reports per idea per day limit
    const run2 = await founder.agent.post(`/api/v1/ideas/${ideaId}/ai-report`);
    expect(run2.status).toBe(202);
    const run3 = await founder.agent.post(`/api/v1/ideas/${ideaId}/ai-report`);
    expect(run3.status).toBe(202);
    const run4 = await founder.agent.post(`/api/v1/ideas/${ideaId}/ai-report`);
    expect(run4.status).toBe(429);
    expect(run4.body.error.code).toBe('AI_REPORT_RATE_LIMITED');
  }, 45000);
});
