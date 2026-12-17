import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
});
