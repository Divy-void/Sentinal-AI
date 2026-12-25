/**
 * PROVISIONAL / PROPOSED FRONTEND API TYPES
 *
 * These types mirror the proposed contracts in docs/API_CONTRACTS.md and
 * docs/DATABASE_DESIGN.md. Exact field names and envelopes remain OPEN until
 * backend contracts are finalized. Keep all backend DTO mapping isolated here.
 */

export type TimeWindow = '15m' | '1h' | '24h' | '7d';

export type EpistemicLabel = 'measured' | 'estimated' | 'predicted' | 'inferred' | 'simulated';

export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy';

export type MockScenarioMode =
  | 'success'
  | 'latency'
  | 'timeout'
  | 'rate_limit_429'
  | 'server_error_503'
  | 'stream_failure';

export type FailureRecoverability = 'recoverable' | 'non_recoverable';

export interface HealthzResponse {
  status: 'ok' | 'degraded';
  version: string;
  mode: 'local_mock';
  uptimeSeconds: number;
  postgresConnected: boolean;
  otelEnabled: boolean;
  bindAddress: string;
}

export interface ProviderSummary {
  id: string;
  name: string;
  enabled: boolean;
  health: HealthStatus;
  simulationMode: MockScenarioMode;
  capabilities: string[];
  rollingSuccessRate: number;
  rollingErrorRate: number;
  rollingTimeoutRate: number;
  avgLatencyMs: number;
  recentFailuresInWindow: number;
  unhealthyThresholdNote: string;
}

export interface FallbackEventSummary {
  requestId: string;
  correlationId: string;
  timestamp: string;
  primaryProviderId: string;
  fallbackProviderId: string | null;
  triggerReason: string;
  classification: FailureRecoverability;
  contentStartedBeforeFailure: boolean;
  outcome: 'recovered' | 'failed';
  totalLatencyMs: number;
}

export interface TelemetrySummaryResponse {
  window: TimeWindow;
  gatewayStatus: 'ok' | 'degraded';
  requestVolume: number;
  successRate: number;
  errorRate: number;
  timeoutRate: number;
  fallbackRate: number;
  latencyMs: {
    p50: number;
    p95: number;
    p99: number;
  };
  avgTtftMs: number;
  avgTokenThroughput: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  costBasisNote: string;
  providers: ProviderSummary[];
  recentFallbacks: FallbackEventSummary[];
}

export interface ProviderAttemptRecord {
  attemptNumber: 1 | 2;
  providerId: string;
  modelId: string;
  ttftMs: number | null;
  latencyMs: number;
  outcome: 'success' | 'timeout' | 'rate_limit_429' | 'server_error_503' | 'stream_failure' | 'invalid_request_400';
  recoverability: FailureRecoverability | null;
  contentStarted: boolean;
}

export interface TelemetryRequestRecord {
  requestId: string;
  correlationId: string;
  timestamp: string;
  workloadId: string | null;
  selectedProviderId: string;
  selectedModelId: string;
  attemptCount: 1 | 2;
  fallbackTriggered: boolean;
  outcome: 'success' | 'error';
  totalLatencyMs: number;
  ttftMs: number | null;
  tokenThroughput: number | null;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  attempts: ProviderAttemptRecord[];
}

export interface RoutingPolicy {
  id: string;
  name: string;
  workspaceId: string;
  isDefault: boolean;
  weights: {
    health: number;
    latency: number;
    cost: number;
    capabilityMatch: number;
  };
  maxAttempts: 2;
  preContentFallbackOnly: true;
  eligibleProviderIds: string[];
}

export interface ModelCapabilityRecord {
  modelId: string;
  providerId: string;
  contextWindow: number;
  supportsStreaming: boolean;
  supportsJsonMode: boolean;
  supportsToolCalling: boolean;
  estimatedInputCostPer1kUsd: number;
  estimatedOutputCostPer1kUsd: number;
  observedP50LatencyMs: number;
  observedTtftMs: number;
  observedThroughput: number;
  availabilityRate: number;
}

export interface TokenIntelligenceResponse {
  window: TimeWindow;
  measuredInputTokens: number;
  measuredOutputTokens: number;
  repeatedContextDetections: number;
  estimatedRedundantTokens: number;
  measuredSavedTokens: number;
  estimatedPotentialSavingsTokens: number;
  optInOptimizationEnabled: boolean;
  optimizations: Array<{
    id: string;
    name: string;
    description: string;
    safeToApply: boolean;
    optInRequired: boolean;
    enabled: boolean;
    beforeTokens: number;
    afterTokens: number;
    savingsLabel: 'estimated' | 'measured';
  }>;
  promptAnalysisFindings: Array<{
    id: string;
    category: 'repeated_context' | 'oversized_system_prefix' | 'trailing_whitespace_redundancy';
    occurrences: number;
    estimatedTokensAffected: number;
    disclosure: string;
  }>;
}

export interface PerformanceIntelligenceResponse {
  window: TimeWindow;
  sampleCount: number;
  phaseBreakdownMs: {
    routing: number | null;
    providerWaitTtft: number | null;
    generation: number | null;
    total: number;
  };
  baselines: Array<{
    providerId: string;
    modelId: string;
    sampleCount: number;
    baselineP50Ms: number;
    baselineP95Ms: number;
    currentP95Ms: number;
    ttftMs: number;
    throughputTokPerSec: number;
    spikeDetected: boolean;
  }>;
  slowRequests: Array<{
    requestId: string;
    correlationId: string;
    providerId: string;
    modelId: string;
    totalMs: number;
    ttftMs: number | null;
    measuredEvidence: string;
    inferredHypothesis: string;
  }>;
}

export interface ModelRecommendation {
  id: string;
  currentModelId: string;
  recommendedModelId: string;
  recommendedProviderId: string;
  policyCompliant: boolean;
  contextFit: string;
  criteriaBreakdown: string[];
  predictedLatencyDeltaMs: number;
  predictedCostDeltaPercent: number;
  rationale: string;
}

export interface ModelIntelligenceResponse {
  models: ModelCapabilityRecord[];
  recommendations: ModelRecommendation[];
}

export interface CostIntelligenceResponse {
  window: TimeWindow;
  totalEstimatedCostUsd: number;
  previousWindowEstimatedCostUsd: number;
  estimatedSavingsOpportunityUsd: number;
  rateBasisNote: string;
  byModel: Array<{
    modelId: string;
    providerId: string;
    requests: number;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
    sharePercent: number;
  }>;
  byWorkload: Array<{
    workloadId: string;
    requests: number;
    estimatedCostUsd: number;
    status: 'available' | 'unavailable';
  }>;
}

export interface LocalSettingsState {
  retentionDays: number;
  rawContentPersistence: false;
  optInSafeOptimization: boolean;
  defaultWindow: TimeWindow;
  activeEndpointMode: 'mock' | 'local_backend';
}
