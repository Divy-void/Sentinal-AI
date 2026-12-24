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

## Stage 4: MVP intelligence

- Add a local model capability registry with context-window metadata and deterministic mock-provider availability/performance observations.
- Add transient prompt/context analysis, exact repeated-context detection, optimization recommendations, and explicit opt-in deterministic optimization with before/after token estimates. Do not persist content or silently remove meaning-bearing information.
- Add measured latency phase breakdowns, provider/model rolling baselines, transparent latency-spike indicators, and evidence-linked bottleneck explanations that label inference.
- Add policy-constrained alternative model recommendations with capability/context fit, availability, measured performance, estimated cost, rationale, and labeled predictions. Do not override routing policy or switch after content delivery.
- Add model-level and supported workload-level estimated-cost/usage reports and historical comparisons. Separate measured usage from estimates.
- Extend PostgreSQL telemetry and proposed local admin REST contracts for these reports.

## Stage 5: MVP acceptance

- Verify compatibility, cancellation, retry/fallback, privacy defaults, retention, credential isolation, and cost-estimate labeling.
- Verify estimation versus measurement labeling, deterministic detection, opt-in optimization behavior, capability/context fit, policy adherence, and evidence/inference separation.
- Set and evaluate quantitative acceptance thresholds once approved.

## Deferred beyond MVP

Public cloud deployment; production multi-tenancy/external registration; paid real-provider integrations; semantic prompt compression; advanced ML anomaly/root-cause detection; predictive benchmarking and routing simulation; Python analytics/ML and separate Python services; Rust; Redis; and gRPC.

## Open planning decisions

Dates, owners, prioritization, exact acceptance thresholds, optimization allowlist/UX, spike thresholds and sample sizes, recommendation scoring, workload identifier contract, release packaging, and long-term reconsideration criteria for deferred capabilities.
