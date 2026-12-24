# Database design

## Status

PostgreSQL is **APPROVED**. The entities below are an initial **PROPOSED** MVP model; exact columns, constraints, and indexes remain to be finalized without changing approved ownership, retention, and privacy behavior.

## Proposed entities

| Entity | Purpose and key relationships |
| --- | --- |
| `workspace` | Default local workspace and future ownership boundary. MVP has one local workspace; tenant-ready keys do not imply production multi-tenancy. |
| `provider` | Provider identity, enabled state, declared capabilities, and non-secret routing metadata. MVP records deterministic mock providers. |
| `provider_policy` | Configured routing preferences/weights/constraints associated with a workspace and eligible providers. |
| `request_record` | Request-level operational record: workspace, timestamps, outcome, selected provider, attempt count, and correlation identifiers. No raw prompt/response by default. |
| `provider_attempt` | One row per provider attempt linked to a request; records provider, timing, classified outcome, and whether content started. Maximum two per request. |
| `usage_record` | Token counts and estimated cost, linked to request/attempt where available. Cost is explicitly an estimate. |
| `telemetry_event` | Sanitized event/measurement data for health and observability, linked by workspace/provider/request IDs where appropriate. |
| `local_setting` | Local non-secret preferences, retention configuration, and policy settings. Bearer token storage requires a secure local approach and must not expose the token to the UI. |

The precise split between request/attempt/usage/telemetry records can be adjusted while retaining required telemetry and privacy semantics.

## Approved data rules

- Default local workspace; include workspace ownership boundaries to support future tenancy, without implementing production multi-tenancy.
- Do not store raw prompts or response content by default.
- Telemetry retention is configurable; default is 7 days. Define cleanup behavior and index for retention queries.
- Do not store provider credentials in frontend-accessible data. Store no real provider credentials for mock-only MVP unless later explicitly approved.
- Estimated cost must be stored/displayed as an estimate, with the calculation basis/version where practical.
- Persist enough sanitized operational data for success/error/timeout/latency, TTFT, throughput, percentiles, token usage, estimated cost, and fallback activity.

## Open details

- Final column types, IDs, constraints, indexes, partitioning, and migration approach.
- Exact telemetry aggregation versus raw event retention strategy.
- Retention configurability bounds and deletion scheduling semantics.
- Bearer-token secure storage/bootstrap approach and local settings encryption, if any.
- Whether an explicit future opt-in prompt capture feature is desired; default remains off.
