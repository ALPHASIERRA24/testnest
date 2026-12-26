import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HumanReportView } from '@/features/reports/HumanReportView';
import { ModeProvider } from '@/features/users/ModeProvider';
import { TestsPage } from './TestsPage';

describe('M8 TestsPage & Prototype Retention Funnel UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders joined prototype tests and due check-in call-to-action on /tests', async () => {
    const now = new Date();
    const past = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const future = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/me/tests')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              counts: {
                activeTests: 1,
                completedTests: 0,
                dueCheckIns: 1,
              },
              participations: [
                {
                  id: 'part_1',
                  ideaId: 'seed_idea_2',
                  versionNumber: 1,
                  status: 'ACTIVE',
                  joinedAt: past,
                  idea: {
                    id: 'seed_idea_2',
                    title: 'PulseStandup — 60-Second Async Voice Standups',
                    pitch: 'Replace daily video calls with async voice updates.',
                    category: 'SAAS',
                    stage: 'PROTOTYPE_READY',
                    track: 'PROTOTYPE',
                    durationDays: 30,
                    prototypeType: 'WEBSITE',
                    prototypeUrl: 'https://example.com/pulsestandup',
                    status: 'LIVE',
                    currentVersion: 1,
                    founder: { id: 'f1', username: 'demo_founder', name: 'Aarav Mehta' },
                  },
                  checkIns: [
                    {
                      id: 'ci_1',
                      number: 1,
                      dueAt: past,
                      completedAt: null,
                      status: 'DUE',
                      usedThisWeek: null,
                      frequency: null,
                      disappointment: null,
                      whatChanged: null,
                      fixFirst: null,
                    },
                    {
                      id: 'ci_2',
                      number: 2,
                      dueAt: future,
                      completedAt: null,
                      status: 'UPCOMING',
                      usedThisWeek: null,
                      frequency: null,
                      disappointment: null,
                      whatChanged: null,
                      fixFirst: null,
                    },
                    {
                      id: 'ci_3',
                      number: 3,
                      dueAt: future,
                      completedAt: null,
                      status: 'UPCOMING',
                      usedThisWeek: null,
                      frequency: null,
                      disappointment: null,
                      whatChanged: null,
                      fixFirst: null,
                    },
                  ],
                },
              ],
              myReviews: [],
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
          <MemoryRouter initialEntries={['/tests']}>
            <Routes>
              <Route path="/tests" element={<TestsPage />} />
            </Routes>
          </MemoryRouter>
        </ModeProvider>
      </QueryClientProvider>,
    );

    expect(
      await screen.findByText(/PulseStandup — 60-Second Async Voice Standups/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Start Check-in #1/i)).toBeInTheDocument();
    expect(screen.getByText(/Final check-in \(Day 30\)/i)).toBeInTheDocument();
  });

  it('renders Prototype Retention Funnel card inside HumanReportView for PROTOTYPE track', () => {
    render(
      <MemoryRouter>
        <HumanReportView
          report={{
            idea: {
              id: 'seed_idea_2',
              title: 'PulseStandup',
              pitch: 'Async voice standups.',
              category: 'SAAS',
              stage: 'PROTOTYPE_READY',
              track: 'PROTOTYPE',
              payMode: 'MONTHLY',
              visibility: 'PUBLIC',
              status: 'LIVE',
              currentVersion: 1,
              availableVersions: [1],
            },
            versionNumber: 1,
            headline: {
              totalReviews: 0,
              veryDisappointedCount: 0,
              veryDisappointedPct: 0,
              somewhatDisappointedPct: 0,
              notDisappointedPct: 0,
              benchmarkPct: 40,
              verdict: 'No structured reviews recorded for this round yet.',
            },
            reactionSplit: { USE: 2, MAYBE: 0, PASS: 0, total: 2 },
            payBandDistribution: [],
            topQuotes: [],
            segments: [],
            commitmentSignals: { notifyAtLaunchCount: 0 },
            retention: {
              startedCount: 4,
              week1CompletedCount: 3,
              week2CompletedCount: 2,
              finalCompletedCount: 1,
              steps: [
                { key: 'STARTED', label: 'Joined prototype test', count: 4, pct: 100 },
                { key: 'WEEK_1', label: 'Week 1 (Day 7)', count: 3, pct: 75 },
                { key: 'WEEK_2', label: 'Week 2 (Day 14)', count: 2, pct: 50 },
                { key: 'FINAL', label: 'Final check-in', count: 1, pct: 25 },
              ],
            },
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Prototype Retention Funnel')).toBeInTheDocument();
    expect(screen.getByText('3 of 4 (75%)')).toBeInTheDocument();
    expect(screen.getByText('1 of 4 (25%)')).toBeInTheDocument();
  });
});
