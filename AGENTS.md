# Repository guidance for AI agents

## Product and decision status

Sentinel AI is an **APPROVED** AI Gateway + Observability platform. It sits in the request path between client applications and LLM providers and handles provider selection, execution, streaming, telemetry, and fallback. The decisions in this file and the linked blueprint are authoritative unless explicitly marked **DEFERRED** or **OPEN**.

- **APPROVED** means an accepted product or architecture decision. Do not reopen it as a question or substitute another design without user direction.
- **DEFERRED** means intentionally outside the MVP. Do not implement it in MVP scope.
- **OPEN** means genuinely undecided and requires a decision before dependent implementation.
- Endpoint and entity details called **PROPOSED** are initial contracts/models to refine while preserving approved behavior; they are not permission to change the architecture.

## Approved MVP constraints

- Modular monolith; Go backend; React + TypeScript + Tailwind CSS frontend; PostgreSQL; REST + JSON; OpenTelemetry; Docker for local development.
- OpenAI-compatible Chat Completions ingress, provider-neutral internal request/response types, SSE streaming with structured chunk/completion/usage/error events, and upstream cancellation on client disconnect.
- Deterministic mock providers only initially. Do not make paid LLM API calls.
- Routing uses provider capabilities, health, cost, latency, and configured policy. Maximum two total provider attempts per request. Fallback is limited to classified recoverable failures before any content is delivered. Never silently restart after content has streamed.
- Local single-user MVP with a default local workspace and tenant-ready ownership boundaries. Local admin endpoints bind to localhost and require a local bearer token. Provider credentials must never reach the frontend.
- Raw prompts and response content are not stored by default. Telemetry retention is configurable, with a 7-day default. Cost values must be labeled estimates.
- Additional spend remains ₹0.

## Explicit deferrals

Python analytics/ML, Rust, Redis, gRPC, separate Python services, public cloud deployment, production multi-tenancy, external registration, paid real-provider integrations, and advanced ML anomaly detection are **DEFERRED**. Redis and gRPC may be reconsidered only with justification and an approved decision.

## Working rules

- Read the relevant blueprint before changing it and preserve the approved/deferred/open labels.
- Do not add application code, dependencies, paid services, provider credentials, or integrations during documentation-only work.
- Keep API, architecture, data, security, and roadmap documents consistent.
- Do not claim compatibility, performance, security, or cost behavior beyond what is specified and verified.
- Do not commit or push unless the user explicitly requests it.
- Record a decision's status and rationale when the user approves a change. Resolve OPEN items only with adequate direction.

## Documentation map

`README.md` is the entry point. `docs/PROJECT_OVERVIEW.md` defines product/MVP scope; `PRODUCT_REQUIREMENTS.md` defines behavior; `SYSTEM_ARCHITECTURE.md` and `TECHNOLOGY_STACK.md` define architecture; `DATABASE_DESIGN.md` and `API_CONTRACTS.md` define proposed interfaces and data; `DEVELOPMENT_WORKFLOW.md`, `AI_AGENT_RESPONSIBILITIES.md`, and `ROADMAP.md` define delivery guidance.
