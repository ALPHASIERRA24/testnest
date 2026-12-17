import { BadgeCheck, LogOut, Settings, User as UserIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/useAuth';
import { useAppMode } from '@/features/users/useMode';

export function SiteHeader() {
  const { user, logout, isLoggingOut } = useAuth();
  const { mode, setMode, canSwitch } = useAppMode();

  return (
    <header className="border-b border-border bg-surface/85 backdrop-blur-sm">
      <div className="mx-auto flex max-w-content items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-3 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className="font-serif text-2xl tracking-tight text-ink">TestNest</span>
          <span className="hidden text-sm text-muted md:inline">
            Where ideas get tested before they fly.
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Account navigation">
          {user ? (
            <>
              {user.onboardingCompleted && (
                <div
                  className="hidden items-center rounded-lg border border-border bg-canvas p-0.5 sm:inline-flex"
                  role="group"
                  aria-label="Workspace mode"
                >
                  <button
                    type="button"
                    onClick={() => setMode('FOUNDER')}
                    disabled={!canSwitch && mode !== 'FOUNDER'}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      mode === 'FOUNDER'
                        ? 'bg-surface text-ink shadow-sm'
                        : 'text-muted hover:text-ink disabled:opacity-40'
                    }`}
                  >
                    Founder
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('TESTER')}
                    disabled={!canSwitch && mode !== 'TESTER'}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      mode === 'TESTER'
                        ? 'bg-surface text-ink shadow-sm'
                        : 'text-muted hover:text-ink disabled:opacity-40'
                    }`}
                  >
                    Tester
                  </button>
                </div>
              )}

              <div className="hidden items-center gap-2 text-sm lg:flex">
                {user.username ? (
                  <Link
                    to={`/u/${user.username}`}
                    className="inline-flex items-center gap-1 font-medium text-ink hover:text-accent"
                  >
                    <UserIcon className="h-3.5 w-3.5" />@{user.username}
                  </Link>
                ) : (
                  <span className="font-medium text-ink">{user.name ?? user.email}</span>
                )}
                {user.linkedinVerified && (
                  <Badge variant="default" className="gap-1">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified
                  </Badge>
                )}
                {!user.emailVerified && <Badge variant="warning">Unverified email</Badge>}
              </div>

              {user.onboardingCompleted && (
                <Link
                  to="/settings"
                  aria-label="Settings"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-sm font-medium text-ink hover:bg-canvas"
                >
                  <Settings className="h-4 w-4" />
                  <span className="hidden sm:inline">Settings</span>
                </Link>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={() => void logout()}
                disabled={isLoggingOut}
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Log out</span>
              </Button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex h-9 items-center justify-center rounded-lg px-3 text-sm font-medium text-ink hover:bg-black/5"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-accent px-3.5 text-sm font-medium text-accent-foreground hover:bg-accent/90"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
