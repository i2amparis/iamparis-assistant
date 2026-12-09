# Hybrid integration: developer handover

This file is identical in both repositories (`iam-data-chatbot` and `iamparis-assistant`). It is a review and handover summary. Operating detail lives in `docs/integrated-stack.md` (assistant), and the API contract lives in `docs/integration/discovery-v1/` (identical in both repositories).

## Paired revisions

The two repositories are reviewed together. The validated code revisions are:

| Repository | Review branch | Validated code revision |
|---|---|---|
| `i2amparis/iam-data-chatbot` (Python) | `review/hybrid-integration-20261209` | `7f9349268fa07a91ddaf3fd20b55d08a9c5bbebc` |
| `i2amparis/iamparis-assistant` (TypeScript) | `review/hybrid-integration-20261209` | `dc6b1660376b1e703ee1bcbb2c1ee21593fdc5b0` |

On each branch, a documentation-only commit (this file) sits on top of the validated revision. Validate and deploy the two revisions together. Pairing either with an older revision of the other is not tested.

Ownership is unchanged:
- **Python** is deployed by its maintainer to Dokku.
- **The assistant** is deployed by its maintainer to the EOSC VM.

Neither branch changes a workflow or deployment file.

## What each side does

The assistant is the only user-facing application. It owns the UI, conversations and conversation state.

| Question | Answered by |
|---|---|
| Numbers, charts, calculations, pages, definitions | Assistant, from the live IAMPARIS results API (native, unchanged) |
| "Which models / scenarios / variables / regions / years / studies have data for …?" with an exact scope | Python Discovery v1, called server-to-server |
| The same while Python is down, slow, rate-limited, not ready or over its 500-option limit | Assistant, from the live API with the same scope. The reply says so. |
| Wrong key, contract violation or conflicting data from Python | No answer: fails closed, and no other source is tried |

Python Discovery v1 is stateless. It receives exact raw identifiers only: no prompts, session ids or history. It answers from its loaded results cache, and every answer carries its provenance: snapshot id, source digest, cache timestamp and matched series count. An empty Python answer is rechecked against the live API in the same scope, because the cache can lack newer studies.

With `IAM_HYBRID_DISCOVERY_ENABLED` set to anything but `1`, the assistant never calls Python and works exactly as before. That setting is the rollback switch.

## What changed

### Python (`iam-data-chatbot`, 4 commits on `main` `2c67b5d`)

- **Raw source identity.** `canonical_identity.py`, `config/model_identity_map.json`:
  - Model names are resolved to raw source models (`modelName` plus `modelId`) per study.
  - Names that differ only in case are different models, for example `GCAM` (96558, net-zero) and `gcam` (42088, "Where is the world headed?"), and `E3ME` (67280) and `e3me` (63136). With no study named, the reply asks which one is meant.
  - Family or version names are never mapped implicitly. This covers ICES-XPS → ices, TIAM_Grantham → tiam, GCAM-PR 7.0 → 5.3, ICES-XPS 1.1 → 1.0 and GEMINI-E3 7.1 → Gemini-E3. The map file is empty of such mappings, and an entry needs provider evidence.
- **Scientific scope** (`query_plan.py`, `scientific_binding.py`, `scientific_calculation.py`, `runtime_context.py`, `record_labels.py`, `data_utils.py`):
  - Calculations bind to one resolved source series.
  - Distinct source series are kept distinct in legacy retrieval.
- **Availability answers** (`model_availability.py`, `manager.py`):
  - Scope is resolved through raw identities.
  - An ambiguous model, or one name with several modelIds, fails closed. The reply asks instead of combining rows.
  - A resolved model uses only its own rows.
  - Elliptical follow-ups after an unresolved model ask again.
- **Gates.** `quality_gate.py` and the build manifest (`runtime_build.py`) cover the new modules. New tests: `test_canonical_identity.py`, `test_identity_integrity.py`, `test_identity_real_data.py`, `test_scientific_scope_corrections.py`, `test_review_acceptance.py`.
- **Not changed.** The Discovery v1 schemas and endpoints, `/query` request and response shapes, `Procfile`, `bin/start.sh` and the CI workflow.

