import { describe, expect, it } from 'vitest';
import { CREDITS, CREDIT_PACKS, SECTORS, healthResponseSchema, userRoleSchema } from './index.js';

describe('@testnest/shared', () => {
  it('validates user roles', () => {
    expect(userRoleSchema.parse('FOUNDER')).toBe('FOUNDER');
    expect(() => userRoleSchema.parse('INVALID')).toThrow();
  });

  it('exposes all 16 sectors and credit constants', () => {
    expect(SECTORS).toHaveLength(16);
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
