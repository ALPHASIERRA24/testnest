import { describe, expect, it } from 'vitest';
import { MATCH_THRESHOLD, scoreMatch, type MatchProfileInput } from './scoreMatch.js';

const baseProfile: MatchProfileInput = {
  ageGroup: 'AGE_25_34',
  city: 'Pune',
  profession: 'SOFTWARE_IT',
  lifeStage: 'WORKING_PROFESSIONAL',
  interests: ['FINTECH', 'SAAS'],
  problems: ['SAVING_MONEY', 'PRODUCTIVITY'],
};

describe('scoreMatch', () => {
  it('scores 100 when every field matches directly', () => {
    const score = scoreMatch(baseProfile, {
      category: 'FINTECH',
      ageGroups: ['AGE_25_34'],
      professions: ['SOFTWARE_IT'],
      lifeStages: ['WORKING_PROFESSIONAL'],
      interests: ['FINTECH'],
      problems: ['SAVING_MONEY', 'PRODUCTIVITY'],
      cities: ['pune'], // case-insensitive
    });
    expect(score).toBe(100);
  });

  it('awards full points for any target field left empty ("Anyone")', () => {
    const score = scoreMatch(baseProfile, {
      category: 'SAAS',
      ageGroups: [],
      professions: [],
      lifeStages: [],
      interests: [],
      problems: [],
      cities: [],
    });
    expect(score).toBe(100);
  });

  it('computes partial problem overlap ratio accurately', () => {
    const score = scoreMatch(baseProfile, {
      category: 'FINTECH',
      ageGroups: ['AGE_25_34'],
      professions: ['SOFTWARE_IT'],
      lifeStages: ['WORKING_PROFESSIONAL'],
      interests: [],
      problems: ['SAVING_MONEY', 'PARENTING'], // 1 of 2 = 12.5 -> rounds to 13
      cities: ['Pune'],
    });
    // 12.5 + 20 + 20 + 15 + 15 + 5 = 87.5 -> 88
    expect(score).toBe(88);
  });

  it('drops below MATCH_THRESHOLD (60) when audience does not fit', () => {
    const score = scoreMatch(baseProfile, {
      category: 'AGRITECH', // 0
      ageGroups: ['AGE_45_54'], // 0
      professions: ['HEALTHCARE'], // 0
      lifeStages: ['RETIRED'], // 0
      interests: ['AGRITECH'],
      problems: ['PARENTING'], // 0
      cities: ['Chennai'], // 0
    });
    expect(score).toBe(0);
    expect(score).toBeLessThan(MATCH_THRESHOLD);
  });

  it('handles exact threshold boundary (60)', () => {
    // 25 (problems Anyone) + 0 (category mismatch) + 20 (lifeStage) + 15 (profession) + 0 (ageGroup) + 0 (city) = 60
    const score = scoreMatch(baseProfile, {
      category: 'EDTECH',
      ageGroups: ['AGE_18_24'],
      professions: ['SOFTWARE_IT'],
      lifeStages: ['WORKING_PROFESSIONAL'],
      interests: [],
      problems: [],
      cities: ['Mumbai'],
    });
    expect(score).toBe(60);
    expect(score).toBeGreaterThanOrEqual(MATCH_THRESHOLD);
  });
});
