# Development workflow

## Current scope

This repository contains the engineering blueprint. The approved MVP implementation baseline is a modular monolith with Go, React + TypeScript + Tailwind CSS, PostgreSQL, REST + JSON, OpenTelemetry, and Docker local development.

## Approved security, telemetry, and retry requirements

- Both gateway and admin APIs require locally provisioned bearer authentication. Admin binds exclusively to `127.0.0.1`; gateway access is local-only. CORS uses an explicit allowlist of local frontend origins, never wildcard. Document token bootstrap, secure storage, and rotation; never hardcode or expose tokens in frontend code, browser storage, logs, or responses.
- PostgreSQL is the sole persistent database. Persist request latency, per-attempt TTFT, token throughput, token counts, classified outcomes, fallback activity, estimated cost, and sanitized health observations. Derive percentiles from stored measurements over defined windows. Retention is configurable with a seven-day default.
- Only approved recoverable failures may trigger another attempt: connection/provider timeouts, HTTP 429 respecting `Retry-After` within the deadline, HTTP 502/503/504, and transient stream failures before content delivery. HTTP 400/401/403/404, invalid requests, provider configuration errors, and authentication/authorization failures are non-recoverable. Unknown failures fail closed; keep the two-attempt cap and deadline.

## Approved MVP intelligence scope

- Implement token, performance, cost, and model intelligence inside the Go modular monolith. Keep React + TypeScript + Tailwind as the local operator UI, REST + JSON admin contracts, PostgreSQL persistence, OpenTelemetry measurements, and deterministic mock providers.
- Analyze prompt/context only transiently. Exact repeated-context detection and transparent recommendations are in scope. Optimization is configurable and opt-in; report sanitized transformation details and before/after estimates. Never silently remove meaning-bearing information or persist raw content by default.
- Report measured latency phases, TTFT, throughput, provider/model rolling baselines and spikes. Separate observed measurements from inferred bottleneck explanations.
- Recommend alternatives using registry capabilities, context fit, availability, measured performance, estimated costs, and configured policies. Label predictions and estimated improvements; recommendations do not override routing policy.
- Store model-level usage/cost and optional validated application/workload grouping. Distinguish measured token usage from estimates and estimated savings. Model capability registry is MVP; advanced benchmarking and routing simulation are deferred.
- Keep semantic compression, advanced ML, real paid providers, managed SaaS, and public cloud out of MVP. Preserve the two-attempt maximum and prohibit provider fallback after response content is delivered.

## Implementation workflow

1. Read `AGENTS.md` and relevant blueprint documents before work.
2. Map each task to an approved requirement and keep deferred work out of MVP.
3. Implement focused changes within the modular monolith. Keep provider integration behind the provider-neutral interface.
4. Preserve streaming/fallback invariants: at most two total attempts; fallback only for classified recoverable failures before content delivery; disconnect cancels upstream; no silent restart after streamed content.
5. Update API, data, and architecture documentation alongside contract/schema changes.
6. Verify with checks appropriate to the change and report the commands and outcomes. Do not claim unrun checks.
7. Review data minimization, credential boundaries, retention, estimate labeling, and ₹0 cost constraints.
8. For intelligence changes, document the evidence window/sample count, separate measurements from estimates and inference, and check recommendations against policy and context-window constraints.

## Local development and spending

Docker is the **APPROVED** local development approach. MVP providers are deterministic mocks; do not call paid LLM APIs. Additional spend is constrained to ₹0. No dependency installation, commit, or push is implied by documentation tasks.

## Open workflow details

- Branch/PR conventions, CI provider, release process, and deployment approvals.
- Exact build, lint, test, and static analysis tools/commands.
- Local configuration and secret bootstrap instructions.
- Safe optimization allowlist/UX, latency-spike thresholds and minimum samples, recommendation scoring, workload identifier validation, and future benchmark methodology.
