# Phase 4G.6f.2a — Native exact model availability

Baseline TS: 3dfde9a5c12749ff3b85a4bd6040e36ac52f844c. This patch is a shared native path (Native TS and Hybrid-enabled TS), not a new Python Discovery delegation. The v1 schema requires workspace, variable and region except the target dimension; model-only scopes cannot satisfy it. No API schema, active flag, LLM or probability threshold changes.

## Contract

* Strict English: `In workspace <exact code>, Which <variables|regions|scenarios|years> are available across all source units for model <exact name>?`
* One immediate `And which <variables|regions|scenarios|years> are available for the same model?` after a successful explicit answer. Reparse server-owned prior user text; require matching exact reply filters and accepted native policy trace. Never infer from offered choices, chart, unrelated history or drafts. No chained reference, no data selections created. Previous draft/pending choices remain unchanged. No usable scope or a competing chart means clarify without any lookup.
* `exactRows` only, scoped by workspace and model, with finite observation availability (zero and negative allowed; null excluded). Require every returned row to match both filters exactly. Invalid rows, missing adapter, transport error, a full 1000-row page or >500 options fail closed. No wider lookup. No-data describes the returned scope only and cannot establish reusable successful context. Use source labels without aliases or normalized units.
* Source completeness is not independently verified; bounded rows may be incomplete even below the limit, no snapshot pin, no equivalence claim. Native source and cached Python source are not assumed equal.

## Scope and evidence

The frozen model-only grammar covers SCENARIO-02, VARIABLE-02, REGION-02, YEAR-02 and first turns of CTX-05/09/13/17; their four second turns match the follow-up grammar. This is deliberately not a generic arbitrary-context solution. Python routing and other same-scope grammars remain unchanged. Large model scopes can fail safely at the page limit.

The 31 standalone tests include reference-derived synthetic rows (not measurements), malformed/out-of-scope responses, null/finite values, serialized prior messages, no leakage, no classifier fallback and existing active route eligibility. Six new Vitest integration tests execute `handleTurn` with controlled rows and no classifier. Run the entire existing regression suite, build and typecheck locally.

The optional live-source check uses exactly two native Results lookups (decarb-potentials/ATOM and OSeMOSYS-GR). It stores the adapter's parsed rows (not raw HTTP bodies) and hashes, then executes 16 real handler replays across the two routing modes using those same rows, no network/LLM during replay, with exact comparison to four frozen two-turn candidate references. A source change or failure blocks the check; not a benchmark, no official scoring. HTTP/SQLite persistence validation and Python correction are still pending. Do not reuse the previous guarded probe without adapting its commit/source guards.
