import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModeProvider } from '@/features/users/ModeProvider';
import { ExplorePage } from './ExplorePage';
import { PublicProfilePage } from './PublicProfilePage';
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

  it('lets the profile owner confirm and delete one of their posted ideas', async () => {
    let items = [
      {
        id: 'idea_old',
        title: 'Old Placeholder Idea',
        pitch: 'Placeholder test pitch to remove.',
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
          id: 'u1',
          username: 'aditya',
          name: 'Aditya',
          avatarUrl: null,
          linkedinVerified: false,
        },
        coverImageUrl: null,
        counts: { reactions: 0, reviews: 0, comments: 0 },
      },
      {
        id: 'idea_real',
        title: 'TestNest Platform',
        pitch: 'Matched startup validation for India.',
        category: 'SAAS',
        stage: 'PROTOTYPE_READY',
        track: 'PROTOTYPE',
        durationDays: 30,
        visibility: 'PUBLIC',
        status: 'LIVE',
        startsAt: new Date().toISOString(),
        endsAt: null,
        createdAt: new Date().toISOString(),
        founder: {
          id: 'u1',
          username: 'aditya',
          name: 'Aditya',
          avatarUrl: null,
          linkedinVerified: false,
        },
        coverImageUrl: null,
        counts: { reactions: 0, reviews: 0, comments: 0 },
      },
    ];

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/auth/me')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              user: {
                id: 'u1',
                email: 'aditya@testnest.dev',
                emailVerified: true,
                username: 'aditya',
                name: 'Aditya',
                avatarUrl: null,
                role: 'BOTH',
                onboardingCompleted: true,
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
      if (url.includes('/api/v1/users/aditya')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              profile: {
                id: 'u1',
                username: 'aditya',
                name: 'Aditya',
                avatarUrl: null,
                role: 'BOTH',
                linkedinVerified: false,
                reputation: 0,
                reputationTier: 'NEW',
                currentStreak: 0,
                longestStreak: 0,
                createdAt: new Date().toISOString(),
                profile: null,
                badges: [],
                counts: { reviews: 0, followers: 0, following: 0 },
                isFollowing: false,
                ideas: items,
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      if (url.includes('/api/v1/ideas/mine')) {
        return Promise.resolve(
          new Response(JSON.stringify({ items }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.includes('/api/v1/ideas/idea_old') && init?.method === 'DELETE') {
        items = items.filter((item) => item.id !== 'idea_old');
        return Promise.resolve(
          new Response(JSON.stringify({ deletedId: 'idea_old' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(new Response(null, { status: 404 }));
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/u/aditya']}>
          <ModeProvider>
            <Routes>
              <Route path="/u/:username" element={<PublicProfilePage />} />
            </Routes>
          </ModeProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Old Placeholder Idea')).toBeInTheDocument();
    expect(screen.getByText('TestNest Platform')).toBeInTheDocument();

    const deleteButtons = screen.getAllByRole('button', { name: 'Delete' });
    fireEvent.click(deleteButtons[0]!);

    expect(screen.getByText(/Delete “Old Placeholder Idea”\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));

    await waitFor(() => {
      expect(screen.queryByText('Old Placeholder Idea')).not.toBeInTheDocument();
    });
    expect(screen.getByText('TestNest Platform')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/ideas/idea_old'),
      expect.objectContaining({ method: 'DELETE' }),
    );
  });
});
