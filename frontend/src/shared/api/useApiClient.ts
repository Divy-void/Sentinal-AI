import { useMemo } from 'react';
import { useAuth } from '../../app/AuthContext';
import { createApiClient } from './client';

export function useApiClient() {
  const { getToken, setToken, settings } = useAuth();

  return useMemo(
    () =>
      createApiClient({
        mode: settings.activeEndpointMode,
        baseUrl: 'http://127.0.0.1:8080',
        getToken,
        onUnauthorized: () => setToken(null),
      }),
    [settings.activeEndpointMode, getToken, setToken],
  );
}
