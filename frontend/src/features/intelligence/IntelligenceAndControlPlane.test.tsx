import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../app/App';

describe('Phase 3 & 4: Intelligence & Control Plane Modules', () => {
  it('renders Token, Performance, Model, and Cost Intelligence with epistemic labels', async () => {
    render(<App />);

    // Token Intelligence
    fireEvent.click(screen.getByRole('link', { name: 'Token Intelligence' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Token Intelligence' })).toBeInTheDocument();
    });
    expect(screen.getByText('Repeated-Context Hits')).toBeInTheDocument();
    expect(screen.getByText('Measured Saved Tokens')).toBeInTheDocument();
    expect(screen.getByText('Potential Savings')).toBeInTheDocument();

    // Performance Intelligence
    fireEvent.click(screen.getByRole('link', { name: 'Performance Intelligence' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Performance Intelligence' })).toBeInTheDocument();
    });
    expect(screen.getAllByText('Measured Span Evidence').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Bottleneck Hypothesis').length).toBeGreaterThan(0);

    // Model Intelligence
    fireEvent.click(screen.getByRole('link', { name: 'Model Intelligence' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Model Intelligence' })).toBeInTheDocument();
    });
    expect(screen.getByText('Alternative Model Recommendations')).toBeInTheDocument();

    // Cost Intelligence
    fireEvent.click(screen.getByRole('link', { name: 'Cost Intelligence' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Cost Intelligence' })).toBeInTheDocument();
    });
    expect(screen.getByText('Model-Wise Estimated Cost')).toBeInTheDocument();
    expect(screen.getByText('Application / Workload Cost Breakdown')).toBeInTheDocument();
  });

  it('renders Telemetry and opens AttemptTimelineDrawer on row click', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('link', { name: 'Telemetry' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Telemetry' })).toBeInTheDocument();
    });

    const row = await screen.findByText('req_01JFX8K2A9');
    fireEvent.click(row);

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'Request req_01JFX8K2A9' })).toBeInTheDocument();
    });
    expect(screen.getByText('Attempt 1: mock-gamma')).toBeInTheDocument();
    expect(screen.getByText('Attempt 2: mock-alpha')).toBeInTheDocument();
  });
});
