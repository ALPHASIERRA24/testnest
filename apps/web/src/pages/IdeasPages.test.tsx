import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModeProvider } from '@/features/users/ModeProvider';
import { ExplorePage } from './ExplorePage';
import { SearchPage } from './SearchPage';

describe('Explore and Search pages', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders public ideas on ExplorePage', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/ideas')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              items: [
                {
                  id: 'idea_1',
                  title: 'KhataSplit',
                  pitch: 'Auto-split roommate UPI bills.',
                  category: 'FINTECH',
                  stage: 'JUST_AN_IDEA',
                  track: 'THEORY',
                  durationDays: 14,
                  visibility: 'PUBLIC',
                  status: 'LIVE',
                  startsAt: new Date().toISOString(),
                  endsAt: null,
                  createdAt: new Date().toISOString(),
                  founder: {
                    id: 'f1',
                    username: 'demo_founder',
                    name: 'Aarav',
                    avatarUrl: null,
                    linkedinVerified: false,
                  },
                  coverImageUrl: null,
                  counts: { reactions: 2, reviews: 1, comments: 0 },
                },
              ],
              nextCursor: null,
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
            <ExplorePage />
          </ModeProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText('Explore Ideas')).toBeInTheDocument();
    expect(await screen.findByText('KhataSplit')).toBeInTheDocument();
  });

  it('renders idea and people search results on SearchPage', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/search')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ideas: [
                {
                  id: 'idea_1',
                  title: 'KhataSplit',
                  pitch: 'Split UPI bills easily.',
                  category: 'FINTECH',
                  stage: 'JUST_AN_IDEA',
                  track: 'THEORY',
                  status: 'LIVE',
                  founderUsername: 'demo_founder',
                  founderName: 'Aarav',
                  rank: 0.9,
                },
              ],
              people: [
                {
                  id: 'u1',
                  username: 'demo_founder',
                  name: 'Aarav Mehta',
                  avatarUrl: null,
                  role: 'FOUNDER',
                  linkedinVerified: false,
                  reputationTier: 'NEW',
                  rank: 0.8,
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
        <MemoryRouter initialEntries={['/search?q=Khata']}>
          <ModeProvider>
            <SearchPage />
          </ModeProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('KhataSplit')).toBeInTheDocument();
    expect(await screen.findByText('Aarav Mehta')).toBeInTheDocument();
  });
});
