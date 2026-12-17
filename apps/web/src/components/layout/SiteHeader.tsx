import { BadgeCheck, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/useAuth';

export function SiteHeader() {
  const { user, logout, isLoggingOut } = useAuth();

  return (
    <header className="border-b border-border bg-surface/85 backdrop-blur-sm">
      <div className="mx-auto flex max-w-content items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
        >
          <span className="font-serif text-2xl tracking-tight text-ink">TestNest</span>
          <span className="hidden text-sm text-muted sm:inline">
            Where ideas get tested before they fly.
          </span>
        </Link>

        <nav className="flex items-center gap-2.5" aria-label="Account navigation">
          {user ? (
            <>
              <div className="hidden items-center gap-2 text-sm sm:flex">
                <span className="font-medium text-ink">
                  {user.name ?? user.username ?? user.email}
                </span>
                {user.linkedinVerified && (
                  <Badge variant="default" className="gap-1">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified
                  </Badge>
                )}
                {!user.emailVerified && <Badge variant="warning">Unverified email</Badge>}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void logout()}
                disabled={isLoggingOut}
              >
                <LogOut className="h-4 w-4" />
                Log out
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
