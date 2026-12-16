# Phase 4G.6f.2c-R1 — Combined Context Validation

Date: 2026-12-07
Status: combined_context_pass_unscored

## Root cause

VARIABLE-02 failed in both TypeScript modes because
the upstream results endpoint returned 5514 rows
despite the requested 1000-row limit.

The upstream pagination parameters were observed
not to constrain the returned result set.

The existing exactRows schema correctly rejected
the oversized response.

## Corrective implementation

- Introduce exactAvailabilityRows for model availability.
- Preserve the existing scientific exactRows contract.
- Use an exclusive 10000-row availability boundary.
- Reject saturated, invalid or out-of-scope responses.
- Preserve workspace, model and source-unit scope.
- Do not retry or widen the requested scope.
- Preserve previous conversation selections.
- Retain the existing transport and option limits.

## Validation results

- Vitest regression: 28/28.
- Source integrity: 116/116.
- Combined offline validation: 74/74.
- Targeted VARIABLE-02: 28/28 candidate variables
  in each TypeScript mode.
- Combined conversational turns: 39/39.
- Independent sessions: 27/27.
- Verified POST captures: 57/57.
- Verified GET captures: 36/36.
- Candidate agreements: 36/36.
- Candidate mismatches: 0.
- Isolation controls: 3/3.
- Owner readbacks: 18/18.
- Cross-session denials: 18/18.
- SQLite conversation verification: 18/18.
- Runtime audit: 39/39.
- Detected dependency failures: 0.
- Live elapsed time: 114.769 seconds.
- Offline evidence replay: PASS.

## Validated revisions

TypeScript base:
3ce9465c37d9da875bef66f672f3af9955989e1d

Python:
44896879bc34356df234cdfa18f4f17246aa80f7

TypeScript revision kind during validation:
uncommitted_pinned_r1_overlay

Source manifest SHA256:
49ba365b472fd021b0171d07af84859db0593c47448864d25d9e3faac47958f8

Discovery source digest:
198a89a882dfaec3bc7a2d59a77fd7e074cf70c54f253a4eeb43f9bd7ae69a01

## Evidence

Local run identifier:
PHASE4G6F2C-R1-COMBINED.SRTDm8

Raw captures and SQLite databases remain outside Git.

## Scientific limitations

- Official scoring allowed: false.
- Snapshot equivalence verified: false.
- Candidate agreement is not scientific ground truth.
- Source completeness is not independently verified.
- Browser validation was not performed.
- Post-shutdown SQLite verification is not a
  restart or recovery test.
- No active Discovery delegation was expected
  for these native model-availability cases.

## Next phase

Phase 4G.6f.3 — Strict No-data & Entity Preservation.

## Evidence SHA256 checksums

```text
0c3d48535a38b729d0a7c0988e37af833948b9837f51d66188179ce4eac67d81  summary.json
55a216bad028d3641b3d758857e4f8022b60b2f47a94cb45ff11a2e00b2b1b05  capture-summary.json
527abcb96dad7945b9a3d8ef99e24025d9566d87f130637e8e5a7cdb7e01faf6  combined-context-verification.json
8244e23382be6b41488fb3d6079a3559856c42dd1d87ae8cd404a655d90b14f4  context-diagnostics.json
```
