import { describe, expect, it } from 'vitest';
import { buildHumanReport, type ReportReviewInput } from './buildHumanReport.js';

const baseIdea = {
  id: 'idea_1',
  title: 'KhataSplit',
  pitch: 'UPI expense circles.',
  category: 'FINTECH' as const,
  stage: 'JUST_AN_IDEA' as const,
  track: 'THEORY' as const,
  payMode: 'MONTHLY' as const,
  visibility: 'PUBLIC' as const,
  status: 'LIVE' as const,
  currentVersion: 1,
  availableVersions: [1],
};

function makeReview(id: string, overrides: Partial<ReportReviewInput> = {}): ReportReviewInput {
  return {
    id,
    mainBenefit: 'Saves time every month',
    problemSolved: 'Tracks all shared apartment expenses cleanly.',
    worry: 'Needs roommates to join on day one.',
    disappointment: 'VERY_DISAPPOINTED',
    payBand: 'INR_100_499',
    notifyAtLaunch: true,
    helpful: null,
    createdAt: new Date('2026-12-20T10:00:00Z'),
    tester: {
      username: `user_${id}`,
      name: `Tester ${id}`,
      reputationTier: 'NEW',
      profile: {
        ageGroup: 'AGE_25_34',
        profession: 'SOFTWARE_IT',
        lifeStage: 'WORKING_PROFESSIONAL',
      },
    },
    ...overrides,
  };
}

describe('buildHumanReport', () => {
  it('enforces >= 3 reviews per demographic segment for privacy and ranks helpful quotes first', () => {
    const reviews: ReportReviewInput[] = [
      makeReview('1', {
        helpful: null,
        disappointment: 'SOMEWHAT_DISAPPOINTED',
        payBand: 'FREE_ONLY',
        mainBenefit: 'Short',
        tester: {
          username: 'u1',
          name: 'User 1',
          reputationTier: 'NEW',
          profile: {
            ageGroup: 'AGE_25_34',
            profession: 'FINANCE',
            lifeStage: 'WORKING_PROFESSIONAL',
          },
        },
      }),
      makeReview('2', {
        helpful: true,
        disappointment: 'VERY_DISAPPOINTED',
        payBand: 'INR_100_499',
        tester: {
          username: 'u2',
          name: 'User 2',
          reputationTier: 'TRUSTED',
          profile: {
            ageGroup: 'AGE_25_34',
            profession: 'SOFTWARE_IT',
            lifeStage: 'WORKING_PROFESSIONAL',
          },
        },
      }),
      makeReview('3', {
        helpful: false,
        disappointment: 'VERY_DISAPPOINTED',
        payBand: 'INR_100_499',
        tester: {
          username: 'u3',
          name: 'User 3',
          reputationTier: 'NEW',
          profile: {
            ageGroup: 'AGE_25_34',
            profession: 'SOFTWARE_IT',
            lifeStage: 'WORKING_PROFESSIONAL',
          },
        },
      }),
      makeReview('4', {
        helpful: true,
        disappointment: 'NOT_DISAPPOINTED',
        payBand: 'NOTHING',
        notifyAtLaunch: false,
        tester: {
          username: 'u4',
          name: 'User 4',
          reputationTier: 'TOP',
          profile: {
            ageGroup: 'AGE_18_24',
            profession: 'STUDENT',
            lifeStage: 'STUDENT',
          },
        },
      }),
    ];

    const report = buildHumanReport({
      idea: baseIdea,
      versionNumber: 1,
      reactions: ['USE', 'USE', 'MAYBE', 'PASS'],
      reviews,
      anonymize: false,
    });

    expect(report.headline.totalReviews).toBe(4);
    expect(report.headline.veryDisappointedPct).toBe(50);
    expect(report.headline.verdict).toContain('Strong product-market fit signal');
    expect(report.reactionSplit).toEqual({ USE: 2, MAYBE: 1, PASS: 1, total: 4 });
    expect(report.commitmentSignals.notifyAtLaunchCount).toBe(3);

    // Top quotes: helpful=true reviews ('2' & '4') before null ('1') before false ('3')
    expect(report.topQuotes).toHaveLength(3);
    expect(report.topQuotes[0]!.helpful).toBe(true);
    expect(report.topQuotes[1]!.helpful).toBe(true);
    expect(report.topQuotes[2]!.helpful).toBeNull();
    expect(report.topQuotes[0]!.tester?.username).toBeTruthy();

    // Only AGE_25_34 (3 reviews) and WORKING_PROFESSIONAL (3 reviews) pass >= 3 threshold
    const segmentKeys = report.segments.map((s) => `${s.dimension}:${s.key}`);
    expect(segmentKeys).toContain('ageGroup:AGE_25_34');
    expect(segmentKeys).toContain('lifeStage:WORKING_PROFESSIONAL');
    expect(segmentKeys).not.toContain('ageGroup:AGE_18_24');
    expect(segmentKeys).not.toContain('profession:SOFTWARE_IT');
  });

  it('strips all tester identities and shareLinks when anonymize is true', () => {
    const report = buildHumanReport({
      idea: baseIdea,
      versionNumber: 1,
      reactions: ['USE'],
      reviews: [makeReview('anon_1', { helpful: true })],
      shareLinks: [{ id: 'sl1', token: 'tok123', createdAt: new Date() }],
      anonymize: true,
    });

    expect(report.topQuotes[0]!.tester).toBeNull();
    expect(report.shareLinks).toBeUndefined();
    expect(report.headline.verdict).toContain('Early signal');
  });
});