### Assistant (`iamparis-assistant`, 38 commits on `main` `cafce62`)

36 of these commits are already on `feature/chatbot-assistant-integration` (`b39b808`). They hold:
- the Discovery v1 client: `apps/server/src/integrations/discovery-v1/`, with schema and semantic validation, a refusal of plain HTTP to non-loopback hosts, and bounded time and size;
- natural-language availability routing (`turn/natural-discovery.ts`);
- the live-API fallback;
- the shared benchmark tooling under `integration/benchmark/`.

The two new commits:
- `570d331`:
  - `tools/model-identity.ts` detects case-twin source models across studies. "GCAM" with no study asks which study.
  - Inside a study, an exact case-sensitive name wins over a family-prefix match (`GCAM` is not read as `GCAM-PR 5.3`).
  - `scripts/local-stack.sh` is a local launcher.
- `dc6b166`:
  - If the identity lookup itself fails, the assistant says so and assumes no study.
  - The launcher reuses a running service only if its recorded configuration is identical.
  - `scripts/local-stack.test.ts`.

### Native in the assistant, unchanged in behaviour

- Numeric answers, charts and GraphMaker actions.
- Direct insights (peak, drop, highest).
- Page links, definitions, curated content, the classifier, conversation storage and sessions.
- Origin and host allow-lists.
- Availability questions without a variable or region.

## How identities are protected

- Identifiers sent to Discovery are exact raw values from the catalogue. Labels are for display only.
- No alias, family, version, default-region or scenario-family substitution happens in either service.
- Unknown values return `no_data`; the scope is never widened.
- Case twins with no study named: Python asks, citing both modelIds. The assistant asks which study, or fails closed listing both models (availability).
- One raw name carrying several modelIds in a study: Python fails closed.
- The identity lookup cannot run: the assistant reports it and assumes nothing.

The two services implement identity separately. `docs/integrated-stack.md` ("Two identity policies") lists where the details differ.

## Testing each repository independently

Neither test suite needs the other repository, a network connection or real keys.

Python (3.12; run from the repository root):

```bash
python -m venv .venv && .venv/bin/pip install -r requirements.txt
IAM_EVAL_FEEDBACK_LOG=/tmp/iam-feedback.jsonl .venv/bin/python quality_gate.py --skip-static-eval   # what CI runs
.venv/bin/python docs/integration/discovery-v1/verify_contract.py                                   # contract
```

Redirect `IAM_EVAL_FEEDBACK_LOG` so the tracked `docs/eval_feedback_candidates.jsonl` is not written. Real-data tests (`test_identity_real_data`, `test_golden_real_data`) are not part of the gate. They load the real results cache (downloaded on first use); set `IAM_SKIP_REAL_DATA_TESTS=1` to skip them.

Assistant (Node 24, pnpm 11; from the repository root):

```bash
pnpm install --frozen-lockfile
pnpm test && pnpm typecheck && pnpm build
```

The seven live test files are skipped unless their `IAM_DISCOVERY_*_LIVE=1` flag is set. Run them only against a Python instance you started for the purpose, from the repository root. See "Live tests against a running stack" in `docs/integrated-stack.md`.

### Running both together locally

```bash
# in iamparis-assistant
export IAM_PYTHON_REPO=/path/to/iam-data-chatbot
export IAM_PYTHON_BIN=/path/to/python      # optional; default $IAM_PYTHON_REPO/.venv/bin/python
scripts/local-stack.sh config && scripts/local-stack.sh start
```

The launcher:
- starts Python on 127.0.0.1:8001 and the assistant on 127.0.0.1:8788;
- generates a shared key in `.run/` and never prints it;
- never touches another service, including one on port 8000.

Ollama with the models listed in `docs/integrated-stack.md` is required. The first start without a results cache downloads every study and can take several minutes.

## Validation results (local, on the paired revisions)

