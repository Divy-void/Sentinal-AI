import type { ReactNode } from 'react';
import type { EpistemicLabel } from '../api/provisional-types';
import { DataBadge } from './DataBadge';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  epistemic?: EpistemicLabel;
  icon?: ReactNode;
  trend?: string;
}

export function MetricCard({
  title,
  value,
  subtitle,
  epistemic,
  icon,
  trend,
}: MetricCardProps) {
  return (
    <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 transition-colors hover:border-slate-700/80">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
          {title}
        </span>
        <div className="flex items-center gap-2">
          {epistemic && <DataBadge label={epistemic} />}
          {icon && <span className="text-slate-400">{icon}</span>}
        </div>
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight text-slate-50 font-mono">
          {value}
        </span>
        {trend && <span className="text-xs text-slate-400">{trend}</span>}
      </div>
      {subtitle && <p className="mt-1.5 text-xs text-slate-400">{subtitle}</p>}
    </div>
  );
}
