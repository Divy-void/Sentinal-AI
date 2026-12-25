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
    expect(screen.getByText('Simulated Repeated-Context Hits')).toBeInTheDocument();
    expect(screen.getByText('Simulated Savings Example')).toBeInTheDocument();
    expect(screen.getByText('Potential Savings')).toBeInTheDocument();
    expect(screen.getAllByText('Simulated').length).toBeGreaterThan(0);
    expect(screen.getByText(/Demonstration controls only/)).toBeInTheDocument();

    // Performance Intelligence
    fireEvent.click(screen.getByRole('link', { name: 'Performance Intelligence' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Performance Intelligence' })).toBeInTheDocument();
    });
    expect(screen.getAllByText('Simulated Span Evidence').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Bottleneck Hypothesis').length).toBeGreaterThan(0);

    // Model Intelligence
    fireEvent.click(screen.getByRole('link', { name: 'Model Intelligence' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Model Intelligence' })).toBeInTheDocument();
    });
    expect(screen.getByText('Alternative Model Recommendations')).toBeInTheDocument();
    expect(screen.getByText('Excluded by Routing Policy')).toBeInTheDocument();
    expect(screen.getByText(/not an eligible routing recommendation/)).toBeInTheDocument();
    expect(screen.queryByText(/Avoids degraded mock-gamma/)).not.toBeInTheDocument();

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

    const rowAction = await screen.findByRole('button', { name: 'Open details for req_01JFX8K2A9' });
    rowAction.focus();
    expect(rowAction).toHaveFocus();
    fireEvent.keyDown(rowAction, { key: 'Enter' });

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'Request req_01JFX8K2A9' })).toBeInTheDocument();
    });
    expect(screen.getByText('Attempt 1: mock-gamma')).toBeInTheDocument();
    expect(screen.getByText('Attempt 2: mock-alpha')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close drawer' })).toHaveFocus();
    expect(document.querySelector('[data-modal-background]')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close drawer' }), { key: 'Tab' });
    expect(screen.getByRole('button', { name: 'Close drawer' })).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(rowAction).toHaveFocus();
    expect(document.querySelector('[data-modal-background]')).not.toHaveAttribute('aria-hidden', 'true');

    fireEvent.keyDown(rowAction, { key: ' ' });
    await screen.findByRole('dialog', { name: 'Request req_01JFX8K2A9' });
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('opens mobile navigation accessibly and closes with Escape restoring focus', async () => {
    render(<App />);
    const openButton = screen.getByRole('button', { name: 'Open navigation menu' });
    openButton.focus();
    fireEvent.click(openButton);

    const closeButton = await screen.findByRole('button', { name: 'Close navigation menu' });
    await waitFor(() => expect(closeButton).toHaveFocus());
    expect(document.querySelector('[data-modal-background]')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Navigation menu' })).not.toBeInTheDocument());
    expect(openButton).toHaveFocus();
  });

  it('wraps token-dialog focus and clears discarded drafts on every close path', async () => {
    render(<App />);
    const openToken = screen.getByRole('button', { name: 'Session Token' });
    fireEvent.click(openToken);

    const dialog = await screen.findByRole('dialog', { name: 'Local bearer token session' });
    const input = screen.getByLabelText('Local Admin/Gateway Token');
    const close = screen.getByRole('button', { name: 'Close token modal' });
    const submit = screen.getByRole('button', { name: 'Use in Memory' });
    await waitFor(() => expect(close).toHaveFocus());

    submit.focus();
    fireEvent.keyDown(submit, { key: 'Tab' });
    expect(close).toHaveFocus();
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(submit).toHaveFocus();

    fireEvent.change(input, { target: { value: 'discard-on-cancel' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(openToken);
    expect(screen.getByLabelText('Local Admin/Gateway Token')).toHaveValue('');

    fireEvent.change(screen.getByLabelText('Local Admin/Gateway Token'), { target: { value: 'discard-on-close' } });
    fireEvent.click(screen.getByRole('button', { name: 'Close token modal' }));
    fireEvent.click(openToken);
    expect(screen.getByLabelText('Local Admin/Gateway Token')).toHaveValue('');

    fireEvent.change(screen.getByLabelText('Local Admin/Gateway Token'), { target: { value: 'discard-on-escape' } });
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Local bearer token session' })).not.toBeInTheDocument());
    fireEvent.click(openToken);
    expect(screen.getByLabelText('Local Admin/Gateway Token')).toHaveValue('');
    expect(dialog).not.toBeInTheDocument();
  });
});
