import {
  AGE_GROUP_LABELS,
  LIFE_STAGE_LABELS,
  PAY_BANDS,
  PAY_BAND_LABELS,
  PROFESSION_LABELS,
  type AgeGroup,
  type AiFeedbackSummaryRecord,
  type DisappointmentLevel,
  type HumanReportData,
  type HumanReportQuote,
  type HumanReportSegmentRow,
  type IdeaStage,
  type IdeaStatus,
  type IdeaTrack,
  type IdeaVisibility,
  type LifeStage,
  type PayBand,
  type PayMode,
  type Profession,
  type ReactionValue,
  type ReputationTier,
  type RetentionFunnel,
  type Sector,
} from '@testnest/shared';

export const PMF_BENCHMARK_PCT = 40;
export const SEGMENT_MIN_REVIEWS = 3;

export interface ReportIdeaInput {
  id: string;
  title: string;
  pitch: string;
  category: Sector;
  stage: IdeaStage;
  track: IdeaTrack;
  payMode: PayMode;
  visibility: IdeaVisibility;
  status: IdeaStatus;
  currentVersion: number;
  availableVersions: number[];
}

export interface ReportReviewInput {
  id: string;
  mainBenefit: string;
  problemSolved: string;
  worry: string;
  disappointment: DisappointmentLevel;
  payBand: PayBand;
  notifyAtLaunch: boolean;
  helpful: boolean | null;
  createdAt: Date;
  tester: {
    username: string | null;
    name: string | null;
    reputationTier: ReputationTier;
    profile: {
      ageGroup: AgeGroup;
      profession: Profession;
      lifeStage: LifeStage;
    } | null;
  };
}

function getHelpfulRank(helpful: boolean | null): number {
  if (helpful === true) return 2;
  if (helpful === null) return 1;
  return 0;
}

function getPayBandMode(bands: PayBand[]): PayBand {
  const counts = new Map<PayBand, number>();
  for (const band of bands) {
    counts.set(band, (counts.get(band) ?? 0) + 1);
  }
  let top: PayBand = 'FREE_ONLY';
  let topCount = -1;
  for (const band of PAY_BANDS) {
    const c = counts.get(band) ?? 0;
    if (c > topCount) {
      topCount = c;
      top = band;
    }
  }
  return top;
}

function buildDimensionSegments<K extends string>(
  reviews: ReportReviewInput[],
  dimension: HumanReportSegmentRow['dimension'],
  getKey: (r: ReportReviewInput) => K | null,
  labels: Record<K, string>,
): HumanReportSegmentRow[] {
  const buckets = new Map<K, ReportReviewInput[]>();
  for (const r of reviews) {
    const key = getKey(r);
    if (!key) continue;
    const arr = buckets.get(key) ?? [];
    arr.push(r);
    buckets.set(key, arr);
  }

  const rows: HumanReportSegmentRow[] = [];
  for (const [key, list] of buckets.entries()) {
    if (list.length < SEGMENT_MIN_REVIEWS) {
      continue;
    }
    const veryCount = list.filter((r) => r.disappointment === 'VERY_DISAPPOINTED').length;
    rows.push({
      dimension,
      key,
      label: labels[key] ?? key,
      count: list.length,
      veryDisappointedPct: Math.round((veryCount / list.length) * 100),
      topPayBand: getPayBandMode(list.map((r) => r.payBand)),
    });
  }

  return rows.sort((a, b) => b.count - a.count);
}

function buildVerdict(totalReviews: number, veryPct: number): string {
  if (totalReviews === 0) {
    return 'No structured reviews recorded for this round yet.';
  }
  if (totalReviews < 3) {
    return 'Early signal only (< 3 reviews) — gather a few more reviews before judging against the 40% benchmark.';
  }
  if (veryPct >= PMF_BENCHMARK_PCT) {
    return `Strong product-market fit signal: ${veryPct}% would be very disappointed without this (above the ${PMF_BENCHMARK_PCT}% benchmark).`;
  }
  return `Building toward product-market fit: ${veryPct}% would be very disappointed (below the ${PMF_BENCHMARK_PCT}% benchmark — check top worries below).`;
}

export interface ReportParticipationInput {
  checkIns: Array<{
    number: number;
    completedAt: Date | null;
  }>;
}

function buildRetentionFunnel(participations: ReportParticipationInput[]): RetentionFunnel {
  const startedCount = participations.length;
  const completedCountFor = (num: number) =>
    participations.filter((p) => p.checkIns.some((c) => c.number === num && c.completedAt !== null))
      .length;

  const week1CompletedCount = completedCountFor(1);
  const week2CompletedCount = completedCountFor(2);
  const finalCompletedCount = completedCountFor(3);

  const pct = (count: number) => (startedCount > 0 ? Math.round((count / startedCount) * 100) : 0);

  return {
    startedCount,
    week1CompletedCount,
    week2CompletedCount,
    finalCompletedCount,
    steps: [
      {
        key: 'STARTED',
        label: 'Joined prototype test',
        count: startedCount,
        pct: startedCount > 0 ? 100 : 0,
      },
      {
        key: 'WEEK_1',
        label: 'Week 1 (Day 7)',
        count: week1CompletedCount,
        pct: pct(week1CompletedCount),
      },
      {
        key: 'WEEK_2',
        label: 'Week 2 (Day 14)',
        count: week2CompletedCount,
        pct: pct(week2CompletedCount),
      },
      {
        key: 'FINAL',
        label: 'Final check-in',
        count: finalCompletedCount,
        pct: pct(finalCompletedCount),
      },
    ],
  };
}

