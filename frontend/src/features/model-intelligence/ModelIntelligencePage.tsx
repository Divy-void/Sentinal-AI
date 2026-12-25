import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, Cpu, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useApiClient } from '../../shared/api/useApiClient';
import {
  formatLatencyMs,
  formatPercent,
  formatThroughput,
  formatTokens,
} from '../../shared/lib/formatters';
import { DataBadge } from '../../shared/ui/DataBadge';
import { DataTable, type Column } from '../../shared/ui/DataTable';
import { ErrorState, LoadingState } from '../../shared/ui/StateViews';
import type { ModelCapabilityRecord } from '../../shared/api/provisional-types';

export function ModelIntelligencePage() {
  const api = useApiClient();

  const query = useQuery({
    queryKey: [api.mode, 'model-intelligence'],
    queryFn: () => api.getModelIntelligence(),
  });

  if (query.isLoading) return <LoadingState label="Loading Model Intelligence..." />;
  if (query.isError) {
    return <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />;
  }

  const { models, recommendations } = query.data!;
  const eligibleRecommendations = recommendations.filter((recommendation) => recommendation.policyCompliant);
  const excludedRecommendations = recommendations.filter((recommendation) => !recommendation.policyCompliant);

  const columns: Column<ModelCapabilityRecord>[] = [
    {
      key: 'model',
      header: 'Model',
      render: (m) => (
        <div>
          <div className="font-medium text-slate-100">{m.modelId}</div>
          <div className="text-xs font-mono text-slate-400">{m.providerId}</div>
        </div>
      ),
    },
    {
      key: 'context',
      header: 'Context Window',
      align: 'right',
      render: (m) => <span className="font-mono text-xs">{formatTokens(m.contextWindow)}</span>,
    },
    {
      key: 'caps',
      header: 'Capabilities',
      render: (m) => (
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 text-slate-300">
            {m.supportsJsonMode ? <Check className="h-3 w-3 text-emerald-400" /> : <X className="h-3 w-3 text-slate-600" />}
            JSON
          </span>
          <span className="inline-flex items-center gap-1 text-slate-300">
            {m.supportsToolCalling ? <Check className="h-3 w-3 text-emerald-400" /> : <X className="h-3 w-3 text-slate-600" />}
            Tools
          </span>
        </div>
      ),
    },
    {
      key: 'latency',
      header: 'Observed P50 / TTFT',
      align: 'right',
      render: (m) => (
        <span className="font-mono text-xs">
          {formatLatencyMs(m.observedP50LatencyMs)} / {formatLatencyMs(m.observedTtftMs)}
        </span>
      ),
    },
    {
      key: 'throughput',
      header: 'Throughput',
      align: 'right',
      render: (m) => <span className="font-mono text-xs">{formatThroughput(m.observedThroughput)}</span>,
    },
    {
      key: 'availability',
      header: 'Availability',
      align: 'right',
      render: (m) => <span className="font-mono text-xs">{formatPercent(m.availabilityRate)}</span>,
    },
    {
      key: 'rate',
      header: 'Est. Input / Output (1k)',
      align: 'right',
      render: (m) => (
        <span className="font-mono text-xs text-amber-200">
          ${m.estimatedInputCostPer1kUsd.toFixed(4)} / ${m.estimatedOutputCostPer1kUsd.toFixed(4)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-50">
            Model Intelligence
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Registered model capability comparison and policy-constrained alternative recommendations.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          Advisory only — never overrides routing policy
        </span>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-slate-100">Model Capability &amp; Performance Matrix</h2>
          </div>
          <div className="flex items-center gap-2">
            <DataBadge label={api.mode === 'mock' ? 'simulated' : 'measured'} />
            <DataBadge label="estimated" />
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={models}
          rowKey={(m) => `${m.providerId}:${m.modelId}`}
          caption="Model capability and observed performance comparison"
        />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            Alternative Model Recommendations
          </h2>
          <DataBadge label="predicted" />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {eligibleRecommendations.map((rec) => (
            <div
              key={rec.id}
              className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-xs text-slate-100">
                  <span className="rounded bg-slate-800 px-2 py-1">{rec.currentModelId}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
                  <span className="rounded bg-cyan-500/15 px-2 py-1 text-cyan-200 border border-cyan-500/30">
                    {rec.recommendedModelId}
                  </span>
                </div>
                <DataBadge label="predicted" />
              </div>

              <p className="text-xs text-slate-300">{rec.rationale}</p>

              <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs">
                <div>
                  <span className="text-slate-400">Predicted Latency Delta</span>
                  <div className="mt-0.5 font-mono font-semibold text-emerald-300">
                    {rec.predictedLatencyDeltaMs} ms
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">Predicted Cost Delta</span>
                  <div className="mt-0.5 font-mono font-semibold text-emerald-300">
                    {rec.predictedCostDeltaPercent}% (est.)
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Criteria &amp; Policy Fit ({rec.contextFit})
                </div>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-400">
                  {rec.criteriaBreakdown.map((item) => (
                    <li key={item} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1 w-1 rounded-full bg-cyan-400 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
          {eligibleRecommendations.length === 0 && (
            <p className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-400">
              No policy-compliant alternatives are available for this window.
            </p>
          )}
        </div>
      </section>

      {excludedRecommendations.length > 0 && (
        <section aria-labelledby="excluded-recommendations-heading" className="space-y-3">
          <h2 id="excluded-recommendations-heading" className="flex items-center gap-2 text-sm font-semibold text-amber-200">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Excluded by Routing Policy
          </h2>
          <ul className="space-y-2">
            {excludedRecommendations.map((recommendation) => (
              <li key={recommendation.id} className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3">
                <div className="text-sm font-medium text-slate-100">
                  {recommendation.recommendedModelId} ({recommendation.recommendedProviderId})
                </div>
                <p className="mt-1 text-xs text-amber-100/80">
                  Excluded because it is not policy compliant. It is not an eligible routing recommendation.
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
