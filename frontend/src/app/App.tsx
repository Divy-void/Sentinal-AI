import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import { AuthProvider } from './AuthContext';
import { QueryProvider } from './QueryProvider';
import { WindowProvider } from './WindowContext';
import { OverviewPage } from '../features/overview/OverviewPage';

function ModulePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h1 className="text-xl font-semibold text-slate-100">{title}</h1>
      <p className="mt-1 text-sm text-slate-400">{description}</p>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<OverviewPage />} />
      <Route
        path="/gateway"
        element={<ModulePlaceholder title="AI Gateway" description="Local OpenAI-compatible ingress and SSE invariants." />}
      />
      <Route
        path="/providers"
        element={<ModulePlaceholder title="Providers & Model Registry" description="Deterministic mock providers and model capability registry." />}
      />
      <Route
        path="/policies"
        element={<ModulePlaceholder title="Routing Policies" description="Workspace routing weights and 2-attempt invariants." />}
      />
      <Route
        path="/reliability"
        element={<ModulePlaceholder title="Reliability" description="Rolling-window health and error recoverability breakdown." />}
      />
      <Route
        path="/intelligence/tokens"
        element={<ModulePlaceholder title="Token Intelligence" description="Transient token and repeated-context analytics." />}
      />
      <Route
        path="/intelligence/performance"
        element={<ModulePlaceholder title="Performance Intelligence" description="Latency breakdown, baselines, and spike evidence." />}
      />
      <Route
        path="/intelligence/models"
        element={<ModulePlaceholder title="Model Intelligence" description="Capability comparisons and policy-constrained recommendations." />}
      />
      <Route
        path="/intelligence/costs"
        element={<ModulePlaceholder title="Cost Intelligence" description="Model and workload estimated cost analytics." />}
      />
      <Route
        path="/telemetry"
        element={<ModulePlaceholder title="Telemetry" description="Sanitized request and provider attempt records." />}
      />
      <Route
        path="/playground"
        element={<ModulePlaceholder title="Playground" description="Local SSE stream test bench." />}
      />
      <Route
        path="/settings"
        element={<ModulePlaceholder title="Settings" description="Local workspace preferences and retention settings." />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <QueryProvider>
      <AuthProvider>
        <WindowProvider>
          <BrowserRouter>
            <AppShell>
              <AppRoutes />
            </AppShell>
          </BrowserRouter>
        </WindowProvider>
      </AuthProvider>
    </QueryProvider>
  );
}

export default App;
