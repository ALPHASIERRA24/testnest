import { describe, expect, it } from 'vitest';
import {
  AGE_GROUP_LABELS,
  AGE_GROUPS,
  CREDITS,
  CREDIT_PACKS,
  PROBLEM_AREA_LABELS,
  PROBLEM_AREAS,
  SECTOR_LABELS,
  SECTORS,
  healthResponseSchema,
  userRoleSchema,
} from './index.js';

describe('@testnest/shared', () => {
  it('validates user roles', () => {
    expect(userRoleSchema.parse('FOUNDER')).toBe('FOUNDER');
    expect(() => userRoleSchema.parse('INVALID')).toThrow();
  });

  it('exposes all sectors, labels, and credit constants', () => {
    expect(SECTORS).toHaveLength(16);
    expect(Object.keys(SECTOR_LABELS)).toHaveLength(SECTORS.length);
    expect(Object.keys(AGE_GROUP_LABELS)).toHaveLength(AGE_GROUPS.length);
    expect(Object.keys(PROBLEM_AREA_LABELS)).toHaveLength(PROBLEM_AREAS.length);
    expect(CREDITS.SIGNUP_BONUS).toBe(6);
    expect(CREDITS.POST_THEORY_COST).toBe(6);
    expect(CREDITS.POST_PROTOTYPE_COST).toBe(15);
    expect(CREDIT_PACKS).toHaveLength(3);
  });

  it('validates health response schema', () => {
    const parsed = healthResponseSchema.parse({
      ok: true,
      service: 'testnest-api',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
    expect(parsed.ok).toBe(true);
  });
});
