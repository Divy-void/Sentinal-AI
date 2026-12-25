import { useQuery } from '@tanstack/react-query';
import { Coins, TrendingDown } from 'lucide-react';
import { useTimeWindow } from '../../app/WindowContext';
import { useApiClient } from '../../shared/api/useApiClient';
import { formatEstimatedCostUsd, formatTokens } from '../../shared/lib/formatters';
import { DataBadge } from '../../shared/ui/DataBadge';
import { DataTable, type Column } from '../../shared/ui/DataTable';
import { MetricCard } from '../../shared/ui/MetricCard';
import { ErrorState, LoadingState } from '../../shared/ui/StateViews';
import type { CostIntelligenceResponse } from '../../shared/api/provisional-types';

type ModelCostRow = CostIntelligenceResponse['byModel'][number];

export function CostIntelligencePage() {
  const { window: timeWindow } = useTimeWindow();
  const api = useApiClient();

  const query = useQuery({
    queryKey: [api.mode, 'cost-intelligence', timeWindow],
    queryFn: () => api.getCostIntelligence(timeWindow),
  });

  if (query.isLoading) return <LoadingState label="Loading Cost Intelligence..." />;
  if (query.isError) {
    return <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />;
  }

  const data = query.data!;
  const windowDeltaPct = Math.round(
    ((data.totalEstimatedCostUsd - data.previousWindowEstimatedCostUsd) /
      Math.max(0.0001, data.previousWindowEstimatedCostUsd)) *
      100,
  );

  const columns: Column<ModelCostRow>[] = [
    {
      key: 'model',
      header: 'Model',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-100">{r.modelId}</div>
          <div className="text-xs font-mono text-slate-400">{r.providerId}</div>
        </div>
      ),
    },
    {
      key: 'requests',
      header: 'Requests',
      align: 'right',
      render: (r) => <span className="font-mono text-xs">{formatTokens(r.requests)}</span>,
    },
    {
      key: 'tokens',
      header: 'Input / Output Tokens',
      align: 'right',
      render: (r) => (
        <span className="font-mono text-xs">
          {formatTokens(r.inputTokens)} / {formatTokens(r.outputTokens)}
        </span>
      ),
    },
    {
      key: 'share',
      header: 'Share',
      align: 'right',
      render: (r) => <span className="font-mono text-xs">{r.sharePercent.toFixed(1)}%</span>,
    },
    {
      key: 'cost',
      header: 'Estimated Cost',
      align: 'right',
      render: (r) => (
        <span className="font-mono text-xs text-amber-200">
          {formatEstimatedCostUsd(r.estimatedCostUsd)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">
          Cost Intelligence
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">{data.rateBasisNote}</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          title="Total Estimated Cost"
          value={formatEstimatedCostUsd(data.totalEstimatedCostUsd)}
          epistemic="estimated"
          icon={<Coins className="h-4 w-4 text-amber-400" />}
          trend={`${windowDeltaPct > 0 ? '+' : ''}${windowDeltaPct}% vs prior ${data.window}`}
          subtitle="All cost figures are estimates"
        />
        <MetricCard
          title="Prior Window Comparison"
          value={formatEstimatedCostUsd(data.previousWindowEstimatedCostUsd)}
          epistemic="estimated"
          subtitle={`Previous ${data.window} window`}
        />
        <MetricCard
          title="Savings Opportunity"
          value={formatEstimatedCostUsd(data.estimatedSavingsOpportunityUsd)}
          epistemic="estimated"
          icon={<TrendingDown className="h-4 w-4 text-emerald-400" />}
          subtitle="Policy-compliant alternative routing + deduplication"
        />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">Model-Wise Estimated Cost</h2>
          <DataBadge label="estimated" />
        </div>
        <DataTable
          columns={columns}
          rows={data.byModel}
          rowKey={(r) => `${r.providerId}:${r.modelId}`}
          caption="Model-wise estimated cost breakdown"
        />
      </section>

      <section className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Application / Workload Cost Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Grouped by validated client workload identifier when supplied; never inferred when absent.
            </p>
          </div>
          <DataBadge label="estimated" />
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {data.byWorkload.map((w) => (
            <div
              key={w.workloadId}
              className="rounded-lg border border-slate-800 bg-slate-950/60 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-slate-200 truncate">{w.workloadId}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                    w.status === 'available'
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {w.status === 'available' ? 'Labeled' : 'Unavailable'}
                </span>
              </div>
              <div className="mt-2 text-base font-semibold font-mono text-amber-200">
                {formatEstimatedCostUsd(w.estimatedCostUsd)}
              </div>
              <div className="mt-1 text-xs text-slate-400">
                {formatTokens(w.requests)} requests
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
