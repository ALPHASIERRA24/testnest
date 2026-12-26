import type {
  AiReportStatus,
  DisappointmentLevel,
  IdeaStage,
  IdeaStatus,
  IdeaTrack,
  IdeaVisibility,
  PayBand,
  PayMode,
  ReputationTier,
  Sector,
} from '../enums.js';

export interface HumanReportSegmentRow {
  dimension: 'lifeStage' | 'profession' | 'ageGroup';
  key: string;
  label: string;
  count: number;
  veryDisappointedPct: number;
  topPayBand: PayBand;
}

export interface HumanReportQuote {
  id: string;
  mainBenefit: string;
  problemSolved: string;
  worry: string;
  disappointment: DisappointmentLevel;
  payBand: PayBand;
  helpful: boolean | null;
  createdAt: string;
  tester: {
    username: string | null;
    name: string | null;
    reputationTier: ReputationTier;
  } | null;
}

export interface HumanReportData {
  idea: {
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
  };
  versionNumber: number;
  headline: {
    totalReviews: number;
    veryDisappointedCount: number;
    veryDisappointedPct: number;
    somewhatDisappointedPct: number;
    notDisappointedPct: number;
    benchmarkPct: number;
    verdict: string;
  };
  reactionSplit: {
    USE: number;
    MAYBE: number;
    PASS: number;
    total: number;
  };
  payBandDistribution: Array<{
    band: PayBand;
    label: string;
    count: number;
    pct: number;
  }>;
  topQuotes: HumanReportQuote[];
  segments: HumanReportSegmentRow[];
  commitmentSignals: {
    notifyAtLaunchCount: number;
  };
  retention?: RetentionFunnel;
  aiSummary?: AiFeedbackSummaryRecord | null;
  shareLinks?: Array<{
    id: string;
    token: string;
    createdAt: string;
  }>;
}

export interface AiFeedbackSummaryContent {
  topLikes: string[];
  topWorries: string[];
  topFeatureWishes: string[];
  whatToFixFirst: string[];
  reviewCountUsed: number;
}

export interface AiFeedbackSummaryRecord {
  content: AiFeedbackSummaryContent;
  generatedAt: string;
}

export interface AiResearchSource {
  title: string;
  url: string;
  snippet?: string;
}

export interface AiResearchReportContent {
  disclaimer: string;
  competitors: Array<{ name: string; summary: string; sourceUrl: string }>;
  marketTrends: Array<{ finding: string; sourceUrl: string | null }>;
  pricingBenchmarks: Array<{ insight: string; sourceUrl: string | null }>;
  keyRisks: Array<{ risk: string; sourceUrl: string | null }>;
  suggestedPositioning: string;
}

export interface AiResearchReportRecord {
  id: string;
  ideaId: string;
  status: AiReportStatus;
  content: AiResearchReportContent | null;
  sources: AiResearchSource[];
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AiFeatureConfigStatus {
  aiConfigured: boolean;
  searchConfigured: boolean;
  dailyLimit: number;
  reportsUsedToday: number;
}

export interface AiResearchStateResponse {
  latestReport: AiResearchReportRecord | null;
  config: AiFeatureConfigStatus;
}

export interface RetentionFunnelStep {
  key: 'STARTED' | 'WEEK_1' | 'WEEK_2' | 'FINAL';
  label: string;
  count: number;
  pct: number;
}

export interface RetentionFunnel {
  startedCount: number;
  week1CompletedCount: number;
  week2CompletedCount: number;
  finalCompletedCount: number;
  steps: RetentionFunnelStep[];
}

export interface DashboardIdeaItem {
  id: string;
  title: string;
  category: Sector;
  stage: IdeaStage;
  track: IdeaTrack;
  visibility: IdeaVisibility;
  status: IdeaStatus;
  currentVersion: number;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  stats: {
    views: number;
    matches: number;
    reactions: number;
    reviews: number;
    comments: number;
    veryDisappointedPct: number | null;
    notifyAtLaunchCount: number;
    joinedTestsCount?: number;
    completedTestsCount?: number;
  };
}

export interface FounderDashboardResponse {
  totals: {
    totalIdeas: number;
    liveIdeas: number;
    totalViews: number;
    totalReactions: number;
    totalReviews: number;
  };
  ideas: DashboardIdeaItem[];
}
