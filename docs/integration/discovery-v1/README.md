# IAM PARIS — Discovery API contract v1.0

Status: proposed integration contract, validated against examples; no endpoint or router is implemented by this package.

## Baselines

- Python: `576d8b96985a4bfec1566328de2ddea165c828e3` (`feature/phase0-benchmark-improvements`). Existing `QueryRequest` accepts query/session/reset; `QueryResponse` exposes rendered answer, data_scope and provenance but no canonical typed numerical rows. Existing `/query`, `/health`, `/status`, `/monitoring` remain unchanged in Phase 1.
- TypeScript: `cafce62424a7c3ed6ff080d79bf539a909cdae1a` (`main`). `apps/server/src/shared/types.ts` already has `Filters`, `ResultRow`, `Plan`, `Reply`, and client action types. `apps/server/src/app.ts` owns authenticated browser conversations and serializes turns. No changes to those types or handlers yet.

## MVP boundary

The TypeScript assistant owns user identity, conversation, pending options, and page context. Python is a server-to-server, read-only discovery service. No prompt, session ID, history, free-text classifier, chart, or numerical table parsing crosses this boundary. The discovery endpoint returns actual available raw dimension values and counts, not data-series values. Numerical query and scientific explanation endpoints are deferred until the discovery slice is validated. Legacy `/query` remains independently available.

## Planned HTTP interface (Phase 2)

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/discovery` | Scoped availability projection |
| GET | `/api/v1/capabilities` | Supported contract and build digest |
| GET | `/health` | Existing public readiness |
| GET | `/status` | Existing authenticated detailed readiness |

Discovery and capabilities require a configured server-side `X-API-Key`, reject absent/wrong keys, and fail closed if the service key is not configured. Do not send this key to browsers or log it. Keep the service on a private network/loopback or authenticated TLS connection. Content-Type application/json; enforce request-size and deadline limits. Do not expose raw stack traces or source paths. Existing legacy API authentication behavior is not changed by the contract.

## Request

`discovery.request.schema.json` (JSON Schema Draft 2020-12) is normative, with these semantic requirements. `request_id` is an opaque lowercase UUID chosen by the trusted client for correlation; it is not an authentication credential. One target only: workspace_code, variable, region, modelName, scenario, year. Every non-target member of workspace_code/variable/region is required. Target dimension cannot simultaneously be filtered. Filters are AND across dimensions, OR within a dimension, exact case-sensitive raw identifiers. One explicit workspace unless projecting workspace; no alias, model version, family, scenario-family or default-region substitutions. At most 12 values per non-workspace filter. Unknown exact values return no_data, never a broader query. A client that has only a display label must resolve it through trusted raw catalogue data or ask the user; it must not guess. `years` is required: all, ascending distinct discrete years (1–12), or inclusive range with start <= end. Year projection requires all. Nonfinite, boolean and missing year values are not observations. Zero is a valid observation. Scope narrowing is explicit, never based on conversational history in Python.

## Response and source semantics

`discovery.response.schema.json` is normative. HTTP 200 with status ok or no_data. Echo schema_version, request_id, target, filters and years unchanged. No_data has no options and count zero. `value` is the exact raw selectable dimension value; `label` is for display only, may be identical; do not use labels as identifiers. Year options are four-digit strings (1900–2999) to align with the existing TS Plan years. Unique options sorted by raw UTF-8 byte order (year ascending). Each option counts distinct complete raw series keys `(workspace_code, variable, region, modelName, scenario, unit)` with at least one finite observation satisfying filters and time selection. For year projection, each option counts series reporting that year; counts may overlap across years. All other targets partition the total matched series. Duplicate identical observations collapse by series/year; contradictory values within the selected scope fail with SOURCE_CONFLICT, not arbitrary selection. Rows with incomplete required identity fields are excluded; their exclusion must be observable in internal monitoring. No implicit unit normalization/conversion; exact unit filters only. Do not equate count of raw records with count of distinct series. If >500 options, fail SCOPE_TOO_BROAD, ask to refine; no silent truncation. No numeric extrema or cross-series arithmetic in discovery.

Provenance includes `snapshot_id` (opaque UUID assigned to the immutable loaded results generation; not a cryptographic dataset hash), nullable cache_timestamp, runtime source_digest SHA-256, matched_series_count. The startup source manifest must be extended to include actual new service modules and contract schema in Phase 2, and incomplete manifest means not ready for v1. Subsequent requests may pin snapshot_id; mismatch returns SNAPSHOT_CHANGED, HTTP 409, no data. Restart/refresh may change snapshot ID. Never imply matching timestamps guarantee identical datasets between TS live API and Python cache. The existing 17-file manifest is not a full build/dependency attestation. Display cache timestamp to the user where relevant.

## Errors and recovery

Use `error.schema.json` and `error-status.json`. Every v1 error, including validation/authentication failures, uses this shape; request_id null if absent/untrusted. INVALID_REQUEST is 400; HTTP 422 SCOPE_TOO_BROAD is a valid but overly broad scope. Only RATE_LIMITED, NOT_READY, DEADLINE_EXCEEDED may be marked retryable; other codes false. No automatic retry for this MVP; callers may start a fresh read-only request after explicit recovery. A timeout does not commit any conversation state on Python. The TypeScript client validates the response schema AND semantic invariants before using it. Failure is explicit and must not silently broaden the scope or replace a missing result with an unrelated numerical result. Existing TS behavior is unchanged when feature flag is off. No_data is a valid answer, not transport failure.

## Planned TypeScript mapping (Phase 3)

Server-only adapter (not a browser fetch), explicit enable flag default off, internal base URL/key and bounded timeout. Validate JSON shape and cross-field invariants using Zod or equivalent; no additional external dependency mandated here. Map validated `options.value` to server-owned option IDs and `options.label` to text; use existing `Reply` only after a mapping test. Do not build `Plan.rows`, chart actions, arbitrary URLs or numerical claims from availability counts. Keep user-owned conversation state in TS; a discovery selection updates exact raw filters. For shadow evaluation, do not persist Python-derived answers to user state or run requests on unsupported intents. Default fallback is native TS for nondelegated intents; do not substitute a different scope on delegated no_data.

## Validation and release gates

Phase 1: schema checks, positive/negative fixture validation, identical copies in both repos. `python verify_contract.py` (development dependency jsonschema>=4.18,<5). These are offline contract tests, not API/engine tests. Fixtures are illustrative; model identifiers and context correspond to the Sprint 4 audit but dummy UUID/digest are not runtime provenance. Year example is synthetic and does not assert only two years exist upstream.

Phase 2: implement stateless service using loaded immutable cache, add fixtures for missing/zero/NaN, exact study/model/scenario/region/year, duplicates, conflicts, bounds, over-limit, snapshot drift, auth and readiness. Verify `/query` regression and independent raw-cache discovery counts. Phase 3: TS client and contract parity, no browser exposure. Phase 4: feature-flagged shadow then opt-in discovery routing; independent holdout and paired comparison with baseline. Phase 5: staging load/security, deployment and rollback. No production deployment until reviewed. The broad comparative evaluation remains open; 60/60 known live/regression tests and 4/4 selected cached cells do not establish global accuracy.

Canonical copy lives in Python repository `docs/integration/discovery-v1/`; TS mirrors the same directory. Check byte-identical copies before Phase 2. Changes to required fields, interpretation or enum semantics require explicit version review; never silently change v1 behavior. Schema validation alone does not establish semantic or live correctness.
