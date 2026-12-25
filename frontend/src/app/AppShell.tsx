import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  KeyRound,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useTimeWindow } from './WindowContext';
import { NAV_ITEMS, NAV_SECTIONS } from './navigation';
import { useApiClient } from '../shared/api/useApiClient';
import { WindowSelector } from '../shared/ui/WindowSelector';
import { useModalAccessibility } from '../shared/ui/useModalAccessibility';

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tokenModalOpen, setTokenModalOpen] = useState(false);
  const [tokenDraft, setTokenDraft] = useState('');
  const mobileDialogRef = useModalAccessibility<HTMLDivElement>(mobileOpen, () => setMobileOpen(false));
  const closeTokenDialog = () => {
    setTokenDraft('');
    setTokenModalOpen(false);
  };
  const tokenDialogRef = useModalAccessibility<HTMLDivElement>(tokenModalOpen, closeTokenDialog);

  const { hasToken, setToken, settings } = useAuth();
  const { window: timeWindow, setWindow } = useTimeWindow();
  const api = useApiClient();

  const healthQuery = useQuery({
    queryKey: ['healthz', settings.activeEndpointMode],
    queryFn: () => api.getHealthz(),
    refetchInterval: 30_000,
  });

  const handleSaveToken = (e: React.FormEvent) => {
    e.preventDefault();
    setToken(tokenDraft);
    closeTokenDialog();
  };

  const renderNavLinks = (isCollapsed: boolean, onNavigate?: () => void) => (
    <nav aria-label="Primary navigation" className="flex-1 space-y-5 overflow-y-auto px-2 py-4">
      {NAV_SECTIONS.map((section) => {
        const items = NAV_ITEMS.filter((i) => i.section === section);
        return (
          <div key={section}>
            {!isCollapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {section}
              </p>
            )}
            <ul className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <NavLink
                      to={item.path}
                      end={item.path === '/'}
                      onClick={onNavigate}
                      title={isCollapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/30'
                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
                        } ${isCollapsed ? 'justify-center' : ''}`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div data-modal-background className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* Desktop sidebar */}
      <aside
        className={`hidden border-r border-slate-800/80 bg-slate-950 md:flex md:flex-col transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-800/80 px-3">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-mono text-xs font-bold">
                S
              </div>
              <div>
                <span className="text-sm font-semibold tracking-tight text-slate-100">
                  Sentinel AI
                </span>
                <span className="block text-[10px] text-slate-500">Local Gateway MVP</span>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>
        {renderNavLinks(collapsed)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        createPortal(<div ref={mobileDialogRef} className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu" tabIndex={-1}>
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-68 max-w-[80vw] flex-col border-r border-slate-800 bg-slate-950">
            <div className="flex h-14 items-center justify-between border-b border-slate-800 px-4">
              <span className="text-sm font-semibold text-slate-100">Sentinel AI</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavLinks(false, () => setMobileOpen(false))}
          </aside>
        </div>, document.body)
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-950/90 px-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/70 px-2.5 py-1 text-xs">
              <span
                className={`h-2 w-2 rounded-full ${
                  healthQuery.data?.status === 'ok'
                    ? 'bg-emerald-400'
                    : healthQuery.isError
                      ? 'bg-rose-400'
                      : 'bg-amber-400'
                }`}
              />
              <span className="text-slate-300">
                Gateway:{' '}
                <strong className="font-medium text-slate-100">
                  {healthQuery.data?.status === 'ok'
                    ? 'Local OK'
                    : healthQuery.isLoading
                      ? 'Checking...'
                      : 'Unavailable'}
                </strong>
              </span>
            </div>

            <span className="hidden sm:inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
              {settings.activeEndpointMode === 'mock' ? 'Mock Adapter Active' : 'Local Backend (127.0.0.1)'}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <WindowSelector value={timeWindow} onChange={setWindow} />

            <button
              type="button"
              onClick={() => {
                setTokenDraft('');
                setTokenModalOpen(true);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                hasToken
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {hasToken ? 'Token in Memory' : 'Session Token'}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      {/* In-memory bearer token modal */}
      {tokenModalOpen && (
        createPortal(<div
          ref={tokenDialogRef}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Local bearer token session"
          tabIndex={-1}
        >
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-100">Local Bearer Token</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Held strictly in React memory for this tab session. Never persisted to browser storage.
                </p>
              </div>
              <button
                type="button"
                onClick={closeTokenDialog}
                aria-label="Close token modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                No provider credentials are ever sent to or stored in the frontend.
              </span>
            </div>

            <form onSubmit={handleSaveToken} className="mt-4 space-y-3">
              <div>
                <label htmlFor="bearer-token-input" className="block text-xs font-medium text-slate-300">
                  Local Admin/Gateway Token
                </label>
                <input
                  id="bearer-token-input"
                  type="password"
                  value={tokenDraft}
                  onChange={(e) => setTokenDraft(e.target.value)}
                  placeholder="Enter local bearer token..."
                  autoComplete="off"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                {hasToken ? (
                  <button
                    type="button"
                    onClick={() => {
                      setToken(null);
                      closeTokenDialog();
                    }}
                    className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                  >
                    Clear Token
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={closeTokenDialog}
                    className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                  >
                    Use in Memory
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>, document.body)
      )}
    </div>
  );
}
