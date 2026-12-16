# Phase 4G.1e — frozen candidate baseline, revision 2

This package freezes the exact reconciled candidate JSON (SHA-256 recorded in
`review-register.json` and `SHA256SUMS`). It is a reproducible engineering
checkpoint for Phase 4G.2–4G.5 adapter/scorer development, **not** a reviewed
scientific benchmark. The original `integration/benchmark/scenarios.json` and
its validator remain untouched. Candidate v2 uses its own format.

## Methodological decisions

- 140 common scenarios, 10 hybrid-only faults; healthy active control is separate.
  Three repeats yield at most 1,290 scenario executions excluding controls and setup.
- The provisional common availability definition requires a finite real numeric
  observation in the requested scope and time selection; zero and negative values
  qualify, null/nonfinite/boolean values do not. Catalogue membership is distinct.
  Use the same rule across engines, preserving user turns; record the shared
  instruction separately and do not alter active-router follow-up grammar.
- Keep exact source labels, units and raw numerical references. Scientific scoring
  tolerances and rounding policy require review before official scoring; do not
  treat the cache-comparison tolerance as the answer-scoring tolerance.
- Each scenario/repetition starts a fresh conversation. Independent-session tests
  use separate session IDs. Record actual route, unsupported capability,
  infrastructure errors, source mismatch and wrong answers separately.
- Faults require isolated controlled injection, verified native setup and a
  healthy active control. The common prompts have no exact active-grammar match;
  common scores alone cannot measure the contribution of hybrid delegation.
- Snapshot ID and source digest are not a content hash of the full dataset. Keep
  the 49 out-of-contract discovery cases separate from direct-v1 service results.

## Evidence and gate

All ten input report/template hashes were checked against the available files;
20 scientific expectations were recomputed from reported fixture values; all
130 finite option projections were compared with the report. 106 have raw-row
projection evidence in that audit, and 24 do not. The 47 referenced raw response
bytes remain on the local Mac, not in this package. The installer checks their
hashes against the existing discovery folder, but that does not prove completeness
or scientific correctness. The earlier 24/25 live agreement and 25/25 retrospective
semantic agreement are distinct. Numerical runtime equivalence remains unverified;
51 series / 248 differences reproduced by Pandas serialization remain a finding.
The convenience sample covers three workspaces, with imbalanced representation.

All 150 final reviews remain pending. The register is a review inventory, not
an approval. The finite rule is selected provisionally for engineering work.
No official scoring or acceptance thresholds may be applied to this revision.
A future reviewed release must resolve or explicitly bound source coverage and
numeric equivalence, review case semantics and scoring rules, and pass an
independent approval gate. Do not silently drop unsupported cases or mark them
as correct. `--require-ready` intentionally exits nonzero on this candidate freeze.

## Local installation (read-only checks, then additive copy)

From the TS repository root at the recorded baseline HEAD and branch, run:

```sh
export PYTHONDONTWRITEBYTECODE=1
python -m unittest discover -s ~/Downloads/phase4g1_freeze_v2 -p 'test_*.py' -v
python ~/Downloads/phase4g1_freeze_v2/verify_freeze.py \
  --repo "$PWD" --evidence "$HOME/Desktop/PHASE4G1-DISCOVERY" --install
```

A successful install adds only `integration/benchmark/freeze-v2/`. Existing
files are not overwritten. If the destination already exists, omit `--install`
and run the installed verifier. No network, server, secrets, cache refresh,
commit or push. Installation is not itself a review or a benchmark execution.
