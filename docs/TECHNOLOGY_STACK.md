# Technology stack

## Approved for MVP

| Area | Decision | Status |
| --- | --- | --- |
| Architecture | Modular monolith | **APPROVED** |
| Backend | Go | **APPROVED** |
| Frontend | React + TypeScript + Tailwind CSS | **APPROVED** |
| Database | PostgreSQL | **APPROVED** |
| API | REST + JSON | **APPROVED** |
| Instrumentation | OpenTelemetry | **APPROVED** |
| Local development | Docker | **APPROVED** |

These choices are the MVP baseline and must not be treated as open questions.

## Deferred

- Python analytics/ML and separate Python services: **DEFERRED**.
- Rust: **DEFERRED**.
- Redis: **DEFERRED**, unless a concrete need is justified and approved.
- gRPC: **DEFERRED**, unless a concrete need is justified and approved.
- Public cloud and paid real-provider integrations: **DEFERRED**.

## Open implementation details

- Exact versions and package/build tooling for Go and the frontend.
- PostgreSQL version, migration tool, and local Docker Compose topology.
- OpenTelemetry SDK/exporter and local trace/metric viewing approach.
- Frontend and backend test/lint/build tool choices.
- Local packaging and supported host platforms.

All choices must preserve the approved stack, local-first MVP, and ₹0 additional-spend constraint. Avoid introducing a paid dependency or service.
