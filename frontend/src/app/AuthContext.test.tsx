import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext';

function AuthControls() {
  const { setToken } = useAuth();
  return <button type="button" onClick={() => setToken('new-session-token')}>Change session token</button>;
}

describe('authentication cache lifecycle', () => {
  it('clears query data when the in-memory authentication token changes', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['private', 'telemetry'], { requestId: 'private-record' });

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AuthControls />
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(queryClient.getQueryData(['private', 'telemetry'])).toEqual({ requestId: 'private-record' });
    fireEvent.click(screen.getByRole('button', { name: 'Change session token' }));
    expect(queryClient.getQueryData(['private', 'telemetry'])).toBeUndefined();
  });
});
