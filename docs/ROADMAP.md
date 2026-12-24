# Roadmap

## Status

Scope and architecture decisions below are **APPROVED** or **DEFERRED**. This roadmap is sequence-based, not a dated delivery commitment. Owners and dates are **OPEN**.

## Stage 1: MVP foundation

- Establish modular monolith using approved Go backend and React + TypeScript + Tailwind frontend.
- Set up PostgreSQL and Docker local development.
- Define tenant-ready workspace ownership and local bearer-token admin boundary.
- Add OpenTelemetry instrumentation and configurable 7-day-default telemetry retention.

## Stage 2: Gateway and deterministic providers

- Implement OpenAI-compatible Chat Completions ingress and provider-neutral internal types.
- Add deterministic mock providers for success, latency, timeout, rate limit, server error, and streaming failure.
- Implement SSE chunk/completion/usage/error events and upstream cancellation on disconnect.
- Enforce maximum two total attempts and pre-content-only fallback on classified recoverable failures.

## Stage 3: Routing and observability

- Implement routing using capabilities, health, cost, latency, and configured policy.
- Add rolling-window health that does not mark a provider unhealthy after one failure.
- Track success/error rates, timeouts, latency, TTFT, token throughput, P50/P95/P99, token usage, estimated cost, and fallback activity.
- Build local operator views against the proposed admin APIs.

## Stage 4: MVP acceptance

- Verify compatibility, cancellation, retry/fallback, privacy defaults, retention, credential isolation, and cost-estimate labeling.
- Set and evaluate quantitative acceptance thresholds once approved.

## Deferred beyond MVP

Public cloud deployment; production multi-tenancy/external registration; paid real-provider integrations; advanced ML anomaly detection; Python analytics/ML and separate Python services; Rust; Redis; and gRPC.

## Open planning decisions

Dates, owners, prioritization, exact acceptance thresholds, release packaging, and long-term reconsideration criteria for deferred capabilities.
