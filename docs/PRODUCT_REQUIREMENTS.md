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

## MVP non-goals

See [Project overview](PROJECT_OVERVIEW.md). Public cloud, production multi-tenancy, external registration, paid real-provider integrations, advanced ML anomaly detection, Python analytics/ML or separate Python services, Rust, Redis, and gRPC are **DEFERRED**.

## Requirement acceptance

When implementation begins, each requirement should have observable acceptance criteria, status, and links to affected API, data, and architecture decisions. The architecture and behavior explicitly marked APPROVED above are not open product questions.

## Open product decisions

- Quantitative performance/availability targets and MVP acceptance thresholds.
- Exact UX and configuration surface for provider policy and simulated provider behavior.
- Exact error codes and user-facing messages, preserving the fallback and streaming rules above.
- Whether a future, explicit opt-in content capture mode is desired; default remains no raw content storage.
