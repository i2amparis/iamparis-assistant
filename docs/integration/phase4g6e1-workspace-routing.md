# Phase 4G.6d / 4G.6e.1 — Explicit workspace routing

Baseline TypeScript: `6864b5687efc836a9d1e727e304449856e2fa41a`.
Baseline Python: `eec30d506ee66e11fe2b5e591d6054700d2f47dc` (not modified).
Frozen dataset SHA-256: `7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1`.

## Observed root cause

One exploratory full repetition: 170 turns per engine, 509 successful captures
and one Python HTTP 504. Native TypeScript had 89 declared scope mismatches,
88 involving workspace (77 `decarb-potentials`, 11 `buildings-transf`). All 88
inputs use the explicit `In workspace <code>, ...` prefix. In 82 of those 88
turns the trace explicitly records that the classifier chose the requested
workspace but the specialised-study guard rejected it. The hybrid-enabled run
had the same scope classifications and no active traces in the common track.
These are scope diagnostics, not a count of confirmed data leakage.

Baseline code (line numbers refer to the unmodified export):

- `apps/server/src/tools/catalog.ts:120-124`: the raw workspace code is the
  option ID; label is a human-readable title and detail combines project and code.
- `apps/server/src/tools/curation.ts:34-36`: `namesStudy` checks curated phrases
  or general-study membership, not a literal code declaration.
- `apps/server/src/turn/turn.ts:455-492`: `decide` tries curated phrases and
  accepts study predictions only when `namesStudy` or title matching succeeds.
  `matchOption` checks label/phrase/detail words, not the standalone option ID.
- `turn.ts:795-813,1801-1810`: an unresolved study defaults to World/EU or the
  current chart. Thus correct raw-code classification can still be discarded.
- `turn.ts:1086-1095,1105-1142`: region recovery searches other studies and can
  switch to one of them. This is an independent risk for explicit scopes.
- `turn.ts:1592-1609`: the study-contents shortcut queries only a workspace, not
  the explicitly named scenario/model/region/year/variable. Fixing study
  selection alone cannot make filtered discovery correct.

## Change

Recognize the narrow literal grammar `In workspace <code>, ...`,
`workspace: <code>, ...` or `workspace_code=<code>, ...` against the real
workspace catalogue. A single quoted code is accepted; raw codes are case
sensitive. Unknown or compound declarations in these forms produce a native
error before native results/classifier calls; old state is preserved. The
prefix is not spelling-repaired. A valid exact study is selected before
curation/classification, and an analysis draft records `lockedWorkspace`.
Explicit new workspace requests bypass pending-choice interpretation; explicit
workspace UI selections update the lock. Region recovery is restricted to that
workspace when the draft is locked. Recognizable unresolved referential
follow-ups clarify rather than silently default to a different study. An
explicit chart request with a mismatching open chart is rejected.

Only simple unfiltered catalogue questions use the existing studyContents
shortcut. Filtered explicit questions remain on the existing native route;
filtered referential catalogue follow-ups in locked drafts require clarification.
The shortcut still uses the legacy distinct API and may show a preview; it is
not a finite-observation discovery implementation. No active hybrid grammar,
SDK, Python source, frozen reference, source data, or model configuration changed.

## Other findings / next patches

- Python `query_plan.py:128-151,306-338` treats broad `what`/`which` language and
  dimension mentions as availability; `manager.py:6117-6120,6203-6213` enters
  availability answers ahead of the normal numerical path. This explains the
  observed scope-filtered variable availability route in 12 scientific cases;
  the exact intent correction still needs testing with the full Python repo.
- TypeScript `turn.ts:120-121,1734-1737` accepts model-explanation keywords
  (including `what is`) ahead of numeric resolution and calls `modelByName`.
  A model named as a data filter can be mistaken for the subject of a profile.
- `resolve` also drops unsupported dimension choices, may assume alternatives,
  and uses a preview rather than a fully structured catalogue answer. Exact
  model/scenario/variable/region/unit/year binding remains a separate patch.
- Numerical interpretation and arithmetic (including the incorrect SCI-18
  maximum) are not corrected here. Preserve all original capture evidence.

## Validation and release boundary

Local exported-source validation: 12 dependency-free Node tests, strict helper
typecheck, syntax transpilation of changed TS files, exact-prefix replay of the
88 historical mismatch inputs (88/88). These test selection, not end-to-end
accuracy. Ten additional Vitest handleTurn fixture tests and full repository
regression tests must be run in the actual repository; the export omitted
config, Jev, hybrid SDK, several catalogue JSON files, package dependencies,
and storage/server code. Persistence of the new optional draft field must
also be checked in the complete repository. No production deployment approval.
Official scoring remains blocked; references are candidate-only.
