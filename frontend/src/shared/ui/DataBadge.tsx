import type { EpistemicLabel, HealthStatus } from '../api/provisional-types';

const EPISTEMIC_STYLES: Record<EpistemicLabel, string> = {
  measured: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  estimated: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  predicted: 'bg-violet-500/10 text-violet-300 border-violet-500/30',
  inferred: 'bg-sky-500/10 text-sky-300 border-sky-500/30',
  simulated: 'bg-orange-500/10 text-orange-300 border-orange-500/30',
};

const EPISTEMIC_TEXT: Record<EpistemicLabel, string> = {
  measured: 'Measured',
  estimated: 'Estimated',
  predicted: 'Predicted',
  inferred: 'Inferred',
  simulated: 'Simulated',
};

export function DataBadge({ label }: { label: EpistemicLabel }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-wide ${EPISTEMIC_STYLES[label]}`}
    >
      {EPISTEMIC_TEXT[label]}
    </span>
  );
}

const HEALTH_STYLES: Record<HealthStatus, string> = {
  healthy: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  degraded: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  unhealthy: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
};

export function HealthBadge({ status }: { status: HealthStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${HEALTH_STYLES[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'healthy'
            ? 'bg-emerald-400'
            : status === 'degraded'
              ? 'bg-amber-400'
              : 'bg-rose-400'
        }`}
      />
      {status}
    </span>
  );
}
