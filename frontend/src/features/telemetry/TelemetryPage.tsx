import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../shared/api/useApiClient';
import {
  formatEstimatedCostUsd,
  formatLatencyMs,
  formatRelativeTime,
  formatThroughput,
  formatTokens,
} from '../../shared/lib/formatters';
import { DataBadge } from '../../shared/ui/DataBadge';
import { DataTable, type Column } from '../../shared/ui/DataTable';
import { Drawer } from '../../shared/ui/Drawer';
import { EmptyState, ErrorState, LoadingState } from '../../shared/ui/StateViews';
import type { TelemetryRequestRecord } from '../../shared/api/provisional-types';

export function TelemetryPage() {
  const api = useApiClient();
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | 'success' | 'error'>('all');
  const [fallbackOnly, setFallbackOnly] = useState(false);
  const [selected, setSelected] = useState<TelemetryRequestRecord | null>(null);

  const query = useQuery({
    queryKey: [api.mode, 'telemetry-requests'],
    queryFn: () => api.getTelemetryRequests(),
  });

  const rows = useMemo(() => {
    const all = query.data ?? [];
    return all.filter((r) => {
      if (outcomeFilter !== 'all' && r.outcome !== outcomeFilter) return false;
      if (fallbackOnly && !r.fallbackTriggered) return false;
      return true;
    });
  }, [query.data, outcomeFilter, fallbackOnly]);

  if (query.isLoading) return <LoadingState label="Loading sanitized request telemetry..." />;
  if (query.isError) {
    return <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />;
  }

  const columns: Column<TelemetryRequestRecord>[] = [
    {
      key: 'id',
      header: 'Request / Correlation',
      render: (r) => (
        <div>
          <div className="font-mono text-xs text-slate-100">{r.requestId}</div>
          <div className="font-mono text-[11px] text-slate-500">{r.correlationId}</div>
        </div>
      ),
    },
    {
      key: 'provider',
      header: 'Provider / Model',
      render: (r) => (
        <div>
          <div className="text-xs text-slate-200">{r.selectedModelId}</div>
          <div className="font-mono text-[11px] text-slate-400">{r.selectedProviderId}</div>
        </div>
      ),
    },
    {
      key: 'attempts',
      header: 'Attempts',
      align: 'right',
      render: (r) => (
        <span className="font-mono text-xs">
          {r.attemptCount}/2 {r.fallbackTriggered ? '(fallback)' : ''}
        </span>
      ),
    },
    {
      key: 'latency',
      header: 'Latency / TTFT',
      align: 'right',
      render: (r) => (
        <span className="font-mono text-xs">
          {formatLatencyMs(r.totalLatencyMs)} / {formatLatencyMs(r.ttftMs)}
        </span>
      ),
    },
    {
      key: 'throughput',
      header: 'Throughput',
      align: 'right',
      render: (r) => <span className="font-mono text-xs">{formatThroughput(r.tokenThroughput)}</span>,
    },
    {
      key: 'tokens',
      header: 'In / Out',
      align: 'right',
      render: (r) => (
        <span className="font-mono text-xs">
          {formatTokens(r.inputTokens)} / {formatTokens(r.outputTokens)}
        </span>
      ),
    },
    {
      key: 'cost',
      header: 'Est. Cost',
      align: 'right',
      render: (r) => (
        <span className="font-mono text-xs text-amber-200">
          {formatEstimatedCostUsd(r.estimatedCostUsd)}
        </span>
      ),
    },
    {
      key: 'outcome',
      header: 'Outcome',
      render: (r) => (
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
            r.outcome === 'success'
              ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
          }`}
        >
          {r.outcome}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-50">Telemetry</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Sanitized operational request and attempt records. Raw prompts and responses are not stored.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by outcome"
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value as 'all' | 'success' | 'error')}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="all">All outcomes</option>
            <option value="success">Success only</option>
            <option value="error">Errors only</option>
          </select>

          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={fallbackOnly}
              onChange={(e) => setFallbackOnly(e.target.checked)}
              className="accent-cyan-400"
            />
            Fallback only
          </label>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No matching telemetry records"
          description="Adjust filters to inspect other sanitized request records."
        />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.requestId}
          onRowClick={(r) => setSelected(r)}
          caption="Sanitized request telemetry records"
        />
      )}

      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? `Request ${selected.requestId}` : 'Request Details'}
        subtitle={
          selected
            ? `Correlation: ${selected.correlationId} · ${formatRelativeTime(selected.timestamp)}`
            : undefined
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs">
              <span className="text-slate-400">Workload ID</span>
              <span className="font-mono text-slate-200">
                {selected.workloadId ?? 'Not supplied'}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Provider Attempts ({selected.attempts.length}/2 max)
                </h3>
                <DataBadge label={api.mode === 'mock' ? 'simulated' : 'measured'} />
              </div>

              {selected.attempts.map((a) => (
                <div
                  key={a.attemptNumber}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-100">
                      Attempt {a.attemptNumber}: {a.providerId}
                    </span>
                    <span className="font-mono text-cyan-300">{a.outcome}</span>
                  </div>
                  <div className="font-mono text-slate-400">{a.modelId}</div>
                  <div className="flex flex-wrap gap-3 text-slate-300 font-mono pt-1">
                    <span>Latency: {formatLatencyMs(a.latencyMs)}</span>
                    <span>TTFT: {formatLatencyMs(a.ttftMs)}</span>
                    <span>Content started: {a.contentStarted ? 'Yes' : 'No'}</span>
                    {a.recoverability && <span>Class: {a.recoverability}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
