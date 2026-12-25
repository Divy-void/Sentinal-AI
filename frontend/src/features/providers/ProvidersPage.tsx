import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Server, Sliders } from 'lucide-react';
import { useApiClient } from '../../shared/api/useApiClient';
import { formatLatencyMs, formatPercent } from '../../shared/lib/formatters';
import { HealthBadge } from '../../shared/ui/DataBadge';
import { DataTable, type Column } from '../../shared/ui/DataTable';
import { Drawer } from '../../shared/ui/Drawer';
import { ErrorState, LoadingState } from '../../shared/ui/StateViews';
import type {
  ModelCapabilityRecord,
  MockScenarioMode,
  ProviderSummary,
} from '../../shared/api/provisional-types';

const SCENARIOS: MockScenarioMode[] = [
  'success',
  'latency',
  'timeout',
  'rate_limit_429',
  'server_error_503',
  'stream_failure',
];

export function ProvidersPage() {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const [editingProvider, setEditingProvider] = useState<ProviderSummary | null>(null);

  const providersQuery = useQuery({
    queryKey: [api.mode, 'providers'],
    queryFn: () => api.getProviders(),
  });

  const modelsQuery = useQuery({
    queryKey: [api.mode, 'models'],
    queryFn: () => api.getModels(),
  });

  const updateMutation = useMutation({
    mutationFn: (args: { id: string; enabled: boolean; simulationMode: MockScenarioMode }) =>
      api.updateProvider(args.id, {
        enabled: args.enabled,
        simulationMode: args.simulationMode,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.mode, 'providers'] });
      queryClient.invalidateQueries({ queryKey: [api.mode, 'telemetry-summary'] });
      setEditingProvider(null);
    },
  });

  if (providersQuery.isLoading || modelsQuery.isLoading) {
    return <LoadingState label="Loading providers and model registry..." />;
  }
  if (providersQuery.isError) {
    return (
      <ErrorState
        message={(providersQuery.error as Error).message}
        onRetry={() => providersQuery.refetch()}
      />
    );
  }

  const providers = providersQuery.data ?? [];
  const models = modelsQuery.data ?? [];

  const modelColumns: Column<ModelCapabilityRecord>[] = [
    {
      key: 'modelId',
      header: 'Model ID',
      render: (m) => <span className="font-mono text-xs text-slate-100">{m.modelId}</span>,
    },
    {
      key: 'providerId',
      header: 'Provider',
      render: (m) => <span className="font-mono text-xs text-slate-400">{m.providerId}</span>,
    },
    {
      key: 'context',
      header: 'Context Window',
      align: 'right',
      render: (m) => <span className="font-mono text-xs">{m.contextWindow.toLocaleString()}</span>,
    },
    {
      key: 'latency',
      header: 'Observed P50',
      align: 'right',
      render: (m) => <span className="font-mono text-xs">{formatLatencyMs(m.observedP50LatencyMs)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">
          Providers &amp; Model Registry
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Deterministic mock providers and local model capability metadata. Provider credentials are never exposed to the frontend.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        {providers.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-slate-900/60 p-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Server className="h-4 w-4 text-cyan-400" />
                    <h2 className="text-sm font-semibold text-slate-100">{p.name}</h2>
                  </div>
                  <span className="font-mono text-xs text-slate-500">{p.id}</span>
                </div>
                <HealthBadge status={p.health} />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {p.capabilities.map((c) => (
                  <span
                    key={c}
                    className="rounded border border-slate-800 bg-slate-950 px-2 py-0.5 text-[11px] font-mono text-slate-300"
                  >
                    {c}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-xs">
                <div>
                  <span className="text-slate-400">Simulation</span>
                  <div className="font-mono text-cyan-300">{p.simulationMode}</div>
                </div>
                <div>
                  <span className="text-slate-400">Success / Latency</span>
                  <div className="font-mono text-slate-200">
                    {formatPercent(p.rollingSuccessRate)} · {formatLatencyMs(p.avgLatencyMs)}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3">
              <span className={`text-xs ${p.enabled ? 'text-emerald-300' : 'text-slate-500'}`}>
                {p.enabled ? 'Enabled' : 'Disabled'}
              </span>
              <button
                type="button"
                onClick={() => setEditingProvider(p)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                <Sliders className="h-3.5 w-3.5" />
                Configure Mock
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-100">Local Model Capability Registry</h2>
        <DataTable
          columns={modelColumns}
          rows={models}
          rowKey={(m) => `${m.providerId}:${m.modelId}`}
          caption="Local model capability registry"
        />
      </section>

      <Drawer
        open={editingProvider !== null}
        onClose={() => setEditingProvider(null)}
        title={editingProvider ? `Configure ${editingProvider.name}` : 'Configure Provider'}
        subtitle="Deterministic mock metadata only — no provider credentials"
      >
        {editingProvider && (
          <div className="space-y-4">
            <label className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <span className="text-sm text-slate-200">Provider Enabled</span>
              <input
                type="checkbox"
                checked={editingProvider.enabled}
                onChange={(e) =>
                  setEditingProvider({ ...editingProvider, enabled: e.target.checked })
                }
                className="h-4 w-4 accent-cyan-400"
              />
            </label>

            <div>
              <label
                htmlFor="mock-scenario-select"
                className="block text-xs font-medium text-slate-300"
              >
                Deterministic Simulation Mode
              </label>
              <select
                id="mock-scenario-select"
                value={editingProvider.simulationMode}
                onChange={(e) =>
                  setEditingProvider({
                    ...editingProvider,
                    simulationMode: e.target.value as MockScenarioMode,
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-slate-100"
              >
                {SCENARIOS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProvider(null)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() =>
                  updateMutation.mutate({
                    id: editingProvider.id,
                    enabled: editingProvider.enabled,
                    simulationMode: editingProvider.simulationMode,
                  })
                }
                className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                {updateMutation.isPending ? 'Saving...' : 'Save Configuration'}
              </button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
