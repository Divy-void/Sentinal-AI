import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { LocalSettingsState } from '../shared/api/provisional-types';
import { INITIAL_LOCAL_SETTINGS } from '../shared/api/mocks/data';

interface AuthContextValue {
  /** Held strictly in React memory; never persisted to localStorage or sessionStorage. */
  hasToken: boolean;
  getToken: () => string | null;
  setToken: (token: string | null) => void;
  settings: LocalSettingsState;
  updateSettings: (patch: Partial<LocalSettingsState>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setTokenState] = useState<string | null>(null);
  const [settings, setSettings] = useState<LocalSettingsState>(INITIAL_LOCAL_SETTINGS);

  const getToken = useCallback(() => token, [token]);
  const setToken = useCallback((next: string | null) => {
    const normalized = next && next.trim().length > 0 ? next.trim() : null;
    if (normalized !== token) queryClient.clear();
    setTokenState(normalized);
  }, [queryClient, token]);

  const updateSettings = useCallback((patch: Partial<LocalSettingsState>) => {
    if (patch.activeEndpointMode && patch.activeEndpointMode !== settings.activeEndpointMode) {
      queryClient.clear();
    }
    setSettings((prev) => ({
      ...prev,
      ...patch,
      rawContentPersistence: false,
    }));
  }, [queryClient, settings.activeEndpointMode]);

  const value = useMemo<AuthContextValue>(
    () => ({
      hasToken: token !== null,
      getToken,
      setToken,
      settings,
      updateSettings,
    }),
    [token, getToken, setToken, settings, updateSettings],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
