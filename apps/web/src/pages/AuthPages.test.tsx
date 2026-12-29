import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '@/App';
import { ModeProvider } from '@/features/users/ModeProvider';
import { LoginPage } from './LoginPage';
import { SignupPage } from './SignupPage';

function renderWithProviders(ui: ReactNode, initialEntry = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Auth pages', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows OAuth providers (and Not configured for unconfigured LinkedIn) on LoginPage', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/auth/providers')) {
        return Promise.resolve(
          new Response(JSON.stringify({ google: true, github: true, linkedin: false }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(new Response(null, { status: 401 }));
    });

    renderWithProviders(<LoginPage />, '/login?error=provider_not_configured');

    expect(screen.getByText('Welcome back')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('not configured yet');
    expect(await screen.findByText('Not configured')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute(
      'href',
      expect.stringContaining('/api/v1/auth/google'),
    );
  });

  it('enforces combined 18+ and Terms/Privacy checkbox with readable links on SignupPage', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/auth/providers')) {
        return Promise.resolve(
          new Response(JSON.stringify({ google: false, github: false, linkedin: false }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(new Response(null, { status: 401 }));
    });

    renderWithProviders(<SignupPage />, '/signup');

    expect(screen.getByRole('link', { name: /Terms & Conditions/i })).toHaveAttribute(
      'href',
      '/terms',
    );
    expect(screen.getByRole('link', { name: /Privacy Notice/i })).toHaveAttribute(
      'href',
      '/privacy',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Name must be at least 2 characters')).toBeInTheDocument();
    expect(
      await screen.findByText(
        'You must confirm you are 18+ and agree to the Terms & Privacy Notice',
      ),
    ).toBeInTheDocument();
  });

  it('redirects guests away from /explore to /login and returns them to /explore after sign-in', async () => {
    let loggedIn = false;
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/auth/providers')) {
        return Promise.resolve(
          new Response(JSON.stringify({ google: false, github: false, linkedin: false }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.includes('/api/v1/auth/login')) {
        loggedIn = true;
        return Promise.resolve(
          new Response(
            JSON.stringify({
              user: {
                id: 'u1',
                email: 'tester@testnest.dev',
                emailVerified: true,
                username: 'tester_1',
                name: 'Tester',
                avatarUrl: null,
                role: 'TESTER',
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
      if (url.includes('/api/v1/auth/me')) {
        if (loggedIn) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                user: {
                  id: 'u1',
                  email: 'tester@testnest.dev',
                  emailVerified: true,
                  username: 'tester_1',
                  name: 'Tester',
                  avatarUrl: null,
                  role: 'TESTER',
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
        return Promise.resolve(new Response(null, { status: 401 }));
      }
      if (url.includes('/api/v1/ideas')) {
        return Promise.resolve(
          new Response(JSON.stringify({ items: [], nextCursor: null }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(new Response(null, { status: 404 }));
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/explore']}>
          <ModeProvider>
            <AppRoutes />
          </ModeProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Welcome back')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'tester@testnest.dev' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Explore Ideas')).toBeInTheDocument();
  });
});
