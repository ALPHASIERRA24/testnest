import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/useAuth';

/**
 * Blocks unauthenticated users on login-gated routes and forces incomplete
 * accounts to finish onboarding before entering the app, preserving destination.
 */
export function RequireOnboardedIfSignedIn({
  children,
  requireLogin = false,
}: {
  children: ReactNode;
  requireLogin?: boolean;
}) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-muted">
        Loading TestNest...
      </div>
    );
  }

  const destination = `${location.pathname}${location.search}`;

  if (requireLogin && !user) {
    return <Navigate to="/login" state={{ from: destination }} replace />;
  }

  if (user && !user.onboardingCompleted) {
    return <Navigate to="/onboarding" state={{ from: destination }} replace />;
  }

  return <>{children}</>;
}

/**
 * Protects /onboarding: requires login, and sends already-onboarded users back to /.
 */
export function OnboardingGuard({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-muted">
        Loading TestNest...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.onboardingCompleted) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
