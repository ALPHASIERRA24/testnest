import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/features/auth/useAuth';
import { ModeContext, type AppMode } from './useMode';

const STORAGE_KEY = 'testnest_app_mode';

function readStoredMode(): AppMode {
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'FOUNDER' || saved === 'TESTER') {
        return saved;
      }
    }
  } catch {
    // Ignore storage access errors in restricted/test environments.
  }
  return 'TESTER';
}

export function ModeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [mode, setModeState] = useState<AppMode>(readStoredMode);

  useEffect(() => {
    if (!user) return;
    if (user.role === 'FOUNDER') {
      setModeState('FOUNDER');
    } else if (user.role === 'TESTER') {
      setModeState('TESTER');
    }
  }, [user]);

  const setMode = (next: AppMode) => {
    setModeState(next);
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
        window.localStorage.setItem(STORAGE_KEY, next);
      }
    } catch {
      // Ignore storage access errors in restricted/test environments.
    }
  };

  return (
    <ModeContext.Provider
      value={{
        mode,
        setMode,
        canSwitch: user?.role === 'BOTH',
      }}
    >
      {children}
    </ModeContext.Provider>
  );
}
