# Product requirements

## Status

The product category and core behavior below are **APPROVED**. Endpoint shapes and detailed acceptance thresholds remain **PROPOSED** or **OPEN** as labeled.

## Approved product behavior

1. Sentinel AI is an AI Gateway + Observability platform between client applications and LLM providers.
2. It handles provider selection, request execution, streaming, telemetry, and fallback.
3. The MVP is local and single-user, with a default local workspace and tenant-ready ownership boundaries.
4. The ingress is OpenAI-compatible Chat Completions. Internally, requests and responses use provider-neutral types.
5. Stream via SSE using structured events for chunks, completion, usage, and errors. Client disconnect cancels upstream work.
6. Initially use deterministic mock providers only. Simulate success, latency, timeout, rate limits, server errors, and streaming failures; do not call paid LLM APIs.
7. Route using provider capabilities, health, cost, latency, and configured policy. Allow at most two total provider attempts. Fallback only on classified recoverable failures before any content is delivered. Do not silently restart after streamed content.
8. Observe success/error rates, timeouts, latency, TTFT, token throughput, P50/P95/P99, token usage, estimated cost, and fallback activity. Health uses a configurable rolling window and must not mark a provider unhealthy after one failure.
9. Local admin APIs bind to localhost and require a local bearer token. Never expose provider credentials to the frontend.
10. Do not persist raw prompt or response content by default. Telemetry retention is configurable, defaulting to 7 days. Label cost calculations as estimates.

## Approved intelligence expansion

The MVP also provides bounded token, performance, cost, and model intelligence over deterministic mock providers and sanitized telemetry. These capabilities explain and recommend; automatic routing remains governed by the approved provider policy and retry invariants.

### Token intelligence

- Report input/output token usage and before/after token counts when an optimization is previewed or applied.
- Analyze prompt and conversation context transiently in memory. Detect exact repeated context blocks and other deterministic, explainable redundancy; do not persist raw prompt or response content.
- Provide context optimization recommendations. Safe optimization is configurable and opt-in; disclose the transformation and its estimated token effect. Never silently remove information that could change request meaning. Semantic compression and meaning-preserving claims based on ML are deferred.
- Label token savings as estimated until confirmed by measured provider usage. Keep estimated and measured values distinct.

### Performance intelligence

- Report request latency breakdown, per-attempt TTFT, token generation throughput, provider/model performance baselines, and latency spikes.
- Identify potential bottlenecks with evidence from recorded spans and measurements. Clearly distinguish measured facts from inferred causes; do not present a root cause as established without evidence.
- MVP baselines and spike detection use transparent rolling-window measurements. Exact thresholds remain open.

### Alternative model and cost intelligence

- Recommend suitable registered models using declared capabilities, context-window fit, measured availability and performance, estimated cost, and configured customer policy.
- Explain recommendation inputs and label predicted latency/cost and potential savings as estimates. Recommendations do not bypass configured routing policy or authorize an automatic switch. No provider switch after content delivery.
- Report estimated cost and usage by model and, when a client supplies a supported application/workload identifier, by that identifier. Show historical comparisons over explicit windows and label savings opportunities as estimates.

### Model intelligence

- Maintain a model capability registry with context-window and capability metadata, plus observed performance summaries from available telemetry.
- Advanced benchmarking and routing simulation are future capabilities, not MVP behavior.

## Approved security, telemetry, and retry details

Both gateway and admin APIs require a locally provisioned bearer token. Admin APIs bind exclusively to `127.0.0.1`; gateway access is local-only, and there is no public network exposure. CORS uses an explicit allowlist of local frontend origins, never wildcard. Token bootstrap, secure storage, and rotation must be documented; tokens must not be hardcoded or exposed in frontend code, browser storage, logs, or responses.

PostgreSQL is the sole persistent database. Persist request latency, per-attempt TTFT, token throughput, input/output token counts, classified provider outcomes, fallback activity, estimated cost, and sanitized provider health observations. Derive P50/P95/P99 from stored measurements over explicit time windows rather than storing them per request. Telemetry retention is configurable with a seven-day default; do not persist raw prompt or response content by default.

Recoverable failures are connection/provider timeouts, HTTP 429 respecting `Retry-After` within the overall deadline, HTTP 502/503/504, and transient stream failures before content delivery. HTTP 400/401/403/404, invalid requests, provider configuration errors, and authentication/authorization failures are non-recoverable. Unclassified failures default to non-recoverable until reviewed. Keep the two-total-attempt cap and prohibit fallback after content delivery.

## MVP non-goals

See [Project overview](PROJECT_OVERVIEW.md). Public cloud, production multi-tenancy, external registration, paid real-provider integrations, semantic prompt compression, advanced ML anomaly/root-cause detection, predictive benchmarking/routing simulation, Python analytics/ML or separate Python services, Rust, Redis, and gRPC are **DEFERRED**.

## Requirement acceptance

When implementation begins, each requirement should have observable acceptance criteria, status, and links to affected API, data, and architecture decisions. The architecture and behavior explicitly marked APPROVED above are not open product questions.

## Open product decisions

- Quantitative performance/availability targets and MVP acceptance thresholds.
- Exact UX and configuration surface for provider policy and simulated provider behavior.
- Exact error codes and user-facing messages, preserving the fallback and streaming rules above.
- Whether a future, explicit opt-in content capture mode is desired; default remains no raw content storage.
- Exact supported safe optimization transformations and their opt-in configuration surface.
- Latency-spike thresholds, minimum sample sizes, baseline windows, and recommendation scoring/acceptance thresholds.
- Application/workload identifier format, trust/validation rules, and availability in client contracts.
