import { Lock, Settings } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';

export function SettingsPage() {
  const { settings, updateSettings, hasToken, setToken } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">Settings</h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Local workspace preferences (provisional UI state until admin settings contracts are finalized).
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Settings className="h-4 w-4 text-cyan-400" />
            Data Source &amp; Retention
          </div>

          <div>
            <label htmlFor="endpoint-mode" className="block text-xs font-medium text-slate-300">
              API Adapter Mode
            </label>
            <select
              id="endpoint-mode"
              value={settings.activeEndpointMode}
              onChange={(e) =>
                updateSettings({
                  activeEndpointMode: e.target.value as 'mock' | 'local_backend',
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            >
              <option value="mock">Deterministic Mock Adapter (Recommended for standalone UI)</option>
              <option value="local_backend">Local Go Backend (127.0.0.1:8080)</option>
            </select>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs">
            <div>
              <div className="font-medium text-slate-200">Telemetry Retention</div>
              <div className="text-slate-400">Configurable default in PostgreSQL</div>
            </div>
            <span className="font-mono text-sm font-semibold text-cyan-300">
              {settings.retentionDays} days
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs">
            <div>
              <div className="font-medium text-slate-200">Raw Prompt / Response Persistence</div>
              <div className="text-slate-400">Disabled by default per privacy policy</div>
            </div>
            <span className="rounded bg-emerald-500/10 px-2 py-0.5 font-mono text-emerald-300">
              OFF
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Lock className="h-4 w-4 text-emerald-400" />
            Local Security &amp; Optimization Defaults
          </div>

          <label className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs">
            <div>
              <div className="font-medium text-slate-200">Opt-In Safe Optimization</div>
              <div className="text-slate-400">Explicit local demo preference; does not transform requests</div>
            </div>
            <input
              type="checkbox"
              checked={settings.optInSafeOptimization}
              onChange={(e) => updateSettings({ optInSafeOptimization: e.target.checked })}
              className="h-4 w-4 accent-cyan-400"
            />
          </label>

          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-200">In-Memory Bearer Token</span>
              <span className="font-mono text-slate-300">
                {hasToken ? 'Loaded in memory' : 'Not set'}
              </span>
            </div>
            <p className="text-slate-400">
              Tokens are never written to localStorage, sessionStorage, or logs.
            </p>
            {hasToken && (
              <button
                type="button"
                onClick={() => setToken(null)}
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-200 hover:bg-rose-500/20"
              >
                Clear Session Token
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
