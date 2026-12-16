# Phase 4G.5 — Exploratory scoring engine

Standard library only; reads historical captures, no server requests, no API credentials, no writes to the input evidence or production repositories. This is the first offline scoring layer, deliberately restricted to the three completed pilots, not yet the full-run runner. It requires the TypeScript integration branch at `1df3439` and the exact frozen candidate v2 dataset SHA-256. It cannot authorize official scoring.

## Run

From the integration `iamparis-assistant` root, run `python -m unittest discover -s <package-directory> -p 'test_*.py' -v`, then:

```sh
python <package-directory>/scoring_engine.py --root "$PWD" \
  --python "$HOME/Desktop/PHASE4G2-PYTHON.KQoAsN/result" \
  --native "$HOME/Desktop/PHASE4G3-TYPESCRIPT.w9tCu6/result" \
  --hybrid "$HOME/Desktop/PHASE4G4-HYBRID.7YsAfi/result" \
  --policy "$HOME/Desktop/PHASE4G4-POLICY.log" \
  --out <fresh-directory-outside-repositories-and-inputs>
```

All original pilot directories must remain intact. Reads the complete turns.jsonl, summary.json, raw response files and, for TypeScript, sessions.jsonl and creation responses. Verifies 24 turn and 14 creation raw file hashes against the capture records, raw/parsed JSON agreement, exact prompt sequence, original engine HEAD prefixes, session/reset layout, history growth, engine flags in the reported launch receipts and status/counts. This checks internal evidence consistency, not independent attestation of the servers or an authenticated record of every HTTP request. Limits each input file to 16 MiB. Stops on invalid or incomplete inputs. It does not rerun or repair anything. The policy log parser checks the complete reported 12-test suite, 10 fault marker codes/call counts, healthy mock, and live control option set against YEAR-10; it is not an independent rerun or proof of a universal fault guarantee.

## Output

- `scoring-summary.json`: aggregate diagnostic statuses, sample p50/p95/p99 turn latency (nearest rank), policy summary and explicit blockers.
- `turn-diagnostics.json`: per-turn status, observed scope and draft mismatch fields, provenance presence, route markers, response hash and latency.
- `review-queue.json`: candidate reference and per-turn diagnostics for human review, never sent to any assistant. No automatic final review promotion.

Exact option comparison is only enabled for a typed discovery payload with a comparable target, exact explicit filters, all years, valid ok/no_data layout and a structured provenance marker. It compares unique exact raw strings, with counts, precision and recall. Time-filtered cases and text/facts previews remain review_required; a facts list or clarification options is not evidence of a complete discovery answer. No unit conversions or case folding. A draft mismatch is reported separately from a response scope mismatch; neither is automatically a confirmed returned-data leak. Additional fields are diagnostics, not automatically a violation. Scope fields can be incomplete or absent. Provenance presence does not establish correctness. The numeric comparator is a separately tested proposed primitive (relative 1e-6, absolute 1e-8, exact units); it is not invoked on legacy prose or source result rows as if they were the assistant's final answer. Direction, extremum, semantic ambiguity, context accuracy and no-fabricated-value checks require reliable extraction and review. All result metrics are exploratory, including any exact candidate match. No composite score or ranking.

## Validation and limits

20 synthetic unit tests passed in the authoring environment, including capture verification for all three adapter schemas, tampering, session reuse, preview handling and blocked official scoring. The exact frozen dataset was checked and references parsed for all 170 common turns. The two uploaded real CTX-01 responses and actual Phase 4G.4 policy log were checked separately. The complete 38-file local capture audit has not yet been executed. Candidate references remain unreviewed; availability instruction was not delivered to the pilots, source completeness and runtime numeric equivalence are not established. The controlled policy suite is a separate track; do not aggregate it with common-answer accuracy. Eight latency samples per engine are descriptive only. Full-run scheduling, validated semantic extraction/review interface and approval gate are necessary before official comparative scoring.

## Local pilot validation - 2026-12-04

- Unit tests: 20/20 passed.
- Raw response integrity: 38/38 verified.
- Assistant response captures: 24/24 processed.
- Python, native TypeScript, hybrid-enabled: 8 turns each.
- Scope mismatches: Python 0, TypeScript 4, Hybrid 4.
- Missing and incomplete scope evidence remains unscored.
- Draft mismatches: TypeScript 5, Hybrid 5.
- All 24 answers require semantic review.
- Controlled fault markers: 10/10 reported pass.
- Live control reference years: 10/10 match.
- No official accuracy or ranking.
- Original pilot HEAD guard remains unchanged.
- Raw evidence and reports remain outside Git.

