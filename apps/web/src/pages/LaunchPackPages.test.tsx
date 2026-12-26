import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModeProvider } from '@/features/users/ModeProvider';
import { AdminPage } from './AdminPage';
import { NotificationsPage } from './NotificationsPage';

describe('v1 Launch Pack: NotificationsPage & AdminPage UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders notifications inbox with mark all read button', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/notifications')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              unreadCount: 1,
              notifications: [
                {
                  id: 'n1',
                  type: 'CHECKIN_DUE',
                  data: {
                    ideaId: 'seed_idea_2',
                    ideaTitle: 'PulseStandup',
                    checkInNumber: 1,
                    timing: 'DUE_DAY',
                  },
                  readAt: null,
                  createdAt: new Date().toISOString(),
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ user: null }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ModeProvider>
          <MemoryRouter>
            <NotificationsPage />
          </MemoryRouter>
        </ModeProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/Prototype Check-in #1 is due today/i)).toBeInTheDocument();
    expect(screen.getByText(/Mark all read \(1\)/i)).toBeInTheDocument();
  });

  it('renders AdminPage metrics and moderation queue when logged in as admin', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/auth/me')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              user: {
                id: 'adm1',
                email: 'admin@testnest.dev',
                emailVerified: true,
                username: 'demo_admin',
                name: 'Moderator',
                avatarUrl: null,
                role: 'BOTH',
                onboardingCompleted: true,
                isAdmin: true,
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
      if (url.includes('/api/v1/admin/stats')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              usersCount: 12,
              ideasCount: 5,
              reviewsCount: 18,
              openReportsCount: 1,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      if (url.includes('/api/v1/admin/reports')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              reports: [
                {
                  id: 'rep_1',
                  targetType: 'IDEA',
                  targetId: 'idea_bad',
                  reason: 'Spam link inside pitch',
                  status: 'OPEN',
                  createdAt: new Date().toISOString(),
                  reporter: { id: 'u2', username: 'rohan_fin', name: 'Rohan' },
                  targetPreview: 'Spam Crypto Offer',
                  targetUnavailable: false,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ unreadCount: 0, notifications: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ModeProvider>
          <MemoryRouter>
            <AdminPage />
          </MemoryRouter>
        </ModeProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/Target: Spam Crypto Offer/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Hide content/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ban author/i })).toBeInTheDocument();
  });
});