| Check | Result |
|---|---|
| Python quality gate (`quality_gate.py`) | 1,243 tests, OK |
| Python Discovery contract (`verify_contract.py`) | 22/22 OK |
| Python real-data golden tests | 3 known failures, present before and after these changes: `carbon-dioxide-alias`, `renewable-capacity-components`, `session-new-variable-not-overridden` |
| Assistant `pnpm test` | 395 passed, 7 skipped (the live files) |
| Assistant typecheck and build | OK |
| Assistant live tests (7 files) against an isolated Python at `7f93492` | 65 passed. Source digest matched the revision. A wrong key got 401. |

**Benchmark 500 (one rerun on the final revisions):**
- 500/500 HTTP 200, with 0 status changes from the previous run;
- 35/40 calculations completed, and 35/35 match values recomputed from the raw cache;
- 40/40 negative controls.

Two conversation cases, B451 and B459, show an equivalent region code (`GR`/`GREECE`, `FRA`/`FR`) that varies between runs. Their values and statuses are identical. The benchmark is a regression check on a fixed case set. It is not a measure of overall accuracy.

**Local hybrid behaviour:**
- **Delegation.** Availability questions with an exact scope were answered by Python, and the reply shows Python provenance. Example: "In workspace world-headed, which models have Emissions|CO2 data for World?" gives 4 models and 38 series.
- **Fallback.** With Python stopped, the same questions and their follow-ups were answered from the live API in the same scope, with a notice. `/api/status` showed `discovery: unavailable`.
- **Recovery.** The assistant keeps no failure state. Each question and each `/api/status` call checks Python again, so delegation resumes once Python is ready.
- **Wrong key.** The answer fails closed with `UNAUTHENTICATED`; nothing is substituted.

All of this is local validation on one machine with one results-cache snapshot. It is not evidence of production readiness: there has been no staging, load or security test, and no test on the Dokku or EOSC infrastructure.

## Known limitations

- **Outer-whitespace identifiers.** Discovery v1 cannot address identifiers with leading or trailing spaces: 2,071 of 658,336 cached rows (0.31%). Such requests return `no_data`. A fix needs a contract decision (v1.1).
- **Discovery series key.** The key is six fields (study, model name, scenario, variable, region, unit), with no `modelId` or `resultId`.
- **Cache precision.** The Python cache stores at most 10 decimal places. Native assistant answers use full live-API precision, so the two can differ beyond the 10th decimal place.
- **Cache coverage.** The Python cache can lag behind the live API (`IAM_CACHE_MAX_AGE_HOURS`).
- **Large-model native availability.** The assistant's native explicit availability for very large models (`gcam` in world-headed, `E3ME` in decipher) fails closed with `source_unavailable`. No availability is given.
- **Identity policies.** The two identity policies differ in detail (see above).
- **Workspace lock.** A study locked earlier in a conversation persists. After "In workspace world-headed, …", a later unscoped "GCAM" is read as that study's `gcam` without asking. The data is not merged, but the reply does not point out the case twin.
- **English only.** Questions are supported in English only.

**GCAM demo: use a fresh conversation.** Start the "GCAM without a study" step in a new conversation, so that no workspace is locked from an earlier turn. Only then does it show the clarification between `GCAM` (net-zero) and `gcam` (world-headed).

## Deployment: assistant on EOSC using Python Discovery on Dokku

Deployments stay with their current owners. This section describes configuration only. No production setting has been changed for this review.

### Python service (Dokku, deployed by the Python maintainer)

The Dokku app serves `/query` today. Discovery v1 is part of the same process (`/api/v1/capabilities`, `/api/v1/discovery`) and stays disabled until `IAM_DISCOVERY_API_KEY` is set. Without the key, Discovery answers `NOT_READY` and the assistant falls back.

Settings involved (placeholders only):

```bash
# Server-to-server secret shared with the assistant. Generate it with, for example, `openssl rand -hex 32`.
# Store it only in Dokku config and the assistant's server .env; never in git, the browser or logs.
dokku config:set <python-app> IAM_DISCOVERY_API_KEY=<shared-discovery-secret>
# Already used by /query; independent of the Discovery key.
#   IAM_API_KEY=<query-api-secret>
# Per-IP limit, default 30 per minute. Each assistant answer makes two calls (capabilities, discovery).
#   IAM_RATE_LIMIT_PER_MINUTE=<limit>
# Only if the Dokku nginx proxy overwrites X-Forwarded-For. Otherwise every client counts as the proxy's
# address, and the assistant shares one rate bucket with public /query traffic.
#   IAM_TRUST_PROXY=1
```

