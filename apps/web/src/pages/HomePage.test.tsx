import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomePage } from './HomePage';

describe('HomePage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders TestNest tagline and health status card', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No auth' } }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.includes('/api/v1/auth/refresh')) {
        return Promise.resolve(new Response(null, { status: 401 }));
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            ok: true,
            service: 'testnest-api',
            database: 'connected',
            timestamp: new Date().toISOString(),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getAllByAltText('TestNest').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Where ideas get tested before they fly')).toBeInTheDocument();
    expect(
      screen.getByAltText(
        'A bird with lotus-petal wings lifts off from a woven nest that still holds two eggs',
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText('API Connected')).toBeInTheDocument();
  });
});
