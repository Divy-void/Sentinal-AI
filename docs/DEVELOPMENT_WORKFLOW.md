# Development workflow

## Current scope

This repository contains the engineering blueprint. The approved MVP implementation baseline is a modular monolith with Go, React + TypeScript + Tailwind CSS, PostgreSQL, REST + JSON, OpenTelemetry, and Docker local development.

## Implementation workflow

1. Read `AGENTS.md` and relevant blueprint documents before work.
2. Map each task to an approved requirement and keep deferred work out of MVP.
3. Implement focused changes within the modular monolith. Keep provider integration behind the provider-neutral interface.
4. Preserve streaming/fallback invariants: at most two total attempts; fallback only for classified recoverable failures before content delivery; disconnect cancels upstream; no silent restart after streamed content.
5. Update API, data, and architecture documentation alongside contract/schema changes.
6. Verify with checks appropriate to the change and report the commands and outcomes. Do not claim unrun checks.
7. Review data minimization, credential boundaries, retention, estimate labeling, and ₹0 cost constraints.

## Local development and spending

Docker is the **APPROVED** local development approach. MVP providers are deterministic mocks; do not call paid LLM APIs. Additional spend is constrained to ₹0. No dependency installation, commit, or push is implied by documentation tasks.

## Open workflow details

- Branch/PR conventions, CI provider, release process, and deployment approvals.
- Exact build, lint, test, and static analysis tools/commands.
- Local configuration and secret bootstrap instructions.
