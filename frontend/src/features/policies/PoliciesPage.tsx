import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Route, ShieldCheck } from 'lucide-react';
import { useApiClient } from '../../shared/api/useApiClient';
import { ErrorState, LoadingState } from '../../shared/ui/StateViews';
import type { RoutingPolicy } from '../../shared/api/provisional-types';

export function PoliciesPage() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [api.mode, 'policies'],
    queryFn: () => api.getPolicies(),
  });

  const setDefaultMutation = useMutation({
    mutationFn: (policy: RoutingPolicy) =>
      api.updatePolicy(policy.id, {
        weights: policy.weights,
        eligibleProviderIds: policy.eligibleProviderIds,
        isDefault: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.mode, 'policies'] });
    },
  });

  if (query.isLoading) return <LoadingState label="Loading routing policies..." />;
  if (query.isError) {
    return <ErrorState message={(query.error as Error).message} onRetry={() => query.refetch()} />;
  }

  const policies = query.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">
          Routing Policies
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Deterministic policy weights across provider health, latency, estimated cost, and capability match.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs text-emerald-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <div>
          <strong>Enforced MVP Invariants:</strong> Maximum <strong>2 total provider attempts</strong> per request. Fallback is permitted only for classified recoverable failures before any content is delivered. Intelligence recommendations never override configured policy.
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {policies.map((policy) => (
          <div
            key={policy.id}
            className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Route className="h-4 w-4 text-cyan-400" />
                  <h2 className="text-sm font-semibold text-slate-100">{policy.name}</h2>
                </div>
                <div className="mt-0.5 font-mono text-xs text-slate-500">{policy.id}</div>
              </div>
              {policy.isDefault ? (
                <span className="rounded-full border border-cyan-500/30 bg-cyan-500/15 px-2.5 py-0.5 text-xs font-medium text-cyan-200">
                  Active Default
                </span>
              ) : (
                <button
                  type="button"
                  disabled={setDefaultMutation.isPending}
                  onClick={() => setDefaultMutation.mutate(policy)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  Set Active
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(policy.weights).map(([key, val]) => (
                <div key={key} className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">{key}</div>
                  <div className="mt-1 font-mono text-base font-semibold text-slate-100">{val}%</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
              <span>Eligible: {policy.eligibleProviderIds.join(', ')}</span>
              <span className="font-mono text-slate-300">
                max_attempts={policy.maxAttempts} · pre_content_only=true
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
