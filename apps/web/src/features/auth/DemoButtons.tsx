import { FlaskConical, Rocket } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAppMode } from '@/features/users/useMode';
import { ApiClientError } from '@/lib/api';
import { useAuth, useAuthProviders } from './useAuth';

interface DemoButtonsProps {
  variant?: 'hero' | 'card';
}

export function DemoButtons({ variant = 'hero' }: DemoButtonsProps) {
  const navigate = useNavigate();
  const { data: providers } = useAuthProviders();
  const { demoLogin, isDemoLoggingIn } = useAuth();
  const { setMode } = useAppMode();
  const [busyRole, setBusyRole] = useState<'founder' | 'tester' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!providers?.demoMode) {
    return null;
  }

  const handleDemoStart = async (role: 'founder' | 'tester') => {
    setErrorMsg(null);
    setBusyRole(role);
    try {
      await demoLogin(role);
      setMode(role === 'founder' ? 'FOUNDER' : 'TESTER');
      navigate(role === 'founder' ? '/dashboard' : '/feed', { replace: true });
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to start demo session right now.',
      );
    } finally {
      setBusyRole(null);
    }
  };

  return (
    <div
      className={
        variant === 'card'
          ? 'space-y-2.5 rounded-card border border-leaf/20 bg-petal/60 p-3.5'
          : 'space-y-2.5 pt-2'
      }
      aria-label="Instant demo accounts"
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
        Or explore instantly with realistic Indian startup data
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          size={variant === 'card' ? 'sm' : 'default'}
          disabled={isDemoLoggingIn}
          onClick={() => void handleDemoStart('founder')}
          className="border-leaf/30 bg-white text-leaf hover:bg-petal hover:text-ink"
        >
          <Rocket className="h-4 w-4" />
          {busyRole === 'founder' ? 'Opening founder demo...' : 'Try as a founder'}
        </Button>
        <Button
          type="button"
          variant="outline"
          size={variant === 'card' ? 'sm' : 'default'}
          disabled={isDemoLoggingIn}
          onClick={() => void handleDemoStart('tester')}
          className="border-leaf/30 bg-white text-leaf hover:bg-petal hover:text-ink"
        >
          <FlaskConical className="h-4 w-4" />
          {busyRole === 'tester' ? 'Opening tester demo...' : 'Try as a tester'}
        </Button>
      </div>
      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-danger">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
