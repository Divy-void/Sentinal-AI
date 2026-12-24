# API contracts

## Status and conventions

REST + JSON is **APPROVED**. Chat Completions ingress is OpenAI-compatible. The routes below are the initial **PROPOSED** endpoint set and may be refined while preserving approved behavior. Both gateway and admin APIs require a locally provisioned bearer token. Admin endpoints bind exclusively to `127.0.0.1`; gateway access is local-only. CORS uses an explicit allowlist of local frontend origins; wildcard CORS is prohibited. Token bootstrap, storage/rotation, and browser access mechanism remain implementation details; tokens must not reach frontend code, browser storage, logs, or responses.

## Initial endpoint proposal

| Method and path | Purpose | Access |
| --- | --- | --- |
| `POST /v1/chat/completions` | OpenAI-compatible Chat Completions request; `stream: true` responds as SSE. | Local gateway client + bearer token |
| `GET /healthz` | Process liveness/readiness summary without secrets. | Local only; exact exposure **OPEN** |
| `GET /admin/v1/providers` | List provider capability, configured state, and health summary. | Localhost + local bearer token |
| `PUT /admin/v1/providers/{provider_id}` | Enable/configure mock provider metadata and capabilities. | Localhost + local bearer token |
| `GET /admin/v1/policies` | Read routing policy. | Localhost + local bearer token |
| `PUT /admin/v1/policies/{policy_id}` | Update routing policy. | Localhost + local bearer token |
| `GET /admin/v1/telemetry/summary` | Read windowed request, health, latency, usage, estimated-cost, and fallback aggregates. | Localhost + local bearer token |
| `GET /admin/v1/telemetry/requests` | List sanitized request/attempt records with filters and pagination. | Localhost + local bearer token |
| `GET /admin/v1/intelligence/tokens` | Read input/output usage, repeated-context counts, optimization previews, and estimated-versus-measured token deltas over a window. | Localhost + local bearer token |
| `GET /admin/v1/intelligence/performance` | Read request phase latency, TTFT, throughput, provider/model baselines, and spike indicators with measured evidence. | Localhost + local bearer token |
| `GET /admin/v1/intelligence/recommendations` | Read alternative-model comparisons and rationale under a workspace policy and request/context constraints. Predictions and estimated improvements are labeled. | Localhost + local bearer token |
| `GET /admin/v1/intelligence/costs` | Read model and optional application/workload usage, estimated costs, historical comparisons, and estimated savings opportunities. | Localhost + local bearer token |
| `GET /admin/v1/models` | Read the local model capability registry and observed performance summaries. | Localhost + local bearer token |

This proposal intentionally does not define user registration, cloud endpoints, or real-provider credential management.

## Internal provider interface proposal

Keep provider-neutral internal types independent of the OpenAI-compatible external schema:

```text
Provider
  ID() ProviderID
  Capabilities(ctx) CapabilitySet
  Health(ctx) HealthSnapshot
  Execute(ctx, InternalRequest) (InternalResponse, error)
  Stream(ctx, InternalRequest) (InternalEventStream, error)
```

`InternalRequest` carries normalized model intent, messages/content, generation parameters, and a context/cancellation signal. `InternalResponse` carries normalized output, finish reason, usage, and provider metadata safe for internal telemetry. Recoverable failures are connection/provider timeouts, HTTP 429 (respect `Retry-After` within the overall deadline), HTTP 502/503/504, and transient stream failures before content delivery. Non-recoverable failures are HTTP 400/401/403/404, invalid requests, provider configuration errors, and authentication/authorization failures. Unclassified errors default to non-recoverable until reviewed. The mock adapter implements deterministic success, latency, timeout, rate limit, server error, and streaming-failure scenarios.

## Intelligence contract additions (proposed)

The request contract may accept an optional application/workload identifier and an explicit optimization mode. Exact field names, validation, and supported values remain **OPEN**. The default is analysis/recommendation only. Applying a deterministic allowlisted optimization requires explicit opt-in configuration and must return or record a sanitized transformation summary plus estimated before/after token counts; it must never silently remove meaning-bearing information. Raw request content is not returned in intelligence responses or persisted by default.

Intelligence responses distinguish measured values, estimates, predictions, and inferred explanations. Performance responses identify the measurement window, sample count, provider/model, and phase data available. Recommendation responses identify capability/context fit, policy constraints, availability evidence, measured performance, estimated cost, rationale, and any predicted improvement. They do not override routing policy.

The token endpoint reports measured provider token usage separately from locally estimated before/after counts and estimated savings. The cost endpoint labels calculations and savings opportunities as estimates and includes the applicable model/rate basis when available. When workload identifiers are absent, workload-level aggregation is unavailable rather than inferred.

## SSE contract

Use SSE events with JSON data and explicit event types: `chunk`, `completion`, `usage`, and `error`. Events include a request/correlation ID. A chunk indicates content; after the first chunk/content delivery, fallback is prohibited. Completion carries finish reason; usage carries token counts and estimated cost when available. Errors use a stable sanitized code/message. Client disconnect cancels the upstream context. Do not transparently restart a stream after content has been delivered.

## Telemetry and retry behavior

Persist request latency, per-attempt TTFT, token throughput, input/output token counts, classified provider outcomes, fallback activity, estimated cost, and sanitized provider health observations in PostgreSQL, the sole persistent database. Do not persist raw prompt or response content by default. Derive P50/P95/P99 from stored measurements over explicit time windows; do not store percentiles as per-request values. Telemetry retention is configurable with a seven-day default. Allow no more than two total provider attempts, and retry only classified recoverable failures before content delivery and within the overall deadline. Client disconnect cancels upstream work.

## Open contract details

- Exact token bootstrap, storage/rotation, browser-to-backend mechanism, and allowed local CORS origins.
- Exact request/response schemas and OpenAI compatibility version/edge cases.
- Detailed error envelope fields, preserving the approved recoverability classification above.
- Admin update validation, pagination/filter syntax, and concurrency semantics.
- Health endpoint exposure/readiness meaning and API versioning policy.
