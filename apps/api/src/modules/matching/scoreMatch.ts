import type { AgeGroup, LifeStage, ProblemArea, Profession, Sector } from '@testnest/shared';

export const MATCH_THRESHOLD = 60;

export interface MatchProfileInput {
  ageGroup: AgeGroup;
  city: string;
  profession: Profession;
  lifeStage: LifeStage;
  interests: Sector[];
  problems: ProblemArea[];
}

export interface MatchTargetInput {
  category: Sector;
  ageGroups: AgeGroup[];
  professions: Profession[];
  lifeStages: LifeStage[];
  interests: Sector[];
  problems: ProblemArea[];
  cities: string[];
}

/**
 * Computes a 0-100 audience match score between a tester profile and an idea's target audience.
 * Empty target arrays mean "Anyone" and award full weight for that dimension.
 */
export function scoreMatch(profile: MatchProfileInput, target: MatchTargetInput): number {
  let score = 0;

  // 1. Problems (weight 25): overlap ratio against target problems ("Anyone" = full 25)
  if (target.problems.length === 0) {
    score += 25;
  } else {
    const testerProblems = new Set(profile.problems);
    const overlap = target.problems.filter((p) => testerProblems.has(p)).length;
    score += (overlap / target.problems.length) * 25;
  }

  // 2. Interests vs category (weight 20): full if idea's category is in tester's interests
  if (profile.interests.includes(target.category)) {
    score += 20;
  }

  // 3. Life stage (weight 20)
  if (target.lifeStages.length === 0 || target.lifeStages.includes(profile.lifeStage)) {
    score += 20;
  }

  // 4. Profession (weight 15)
  if (target.professions.length === 0 || target.professions.includes(profile.profession)) {
    score += 15;
  }

  // 5. Age group (weight 15)
  if (target.ageGroups.length === 0 || target.ageGroups.includes(profile.ageGroup)) {
    score += 15;
  }

  // 6. City (weight 5, case-insensitive)
  if (target.cities.length === 0) {
    score += 5;
  } else {
    const testerCity = profile.city.trim().toLowerCase();
    const cityMatches = target.cities.some((c) => c.trim().toLowerCase() === testerCity);
    if (cityMatches) {
      score += 5;
    }
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}
