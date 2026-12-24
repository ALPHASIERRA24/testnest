import { describe, expect, it } from 'vitest';
import { AppError } from '../../middleware/errorHandler.js';
import {
  computeReviewContentHash,
  hasExcessiveRepeatedChars,
  validateReviewQuality,
} from './quality.js';

describe('Review quality & anti-spam rules', () => {
  it('flags 6+ consecutive identical characters or ultra-low character diversity', () => {
    expect(hasExcessiveRepeatedChars('This is aaaaaaa very spammy repeated input string')).toBe(
      true,
    );
    expect(hasExcessiveRepeatedChars('abababababababababababababababab')).toBe(true);
    expect(
      hasExcessiveRepeatedChars(
        'Splitting monthly rent and electricity bills takes forever over WhatsApp.',
      ),
    ).toBe(false);
  });

  it('produces identical content hashes across whitespace and casing differences', () => {
    const h1 = computeReviewContentHash(
      'Helps me split shared apartment utilities fast.',
      'Roommates might ignore reminders without UPI autopay.',
    );
    const h2 = computeReviewContentHash(
      '  helps   me split   shared apartment utilities fast. ',
      'ROOMMATES might ignore   reminders without UPI autopay.',
    );
    expect(h1).toBe(h2);
  });

  it('rejects submissions faster than 45 seconds', () => {
    expect(() =>
      validateReviewQuality({
        problemSolved:
          'Splitting monthly bills in a shared flat takes way too much manual tracking.',
        worry: 'Friends may still forget to settle up unless reminders work on WhatsApp.',
        mainBenefit: 'Automated split reminders without awkward chasing',
        durationSeconds: 30,
      }),
    ).toThrowError(AppError);
  });

  it('accepts thoughtful reviews taking >= 45 seconds', () => {
    const res = validateReviewQuality({
      problemSolved: 'Splitting monthly bills in a shared flat takes way too much manual tracking.',
      worry: 'Friends may still forget to settle up unless reminders work on WhatsApp.',
      mainBenefit: 'Automated split reminders without awkward chasing',
      durationSeconds: 60,
    });
    expect(res.contentHash).toHaveLength(64);
  });
});
