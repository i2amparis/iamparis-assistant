# Phase 4G.2 — Python legacy-query adapter (engineering pilot)

Uses the committed candidate-v2 dataset at TS HEAD 3450028, branch
feature/hybrid-discovery-v1, and checks Python HEAD eec30d5. The on-disk
candidate hash must match exactly. Dry run plans all 140 common cases,
170 turns and 145 fresh conversations per repeat; 10 hybrid-only cases
are excluded. Five independent-session scope cases use separate sessions
for both turns. Live mode intentionally permits only the six named pilot
cases, eight turns and seven sessions, once. No production edits or scoring.

The local `/query` contract is based on the earlier benchmark client:
POST query, session_id, reset_session; X-API-Key from IAM_BENCH_API_KEY;
JSON response with string answer and session_id. Live pilot compatibility verified on 2026-12-04. A server-assigned fresh ID is accepted if
not previously used; subsequent turns must return the same ID. No retry.
Stop on the first HTTP/transport/response-contract/session error, retaining
partial evidence. An HTTP 200 answer is a capture, not a correct answer.
No redirect or proxy. Fixed loopback endpoint port 8001, 180-second socket
timeout (not a total wall-clock deadline), 16 MiB response limit, one-second
pause. The local server may itself contact upstream data or LLM services.
Use a dedicated local test server, not a production conversation session.

Full parsed responses and exact bounded response bytes are saved in a new
private output folder outside the repositories. No request headers/key are
recorded by the adapter. Responses may contain sensitive information or
server diagnostics; inspect locally before sharing. Only send the summary
and terminal log initially. The source commit check identifies local files,
not the actual running server process. The raw payload retains any available
route, data_scope and provenance; absence is not filled by inference.

The provisional common finite-availability instruction is NOT delivered via
this legacy endpoint, because no dedicated instruction field has been
verified. The original frozen turns are kept verbatim. This pilot is therefore
not suitable for official comparative scoring; a shared instruction policy,
source review, numeric equivalence, and official review gate remain open.
The adapter does not send references, expected scopes or scores to the engine.
The adapter is retained in Git as the validated engineering pilot.

## Run
From the TS repository root, after activating iam-chatbot:

```
PYTHONDONTWRITEBYTECODE=1 python -m unittest discover -s ~/Downloads/phase4g2_python_adapter -p 'test_*.py' -v
python ~/Downloads/phase4g2_python_adapter/python_adapter.py
```
Set IAM_BENCH_API_KEY to the configured legacy Python query key privately.
Run with `--live-pilot --out` and a fresh output folder on Desktop; see chat.
No key should be passed as a command-line argument or included in an upload.


## Live pilot validation — 2026-12-04

- Endpoint: localhost:8001/query
- Six scenarios, eight captured turns.
- Seven planned independent sessions.
- Ten offline unit tests passed.
- No execution interruption.
- Official scoring remains blocked.
- Numeric snapshot equivalence is not verified.
- Raw responses remain outside Git.
- The pilot CLI retains the original benchmark HEAD guard.
  A later full-run adapter must update this guard explicitly.
