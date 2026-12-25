import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function LoadingState({ label = 'Loading telemetry...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-xl border border-slate-800/80 bg-slate-900/40 p-10 text-center"
    >
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
      <p className="mt-3 text-sm text-slate-400">{label}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-rose-500/30 bg-rose-950/20 p-8 text-center"
    >
      <AlertTriangle className="h-6 w-6 text-rose-400" />
      <h3 className="mt-3 text-sm font-semibold text-rose-200">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-rose-300/80">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/20 p-8 text-center">
      <Inbox className="h-6 w-6 text-slate-500" />
      <h3 className="mt-3 text-sm font-medium text-slate-200">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-slate-400">{description}</p>
    </div>
  );
}
