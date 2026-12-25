import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Clock, Gauge, Search } from 'lucide-react';
import { useTimeWindow } from '../../app/WindowContext';
import { useApiClient } from '../../shared/api/useApiClient';
import { formatLatencyMs, formatThroughput, formatTokens } from '../../shared/lib/formatters';
import { DataBadge } from '../../shared/ui/DataBadge';
import { DataTable, type Column } from '../../shared/ui/DataTable';
import { MetricCard } from '../../shared/ui/MetricCard';
import { ErrorState, LoadingState } from '../../shared/ui/StateViews';
import type { PerformanceIntelligenceResponse } from '../../shared/api/provisional-types';

type BaselineRow = PerformanceIntelligenceResponse['baselines'][number];

export function PerformanceIntelligencePage() {
  const { window: timeWindow } = useTimeWindow();
  const api = useApiClient();

  const query = useQuery({
    queryKey: [api.mode, 'performance-intelligence', timeWindow],
    queryFn: () => api.getPerformanceIntelligence(timeWindow),
  });

  if (query.isLoading) return <LoadingState label="Loading Performance Intelligence..." />;
  if (query.isError) {
    return <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />;
  }

  const data = query.data!;

  const columns: Column<BaselineRow>[] = [
    {
      key: 'model',
      header: 'Provider / Model',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-100">{r.modelId}</div>
          <div className="text-xs font-mono text-slate-400">{r.providerId}</div>
        </div>
      ),
    },
    {
      key: 'samples',
      header: 'Samples',
      align: 'right',
      render: (r) => <span className="font-mono text-xs">{formatTokens(r.sampleCount)}</span>,
    },
    {
      key: 'p50',
      header: 'Baseline P50',
      align: 'right',
      render: (r) => <span className="font-mono">{formatLatencyMs(r.baselineP50Ms)}</span>,
    },
    {
      key: 'p95',
      header: 'Current / Baseline P95',
      align: 'right',
      render: (r) => (
        <span className="font-mono">
          <span className={r.spikeDetected ? 'text-amber-300' : 'text-slate-100'}>
            {formatLatencyMs(r.currentP95Ms)}
          </span>{' '}
          <span className="text-slate-500">/ {formatLatencyMs(r.baselineP95Ms)}</span>
        </span>
      ),
    },
    {
      key: 'ttft',
      header: 'TTFT',
      align: 'right',
      render: (r) => <span className="font-mono">{formatLatencyMs(r.ttftMs)}</span>,
    },
    {
      key: 'throughput',
      header: 'Throughput',
      align: 'right',
      render: (r) => <span className="font-mono">{formatThroughput(r.throughputTokPerSec)}</span>,
    },
    {
      key: 'spike',
      header: 'Spike Status',
      render: (r) =>
        r.spikeDetected ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-200">
            <AlertTriangle className="h-3 w-3" />
            Spike Detected
          </span>
        ) : (
          <span className="text-xs text-emerald-300">Within Baseline</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">
          Performance Intelligence
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          {api.mode === 'mock' ? 'Simulated' : 'Measured'} latency phase decomposition, rolling baselines ({formatTokens(data.sampleCount)} samples), and slow-request investigation.
        </p>
      </div>

      {/* Measured Phase Breakdown */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Routing Phase"
          value={formatLatencyMs(data.phaseBreakdownMs.routing)}
          epistemic={api.mode === 'mock' ? 'simulated' : 'measured'}
          icon={<Gauge className="h-4 w-4" />}
          subtitle="Policy &amp; capability evaluation"
        />
        <MetricCard
          title="Provider Wait (TTFT)"
          value={formatLatencyMs(data.phaseBreakdownMs.providerWaitTtft)}
          epistemic={api.mode === 'mock' ? 'simulated' : 'measured'}
          icon={<Clock className="h-4 w-4" />}
          subtitle="Time to first token"
        />
        <MetricCard
          title="Generation Phase"
          value={formatLatencyMs(data.phaseBreakdownMs.generation)}
          epistemic={api.mode === 'mock' ? 'simulated' : 'measured'}
          subtitle="First chunk to completion"
        />
        <MetricCard
          title="Total Request Latency"
          value={formatLatencyMs(data.phaseBreakdownMs.total)}
          epistemic={api.mode === 'mock' ? 'simulated' : 'measured'}
          subtitle={`Window: ${data.window}`}
        />
      </section>

      {/* Provider/Model Baselines */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            Provider &amp; Model Rolling Baselines
          </h2>
          <DataBadge label={api.mode === 'mock' ? 'simulated' : 'measured'} />
        </div>
        <DataTable
          columns={columns}
          rows={data.baselines}
          rowKey={(r) => `${r.providerId}:${r.modelId}`}
          caption="Provider and model performance baselines"
        />
      </section>

      {/* Slow-request investigation */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            Slow-Request Investigation ({api.mode === 'mock' ? 'Simulated Evidence' : 'Measured Evidence'} vs. Inferred Hypothesis)
          </h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {data.slowRequests.map((req) => (
            <div
              key={req.requestId}
              className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="font-mono text-xs text-slate-200">
                  {req.requestId} <span className="text-slate-500">({req.correlationId})</span>
                </div>
                <span className="font-mono text-xs text-amber-300">
                  {formatLatencyMs(req.totalMs)} · TTFT {formatLatencyMs(req.ttftMs)}
                </span>
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/20 p-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    {api.mode === 'mock' ? 'Simulated Span Evidence' : 'Measured Span Evidence'}
                  </span>
                  <DataBadge label={api.mode === 'mock' ? 'simulated' : 'measured'} />
                </div>
                <p className="text-xs text-slate-300">{req.measuredEvidence}</p>
              </div>

              <div className="rounded-lg border border-sky-500/20 bg-sky-950/20 p-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                    Bottleneck Hypothesis
                  </span>
                  <DataBadge label="inferred" />
                </div>
                <p className="text-xs text-slate-300">{req.inferredHypothesis}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
