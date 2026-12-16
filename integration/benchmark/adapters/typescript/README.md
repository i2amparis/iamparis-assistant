# Phase 4G.3 — Native TypeScript assistant evaluation adapter

Engineering pilot, not scientific scoring. The adapter is a Python standard-library
HTTP harness **targeting the TypeScript assistant**; the same language as the previous
capture client avoids introducing a second HTTP-client stack. The assistant itself is
not replaced, mocked, or modified by the live pilot.

## Preconditions and isolation

- TypeScript repository at `7a53efd`, branch `feature/hybrid-discovery-v1`, clean worktree.
- Frozen candidate-v2 SHA-256 exactly
  `7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1`.
- Installed repository dependencies and Node with TypeScript stripping support, as
  used in earlier Node checks. Existing native provider/data configuration must work.
- `launch_native.mjs` imports the repository's real `apps/server/src/index.ts`.
  The launch wrapper sets PORT=3013, a fresh external DATABASE_PATH, and six
  hybrid-related flags to off; it constrains Node TCP listen to 127.0.0.1:3013
  with a process-local listener guard. It records a receipt after the socket binds
  and verifies the isolated DB exists. It does not edit the repository or connect
  to an existing conversation DB. It rejects unexpected listen signatures.
  This startup method has been tested with synthetic Node sockets, not the actual
  repository entrypoint. A non-Node/Bun entrypoint or different loader may require
  a verified startup adjustment. A receipt is launch evidence, not independent
  attestation of every internal runtime setting.
- Do not copy the Python .env or pass a Python API key to the TypeScript assistant.
  Native data and classifier providers may contact external services and incur costs.
  Leave the Python server on 8001 alone. No production service or cache changes.

## HTTP contract and capture

Based on the earlier repository benchmark client: POST `/api/conversations` with
`{}` and a fresh `X-IAMPARIS-Session` UUID, then POST
`/api/conversations/{id}/turn` with `text` and `context: {path: '/results'}`.
The create response must have a unique ID, and the turn response must have a final
structured reply (`kind`, `text`). If a conversation ID is echoed, it must match.
For a follow-up, message history must grow. A non-null structured `discovery`
reply is unexpected in the native track. A separate fresh browser session and
conversation is created for both turns of each independent-session SCP case.
These are transport/response-shape checks, not independent semantic validation
of the assistant's scope or state.

The dry run plans 140 common scenarios, 170 turns, 145 sessions per repetition;
10 hybrid-only scenarios are excluded. Live pilot is limited to the exact same
six cases as Phase 4G.2, eight turns and seven conversations. Seven creation
requests plus eight turn requests, 15 POSTs total. No retries, one-second pause
between captured turns, 180-second socket timeout (not a total wall-clock deadline),
16 MiB response limit, loopback only, no redirect or proxy. A failure stops the
pilot, retaining partial evidence. An HTTP 200 assistant answer, including a
no-data or application-level error answer, is not a correct answer by default.

A fresh external private output directory retains `sessions.jsonl`, `turns.jsonl`,
raw response bytes with SHA-256, and `summary.json`. Turn latency excludes
conversation creation, whose latency is retained separately. No expected values,
references, or scores are sent to the assistant. The constant page context is a
UI input, not a reference hint. The provisional finite-availability instruction
is not injected, consistent with the Python pilot. Structured data, trace, scope
and source metadata are preserved exactly as returned, not inferred. No official
scoring, no numeric snapshot equivalence, and no scientific reference approval.
Raw responses can contain sensitive material; inspect locally before sharing.
Only the sanitized summary and terminal capture log are needed initially.

## Commands (from the TS repository root)

```sh
export PYTHONDONTWRITEBYTECODE=1
python -m unittest discover -s ~/Downloads/phase4g3_typescript_adapter -p 'test_*.py' -v
node --test ~/Downloads/phase4g3_typescript_adapter/test_launch_native.mjs
python ~/Downloads/phase4g3_typescript_adapter/typescript_adapter.py
```

Terminal A (keep open while running the pilot):

```sh
node --experimental-strip-types ~/Downloads/phase4g3_typescript_adapter/launch_native.mjs \
  "$PWD" "$HOME/Desktop/PHASE4G3-NATIVE-SERVER"
```

Expect `NATIVE BENCHMARK SERVER READY` and `receipt.json`. The server directory
must not already exist. If startup fails, inspect the safe error locally; do not
retry blindly, remove data, or terminate unrelated servers. Use a fresh directory
for any later explicitly approved attempt, with the matching receipt path.

Terminal B:

```sh
RUN_DIR="$(mktemp -d "$HOME/Desktop/PHASE4G3-TYPESCRIPT.XXXXXX")"
python ~/Downloads/phase4g3_typescript_adapter/typescript_adapter.py \
  --root "$PWD" --receipt "$HOME/Desktop/PHASE4G3-NATIVE-SERVER/receipt.json" \
  --out "$RUN_DIR/result" --live-pilot
```

The receipt is checked against the current local Git HEAD and native flags, and
the PID must still exist. The launcher receipt and local DB must correspond to
this test run. Keep both until evidence review. Do not commit raw responses,
SQLite DBs, secret files, or logs. Installation into Git occurs only after the
live engineering pilot is validated.

## Offline validation

13 Python mock HTTP tests passed. Four Node tests of loopback argument handling
and a real local socket passed. Actual frozen dataset hash and planning counts
verified separately against the existing Phase 4G.1 ZIP. No actual TypeScript
assistant/provider call has been made in the artifact creation environment.

## Live pilot validation — 2026-12-04

- Real native TypeScript assistant, port 3013.
- Hybrid routing disabled.
- Isolated SQLite database.
- Six scenarios, eight captured turns.
- Seven captured conversation sessions.
- No execution interruption.
- CTX-01: observed workspace scope mismatch.
- Official scientific scoring remains blocked.
- Numeric snapshot equivalence is not verified.
- Raw responses and database remain outside Git.
- Original pilot HEAD guards remain unchanged.