Requirements:
- **HTTPS is required.** The assistant refuses `http://` to any host except loopback. Use the app's TLS domain, for example `https://<python-app-domain>/`, with no path, query string or credentials in the URL.
- **Redirects are not followed.** The base URL must answer directly.
- **Readiness.** `GET /health` is public and returns `"status": "ready"` once the cache is loaded. `GET /api/v1/capabilities` with `X-API-Key: <shared-discovery-secret>` returns the contract version and `source_digest`.
- **Memory.** The process holds about 660,000 rows in memory, as it does today for `/query`.
- **Network.** If possible, restrict the Discovery paths to the EOSC VM's address at the proxy. The key is a single shared secret with no per-user scope.

### Assistant (EOSC VM, deployed by the assistant maintainer)

Add the following to the server's `.env` (see `docs/deployment.md`; the browser never sees these values):

```ini
IAM_HYBRID_DISCOVERY_ENABLED=1                       # 0 = rollback: Python is never called
IAM_HYBRID_DISCOVERY_MODE=active
IAM_DISCOVERY_NATURAL_ENABLED=1
IAM_DISCOVERY_BASE_URL=https://<python-app-domain>/
IAM_DISCOVERY_API_KEY=<shared-discovery-secret>      # must equal Python's IAM_DISCOVERY_API_KEY
IAM_DISCOVERY_ACTIVE_BUDGET_MS=3000                  # 200-5000; local default 1500, raise for a remote link
```

Leave the pilot flags off: `IAM_DISCOVERY_ACTIVE_ENABLED`, `IAM_DISCOVERY_EXPLICIT_*_ENABLED` and `IAM_DISCOVERY_SHADOW_ENABLED`.

Behaviour on failure:
- **Falls back to the live API (same scope, disclosed):** an unreachable service, a timeout, `RATE_LIMITED`, `NOT_READY`, `DEADLINE_EXCEEDED` or `SCOPE_TOO_BROAD`.
- **Fails closed for that question:** a wrong key (`UNAUTHENTICATED`) or a malformed setting (`CONFIGURATION`, for example an `http://` remote URL). The rest of the assistant is unaffected.

A wrong key or URL therefore shows up as refused availability answers, not as a silent fallback. Check it in staging before production. Pushing to `main` of the assistant repository deploys to EOSC automatically (`.github/workflows/deploy-eosc.yml`), so merge only after staging.

### Staging procedure

1. **Python.** Deploy the Python review revision to a separate Dokku app or staging domain, not the production app. Set a staging-only Discovery key there.
2. **Checks from the EOSC network:**
   - `curl -fsS https://<python-staging-domain>/health` reports `ready`;
   - `curl -fsS -H "X-API-Key: <staging-secret>" https://<python-staging-domain>/api/v1/capabilities` returns JSON;
   - the same request with a wrong key returns 401.
3. **Assistant.** Run a staging instance (another port or host, its own `DATABASE_PATH`) with the settings above, pointing to staging. `GET /api/status` should report `"discovery": "ready"`.
4. **Behaviour.**
   - Ask "In workspace world-headed, which models have Emissions|CO2 data for World?". The reply should show Python provenance.
   - In a fresh conversation, ask about "GCAM" without a study. The assistant should ask which study.
   - Stop the staging Python (or change its key). Availability questions should fall back with a notice, or fail closed after a key change. All other questions should work unchanged.
5. **Live tests.** From the assistant repository root, against staging: set `IAM_DISCOVERY_BASE_URL` and `IAM_DISCOVERY_API_KEY`, then run the live test files (see `docs/integrated-stack.md`).
6. **Production.** Only then deploy to production, one service at a time: Python first, with the key set; then the assistant with `IAM_HYBRID_DISCOVERY_ENABLED=1`.
7. **Rollback.** Set `IAM_HYBRID_DISCOVERY_ENABLED=0` and restart the assistant. Python can stay up; `/query` is independent.
