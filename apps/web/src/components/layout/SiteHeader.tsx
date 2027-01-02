import { useQuery } from '@tanstack/react-query';
import { SECTOR_LABELS } from '@testnest/shared';
import {
  BadgeCheck,
  BarChart3,
  Bell,
  ClipboardList,
  Compass,
  LogOut,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/features/auth/useAuth';
import { searchPlatform, type SearchResponse } from '@/features/ideas/api';
import { fetchNotifications } from '@/features/launch/api';
import { useAppMode } from '@/features/users/useMode';

export function SiteHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout, isLoggingOut } = useAuth();
  const { mode, setMode, canSwitch } = useAppMode();

  const handleSwitchMode = (next: 'FOUNDER' | 'TESTER') => {
    setMode(next);
    if (
      next === 'TESTER' &&
      (pathname === '/dashboard' ||
        pathname === '/ideas/new' ||
        pathname.endsWith('/edit') ||
        pathname.endsWith('/report'))
    ) {
      navigate('/feed');
    } else if (
      next === 'FOUNDER' &&
      (pathname === '/feed' ||
        pathname === '/tests' ||
        pathname.endsWith('/review') ||
        pathname.includes('/checkin/'))
    ) {
      navigate('/dashboard');
    }
  };

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: fetchNotifications,
    enabled: Boolean(user && user.onboardingCompleted),
    refetchInterval: 60000,
  });
  const unreadCount = notifData?.unreadCount ?? 0;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      return;
    }

    const timer = window.setTimeout(() => {
      searchPlatform(trimmed, 'all')
        .then((res) => {
          setResults(res);
          setDropdownOpen(true);
        })
        .catch(() => {
          setResults(null);
        });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setDropdownOpen(false);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-petal/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-content items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:gap-4">
        <div className="flex shrink-0 items-center gap-3 lg:gap-4">
          <Link
            to="/"
            className="flex shrink-0 items-center rounded-control px-2 py-1"
            aria-label="TestNest home"
          >
            <img
              src="/brand/testnest-name-logo.svg"
              alt="TestNest"
              className="h-8 w-auto object-contain"
            />
          </Link>

          {user?.onboardingCompleted && (
            <Link
              to="/explore"
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-muted hover:text-ink sm:inline-flex"
            >
              <Compass className="h-4 w-4" />
              Explore
            </Link>
          )}

          {user?.onboardingCompleted && mode === 'TESTER' && (
            <>
              <Link
                to="/feed"
                className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-muted hover:text-ink sm:inline-flex"
              >
                <Sparkles className="h-4 w-4" />
                Feed
              </Link>
              <Link
                to="/tests"
                className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-muted hover:text-ink sm:inline-flex"
              >
                <ClipboardList className="h-4 w-4" />
                Tests
              </Link>
            </>
          )}

          {user?.onboardingCompleted && mode === 'FOUNDER' && (
            <Link
              to="/dashboard"
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-muted hover:text-ink sm:inline-flex"
            >
              <BarChart3 className="h-4 w-4" />
              Dashboard
            </Link>
          )}
        </div>

        {user?.onboardingCompleted && (
          <div
            ref={searchWrapRef}
            className="relative mx-2 hidden min-w-[140px] max-w-[200px] flex-1 md:block lg:max-w-[260px]"
          >
            <form onSubmit={handleSearchSubmit}>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => {
                  if (results) setDropdownOpen(true);
                }}
                placeholder="Search ideas or people..."
                aria-label="Search ideas and people"
                className="h-9 pl-9 text-sm"
              />
            </form>

            {dropdownOpen && results && (
              <div className="absolute left-0 right-0 top-11 z-40 rounded-card border border-border bg-surface p-2 shadow-lg">
                {results.ideas.length === 0 && results.people.length === 0 ? (
                  <p className="px-2 py-3 text-xs text-muted">No matching ideas or people.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {results.ideas.slice(0, 4).map((idea) => (
                      <Link
                        key={idea.id}
                        to={`/ideas/${idea.id}`}
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 hover:bg-canvas"
                      >
                        <span className="truncate font-medium text-ink">{idea.title}</span>
                        <Badge variant="outline">{SECTOR_LABELS[idea.category]}</Badge>
                      </Link>
                    ))}
                    {results.people.slice(0, 3).map((person) => (
                      <Link
                        key={person.id}
                        to={`/u/${person.username}`}
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 hover:bg-canvas"
                      >
                        <span className="truncate text-ink">
                          {person.name ?? `@${person.username}`}{' '}
                          <span className="text-muted">@{person.username}</span>
                        </span>
                        <span className="text-muted">Person</span>
                      </Link>
                    ))}
                    <Link
                      to={`/search?q=${encodeURIComponent(query.trim())}`}
                      onClick={() => setDropdownOpen(false)}
                      className="block border-t border-border px-2.5 pt-2 pb-1 text-center font-medium text-accent hover:underline"
                    >
                      See all results →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <nav
          className="flex shrink-0 items-center gap-2 sm:gap-2.5"
          aria-label="Account navigation"
        >
          {user ? (
            <>
              {user.onboardingCompleted && (
                <>
                  {mode === 'FOUNDER' && (
                    <Link
                      to="/ideas/new"
                      className="hidden h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-accent px-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 sm:inline-flex"
                    >
                      <Plus className="h-4 w-4 shrink-0" />
                      Post idea
                    </Link>
                  )}

                  {canSwitch ? (
                    <div
                      className="hidden shrink-0 items-center rounded-lg border border-border bg-canvas p-0.5 sm:inline-flex"
                      role="group"
                      aria-label="Workspace mode"
                    >
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('FOUNDER')}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          mode === 'FOUNDER'
                            ? 'bg-surface text-ink shadow-sm'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        Founder
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('TESTER')}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          mode === 'TESTER'
                            ? 'bg-surface text-ink shadow-sm'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        Tester
                      </button>
                    </div>
                  ) : (
                    <Badge
                      variant="outline"
                      className="hidden shrink-0 whitespace-nowrap sm:inline-flex"
                    >
                      {mode === 'FOUNDER' ? 'Founder' : 'Tester'}
                    </Badge>
                  )}
                </>
              )}

              <div className="hidden shrink-0 items-center gap-1.5 text-sm 2xl:flex">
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
              </div>

              {user.onboardingCompleted && (
                <>
                  <Link
                    to="/notifications"
                    aria-label="Notifications"
                    className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-sm font-medium text-ink hover:bg-canvas"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-raspberry px-1 text-[10px] font-bold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </Link>
                  {user.isAdmin && (
                    <Link
                      to="/admin"
                      aria-label="Admin moderation"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-sm font-medium text-ink hover:bg-canvas"
                    >
                      <Shield className="h-4 w-4 text-accent" />
                    </Link>
                  )}
                  {!user.isDemo && (
                    <Link
                      to="/settings"
                      aria-label="Settings"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-sm font-medium text-ink hover:bg-canvas"
                    >
                      <Settings className="h-4 w-4" />
                    </Link>
                  )}
                </>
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

      {user?.isDemo && (
        <div
          role="status"
          className="border-t border-leaf/15 bg-lotus/80 px-4 py-1.5 text-center text-xs font-medium text-ink"
        >
          <span>You&apos;re exploring a demo account. Data resets daily. </span>
          <Link to="/signup" className="font-bold text-leaf underline hover:text-ink">
            Sign up free
          </Link>
        </div>
      )}
    </header>
  );
}
