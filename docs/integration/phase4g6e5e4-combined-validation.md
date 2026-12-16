# Phase 4G.6e.5e.4 — Combined active flags and faults

Test-only extension on `d238567`. No production routing, timeout, capacity, API, benchmark-reference or frontend changes. Synthetic payloads are not scientific references. Official scoring is not authorized.

- Standalone: 192 master/mode/active/explicit flag combinations (2 × 3 × 2 × 16). Eight checks each: five standalone targets, contextual year, legacy native-result year, and a scientific prompt. Expected scope, time, pin, call counts and immutable conversation are asserted. Shadow is tested only for absence of **active** routing, not shadow execution.
- Seven route families × 15 faults, each followed by an explicit healthy call. Legacy transient errors retain native fallback; explicit and contextual failures fail closed. Valid no_data is authoritative. Extra context tests cover changed capability digest and wrong response snapshot. Transport is injected, no actual networking.
- Full-turn Vitest: six explicit/context routes × four faults plus recovery and no_data; native/classifier calls are forbidden. SCI-01 deterministic computation checks 16 explicit flag subsets against a synthetic row. Existing legacy policy and HTTP suites remain unchanged.
- These are sequential controlled checks, not a load test, live API validation, or a full security audit. Recovery is a new caller turn against the same controlled conversation, not an automatic retry.
