# Phase 4D — opt-in shadow execution

Baseline: local `53eba6f`, Phase 4C. Native assistant remains authoritative in every mode. No changes to Python, API contract, SQLite schema, browser, or native result construction.

## Operation

A separate server-only flag `IAM_DISCOVERY_SHADOW_ENABLED=1` is required in addition to `IAM_HYBRID_DISCOVERY_ENABLED=1` and `IAM_HYBRID_DISCOVERY_MODE=shadow`. Without all three, no shadow I/O. `active` is deliberately not implemented. Existing Phase 4B eligibility trace remains observation-only; a separate `hybrid-discovery-shadow` trace reports actual execution.

Capture verified scope before native processing. Start shadow concurrently; await its bounded trace at the end of `handleTurn`. Capability handshake and discovery are validated by the SDK, including matching source digest; mapper revalidates the response. Maximum 2 in-flight executions per server process, no retries. `IAM_DISCOVERY_SHADOW_BUDGET_MS` defaults to 1500, allowed integer 200–5000; each SDK request gets half the budget. A total deadline limits extra wait; an outstanding transport retains its slot until settled. Error trace is sanitized. Native response, filters, actions, state and pending selection are not modified; trace and total time may change. The server persists the trace with the native reply as before. No detached scheduled work, no separate log store.

## Scope and comparison limitations

Current strict policy forbids projecting an already constrained target or removing requested years. Most complete native drafts constrain all five dimensions, and assumed defaults are excluded. The initial realistic eligible shape is a verified explicit prior result with all years selected, followed by `Which years have data for this?`. Native rows normalize units and the native service is not proven to use the same snapshot. Therefore every shadow comparison is `not_comparable`; count, status and provenance are recorded, not claimed as parity or superior accuracy. Future explicit projection and shared-snapshot parity require a separate policy change and evaluation. No raw unit inferred. No remote options or data rows injected into native answers.

## Validation

Run the node checks, full TypeScript check, and Vitest with shadow/live flags off. An optional Vitest live test runs actual Python HTTP from the actual `handleTurn` with a deterministic synthetic native prior result; not a full native upstream or UI test. The live test prints `PHASE4D-LIVE-SHADOW` plus the sanitized trace. Run only on a local Python server configured with the dedicated discovery key. Check 192 prior node tests and 18 new shadow checks; 113 prior Vitest tests plus 3 normal new tests and one opt-in live test. The actual full repository and live endpoint must be tested by the developer.
