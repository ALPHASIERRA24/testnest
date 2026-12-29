import {
  BarChart3,
  ClipboardList,
  Compass,
  Home,
  PlusCircle,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/useAuth';
import { useAppMode } from '@/features/users/useMode';

export function MobileNav() {
  const { user } = useAuth();
  const { mode } = useAppMode();
  const { pathname } = useLocation();

  const items = !user
    ? [
        { to: '/', label: 'Home', icon: Home },
        { to: '/explore', label: 'Explore', icon: Compass },
        { to: '/search?q=', label: 'Search', icon: Search },
        { to: '/login', label: 'Log in', icon: User },
      ]
    : mode === 'FOUNDER'
      ? [
          { to: '/', label: 'Home', icon: Home },
          { to: '/explore', label: 'Explore', icon: Compass },
          { to: '/ideas/new', label: 'Post', icon: PlusCircle },
          { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
          {
            to: user.username ? `/u/${user.username}` : '/settings',
            label: 'Profile',
            icon: User,
          },
        ]
      : [
          { to: '/', label: 'Home', icon: Home },
          { to: '/explore', label: 'Explore', icon: Compass },
          { to: '/feed', label: 'Feed', icon: Sparkles },
          { to: '/tests', label: 'Tests', icon: ClipboardList },
          {
            to: user.username ? `/u/${user.username}` : '/settings',
            label: 'Profile',
            icon: User,
          },
        ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-surface/95 backdrop-blur-sm md:hidden"
    >
      <div className={`grid ${items.length === 4 ? 'grid-cols-4' : 'grid-cols-5'}`}>
        {items.map(({ to, label, icon: Icon }) => {
          const base = to.split('?')[0] ?? to;
          const active = pathname === base;
          return (
            <Link
              key={label}
              to={to}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                active ? 'text-accent' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
