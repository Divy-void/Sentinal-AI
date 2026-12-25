import { createContext, useContext, useState, type ReactNode } from 'react';
import type { TimeWindow } from '../shared/api/provisional-types';

interface WindowContextValue {
  window: TimeWindow;
  setWindow: (w: TimeWindow) => void;
}

const WindowContext = createContext<WindowContextValue | null>(null);

export function WindowProvider({ children }: { children: ReactNode }) {
  const [window, setWindow] = useState<TimeWindow>('1h');
  return (
    <WindowContext.Provider value={{ window, setWindow }}>
      {children}
    </WindowContext.Provider>
  );
}

export function useTimeWindow(): WindowContextValue {
  const ctx = useContext(WindowContext);
  if (!ctx) throw new Error('useTimeWindow must be used within WindowProvider');
  return ctx;
}
