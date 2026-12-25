import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertCircle,
  Clock,
  Coins,
  Cpu,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useTimeWindow } from '../../app/WindowContext';
import { useApiClient } from '../../shared/api/useApiClient';
import {
  formatEstimatedCostUsd,
  formatLatencyMs,
  formatPercent,
  formatRelativeTime,
  formatThroughput,
  formatTokens,
} from '../../shared/lib/formatters';
import { DataBadge, HealthBadge } from '../../shared/ui/DataBadge';
import { MetricCard } from '../../shared/ui/MetricCard';
import { EmptyState, ErrorState, LoadingState } from '../../shared/ui/StateViews';

export function OverviewPage() {
  const { window: timeWindow } = useTimeWindow();
  const api = useApiClient();

  const healthQuery = useQuery({
    queryKey: [api.mode, 'healthz'],
    queryFn: () => api.getHealthz(),
  });

  const summaryQuery = useQuery({
    queryKey: [api.mode, 'telemetry-summary', timeWindow],
    queryFn: () => api.getTelemetrySummary(timeWindow),
  });

  if (summaryQuery.isLoading || healthQuery.isLoading) {
    return <LoadingState label="Loading Sentinel AI gateway overview..." />;
  }

  if (summaryQuery.isError) {
    return (
      <ErrorState
        message={(summaryQuery.error as Error).message}
        onRetry={() => summaryQuery.refetch()}
      />
    );
  }

  const summary = summaryQuery.data;
  const healthz = healthQuery.data;

  if (!summary) {
    return (
      <EmptyState
        title="No gateway telemetry available"
        description="Send local Chat Completions requests to populate windowed gateway metrics."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-50">
            Gateway Overview
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Local AI Gateway &amp; Observability summary over the last{' '}
            <span className="font-mono text-slate-200">{summary.window}</span> window.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Bind: <span className="font-mono text-slate-100">{healthz?.bindAddress ?? '127.0.0.1:8080'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-slate-300">
            Postgres:{' '}
            <span className="font-medium text-emerald-300">
              {healthz?.postgresConnected ? 'Connected' : 'Disconnected'}
            </span>
          </span>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <section aria-label="Gateway key performance indicators" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Request Volume"
          value={formatTokens(summary.requestVolume)}
          epistemic={api.mode === 'mock' ? 'simulated' : 'measured'}
          icon={<Activity className="h-4 w-4" />}
          subtitle={`${formatTokens(summary.inputTokens)} in / ${formatTokens(summary.outputTokens)} out tokens`}
        />
        <MetricCard
          title="Success / Error Rate"
          value={formatPercent(summary.successRate)}
          epistemic={api.mode === 'mock' ? 'simulated' : 'measured'}
          icon={<AlertCircle className="h-4 w-4" />}
          trend={`Err ${formatPercent(summary.errorRate)}`}
          subtitle={`Timeouts: ${formatPercent(summary.timeoutRate)} · Fallback: ${formatPercent(summary.fallbackRate)}`}
        />
        <MetricCard
          title="Latency (P50 / P95 / P99)"
          value={formatLatencyMs(summary.latencyMs.p50)}
          epistemic={api.mode === 'mock' ? 'simulated' : 'measured'}
          icon={<Clock className="h-4 w-4" />}
          subtitle={`P95: ${formatLatencyMs(summary.latencyMs.p95)} · P99: ${formatLatencyMs(summary.latencyMs.p99)}`}
        />
        <MetricCard
          title="TTFT &amp; Throughput"
          value={formatLatencyMs(summary.avgTtftMs)}
          epistemic={api.mode === 'mock' ? 'simulated' : 'measured'}
          icon={<Zap className="h-4 w-4" />}
          trend={formatThroughput(summary.avgTokenThroughput)}
          subtitle="Mean per-attempt TTFT &amp; output token rate"
        />
      </section>

      {/* Secondary Row: Estimated Cost & Latency Breakdown */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Estimated Cost
            </span>
            <DataBadge label="estimated" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <Coins className="h-5 w-5 text-amber-400" />
            <span className="text-2xl font-semibold font-mono text-slate-50">
              {formatEstimatedCostUsd(summary.estimatedCostUsd)}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">{summary.costBasisNote}</p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              {api.mode === 'mock'
                ? 'Simulated Windowed Latency Percentiles'
                : 'Windowed Latency Percentiles (Derived from Stored Measurements)'}
            </span>
            <DataBadge label={api.mode === 'mock' ? 'simulated' : 'measured'} />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <div className="text-xs text-slate-400">P50 Latency</div>
              <div className="mt-1 text-lg font-semibold font-mono text-slate-100">
                {formatLatencyMs(summary.latencyMs.p50)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <div className="text-xs text-slate-400">P95 Latency</div>
              <div className="mt-1 text-lg font-semibold font-mono text-slate-100">
                {formatLatencyMs(summary.latencyMs.p95)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <div className="text-xs text-slate-400">P99 Latency</div>
              <div className="mt-1 text-lg font-semibold font-mono text-amber-300">
                {formatLatencyMs(summary.latencyMs.p99)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Provider Health & Recent Fallbacks */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                Provider Health (Rolling Window)
              </h2>
            </div>
            <span className="text-xs text-slate-400">{summary.providers.length} mock providers</span>
          </div>
          <div className="space-y-2.5">
            {summary.providers.map((p) => (
              <div
                key={p.id}
                className="flex flex-col gap-2 rounded-lg border border-slate-800/80 bg-slate-950/60 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-100">{p.name}</span>
                    <HealthBadge status={p.health} />
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{p.unhealthyThresholdNote}</p>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono text-slate-300">
                  <span>OK {formatPercent(p.rollingSuccessRate)}</span>
                  <span>{formatLatencyMs(p.avgLatencyMs)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                Recent Fallback Activity
              </h2>
            </div>
            <span className="text-xs text-slate-400">Max 2 attempts · Pre-content only</span>
          </div>
          {summary.recentFallbacks.length === 0 ? (
            <EmptyState
              title="No fallback events"
              description="All requests in this window succeeded on the primary provider."
            />
          ) : (
            <div className="space-y-2.5">
              {summary.recentFallbacks.map((fb) => (
                <div
                  key={fb.requestId}
                  className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-200">
                      <span>{fb.primaryProviderId}</span>
                      <span className="text-slate-500">→</span>
                      <span>{fb.fallbackProviderId ?? 'none (aborted)'}</span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        fb.outcome === 'recovered'
                          ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {fb.outcome}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{fb.triggerReason}</p>
                  <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-500 font-mono">
                    <span>{fb.correlationId}</span>
                    <span>{formatLatencyMs(fb.totalLatencyMs)}</span>
                    <span>{formatRelativeTime(fb.timestamp)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
