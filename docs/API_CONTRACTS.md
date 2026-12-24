# API contracts

## Status and conventions

REST + JSON is **APPROVED**. Chat Completions ingress is OpenAI-compatible. The routes below are the initial **PROPOSED** endpoint set and may be refined while preserving approved behavior. Local admin endpoints bind to localhost and require a local bearer token. The gateway endpoint is intended for local client applications; its exact local authentication treatment remains open.

## Initial endpoint proposal

| Method and path | Purpose | Access |
| --- | --- | --- |
| `POST /v1/chat/completions` | OpenAI-compatible Chat Completions request; `stream: true` responds as SSE. | Local gateway client; auth details **OPEN** |
| `GET /healthz` | Process liveness/readiness summary without secrets. | Local only; exact exposure **OPEN** |
| `GET /admin/v1/providers` | List provider capability, configured state, and health summary. | Localhost + local bearer token |
| `PUT /admin/v1/providers/{provider_id}` | Enable/configure mock provider metadata and capabilities. | Localhost + local bearer token |
| `GET /admin/v1/policies` | Read routing policy. | Localhost + local bearer token |
| `PUT /admin/v1/policies/{policy_id}` | Update routing policy. | Localhost + local bearer token |
| `GET /admin/v1/telemetry/summary` | Read windowed request, health, latency, usage, estimated-cost, and fallback aggregates. | Localhost + local bearer token |
| `GET /admin/v1/telemetry/requests` | List sanitized request/attempt records with filters and pagination. | Localhost + local bearer token |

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

`InternalRequest` carries normalized model intent, messages/content, generation parameters, and a context/cancellation signal. `InternalResponse` carries normalized output, finish reason, usage, and provider metadata safe for internal telemetry. Provider errors must map to stable classes: recoverable (for example timeout, rate limit, selected server errors) or non-recoverable (for example invalid request/configuration). Exact status mappings remain **OPEN**. The mock adapter implements deterministic success, latency, timeout, rate limit, server error, and streaming-failure scenarios.

## SSE contract

Use SSE events with JSON data and explicit event types: `chunk`, `completion`, `usage`, and `error`. Events include a request/correlation ID. A chunk indicates content; after the first chunk/content delivery, fallback is prohibited. Completion carries finish reason; usage carries token counts and estimated cost when available. Errors use a stable sanitized code/message. Client disconnect cancels the upstream context. Do not transparently restart a stream after content has been delivered.

## Open contract details

- Gateway auth model for local clients and CORS/origin policy.
- Exact request/response schemas and OpenAI compatibility version/edge cases.
- Stable error taxonomy and recoverability mapping by simulated failure.
- Admin update validation, pagination/filter syntax, and concurrency semantics.
- Health endpoint exposure/readiness meaning and API versioning policy.
