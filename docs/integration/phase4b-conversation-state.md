# Phase 4B — owned conversation scope observation

Local baseline `8b7314c`, parent `bbda9ba`; remote contract ancestor `d20e7293abbf8b8a150c70e5473d2a4ad8c172b3`. Python API unchanged at `882c936fc4d183fd45683662519b99d34ce7d090`.

## Implementation

`context.ts` derives evidence from the immediately preceding stored native `result`, not a free-standing draft, browser chart, classifier guess, or previous unrelated turn. It requires the draft, reply filters, plan filters and saved state to agree exactly; no unconfirmed assumed dimensions; a matching result review token is accepted as a nonblocking preview for this read-only observation. Other pending questions remain native. The native `Results.rows()` adapter retains exact non-unit field strings; `canonicalUnit()` may change unit labels, so the bridge never creates a unit filter from the plan. Every selected raw value must have a finite observation in the plan's observed years. This proves membership in the native result only, not membership in the Python cache. No Python snapshot is invented. Zero is finite. The full requested year list is retained as sorted discrete years (up to 12) or an equivalent contiguous range; larger noncontiguous selections stay native. An empty native requested-year list means all. No broadening of any dimension. Filters are cloned.

The `handleTurn` hook computes an observation before native state changes and appends it to the returned trace after the native response. It neither makes network requests nor modifies conversation state. `off` emits nothing; `shadow` and `active` still execute only the existing native path. Only bounded contextual commands are observed. The trace explicitly says no Python request; no keys, raw request or snapshot is stored. Future execution must use the derived scope and response validation, not parse this diagnostic trace.

## Deliberate limitations

Most native results include model and scenario filters, and many contain assumed dimensions. These cannot be automatically removed or deemed confirmed. A year discovery with a fully explicit all-years prior result is the initial eligible path. Model/scenario/study/variable/region discovery is generally constrained in a completed native plan and must remain native until an explicit, evaluated scope-release or catalogue-selection mechanism is implemented. No claim that Phase 4B handles arbitrary discovery or is an active hybrid assistant. Native unit normalization and independent cache snapshots make cross-engine comparison nontrivial. Only immediate prior successful result is supported; an intervening aside, failed query, pending selection, or page chart context invalidates evidence. No database or shared type schema change.

## Verification

43 new isolated context tests, 47 policy tests and 51 SDK tests (141/141) ran on Node 22.16.0. Strict targeted TypeScript 5.8.3 compile passed. Four new Vitest tests exercise the real handleTurn hook; they must run on the full local repo with its installed dependencies (not run in the isolated container). Full local typecheck and existing Vitest regression required. No restart, live API audit, or Python source changes needed at this observation-only stage.
