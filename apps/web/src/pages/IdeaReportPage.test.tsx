import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModeProvider } from '@/features/users/ModeProvider';
import { IdeaReportPage } from './IdeaReportPage';

describe('IdeaReportPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Sean Ellis 40% benchmark, charts, top quotes, and segments', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/ideas/seed_idea_1/report')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              report: {
                idea: {
                  id: 'seed_idea_1',
                  title: 'KhataSplit',
                  pitch: 'Auto-split recurring UPI expenses.',
                  category: 'FINTECH',
                  stage: 'JUST_AN_IDEA',
                  track: 'THEORY',
                  payMode: 'MONTHLY',
                  visibility: 'PUBLIC',
                  status: 'LIVE',
                  currentVersion: 1,
                  availableVersions: [1],
                },
                versionNumber: 1,
                headline: {
                  totalReviews: 4,
                  veryDisappointedCount: 3,
                  veryDisappointedPct: 75,
                  somewhatDisappointedPct: 25,
                  notDisappointedPct: 0,
                  benchmarkPct: 40,
                  verdict: 'Strong product-market fit signal: 75% would be very disappointed.',
                },
                reactionSplit: { USE: 3, MAYBE: 1, PASS: 0, total: 4 },
                payBandDistribution: [
                  { band: 'NOTHING', label: 'Nothing', count: 0, pct: 0 },
                  { band: 'FREE_ONLY', label: 'Free only', count: 1, pct: 25 },
                  { band: 'INR_1_99', label: '₹1–99', count: 1, pct: 25 },
                  { band: 'INR_100_499', label: '₹100–499', count: 2, pct: 50 },
                  { band: 'INR_500_1999', label: '₹500–1,999', count: 0, pct: 0 },
                  { band: 'INR_2000_PLUS', label: '₹2,000+', count: 0, pct: 0 },
                ],
                topQuotes: [
                  {
                    id: 'r1',
                    mainBenefit: 'One-tap monthly settlement.',
                    problemSolved: 'Tracks shared flat bills.',
                    worry: 'Roommates onboarding.',
                    disappointment: 'VERY_DISAPPOINTED',
                    payBand: 'INR_100_499',
                    helpful: true,
                    createdAt: new Date().toISOString(),
                    tester: {
                      username: 'rohan_fin',
                      name: 'Rohan Kulkarni',
                      reputationTier: 'TRUSTED',
                    },
                  },
                ],
                segments: [
                  {
                    dimension: 'ageGroup',
                    key: 'AGE_25_34',
                    label: '25–34',
                    count: 4,
                    veryDisappointedPct: 75,
                    topPayBand: 'INR_100_499',
                  },
                ],
                commitmentSignals: { notifyAtLaunchCount: 3 },
                shareLinks: [],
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
          <MemoryRouter initialEntries={['/ideas/seed_idea_1/report']}>
            <Routes>
              <Route path="/ideas/:id/report" element={<IdeaReportPage />} />
            </Routes>
          </MemoryRouter>
        </ModeProvider>
      </QueryClientProvider>,
    );

    const pctMatches = await screen.findAllByText('75%');
    expect(pctMatches.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/40% PMF benchmark/i)).toBeInTheDocument();
    expect(screen.getByText(/Reaction Split \(4\)/i)).toBeInTheDocument();
    expect(screen.getByText(/One-tap monthly settlement\./i)).toBeInTheDocument();
    expect(screen.getByText('25–34')).toBeInTheDocument();
  });
});
