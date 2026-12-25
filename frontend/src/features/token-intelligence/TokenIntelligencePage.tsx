import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, CheckCircle2, Info, Sparkles } from 'lucide-react';
import { useTimeWindow } from '../../app/WindowContext';
import { useApiClient } from '../../shared/api/useApiClient';
import { formatTokens } from '../../shared/lib/formatters';
import { DataBadge } from '../../shared/ui/DataBadge';
import { MetricCard } from '../../shared/ui/MetricCard';
import { ErrorState, LoadingState } from '../../shared/ui/StateViews';

export function TokenIntelligencePage() {
  const { window: timeWindow } = useTimeWindow();
  const api = useApiClient();
  const [optInPreview, setOptInPreview] = useState<Record<string, boolean>>({});

  const query = useQuery({
    queryKey: [api.mode, 'token-intelligence', timeWindow],
    queryFn: () => api.getTokenIntelligence(timeWindow),
  });

  if (query.isLoading) return <LoadingState label="Loading Token Intelligence..." />;
  if (query.isError) {
    return <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />;
  }

  const data = query.data!;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-50">
            Token Intelligence
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Transient in-memory prompt analysis, repeated-context detection, and opt-in safe optimizations.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300">
          <Info className="h-3.5 w-3.5 text-cyan-400" />
            Raw prompts &amp; responses are not persisted by default
        </span>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title={api.mode === 'mock' ? 'Simulated Input Tokens' : 'Measured Input Tokens'}
          value={formatTokens(data.measuredInputTokens)}
          epistemic={api.mode === 'mock' ? 'simulated' : 'measured'}
          icon={<BarChart3 className="h-4 w-4" />}
          subtitle={`Output: ${formatTokens(data.measuredOutputTokens)} tokens`}
        />
        <MetricCard
          title={api.mode === 'mock' ? 'Simulated Repeated-Context Hits' : 'Repeated-Context Hits'}
          value={formatTokens(data.repeatedContextDetections)}
          epistemic={api.mode === 'mock' ? 'simulated' : 'measured'}
          subtitle={`${formatTokens(data.estimatedRedundantTokens)} redundant tokens detected`}
        />
        <MetricCard
          title={api.mode === 'mock' ? 'Simulated Savings Example' : 'Measured Saved Tokens'}
          value={formatTokens(data.measuredSavedTokens)}
          epistemic={api.mode === 'mock' ? 'simulated' : 'measured'}
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />}
          subtitle={api.mode === 'mock' ? 'Illustrative fixture; not provider-confirmed' : 'Confirmed by provider usage'}
        />
        <MetricCard
          title="Potential Savings"
          value={formatTokens(data.estimatedPotentialSavingsTokens)}
          epistemic="estimated"
          icon={<Sparkles className="h-4 w-4 text-amber-400" />}
          subtitle="Estimated until confirmed by provider usage"
        />
      </section>

      {/* Before/After Optimization Recommendations */}
      <section className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Optimization Preview Examples (Before / After Comparison)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Demonstration controls only. They do not transform prompts or affect gateway requests. Explicit opt-in is required for any future transformation.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {data.optimizations.map((opt) => {
            const enabled = optInPreview[opt.id] ?? opt.enabled;
            const delta = opt.beforeTokens - opt.afterTokens;
            const pct = Math.round((delta / Math.max(1, opt.beforeTokens)) * 100);
            const afterWidthPct = Math.round((opt.afterTokens / Math.max(1, opt.beforeTokens)) * 100);

            return (
              <div
                key={opt.id}
                className="rounded-lg border border-slate-800 bg-slate-950/60 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-100">{opt.name}</span>
                      <DataBadge label={api.mode === 'mock' ? 'simulated' : opt.savingsLabel} />
                      <span className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-300">
                        Opt-in required
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{opt.description}</p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() =>
                      setOptInPreview((prev) => ({ ...prev, [opt.id]: !enabled }))
                    }
                    className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      enabled
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {enabled ? 'Opted In (Preview)' : 'Enable Opt-In'}
                  </button>
                </div>

                {/* Before / After token bar */}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Before</span>
                      <span className="font-mono text-slate-200">{formatTokens(opt.beforeTokens)} tok</span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-slate-800">
                      <div className="h-2 w-full rounded-full bg-slate-500" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>After ({pct}% reduction)</span>
                      <span className="font-mono text-emerald-300">
                        {formatTokens(opt.afterTokens)} tok (−{formatTokens(Math.max(0, delta))})
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-slate-800">
                      <div
                        className="h-2 rounded-full bg-cyan-400 transition-all"
                        style={{ width: `${afterWidthPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Transient Prompt Analysis Findings */}
      <section className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            Transient Prompt Analysis Findings
          </h2>
          <DataBadge label="estimated" />
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {data.promptAnalysisFindings.map((f) => (
            <div key={f.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-cyan-300">{f.category}</span>
                <span className="font-mono text-xs text-slate-300">{formatTokens(f.occurrences)} hits</span>
              </div>
              <div className="mt-2 text-lg font-semibold font-mono text-slate-100">
                {formatTokens(f.estimatedTokensAffected)} tok
              </div>
              <p className="mt-1 text-xs text-slate-400">{f.disclosure}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
