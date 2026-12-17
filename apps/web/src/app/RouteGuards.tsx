import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/useAuth';

/**
 * Blocks any logged-in user whose onboarding isn't completed from reaching the rest of the app.
 * Public visitors (user === null) can still browse allowed public pages like Home and /u/:username.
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

  if (requireLogin && !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (user && !user.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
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
