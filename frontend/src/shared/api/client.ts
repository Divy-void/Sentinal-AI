import {
  MOCK_HEALTHZ,
  MOCK_POLICIES,
  MOCK_PROVIDERS,
  MOCK_REQUEST_RECORDS,
  getMockCostIntelligence,
  getMockModelIntelligence,
  getMockPerformanceIntelligence,
  getMockTelemetrySummary,
  getMockTokenIntelligence,
} from './mocks/data';
import type {
  CostIntelligenceResponse,
  HealthzResponse,
  ModelCapabilityRecord,
  ModelIntelligenceResponse,
  PerformanceIntelligenceResponse,
  ProviderSummary,
  RoutingPolicy,
  TelemetryRequestRecord,
  TelemetrySummaryResponse,
  TimeWindow,
  TokenIntelligenceResponse,
} from './provisional-types';
import { consumeSseStream, SseProtocolError, type StructuredSseEvent } from './sse';

export interface ApiClientConfig {
  mode: 'mock' | 'local_backend';
  baseUrl: string;
  getToken: () => string | null;
  onUnauthorized: () => void;
}

let mockProvidersState: ProviderSummary[] = structuredClone(MOCK_PROVIDERS);
let mockPoliciesState: RoutingPolicy[] = structuredClone(MOCK_POLICIES);

export class SentinelApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'SentinelApiError';
    this.status = status;
  }
}

export interface StreamChatCompletionRequest {
  model: string;
  prompt: string;
  signal: AbortSignal;
  onEvent: (event: StructuredSseEvent) => void;
}

