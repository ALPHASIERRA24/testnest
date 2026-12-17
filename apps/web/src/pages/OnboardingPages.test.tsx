import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '@/App';
import { ModeProvider } from '@/features/users/ModeProvider';

describe('Onboarding gate', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects a newly signed-up user without onboarding to /onboarding', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/auth/me')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              user: {
                id: 'u1',
                email: 'new@testnest.dev',
                emailVerified: true,
                username: null,
                name: 'New User',
                avatarUrl: null,
                role: 'TESTER',
                onboardingCompleted: false,
                isAdmin: false,
                linkedinVerified: false,
                reputation: 0,
                reputationTier: 'NEW',
                currentStreak: 0,
                longestStreak: 0,
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(new Response(null, { status: 404 }));
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/']}>
          <ModeProvider>
            <AppRoutes />
          </ModeProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Set up your TestNest profile')).toBeInTheDocument();
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument();
  });
});
