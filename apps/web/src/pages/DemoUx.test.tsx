import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModeProvider } from '@/features/users/ModeProvider';
import { HomePage } from './HomePage';
import { LoginPage } from './LoginPage';

function makeUser(isDemo: boolean) {
  return {
    id: isDemo ? 'demo_tester_1' : 'u_real',
    email: isDemo ? 'demo_tester@demo.testnest.local' : 'user@testnest.dev',
    emailVerified: true,
    username: isDemo ? 'demo_tester' : 'real_user',
    name: isDemo ? 'Riya Nair (Demo Tester)' : 'Real User',
    avatarUrl: null,
    role: 'TESTER',
    onboardingCompleted: true,
    isAdmin: false,
    isDemo,
    linkedinVerified: false,
    reputation: 68,
    reputationTier: 'TRUSTED',
    currentStreak: 4,
    longestStreak: 7,
  };
}

describe('Demo Experience UI & Banner', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hides Try as founder/tester buttons when demoMode is false', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/auth/providers')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ google: false, github: false, linkedin: false, demoMode: false }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(new Response(null, { status: 401 }));
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/login']}>
          <ModeProvider>
            <LoginPage />
          </ModeProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Welcome back')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try as a founder' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try as a tester' })).not.toBeInTheDocument();
  });

  it('shows demo buttons when demoMode is true, logs in as tester, and displays Demo banner', async () => {
    let loggedInDemoUser: ReturnType<typeof makeUser> | null = null;
    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/auth/providers')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ google: false, github: false, linkedin: false, demoMode: true }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      if (url.includes('/api/v1/auth/demo-login')) {
        expect(init?.method).toBe('POST');
        loggedInDemoUser = makeUser(true);
        return Promise.resolve(
          new Response(JSON.stringify({ user: loggedInDemoUser }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.includes('/api/v1/auth/me')) {
        return Promise.resolve(
          loggedInDemoUser
            ? new Response(JSON.stringify({ user: loggedInDemoUser }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              })
            : new Response(null, { status: 401 }),
        );
      }
      if (url.includes('/api/v1/notifications')) {
        return Promise.resolve(
          new Response(JSON.stringify({ unreadCount: 0, notifications: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.includes('/api/v1/health')) {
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
      }
      return Promise.resolve(new Response(null, { status: 404 }));
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/']}>
          <ModeProvider>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route
                path="/feed"
                element={
                  <div>
                    <HomePage />
                    <p>Matched Feed Destination</p>
                  </div>
                }
              />
            </Routes>
          </ModeProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const tryTesterBtn = await screen.findByRole('button', { name: 'Try as a tester' });
    expect(screen.getByRole('button', { name: 'Try as a founder' })).toBeInTheDocument();

    fireEvent.click(tryTesterBtn);

    await waitFor(() => {
      expect(screen.getByText('Matched Feed Destination')).toBeInTheDocument();
    });
    expect(
      screen.getByText(/You're exploring a demo account\. Data resets daily\./i),
    ).toBeInTheDocument();
  });
});
