import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModeProvider } from '@/features/users/ModeProvider';
import { ReviewPage } from './ReviewPage';

describe('ReviewPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders structured review questions, timer badge, and prototype reminder', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/ideas/idea_proto/feedback')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ideaId: 'idea_proto',
              versionNumber: 1,
              reactionCounts: { USE: 2, MAYBE: 1, PASS: 0, total: 3 },
              myReaction: 'USE',
              prototypeClicked: false,
              myReviewId: null,
              reviews: [],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (url.includes('/api/v1/ideas/idea_proto')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              locked: false,
              matchScore: 88,
              idea: {
                id: 'idea_proto',
                founderId: 'f1',
                title: 'SplitBot Prototype',
                pitch: 'Instant automated UPI splitting.',
                problem: 'Splitting utilities takes forever.',
                howItWorks: 'Connects reminders to UPI links.',
                category: 'FINTECH',
                stage: 'PROTOTYPE_READY',
                track: 'PROTOTYPE',
                durationDays: 14,
                prototypeType: 'WEBSITE',
                prototypeUrl: 'https://example.com/splitbot',
                visibility: 'PUBLIC',
                status: 'LIVE',
                showToInvestors: false,
                payMode: 'MONTHLY',
                startsAt: new Date().toISOString(),
                endsAt: null,
                currentVersion: 1,
                createdAt: new Date().toISOString(),
                founder: {
                  id: 'f1',
                  username: 'founder_a',
                  name: 'Aarav',
                  avatarUrl: null,
                  linkedinVerified: false,
                },
                target: {
                  ageGroups: [],
                  professions: [],
                  lifeStages: [],
                  interests: [],
                  problems: [],
                  cities: [],
                },
                media: [],
                customQuestions: [
                  {
                    id: 'q1',
                    order: 0,
                    text: 'Would you use UPI autopay?',
                    type: 'CHOICE',
                    options: ['Yes', 'No'],
                  },
                ],
                counts: { reactions: 3, reviews: 0, comments: 0 },
              },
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
          <MemoryRouter initialEntries={['/ideas/idea_proto/review']}>
            <Routes>
              <Route path="/ideas/:id/review" element={<ReviewPage />} />
            </Routes>
          </MemoryRouter>
        </ModeProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/Review: SplitBot Prototype/i)).toBeInTheDocument();
    expect(screen.getByText(/45s min/i)).toBeInTheDocument();
    expect(screen.getByText(/Prototype required before reviewing/i)).toBeInTheDocument();
    expect(screen.getByText(/Would you use UPI autopay\?/i)).toBeInTheDocument();
  });
});
