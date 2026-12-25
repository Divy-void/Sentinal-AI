import { useQuery } from '@tanstack/react-query';
import { Lock, Network, Radio, ShieldCheck } from 'lucide-react';
import { useApiClient } from '../../shared/api/useApiClient';
import { ErrorState, LoadingState } from '../../shared/ui/StateViews';

export function GatewayPage() {
  const api = useApiClient();
  const healthQuery = useQuery({
    queryKey: [api.mode, 'healthz'],
    queryFn: () => api.getHealthz(),
  });

  if (healthQuery.isLoading) return <LoadingState label="Checking local gateway..." />;
  if (healthQuery.isError) {
    return <ErrorState message={(healthQuery.error as Error).message} onRetry={() => healthQuery.refetch()} />;
  }

  const h = healthQuery.data!;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">AI Gateway</h1>
        <p className="mt-0.5 text-sm text-slate-400">
          OpenAI-compatible local Chat Completions ingress (<code className="font-mono text-cyan-300">POST /v1/chat/completions</code>) and SSE streaming boundary.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400">
            <Network className="h-4 w-4 text-cyan-400" />
            Runtime Mode
          </div>
          <div className="mt-2 text-lg font-semibold font-mono text-slate-100">{h.mode}</div>
          <p className="mt-1 text-xs text-slate-400">
            Version {h.version} · Uptime {Math.floor(h.uptimeSeconds / 60)}m
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400">
            <Lock className="h-4 w-4 text-emerald-400" />
            Local Security Boundary
          </div>
          <div className="mt-2 text-lg font-semibold font-mono text-slate-100">{h.bindAddress}</div>
          <p className="mt-1 text-xs text-slate-400">
            Admin binds to 127.0.0.1 · Explicit CORS allowlist · Local bearer token
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400">
            <Radio className="h-4 w-4 text-violet-400" />
            Instrumentation
          </div>
          <div className="mt-2 text-lg font-semibold text-slate-100">
            OpenTelemetry {h.otelEnabled ? 'Active' : 'Disabled'}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            PostgreSQL sole persistent store · 7-day default retention
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-slate-100">Approved Gateway Invariants</h2>
        </div>
        <ul className="grid gap-2 text-xs text-slate-300 md:grid-cols-2">
          <li className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <strong className="text-slate-100">Provider-Neutral Core:</strong> Ingress translates OpenAI-compatible requests into provider-neutral internal types.
          </li>
          <li className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <strong className="text-slate-100">Structured SSE Events:</strong> Emits <code className="font-mono text-cyan-300">chunk</code>, <code className="font-mono text-cyan-300">completion</code>, <code className="font-mono text-cyan-300">usage</code>, and <code className="font-mono text-cyan-300">error</code> with correlation IDs.
          </li>
          <li className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <strong className="text-slate-100">Disconnect Cancellation:</strong> Client disconnect immediately cancels upstream provider context.
          </li>
          <li className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <strong className="text-slate-100">No Post-Content Fallback:</strong> Maximum 2 total attempts; fallback is strictly prohibited once any content chunk is delivered.
          </li>
        </ul>
      </section>
    </div>
  );
}
