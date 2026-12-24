# System architecture

## Status

The architecture and gateway behaviors in this document are **APPROVED** for MVP. API endpoint and provider-interface details in [API contracts](API_CONTRACTS.md) are initial proposals.

## Approved topology and stack

Use a **modular monolith** for MVP. Backend: Go. Frontend: React + TypeScript + Tailwind CSS. Persistence: PostgreSQL. API transport: REST + JSON. Instrumentation: OpenTelemetry. Local development: Docker. Keep module boundaries explicit inside the monolith; do not introduce distributed services for MVP.

## Logical modules

- **Gateway/API:** OpenAI-compatible Chat Completions ingress, local admin routes, validation, auth at the local admin boundary, and SSE output.
- **Routing:** provider capability matching and policy evaluation using health, cost, latency, and configured policy.
- **Provider adapters:** provider-neutral interface and deterministic mock implementations.
- **Health and telemetry:** rolling health windows, request metrics, traces, token usage, estimated cost, and fallback activity.
- **Persistence:** PostgreSQL repositories for workspace/configuration/provider metadata and telemetry, with tenant-ready ownership keys.
- **Web UI:** React operator interface. No provider credential is sent to or stored in the frontend.

These are modules within the modular monolith, not separate services.

## Gateway and fallback invariants

- Translate OpenAI-compatible ingress into internal provider-neutral request types; normalize provider-neutral results back to the compatible response shape.
- Stream SSE structured events for chunk, completion, usage, and error. Disconnect cancels upstream request/context.
- Maximum two total provider attempts per request, including the initial attempt.
- Retry/fallback only when a failure is classified recoverable and no content has been delivered to the client.
- Once content is delivered, do not silently restart or switch providers. Terminate with a structured stream error when appropriate.
- Provider selection uses capabilities, health, cost, latency, and configured policy; routing policy must be deterministic for equivalent inputs/configuration.

## Health and observability

Use a configurable rolling health window. Track success rate, error rate, timeouts, and latency; one failure alone must not mark a provider unhealthy. Track TTFT, token throughput, P50/P95/P99 latency, token usage, estimated cost, and fallback activity. Instrument with OpenTelemetry. Cost values are estimates and must be labeled as such.

## Security and data

The MVP is local single-user with a default local workspace and tenant-ready ownership boundaries. Bind local admin endpoints to localhost and protect them with a local bearer token. Keep provider credentials in backend-side configuration only; never return them to the frontend. Raw prompts and response content are not stored by default. Telemetry retention is configurable with a 7-day default.

## Deferred architecture

**DEFERRED:** public cloud deployment; production multi-tenancy and external registration; paid real-provider integrations; advanced ML anomaly detection; Python analytics/ML and separate Python services; Rust; Redis; gRPC. Redis and gRPC require justification and a later approved decision. No paid LLM API calls in MVP.

## Open architecture decisions

- Local bearer-token provisioning, persistence, rotation, and recovery details.
- Exact module/package boundaries and PostgreSQL migration tooling.
- Telemetry backend/exporter configuration beyond OpenTelemetry instrumentation and PostgreSQL persistence needs.
- Supported local platforms and Docker packaging details.
- Concrete SLO and resource targets.
