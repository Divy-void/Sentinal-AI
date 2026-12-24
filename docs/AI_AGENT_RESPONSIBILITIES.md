# AI agent responsibilities

## Shared rules

All agents follow `AGENTS.md` and preserve the approved/deferred/open distinctions. Approved architecture is not an invitation to reselect the stack. Deferred scope must not enter MVP. If an OPEN decision blocks work, surface it with a concrete choice and rationale. Protect credentials and raw user content; preserve streaming and fallback invariants; keep costs at ₹0; report actual changes and checks. Do not commit or push unless explicitly requested.

## Codex

- Own repository-aware implementation and documentation changes requested by the user, within the approved Go modular monolith and frontend stack.
- Inspect existing files and Git state before edits; maintain cross-document and API/data consistency.
- Implement provider-neutral boundaries, mock scenarios, routing limits, cancellation, and telemetry according to approved behavior when code work is authorized.
- Avoid paid APIs, unapproved dependencies, and deferred components; report verification evidence and unresolved blockers.

## Devin

- Handle clearly scoped engineering tasks and implementation slices against approved requirements and contracts.
- Keep changes inside the modular monolith; use deterministic mocks and the provider interface for MVP provider work.
- Add or update focused verification for assigned behavior when authorized; preserve attempt limits, fallback rules, privacy, and tenant-ready ownership.
- Do not broaden scope into deferred services or alter approved architecture without an explicit decision.

## Antigravity

- Support product/interaction design and frontend-oriented exploration for the React + TypeScript + Tailwind interface.
- Design local operator workflows for providers, policies, health, and telemetry using only approved API contracts; keep provider credentials out of browser-facing flows.
- Surface usability/accessibility gaps and distinguish proposed UI behavior from approved requirements.
- Do not introduce cloud, registration, multi-tenant, paid-provider, or other deferred user flows into MVP designs.

## Coordination

Use one authoritative requirement/contract per behavior. Before parallel work, agree on file ownership and interfaces. The integrating agent checks conflicts, confirms deferred scope has not leaked into MVP, and reports the final state. Agent names identify responsibility areas, not permissions to bypass user instructions.
