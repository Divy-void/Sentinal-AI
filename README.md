# Sentinel AI

Sentinel AI is an **APPROVED** AI Gateway + Observability platform. It sits in the request path between client applications and LLM providers, handling provider selection, execution, streaming, telemetry, and fallback.

## Engineering blueprint

- [Project overview and MVP scope](docs/PROJECT_OVERVIEW.md)
- [Product requirements](docs/PRODUCT_REQUIREMENTS.md)
- [System architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Technology stack](docs/TECHNOLOGY_STACK.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [API contracts](docs/API_CONTRACTS.md)
- [Development workflow](docs/DEVELOPMENT_WORKFLOW.md)
- [AI agent responsibilities](docs/AI_AGENT_RESPONSIBILITIES.md)
- [Roadmap](docs/ROADMAP.md)

## Decision labels

**APPROVED** decisions are the accepted baseline. **DEFERRED** items are intentionally out of MVP scope. **OPEN** items still need a decision. Proposed endpoint and entity details are initial designs that must preserve approved behavior.

## Cost and implementation status

The MVP uses deterministic mock providers and makes no paid LLM API calls. Additional spend must remain ₹0. This repository contains the engineering blueprint; application code and dependencies are not part of this documentation update.
