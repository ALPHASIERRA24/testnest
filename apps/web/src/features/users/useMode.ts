import { createContext, useContext } from 'react';

export type AppMode = 'FOUNDER' | 'TESTER';

export interface ModeContextValue {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  canSwitch: boolean;
}

export const ModeContext = createContext<ModeContextValue>({
  mode: 'TESTER',
  setMode: () => {},
  canSwitch: false,
});

export function useAppMode() {
  return useContext(ModeContext);
}
