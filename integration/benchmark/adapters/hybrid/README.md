# Phase 4G.4 — Hybrid Evaluation Adapter (engineering pilot)

## Boundary

Frozen candidate SHA-256 `7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1`. TypeScript HEAD prefix `3657462`, branch `feature/hybrid-discovery-v1`, clean worktree for launcher and capture. No production source edits, no commits or pushes by the tools. The adapter is a derivative of the validated 4G.3 HTTP client and uses exactly the same common pilot cases, request body, session allocation and raw capture. Native and hybrid run on separate private DBs. The hybrid launcher binds 127.0.0.1:3014 and preflights Python discovery on 127.0.0.1:8000 (the previously validated discovery server). It requires the known local discovery key in the launcher environment; it never includes that key in the receipt. The Python legacy assistant runs separately on 8001. Do not equate the snapshots across these ports. A receipt records declared configuration, not proof of actual routing; actual reply traces/payloads are captured separately.

## Tracks

- Common: 140 cases planned, 170 turns, 145 sessions per repeat. Pilot: six cases, eight turns, seven sessions. The frozen common prompts do not match the current strict active grammar. Zero active traces in this track is therefore expected, not evidence of hybrid benefit. `route_observations` counts captured reply trace presence and structured discovery/error payloads, not an independent routing audit.
- Controlled policy: separate Vitest file installed temporarily next to `turn.ts` **after** the common pilot, using actual `handleTurn`, real verifier and SDK, controlled native result/rows/classifier, mocked discovery transport. One healthy mock control plus FBK-01..10. Synthetic connection refusal and reset throw transport exceptions; timeout waits for the real SDK abort; 503/429 return correlated valid envelopes; fingerprint, malformed JSON and echoed scope exercise fail-closed paths; no-data exercises authoritative no-data; recovery uses a fresh verified fixture after a failure, not a persisted browser conversation. These are engineering assertions, not a network chaos experiment or scientific scores.
- Healthy live control: same controlled native scope, real Python Discovery HTTP on 8000, asserts accepted delegation, exact scope and no native execution/mutation; logs returned years and provenance, does not claim numeric equality. This is not a full browser-generated prior native result. Neither the 10 controlled cases nor the live control have been executed in the package creation environment.

## Offline validation

13 Python mock HTTP tests, four Node launcher/socket tests passed. Frozen dataset SHA and 140/170/145 counts verified using actual frozen archive. Node launcher syntax checked. Actual repository TypeScript/Vitest compilation and policy tests pending. No new server or provider calls in package creation environment.

## Commands

From the TS repo, with `iam-chatbot` activated:

```sh
export PYTHONDONTWRITEBYTECODE=1
python -m unittest discover -s ~/Downloads/phase4g4_hybrid_adapter -p 'test_*.py' -v
node --test ~/Downloads/phase4g4_hybrid_adapter/test_launch_hybrid.mjs
python ~/Downloads/phase4g4_hybrid_adapter/hybrid_adapter.py
```

Terminal A: use a fresh server directory and the previously validated **local discovery** key; it differs from the legacy `/query` credential. Keep the existing servers running. If preflight fails, stop and inspect the configuration; do not rotate credentials or restart blindly.

```sh
IAM_DISCOVERY_API_KEY=local-discovery-only node --experimental-strip-types \
  ~/Downloads/phase4g4_hybrid_adapter/launch_hybrid.mjs "$PWD" \
  "$HOME/Desktop/PHASE4G4-HYBRID-SERVER"
```

Terminal B: same repository, fresh output, no secrets needed by HTTP capture:

```sh
RUN_DIR=$(mktemp -d "$HOME/Desktop/PHASE4G4-HYBRID.XXXXXX")
python ~/Downloads/phase4g4_hybrid_adapter/hybrid_adapter.py \
  --root "$PWD" --receipt "$HOME/Desktop/PHASE4G4-HYBRID-SERVER/receipt.json" \
  --out "$RUN_DIR/result" --live-pilot
```

Only after capture succeeds, install the new test file (no overwrite) at `apps/server/src/turn/benchmark-hybrid-policy.test.ts`, and run:

```sh
pnpm typecheck
IAM_DISCOVERY_API_KEY=local-discovery-only IAM_DISCOVERY_ACTIVE_LIVE=1 \
  pnpm exec vitest run apps/server/src/turn/benchmark-hybrid-policy.test.ts
```

Expected 12 policy tests (one controlled healthy, ten controlled FBK, one live healthy). If one fails, preserve evidence and report actual failure; do not modify active routing to make it pass. No official scoring, no source completeness or numeric snapshot equivalence verified. Raw replies and database remain outside Git. Keep logs and summaries locally; share only after inspecting for sensitive content. No full benchmark, final reference review, or deployment authorized by this pilot.

## Live validation - 2026-12-04

- Common hybrid pilot: 8/8 captured turns.
- Seven independent conversation sessions.
- No active traces in the common pilot, as expected.
- Adapter and launcher tests: 17/17 passed.
- Hybrid policy suite: 12/12 passed.
- Controlled fallback cases: 5/5 passed.
- Integrity protection cases: 3/3 passed.
- Healthy live discovery: 10/10 reference years matched.
- Active routing trace latency: 48 ms.
- Live control uses a controlled native fixture.
- Official scientific scoring remains blocked.
- Numeric snapshot equivalence is not verified.
- Original pilot HEAD guards remain unchanged.

