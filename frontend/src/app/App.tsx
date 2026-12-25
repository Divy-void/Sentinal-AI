import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import { AuthProvider } from './AuthContext';
import { QueryProvider } from './QueryProvider';
import { WindowProvider } from './WindowContext';
import { CostIntelligencePage } from '../features/cost-intelligence/CostIntelligencePage';
import { GatewayPage } from '../features/gateway/GatewayPage';
import { ModelIntelligencePage } from '../features/model-intelligence/ModelIntelligencePage';
import { OverviewPage } from '../features/overview/OverviewPage';
import { PerformanceIntelligencePage } from '../features/performance-intelligence/PerformanceIntelligencePage';
import { PlaygroundPage } from '../features/playground/PlaygroundPage';
import { PoliciesPage } from '../features/policies/PoliciesPage';
import { ProvidersPage } from '../features/providers/ProvidersPage';
import { ReliabilityPage } from '../features/reliability/ReliabilityPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { TelemetryPage } from '../features/telemetry/TelemetryPage';
import { TokenIntelligencePage } from '../features/token-intelligence/TokenIntelligencePage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<OverviewPage />} />
      <Route path="/gateway" element={<GatewayPage />} />
      <Route path="/providers" element={<ProvidersPage />} />
      <Route path="/policies" element={<PoliciesPage />} />
      <Route path="/reliability" element={<ReliabilityPage />} />
      <Route path="/intelligence/tokens" element={<TokenIntelligencePage />} />
      <Route path="/intelligence/performance" element={<PerformanceIntelligencePage />} />
      <Route path="/intelligence/models" element={<ModelIntelligencePage />} />
      <Route path="/intelligence/costs" element={<CostIntelligencePage />} />
      <Route path="/telemetry" element={<TelemetryPage />} />
      <Route path="/playground" element={<PlaygroundPage />} />
      <Route path="/settings" element={<SettingsPage />} />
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
