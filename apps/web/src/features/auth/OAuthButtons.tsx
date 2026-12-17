import { Badge } from '@/components/ui/badge';
import { getOAuthStartUrl } from './api';
import { useAuthProviders } from './useAuth';

interface OAuthButtonsProps {
  mode: 'login' | 'signup';
}

const PROVIDERS = [
  { key: 'google' as const, label: 'Continue with Google' },
  { key: 'github' as const, label: 'Continue with GitHub' },
  { key: 'linkedin' as const, label: 'Continue with LinkedIn' },
];

export function OAuthButtons({ mode }: OAuthButtonsProps) {
  const { data: providers, isLoading } = useAuthProviders();

  return (
    <div className="space-y-2.5" aria-label={`Social ${mode} options`}>
      {PROVIDERS.map(({ key, label }) => {
        const enabled = providers ? providers[key] : false;

        if (!enabled) {
          return (
            <button
              key={key}
              type="button"
              disabled
              className="flex h-10 w-full items-center justify-between rounded-lg border border-border bg-canvas/60 px-4 text-sm font-medium text-muted opacity-75 cursor-not-allowed"
            >
              <span>{label}</span>
              <Badge variant="outline">{isLoading ? 'Checking...' : 'Not configured'}</Badge>
            </button>
          );
        }

        return (
          <a
            key={key}
            href={getOAuthStartUrl(key)}
            className="flex h-10 w-full items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {label}
          </a>
        );
      })}
    </div>
  );
}
