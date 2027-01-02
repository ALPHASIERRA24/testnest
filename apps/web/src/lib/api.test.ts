import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from './api';

describe('apiFetch concurrent 401 refresh single-flight lock', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fires /api/v1/auth/refresh only once when two requests hit 401 simultaneously', async () => {
    let refreshCount = 0;
    const firstAttempt = new Set<string>();

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();

      if (url.endsWith('/api/v1/auth/refresh')) {
        refreshCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 25));
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (!firstAttempt.has(url)) {
        firstAttempt.add(url);
        return new Response(
          JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Expired' } }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }

      return new Response(JSON.stringify({ path: url, ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const [resA, resB] = await Promise.all([
      apiFetch<{ path: string; ok: boolean }>('/api/v1/ideas'),
      apiFetch<{ path: string; ok: boolean }>('/api/v1/feed/matched'),
    ]);

    expect(refreshCount).toBe(1);
    expect(resA).toEqual({ path: '/api/v1/ideas', ok: true });
    expect(resB).toEqual({ path: '/api/v1/feed/matched', ok: true });
    expect(fetchSpy).toHaveBeenCalledTimes(5);
  });
});