async function fetchJson<T>(
  config: ApiClientConfig,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');
  const token = config.getToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${config.baseUrl}${path}`, {
    ...init,
    headers,
  });

  if (res.status === 401 || res.status === 403) {
    config.onUnauthorized();
    throw new SentinelApiError(res.status, 'Local bearer token required or unauthorized.');
  }

  if (!res.ok) {
    throw new SentinelApiError(res.status, `Gateway API returned HTTP ${res.status}`);
  }

  return (await res.json()) as T;
}

const delay = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

export function createApiClient(config: ApiClientConfig) {
  return {
    mode: config.mode,

    async streamChatCompletion({ model, prompt, signal, onEvent }: StreamChatCompletionRequest): Promise<void> {
      if (config.mode !== 'local_backend') {
        throw new SentinelApiError(0, 'Gateway streaming is only available in local backend mode.');
      }

      const token = config.getToken();
      if (!token) throw new SentinelApiError(401, 'Local bearer token required.');

      let response: Response;
      try {
        response = await fetch(`${config.baseUrl}/v1/chat/completions`, {
          method: 'POST',
          headers: {
            Accept: 'text/event-stream',
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }],
            stream: true,
          }),
          signal,
        });
      } catch (error) {
        if ((error as Error).name === 'AbortError') throw error;
        throw new SentinelApiError(0, 'Unable to connect to the local gateway.');
      }

      if (response.status === 401 || response.status === 403) {
        config.onUnauthorized();
        throw new SentinelApiError(response.status, 'Local bearer token required or unauthorized.');
      }
      if (!response.ok) {
        throw new SentinelApiError(response.status, `Gateway API returned HTTP ${response.status}`);
      }
      const contentType = response.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase();
      if (contentType !== 'text/event-stream') {
        await response.body?.cancel().catch(() => undefined);
        throw new SentinelApiError(response.status, 'Expected a text/event-stream gateway response.');
      }
      if (!response.body) throw new SentinelApiError(response.status, 'Gateway response has no SSE stream.');

      try {
        await consumeSseStream(response.body, signal, onEvent);
      } catch (error) {
        if ((error as Error).name === 'AbortError') throw error;
        if (error instanceof SseProtocolError) throw error;
        throw new SentinelApiError(0, 'The local gateway stream ended unexpectedly.');
      }
    },

    async getHealthz(): Promise<HealthzResponse> {
      if (config.mode === 'mock') {
        await delay(80);
        return MOCK_HEALTHZ;
      }
      return fetchJson<HealthzResponse>(config, '/healthz');
    },

    async getTelemetrySummary(window: TimeWindow): Promise<TelemetrySummaryResponse> {
      if (config.mode === 'mock') {
        await delay(100);
        return {
          ...getMockTelemetrySummary(window),
          providers: mockProvidersState,
        };
      }
      return fetchJson<TelemetrySummaryResponse>(
        config,
        `/admin/v1/telemetry/summary?window=${encodeURIComponent(window)}`,
      );
    },

    async getTelemetryRequests(): Promise<TelemetryRequestRecord[]> {
      if (config.mode === 'mock') {
        await delay(100);
        return MOCK_REQUEST_RECORDS;
      }
      return fetchJson<TelemetryRequestRecord[]>(config, '/admin/v1/telemetry/requests');
    },

    async getProviders(): Promise<ProviderSummary[]> {
      if (config.mode === 'mock') {
        await delay(90);
        return mockProvidersState;
      }
      return fetchJson<ProviderSummary[]>(config, '/admin/v1/providers');
    },

    async updateProvider(
      providerId: string,
      patch: Partial<Pick<ProviderSummary, 'enabled' | 'simulationMode' | 'capabilities'>>,
    ): Promise<ProviderSummary> {
      if (config.mode === 'mock') {
        await delay(120);
        const existing = mockProvidersState.find((p) => p.id === providerId);
        if (!existing) {
          throw new SentinelApiError(404, `Provider ${providerId} not found`);
        }
        const updated: ProviderSummary = { ...existing, ...patch };
        mockProvidersState = mockProvidersState.map((p) =>
          p.id === providerId ? updated : p,
        );
        return updated;
      }
      return fetchJson<ProviderSummary>(config, `/admin/v1/providers/${encodeURIComponent(providerId)}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
    },

    async getModels(): Promise<ModelCapabilityRecord[]> {
      if (config.mode === 'mock') {
        await delay(90);
        return getMockModelIntelligence().models;
      }
      return fetchJson<ModelCapabilityRecord[]>(config, '/admin/v1/models');
    },

    async getPolicies(): Promise<RoutingPolicy[]> {
      if (config.mode === 'mock') {
        await delay(90);
        return mockPoliciesState;
      }
      return fetchJson<RoutingPolicy[]>(config, '/admin/v1/policies');
    },

    async updatePolicy(
      policyId: string,
      patch: Pick<RoutingPolicy, 'weights' | 'eligibleProviderIds' | 'isDefault'>,
    ): Promise<RoutingPolicy> {
      if (config.mode === 'mock') {
        await delay(120);
        const existing = mockPoliciesState.find((p) => p.id === policyId);
        if (!existing) {
          throw new SentinelApiError(404, `Policy ${policyId} not found`);
        }
        const updated: RoutingPolicy = { ...existing, ...patch };
        mockPoliciesState = mockPoliciesState.map((p) =>
          p.id === policyId ? updated : patch.isDefault ? { ...p, isDefault: false } : p,
        );
        return updated;
      }
      return fetchJson<RoutingPolicy>(config, `/admin/v1/policies/${encodeURIComponent(policyId)}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
    },

    async getTokenIntelligence(window: TimeWindow): Promise<TokenIntelligenceResponse> {
      if (config.mode === 'mock') {
        await delay(110);
        return getMockTokenIntelligence(window);
      }
      return fetchJson<TokenIntelligenceResponse>(
        config,
        `/admin/v1/intelligence/tokens?window=${encodeURIComponent(window)}`,
      );
    },

    async getPerformanceIntelligence(window: TimeWindow): Promise<PerformanceIntelligenceResponse> {
      if (config.mode === 'mock') {
        await delay(110);
        return getMockPerformanceIntelligence(window);
      }
      return fetchJson<PerformanceIntelligenceResponse>(
        config,
        `/admin/v1/intelligence/performance?window=${encodeURIComponent(window)}`,
      );
    },

    async getModelIntelligence(): Promise<ModelIntelligenceResponse> {
      if (config.mode === 'mock') {
        await delay(110);
        return getMockModelIntelligence();
      }
      const [models, recommendations] = await Promise.all([
        fetchJson<ModelCapabilityRecord[]>(config, '/admin/v1/models'),
        fetchJson<ModelIntelligenceResponse['recommendations']>(
          config,
          '/admin/v1/intelligence/recommendations',
        ),
      ]);
      return { models, recommendations };
    },

    async getCostIntelligence(window: TimeWindow): Promise<CostIntelligenceResponse> {
      if (config.mode === 'mock') {
        await delay(110);
        return getMockCostIntelligence(window);
      }
      return fetchJson<CostIntelligenceResponse>(
        config,
        `/admin/v1/intelligence/costs?window=${encodeURIComponent(window)}`,
      );
    },
  };
}
