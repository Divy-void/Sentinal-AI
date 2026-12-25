import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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
});
