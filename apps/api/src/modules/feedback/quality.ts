import crypto from 'node:crypto';
import { MIN_REVIEW_DURATION_SECONDS } from '@testnest/shared';
import { AppError } from '../../middleware/errorHandler.js';

/**
 * Rejects spam patterns such as 6+ identical consecutive characters ("aaaaaaaa")
 * or long responses composed of fewer than 5 distinct non-space characters.
 */
export function hasExcessiveRepeatedChars(text: string): boolean {
  const trimmed = text.trim();
  if (/(.)\1{5,}/i.test(trimmed)) {
    return true;
  }

  const compact = trimmed.toLowerCase().replace(/\s+/g, '');
  if (compact.length >= 20) {
    const uniqueChars = new Set(compact.split(''));
    if (uniqueChars.size < 5) {
      return true;
    }
  }

  return false;
}

export function normalizeReviewText(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function computeReviewContentHash(problemSolved: string, worry: string): string {
  const normalized = `${normalizeReviewText(problemSolved)}||${normalizeReviewText(worry)}`;
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function validateReviewQuality(input: {
  problemSolved: string;
  worry: string;
  mainBenefit: string;
  durationSeconds: number;
}): { contentHash: string } {
  if (input.durationSeconds < MIN_REVIEW_DURATION_SECONDS) {
    throw new AppError(
      400,
      'REVIEW_TOO_FAST',
      `Please spend at least ${MIN_REVIEW_DURATION_SECONDS} seconds reviewing before submitting`,
    );
  }

  if (
    hasExcessiveRepeatedChars(input.problemSolved) ||
    hasExcessiveRepeatedChars(input.worry) ||
    hasExcessiveRepeatedChars(input.mainBenefit)
  ) {
    throw new AppError(
      400,
      'LOW_EFFORT_REVIEW',
      'Your review looks repetitive or low-effort. Please share specific, thoughtful feedback.',
    );
  }

  return {
    contentHash: computeReviewContentHash(input.problemSolved, input.worry),
  };
}
