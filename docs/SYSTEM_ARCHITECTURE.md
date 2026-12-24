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
- **Intelligence:** deterministic prompt/context analysis, optimization previews, latency decomposition and baselines, model capability/performance comparison, alternative recommendations, and windowed cost analytics. This is an in-process module using the existing provider-neutral and telemetry contracts.
- **Persistence:** PostgreSQL repositories for workspace/configuration/provider metadata and telemetry, with tenant-ready ownership keys.
- **Web UI:** React operator interface. No provider credential is sent to or stored in the frontend.

These are modules within the modular monolith, not separate services.

## Intelligence data flow

1. Gateway validates and normalizes the request, assigns request/workspace/correlation identifiers, and records a trace. Prompt and conversation content is available only transiently to the in-process token analyzer.
2. The analyzer returns token estimates, exact repeated-context findings, and candidate optimizations. It does not persist content. Recommendations are the default; applying a supported transformation requires explicit opt-in configuration and an auditable transformation summary. Do not remove meaning-bearing information silently.
3. Routing evaluates registered model capabilities, context-window fit, health/availability, measured performance, estimated cost, and workspace policy. Recommendation output explains the evidence and labels predictions. Routing continues to obey configured policy, the two-attempt cap, and pre-content-only fallback.
4. OpenTelemetry spans and sanitized measurements capture request/phase latency, per-attempt TTFT, output throughput, token counts, outcome, fallback, model/provider, cost estimate, and optional validated workload identifier. PostgreSQL stores measurements and registry metadata; reports derive windowed comparisons and percentiles.
5. Admin REST endpoints expose sanitized token, performance, cost, model, and recommendation summaries to the local UI. They do not expose prompts, responses, provider secrets, or unsupported causal claims.

Latency breakdown should use measured phase boundaries (for example routing, provider wait/TTFT, generation, and total). A component may be absent when it cannot be measured. Report the observation separately from any inferred bottleneck explanation.

## Gateway and fallback invariants

- Translate OpenAI-compatible ingress into internal provider-neutral request types; normalize provider-neutral results back to the compatible response shape.
- Stream SSE structured events for chunk, completion, usage, and error. Disconnect cancels upstream request/context.
- Maximum two total provider attempts per request, including the initial attempt.
- Retry/fallback only when a failure is classified recoverable and no content has been delivered to the client.
- Once content is delivered, do not silently restart or switch providers. Terminate with a structured stream error when appropriate.
- Provider selection uses capabilities, health, cost, latency, and configured policy; routing policy must be deterministic for equivalent inputs/configuration.

## Health and observability

Use a configurable rolling health window. Track success rate, error rate, timeouts, and latency; one failure alone must not mark a provider unhealthy. Track TTFT, token throughput, P50/P95/P99 latency, token usage, estimated cost, and fallback activity. Instrument with OpenTelemetry. Cost values are estimates and must be labeled as such.

Add provider/model-specific rolling performance baselines, latency-spike indicators, and request latency breakdowns. MVP detection uses transparent statistical rules over stored measurements; thresholds and minimum sample sizes are open. Explanations cite spans/measurements as facts and label causal interpretations as hypotheses. Cost analytics group by model and optionally by a validated application/workload identifier supplied with the request.

## Security and data

The MVP is local single-user with a default local workspace and tenant-ready ownership boundaries. Bind local admin endpoints to localhost and protect them with a local bearer token. Keep provider credentials in backend-side configuration only; never return them to the frontend. Raw prompts and response content are not stored by default. Telemetry retention is configurable with a 7-day default.

## Approved security, persistence, and retry details

Both gateway and admin APIs require a locally provisioned bearer token. Admin APIs bind exclusively to `127.0.0.1`; gateway access is local-only and there is no public network exposure. CORS uses an explicit allowlist of local frontend origins, never wildcard. Document token bootstrap, restrictive local secret-file permissions or OS secret storage, and rotation. Tokens must not be hardcoded or exposed in frontend code, browser storage, logs, or responses.

PostgreSQL is the sole persistent database for request latency, per-attempt TTFT, token throughput, input/output token counts, classified provider outcomes, fallback activity, estimated cost, and sanitized provider health observations. Derive P50/P95/P99 from stored measurements over explicit windows. Retention is configurable with a seven-day default.

Recoverable failures before content delivery are connection/provider timeouts, HTTP 429 (respect `Retry-After` within the overall deadline), HTTP 502/503/504, and transient stream failures. Non-recoverable failures are HTTP 400/401/403/404, invalid requests, provider configuration errors, and authentication/authorization failures. Unclassified failures default to non-recoverable until reviewed. Keep the two-total-attempt cap and prohibit fallback after content delivery.

## Deferred architecture

**DEFERRED:** public cloud deployment; production multi-tenancy and external registration; paid real-provider integrations; semantic prompt compression; advanced ML anomaly/root-cause detection; predictive benchmarking and routing simulation; Python analytics/ML and separate Python services; Rust; Redis; gRPC. Redis and gRPC require justification and a later approved decision. No paid LLM API calls in MVP.

## Open architecture decisions

- Local bearer-token provisioning, persistence, rotation, and recovery details.
- Exact module/package boundaries and PostgreSQL migration tooling.
- Telemetry backend/exporter configuration beyond OpenTelemetry instrumentation and PostgreSQL persistence needs.
- Supported local platforms and Docker packaging details.
- Concrete SLO and resource targets.
- Exact safe optimization transformations and their policy/UX, spike thresholds and minimum sample sizes, baseline windows, recommendation scoring, and workload identifier contract.
- Whether any future provider/model registry values may be populated from external catalogs; MVP registry metadata is local and deterministic.
