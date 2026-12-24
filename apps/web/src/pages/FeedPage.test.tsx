import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModeProvider } from '@/features/users/ModeProvider';
import { FeedPage } from './FeedPage';

describe('FeedPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders matched ideas with match badge and More to explore fallback', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/feed/matched')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              threshold: 60,
              matched: [
                {
                  id: 'idea_m',
                  title: 'PrivateTax Copilot',
                  pitch: 'Automated advance-tax vault.',
                  category: 'FINTECH',
                  stage: 'BUILDING',
                  track: 'THEORY',
                  durationDays: 14,
                  visibility: 'PRIVATE',
                  status: 'LIVE',
                  startsAt: new Date().toISOString(),
                  endsAt: null,
                  createdAt: new Date().toISOString(),
                  founder: {
                    id: 'f1',
                    username: 'founder_a',
                    name: 'Aarav',
                    avatarUrl: null,
                    linkedinVerified: false,
                  },
                  coverImageUrl: null,
                  counts: { reactions: 0, reviews: 0, comments: 0 },
                  matchScore: 92,
                },
              ],
              fallback: [
                {
                  id: 'idea_p',
                  title: 'MandiLive Ticker',
                  pitch: 'Real-time farm prices.',
                  category: 'AGRITECH',
                  stage: 'JUST_AN_IDEA',
                  track: 'THEORY',
                  durationDays: 7,
                  visibility: 'PUBLIC',
                  status: 'LIVE',
                  startsAt: new Date().toISOString(),
                  endsAt: null,
                  createdAt: new Date().toISOString(),
                  founder: {
                    id: 'f2',
                    username: 'founder_b',
                    name: 'Kiran',
                    avatarUrl: null,
                    linkedinVerified: false,
                  },
                  coverImageUrl: null,
                  counts: { reactions: 1, reviews: 0, comments: 0 },
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(new Response(null, { status: 401 }));
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ModeProvider>
            <FeedPage />
          </ModeProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('PrivateTax Copilot')).toBeInTheDocument();
    expect(screen.getByText('92% match')).toBeInTheDocument();
    expect(screen.getByText('More to explore')).toBeInTheDocument();
    expect(screen.getByText('MandiLive Ticker')).toBeInTheDocument();
  });
});
