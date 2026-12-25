import { useQuery } from '@tanstack/react-query';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTimeWindow } from '../../app/WindowContext';
import { useApiClient } from '../../shared/api/useApiClient';
import { formatLatencyMs, formatPercent } from '../../shared/lib/formatters';
import { HealthBadge } from '../../shared/ui/DataBadge';
import { ErrorState, LoadingState } from '../../shared/ui/StateViews';

export function ReliabilityPage() {
  const { window: timeWindow } = useTimeWindow();
  const api = useApiClient();

  const summaryQuery = useQuery({
    queryKey: [api.mode, 'telemetry-summary', timeWindow],
    queryFn: () => api.getTelemetrySummary(timeWindow),
  });

  if (summaryQuery.isLoading) return <LoadingState label="Loading reliability posture..." />;
  if (summaryQuery.isError) {
    return (
      <ErrorState
        message={(summaryQuery.error as Error).message}
        onRetry={() => summaryQuery.refetch()}
      />
    );
  }

  const summary = summaryQuery.data!;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">Reliability</h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Rolling-window provider health, recoverability classification, and pre-content fallback behavior.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Recoverable Failures (Pre-Content Only)
          </div>
          <ul className="space-y-1 text-xs text-slate-300">
            <li>• Connection and provider timeouts</li>
            <li>• HTTP 429 (respecting <code className="font-mono">Retry-After</code> within overall deadline)</li>
            <li>• HTTP 502 / 503 / 504 upstream errors</li>
            <li>• Transient stream failures before first content chunk</li>
          </ul>
        </div>

        <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-rose-200">
            <ShieldAlert className="h-4 w-4 text-rose-400" />
            Non-Recoverable Failures (Fail Closed)
          </div>
          <ul className="space-y-1 text-xs text-slate-300">
            <li>• HTTP 400 / 401 / 403 / 404 and invalid requests</li>
            <li>• Provider configuration or authentication/authorization errors</li>
            <li>• Any failure occurring after content has started streaming</li>
            <li>• Unclassified failures (default to non-recoverable until reviewed)</li>
          </ul>
        </div>
      </section>

      <section className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 space-y-3">
        <h2 className="text-sm font-semibold text-slate-100">
          Rolling-Window Provider Health ({summary.window})
        </h2>
        <div className="space-y-2.5">
          {summary.providers.map((p) => (
            <div
              key={p.id}
              className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-100">{p.name}</span>
                  <HealthBadge status={p.health} />
                </div>
                <p className="mt-1 text-xs text-slate-400">{p.unhealthyThresholdNote}</p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-300">
                <span>Success {formatPercent(p.rollingSuccessRate)}</span>
                <span>Error {formatPercent(p.rollingErrorRate)}</span>
                <span>Timeout {formatPercent(p.rollingTimeoutRate)}</span>
                <span>Avg {formatLatencyMs(p.avgLatencyMs)}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
