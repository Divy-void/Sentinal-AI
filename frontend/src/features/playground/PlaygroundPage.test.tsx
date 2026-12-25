import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../../app/AuthContext';
import { PlaygroundPage } from './PlaygroundPage';

function BackendSessionControl() {
  const { setToken, updateSettings } = useAuth();
  return (
    <button
      type="button"
      onClick={() => {
        setToken('test-token');
        updateSettings({ activeEndpointMode: 'local_backend' });
      }}
    >
      Start backend session
    </button>
  );
}

describe('Playground request lifecycle', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('aborts an active backend request when the component unmounts', async () => {
    let requestSignal: AbortSignal | null | undefined;
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      requestSignal = init?.signal;
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true });
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const queryClient = new QueryClient();
    const app = render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BackendSessionControl />
          <PlaygroundPage />
        </AuthProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Start backend session' }));
    await screen.findByRole('button', { name: 'Send Gateway Request' });
    fireEvent.click(screen.getByRole('button', { name: 'Send Gateway Request' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(requestSignal?.aborted).toBe(false);

    app.unmount();
    expect(requestSignal?.aborted).toBe(true);
  });

  it('surfaces a structured gateway error in the Playground', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(
      'event: error\ndata: {"request_id":"req-1","code":"UPSTREAM","message":"Provider request failed."}\n\n',
      { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
    )));
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BackendSessionControl />
          <PlaygroundPage />
        </AuthProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Start backend session' }));
    await screen.findByRole('button', { name: 'Send Gateway Request' });
    fireEvent.click(screen.getByRole('button', { name: 'Send Gateway Request' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Provider request failed.');
    expect(screen.getByText(/\[error\]/)).toBeInTheDocument();
  });
});
