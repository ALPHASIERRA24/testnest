import { z } from 'zod';
import {
  SECTOR_LABELS,
  type AiFeedbackSummaryContent,
  type AiResearchReportContent,
  type PayMode,
  type Sector,
} from '@testnest/shared';
import { env } from '../../config/env.js';
import type { SearchResultItem } from './searchService.js';

export const AI_RESEARCH_DISCLAIMER =
  'AI estimate based on public web sources. Treat it as a starting point; the human report is the real signal.';

export interface ReviewForSummaryInput {
  mainBenefit: string;
  problemSolved: string;
  worry: string;
  disappointment: string;
  payBand: string;
}

export interface IdeaForResearchInput {
  title: string;
  pitch: string;
  problem: string;
  howItWorks: string;
  category: Sector;
  payMode: PayMode;
}

export interface AiService {
  isConfigured(): boolean;
  summarizeFeedback(params: {
    ideaTitle: string;
    pitch: string;
    reviews: ReviewForSummaryInput[];
  }): Promise<AiFeedbackSummaryContent>;
  writeResearchReport(params: {
    idea: IdeaForResearchInput;
    sources: SearchResultItem[];
  }): Promise<AiResearchReportContent>;
}

const summaryOutputSchema = z.object({
  topLikes: z.array(z.string().trim().min(1)).min(1).max(5),
  topWorries: z.array(z.string().trim().min(1)).min(1).max(5),
  topFeatureWishes: z.array(z.string().trim().min(1)).min(1).max(5),
  whatToFixFirst: z.array(z.string().trim().min(1)).min(1).max(5),
});

const researchOutputSchema = z.object({
  competitors: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        summary: z.string().trim().min(1),
        sourceUrl: z.string().trim().url(),
      }),
    )
    .max(6),
  marketTrends: z
    .array(
      z.object({
        finding: z.string().trim().min(1),
        sourceUrl: z.string().trim().url().nullable(),
      }),
    )
    .max(5),
  pricingBenchmarks: z
    .array(
      z.object({
        insight: z.string().trim().min(1),
        sourceUrl: z.string().trim().url().nullable(),
      }),
    )
    .max(5),
  keyRisks: z
    .array(
      z.object({
        risk: z.string().trim().min(1),
        sourceUrl: z.string().trim().url().nullable(),
      }),
    )
    .max(5),
  suggestedPositioning: z.string().trim().min(10),
});

function extractJsonObject(raw: string): unknown {
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Model response did not contain a valid JSON object');
  }
  return JSON.parse(cleaned.slice(start, end + 1)) as unknown;
}

async function generateJsonText(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = env.AI_API_KEY;
  const model = env.AI_MODEL;
  if (!apiKey || !model) {
    throw new Error('AI_API_KEY and AI_MODEL must be configured');
  }

  if (env.AI_PROVIDER === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Gemini API error (${res.status}): ${txt.slice(0, 200)}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  }

  if (env.AI_PROVIDER === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(45000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`OpenAI API error (${res.status}): ${txt.slice(0, 200)}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? '';
  }

  // Anthropic Messages API
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal: AbortSignal.timeout(45000),
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1500,
      temperature: 0.2,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Anthropic API error (${res.status}): ${txt.slice(0, 200)}`);
  }
  const data = (await res.json()) as {
    content?: Array<{ text?: string }>;
  };
  return data.content?.[0]?.text ?? '';
}

export function sanitizeGroundedResearch(
  raw: z.infer<typeof researchOutputSchema>,
  allowedSources: SearchResultItem[],
): AiResearchReportContent {
  const allowedUrls = new Set(allowedSources.map((s) => s.url));
  const keepAllowed = (url: string | null): string | null =>
    url && allowedUrls.has(url) ? url : null;

  return {
    disclaimer: AI_RESEARCH_DISCLAIMER,
    competitors: raw.competitors
      .filter((c) => allowedUrls.has(c.sourceUrl))
      .map((c) => ({ name: c.name, summary: c.summary, sourceUrl: c.sourceUrl })),
    marketTrends: raw.marketTrends.map((m) => {
      const validUrl = keepAllowed(m.sourceUrl);
      return {
        finding: validUrl ? m.finding : `${m.finding} (No reliable source found)`,
        sourceUrl: validUrl,
      };
    }),
    pricingBenchmarks: raw.pricingBenchmarks.map((p) => {
      const validUrl = keepAllowed(p.sourceUrl);
      return {
        insight: validUrl ? p.insight : `${p.insight} (No reliable source found)`,
        sourceUrl: validUrl,
      };
    }),
    keyRisks: raw.keyRisks.map((r) => ({
      risk: r.risk,
      sourceUrl: keepAllowed(r.sourceUrl),
    })),
    suggestedPositioning: raw.suggestedPositioning,
  };
}

export class ProviderAiService implements AiService {
  isConfigured(): boolean {
    return Boolean(env.AI_API_KEY && env.AI_MODEL);
  }

  async summarizeFeedback(params: {
    ideaTitle: string;
    pitch: string;
    reviews: ReviewForSummaryInput[];
  }): Promise<AiFeedbackSummaryContent> {
    const systemPrompt = [
      'You synthesize anonymized startup validation reviews strictly from the reviews provided.',
      'Never invent feedback not grounded in the reviews.',
      'Return valid JSON with exact keys: topLikes, topWorries, topFeatureWishes, whatToFixFirst (each an array of 3-5 crisp, plain-English bullet strings).',
    ].join(' ');

    const userPrompt = JSON.stringify({
      ideaTitle: params.ideaTitle,
      pitch: params.pitch,
      reviews: params.reviews,
    });

    const rawText = await generateJsonText(systemPrompt, userPrompt);
    const parsed = summaryOutputSchema.parse(extractJsonObject(rawText));

    return {
      ...parsed,
      reviewCountUsed: params.reviews.length,
    };
  }

  async writeResearchReport(params: {
    idea: IdeaForResearchInput;
    sources: SearchResultItem[];
  }): Promise<AiResearchReportContent> {
    const systemPrompt = [
      'You write a grounded competitor & market brief for an Indian startup founder using ONLY the provided web search sources.',
      'Every sourceUrl MUST be copied verbatim from the provided sources list. If no source supports a claim, set sourceUrl to null and write "No reliable source found" in the text.',
      'Return valid JSON with exact keys: competitors ([{name, summary, sourceUrl}]), marketTrends ([{finding, sourceUrl}]), pricingBenchmarks ([{insight, sourceUrl}]), keyRisks ([{risk, sourceUrl}]), suggestedPositioning (string).',
    ].join(' ');

    const userPrompt = JSON.stringify({
      idea: {
        ...params.idea,
        categoryLabel: SECTOR_LABELS[params.idea.category],
      },
      sources: params.sources,
    });

    const rawText = await generateJsonText(systemPrompt, userPrompt);
    const parsed = researchOutputSchema.parse(extractJsonObject(rawText));
    return sanitizeGroundedResearch(parsed, params.sources);
  }
}

export const defaultAiService = new ProviderAiService();
