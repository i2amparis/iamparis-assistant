# Phase 4G.1 — Shared benchmark (candidate inventory)

Baseline: local `feature/hybrid-discovery-v1` at `1451e69` (Phase 4F). This patch adds only benchmark assets, no runtime changes. It is a **draft**, not a scored benchmark.

## Design

150 candidates: 15 each model/scenario/variable/region discovery, 10 year discovery, 20 multi-turn, 20 scientific, 10 ambiguity, 10 no-data, 10 scope isolation, 10 fallback/recovery. 140 common cases target the three systems where capability is applicable. The 10 hybrid-only injected-fault cases must be reported separately. Three repetitions would yield up to 1,290 scenario executions (1,260 common + 30 hybrid safety); a scenario can contain multiple requests. Do not mix unsupported capability, infrastructure failure, and wrong answer. Report denominators, coverage and N/A explicitly. Python discovery API alone is not a conversational baseline; a Python adapter must identify which features are genuinely supported. Do not silently emulate missing features using TypeScript.

Prompts are English templates, chosen to avoid inventing dataset labels. Different scientific fixture slots intentionally use the same question structure with different reviewed series. Before execution, bind actual labels, freeze the source snapshot and engine versions, and review all expected results. The shared corpus must be accessible to all common adapters; mismatches are preflight failures, not accuracy outcomes. Use identical input sequences, fresh session per scenario/repetition, independent sessions for `independent_session`, same source snapshot, randomized or counterbalanced run order, and record cold/warm status separately. Fault injection must be test-only and isolated from real service and existing conversations.

## Reference protocol

1. Identify authoritative local raw input files and their format. Record SHA-256 per input and a manifest for multiple files. Use independently implemented extraction from raw inputs, not discovery/assistant outputs. If the source must be transformed, document normalization and check against the actual imported corpus. Do not send secrets or confidential raw data unnecessarily.
2. For each candidate, review wording and bind every placeholder to a known source label or deliberately absent label. For absent combinations, both labels must exist individually and their intersection must be empty. Choose distinct scope-replacement values whose expected outcomes actually differ. Choose scientific slots with real observed values and appropriate units and years; use no interpolation, do not mix units, require nonzero baseline for percent change. Define source missing-value and duplicate handling explicitly; do not aggregate non-additive quantities. If the source cannot support a candidate, replace it with a reviewed case in the same category, not a fabricated answer.
3. Fill each `reference` object as `{ "bindings": {"model": "actual label"}, "source_sha256": "64 lowercase hexadecimal characters", "source_locator": "local source file/manifest and precise rows or policy section", "reviewer": "reviewer identifier", "method": "independent extraction or policy review method", "expected": ... }`. The binding map must exactly match the case. Use structured expectations: exact sets (order-independent, no extras), per-turn sets and retained scope, value/unit/tolerance, direction, or specific allowed behaviors. For behavioral/fault cases, cite the frozen policy/test evidence as applicable; verify expected behavior without deriving it from the candidate's output. `policy_defined` entries require explicit reviewed outcomes. Check ambiguous cases for justified safe assumptions versus clarification; do not hardcode a single answer without reviewing the documented contract. Set `status` to `reviewed` only after review. Keep policy and scientific source references distinct.
4. Freeze reviewed dataset and manifest digests, then set top-level state to `reviewed`. Run `python integration/benchmark/validate.py --require-ready`. This enforces completeness of metadata, not correctness of evidence. A reviewer must independently verify actual source bytes, case semantics, tolerances, and expected results. Adapters/scoring are later phases; this validator never runs the benchmark.

## Local validation

```sh
python integration/benchmark/validate.py
PYTHONDONTWRITEBYTECODE=1 python -m unittest discover -s integration/benchmark -p 'test_*.py' -v
```

Expected: 150 candidates, 0 reviewed, 150 pending; 10 unit tests. `--require-ready` must fail at this draft stage. Phase 4G.1 is not closed until references are reviewed. No source fingerprint has been asserted from raw files by this patch. The previous live trace only confirms one year-discovery response and cannot establish the remaining reference answers.
