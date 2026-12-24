# Project overview

## Product

**APPROVED:** Sentinel AI is an AI Gateway + Observability platform in the request path between client applications and LLM providers. It provides provider selection, execution, streaming, telemetry, and controlled fallback through a consistent gateway interface.

## MVP scope

**APPROVED:** Deliver a local, single-user MVP with a default local workspace and tenant-ready ownership boundaries. The gateway accepts OpenAI-compatible Chat Completions requests, routes to deterministic mock providers, streams structured SSE events, records operational telemetry, and exposes local administration/observability APIs. Local development uses Docker.

Provider simulations cover success, latency, timeout, rate limits, server errors, and streaming failures. Routing considers provider capabilities, health, cost, latency, and configured policy. Each request has at most two total provider attempts. Fallback is permitted only for classified recoverable failures before content is delivered; once content is streamed, do not silently restart on another provider.

## MVP non-goals

**DEFERRED:** Public cloud deployment; production multi-tenancy and external registration; real provider integrations requiring paid API usage; advanced ML anomaly detection; Python analytics/ML and separate Python services; Rust; Redis; and gRPC. No paid LLM API calls are made in the MVP. Redis or gRPC requires justification and a later approved decision.

## Approved constraints

- Keep additional spend at ₹0.
- Do not expose provider credentials to the frontend.
- Do not store raw prompts or response content by default.
- Telemetry retention is configurable and defaults to 7 days.
- Estimated cost must be visibly labeled as an estimate.
- Local admin endpoints bind to localhost and require a local bearer token.

## Genuinely open decisions

- Exact default local bearer-token bootstrap, storage, rotation, and recovery UX.
- Exact telemetry fields and whether any opt-in prompt/response capture is ever supported; default remains off.
- Exact provider capability and policy configuration schema and operator UX.
- Packaging/distribution format for local use and supported operating systems.
- Quantitative MVP SLO/acceptance thresholds for latency, availability, and resource use.
- Whether optional real-provider integrations can be reconsidered later under an explicitly approved budget and security review.