export function buildHumanReport(params: {
  idea: ReportIdeaInput;
  versionNumber: number;
  reactions: ReactionValue[];
  reviews: ReportReviewInput[];
  participations?: ReportParticipationInput[];
  aiSummary?: AiFeedbackSummaryRecord | null;
  shareLinks?: Array<{ id: string; token: string; createdAt: Date }>;
  anonymize: boolean;
}): HumanReportData {
  const {
    idea,
    versionNumber,
    reactions,
    reviews,
    participations,
    aiSummary,
    shareLinks,
    anonymize,
  } = params;
  const totalReviews = reviews.length;
  const veryCount = reviews.filter((r) => r.disappointment === 'VERY_DISAPPOINTED').length;
  const somewhatCount = reviews.filter((r) => r.disappointment === 'SOMEWHAT_DISAPPOINTED').length;
  const notCount = reviews.filter((r) => r.disappointment === 'NOT_DISAPPOINTED').length;

  const veryPct = totalReviews > 0 ? Math.round((veryCount / totalReviews) * 100) : 0;
  const somewhatPct = totalReviews > 0 ? Math.round((somewhatCount / totalReviews) * 100) : 0;
  const notPct = totalReviews > 0 ? Math.round((notCount / totalReviews) * 100) : 0;

  const reactionSplit = {
    USE: reactions.filter((v) => v === 'USE').length,
    MAYBE: reactions.filter((v) => v === 'MAYBE').length,
    PASS: reactions.filter((v) => v === 'PASS').length,
    total: reactions.length,
  };

  const payBandCounts = new Map<PayBand, number>();
  for (const r of reviews) {
    payBandCounts.set(r.payBand, (payBandCounts.get(r.payBand) ?? 0) + 1);
  }
  const payBandDistribution = PAY_BANDS.map((band) => {
    const count = payBandCounts.get(band) ?? 0;
    return {
      band,
      label: PAY_BAND_LABELS[band],
      count,
      pct: totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0,
    };
  });

  const sortedForQuotes = [...reviews].sort((a, b) => {
    const rankDiff = getHelpfulRank(b.helpful) - getHelpfulRank(a.helpful);
    if (rankDiff !== 0) return rankDiff;
    const lenA = a.problemSolved.length + a.worry.length + a.mainBenefit.length;
    const lenB = b.problemSolved.length + b.worry.length + b.mainBenefit.length;
    return lenB - lenA;
  });

  const topQuotes: HumanReportQuote[] = sortedForQuotes.slice(0, 3).map((r) => ({
    id: r.id,
    mainBenefit: r.mainBenefit,
    problemSolved: r.problemSolved,
    worry: r.worry,
    disappointment: r.disappointment,
    payBand: r.payBand,
    helpful: r.helpful,
    createdAt: r.createdAt.toISOString(),
    tester: anonymize
      ? null
      : {
          username: r.tester.username,
          name: r.tester.name,
          reputationTier: r.tester.reputationTier,
        },
  }));

  const segments: HumanReportSegmentRow[] = [
    ...buildDimensionSegments(
      reviews,
      'lifeStage',
      (r) => r.tester.profile?.lifeStage ?? null,
      LIFE_STAGE_LABELS,
    ),
    ...buildDimensionSegments(
      reviews,
      'profession',
      (r) => r.tester.profile?.profession ?? null,
      PROFESSION_LABELS,
    ),
    ...buildDimensionSegments(
      reviews,
      'ageGroup',
      (r) => r.tester.profile?.ageGroup ?? null,
      AGE_GROUP_LABELS,
    ),
  ];

  const notifyAtLaunchCount = reviews.filter((r) => r.notifyAtLaunch).length;

  return {
    idea,
    versionNumber,
    headline: {
      totalReviews,
      veryDisappointedCount: veryCount,
      veryDisappointedPct: veryPct,
      somewhatDisappointedPct: somewhatPct,
      notDisappointedPct: notPct,
      benchmarkPct: PMF_BENCHMARK_PCT,
      verdict: buildVerdict(totalReviews, veryPct),
    },
    reactionSplit,
    payBandDistribution,
    topQuotes,
    segments,
    commitmentSignals: {
      notifyAtLaunchCount,
    },
    ...(idea.track === 'PROTOTYPE'
      ? { retention: buildRetentionFunnel(participations ?? []) }
      : {}),
    ...(aiSummary ? { aiSummary } : {}),
    ...(anonymize || !shareLinks
      ? {}
      : {
          shareLinks: shareLinks.map((s) => ({
            id: s.id,
            token: s.token,
            createdAt: s.createdAt.toISOString(),
          })),
        }),
  };
}
