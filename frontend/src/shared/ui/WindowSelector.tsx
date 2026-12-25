import type { TimeWindow } from '../api/provisional-types';

const WINDOWS: TimeWindow[] = ['15m', '1h', '24h', '7d'];

interface WindowSelectorProps {
  value: TimeWindow;
  onChange: (w: TimeWindow) => void;
}

export function WindowSelector({ value, onChange }: WindowSelectorProps) {
  return (
    <div
      role="group"
      aria-label="Telemetry time window"
      className="inline-flex rounded-lg border border-slate-800 bg-slate-900/80 p-0.5"
    >
      {WINDOWS.map((w) => {
        const active = w === value;
        return (
          <button
            key={w}
            type="button"
            onClick={() => onChange(w)}
            aria-pressed={active}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              active
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            {w}
          </button>
        );
      })}
    </div>
  );
}
