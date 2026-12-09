# Phase 4G.6f.3 — Strict no-data and entity preservation

Date: 2026-12-07
Status: `combined_diagnostic_review_accepted_unscored`

## Baseline and corrective changes

The baseline diagnostic captured 30 turns across Python Legacy, TypeScript
Native and TypeScript Hybrid. It exposed scope widening and entity
substitution in availability requests. NOD-06 returned OSeMOSYS-GR
observations for an ATOM request in both TypeScript modes. In NOD-10,
a year key was incorrectly treated as evidence of available observations.

The separate source probe reported 117 ATOM rows with 2035 keys, all
117 null at that year, and no finite observations for 2035. ATOM had no
finite rooftop-investment or BAU_CL1 series; OSeMOSYS-GR had four
finite rooftop-investment series and no finite THE_NETHERLANDS series.
These are bounded source observations, not proof of snapshot equivalence.

R1 extends the deterministic model-scoped availability route with
a single explicit restriction (model/scenario/variable/region/year
as supported by the grammar). R2 adds explicit single-entity
availability, including invalid-year handling, and generalizes
Python response provenance to scopes without a model anchor.
Exact finite observations are required; zero is valid, null is not.
Source failures fail closed rather than triggering wider searches.
No frozen reference is modified.

## Validated source revisions

- TypeScript base: `b1f11deeefa80555424dd25c3e7a0e8bcb272aa1`
- Python base: `44896879bc34356df234cdfa18f4f17246aa80f7`
- Revision kind: `uncommitted_restricted_r1_r2_overlay`
- TypeScript source files: 149; Python source files: 88.
- Source pins SHA256: `f92a277fc9debd1772cefbc90c6e888f6f94b2a453c1f5223e1ce728eeb0fdd2`
- Overlay manifest SHA256: `ebe0bdfec7c5615974ab90a5fd2e464d3be3d1cfb8495a328a5fef524afc5b59`
- Discovery source digest: `198a89a882dfaec3bc7a2d59a77fd7e074cf70c54f253a4eeb43f9bd7ae69a01`

Approved application/test paths: five TypeScript, six Python.
The pre-existing Python `docs/eval_feedback_candidates.jsonl` modification
is excluded from the corrective change.

## Validation

Local regression reported: 495 Node standalone tests passed before the
test-only Draft fixture correction; TypeScript typecheck and selected
Vitest integration tests passed after correction; Python regression 385/385;
final combined overlay verification 237/237.
R1 and R2 targeted diagnostic acceptance: 15/15 each, with successful
local evidence replay reported for both.

Combined run: `PHASE4G6F3E-LIVE.jwoCl6`.
Runner status: `combined_r1_r2_capture_verified_unscored`.
Elapsed: 249.789 seconds; 24 cases, 96 turns,
72 separate sessions, 144 verified raw POST response files.
Runtime audits: 96/96; all HTTP 200; no detected dependency failures.
Review and runtime-audit response hashes agree on all 96 unique
engine/case/turn keys. The uploaded review ZIP passes integrity checking.

| Category | Python | Native TS | Hybrid TS | Total |
|---|---:|---:|---:|---:|
| Frozen NOD | 10/10 | 10/10 | 10/10 | 30/30 |
| Frozen VARIABLE-02 | 1/1 | 1/1 | 1/1 | 3/3 |
| Frozen CTX-05/09/13/17 | 8/8 | 8/8 | 8/8 | 24/24 |
| Supplemental single-entity positives | 5/5 | 5/5 | 5/5 | 15/15 |
| Supplemental restricted positives | 2/2 | 2/2 | 2/2 | 6/6 |
| Supplemental 3-turn context controls | 6/6 | 6/6 | 6/6 | 18/18 |
| Total diagnostic acceptance | 32/32 | 32/32 | 32/32 | 96/96 |

The frozen candidate subset is 57 turns; the supplemental subset is 39
turns. These are diagnostic results, not official benchmark scores.
Observed statuses: 54 ok, 33 no_data, 3 invalid_filter, 6 unresolved_scope.

### Positive controls

The three engines agree on the following finite-series counts in
the returned/loaded data (not independently established total counts).

| Scope | Finite rows per engine |
|---|---:|
| ATOM | 117 |
| BAU | 77 |
| Housing Electricity Demand | 13 |
| THE_NETHERLANDS | 65 |
| 2030 | 401 |
| OSeMOSYS-GR + rooftop investment | 4 |
| ATOM + 2030 | 117 |

VARIABLE-02 returns all 28 expected candidate variables in each engine.
All eight frozen context turns per engine match their option sets and scope.
In NOD-10 Python reports 117 matched rows and 0 finite rows.
All three engines reject year 9999 as invalid_filter.

### Context and scientific control

The two three-turn supplemental controls per engine show that a
no-data response does not authorize an implicit same-model availability
follow-up. All six final follow-ups ask for explicit workspace and model
rather than reusing a stale or unsuccessful availability scope.

The SCI-04 control returns 1441 ktoe in 2018 for ATOM / BAU /
Housing Electricity Demand / GREECE in all three engines.

### Evidence and limitations

- Official scoring allowed: false.
- Snapshot equivalence verified: false.
- Source completeness independently verified: false.
- The raw HTTP files and private logs/databases remain local; the
  uploaded ZIP contains the review and summaries, not the original
  raw files. Local replay is required to independently verify those.
- All 64 exposed TypeScript conversation states are empty in this run.
  The controls therefore do not establish preservation of a nonempty
  persisted draft; Python persisted state is not independently read back.
- Both TypeScript modes show zero classifier decisions and no active
  Discovery traces. These cases do not test active Discovery delegation.
- The implemented grammars do not establish universal free-form
  entity protection, multi-model/region comparison completeness,
  or all general scientific no-data routes. These remain explicit
  limitations for evaluation reconciliation.
- Candidate agreement is not scientific ground truth.
- Do not interpret the single-run timings as a performance benchmark.

## Evidence SHA256

Review ZIP (local, outside Git):
`fabf9844414e918628c7f5d398ec83265c418d5dd654643c88307133f65e7f7b`

```text
16338d42ea91a34626ce779f3f0d8fa035b290909f56a98ad331eca1d849cb1c  summary.json
8ee3ed1f7fbcb4ff29251723ef4912d6ab15af347e45e0a98968368f417c93cf  capture-summary.json
7455ab8231139db95da64b025337386bee9fec51259f903348a06dcaaff55a13  combined-review.json
692d40ea702f466a6699aeb4bbb045cdda35f77c423eab7347da6f050782f3cc  runtime-audit.jsonl
4620e43695a525399f541ad5333714585556abae849aa139a359480e5a1ee1f5  combined-diagnostic-review.json
```

The diagnostic review record is a separate derivative of the captured
review, not a modification of the runner's `combined-review.json`.
Preserve the original evidence and local replay output outside Git.

## Next phase

Record both corrective changes with the evidence documentation, then
proceed to Phase 4G.6f.4 evaluation reconciliation. Resolve or explicitly
account for remaining general-route and snapshot limitations before
official comparative evaluation.
