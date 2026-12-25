import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';

describe('Phase 1 & 2: App Shell and Overview Dashboard', () => {
  it('renders navigation for all 12 approved modules and loads Overview KPIs', async () => {
    render(<App />);

    // Verify all 12 nav items exist in sidebar
    const expectedLabels = [
      'Overview',
      'AI Gateway',
      'Providers & Models',
      'Routing Policies',
      'Reliability',
      'Token Intelligence',
      'Performance Intelligence',
      'Model Intelligence',
      'Cost Intelligence',
      'Telemetry',
      'Playground',
      'Settings',
    ];

    for (const label of expectedLabels) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument();
    }

    // Overview KPIs load from deterministic mock data
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Gateway Overview' })).toBeInTheDocument();
    });

    expect(screen.getByText('Request Volume')).toBeInTheDocument();
    expect(screen.getByText('Estimated Cost')).toBeInTheDocument();
    expect(screen.getByText('$0.43 (est.)')).toBeInTheDocument();
    expect(screen.getByText('Provider Health (Rolling Window)')).toBeInTheDocument();
    expect(screen.getByText('Recent Fallback Activity')).toBeInTheDocument();
  });

  it('updates windowed telemetry when switching time window', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('480')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: '24h' }));

    await waitFor(() => {
      expect(screen.getByText('8,640')).toBeInTheDocument();
    });
  });

  it('does not keep mock telemetry visible after switching to backend mode', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    render(<App />);

    await screen.findByText('480');
    fireEvent.click(screen.getByRole('link', { name: 'Settings' }));
    fireEvent.change(screen.getByLabelText('API Adapter Mode'), { target: { value: 'local_backend' } });
    await screen.findByText('Local Backend (127.0.0.1)');
    fireEvent.click(screen.getByRole('link', { name: 'Overview' }));

    await screen.findByRole('alert', {}, { timeout: 5000 });
    expect(screen.queryByText('480')).not.toBeInTheDocument();
    expect(screen.getByText('Local Backend (127.0.0.1)')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
