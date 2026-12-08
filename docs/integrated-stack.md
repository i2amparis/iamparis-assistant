# Integrated assistant: running and operating it

The TypeScript assistant is the only user-facing application and owns all conversation state. The Python service (`iam-data-chatbot`, branch `feature/integrated-discovery`) is a stateless helper that answers one kind of question: which models, scenarios, variables, regions, years or studies have data for an exact scope.

| Question | Answered by |
|---|---|
| Numbers, charts, calculations, pages, definitions | Assistant, live results API |
| "Which … are available?" with study, variable and region known (all but the one asked for) | Python Discovery v1 |
| The same, without a variable or region ("which models have data for Greece?") | Assistant, live results API |
| The same, while Python is down, busy or over its 500-option limit | Live results API, same scope, and the reply says so |
| Authorization, contract or conflicting-data errors from Python | No answer (fails closed) |

An empty Python answer is checked against the live API in the same scope, because the cache does not hold every study. The two datasets are not assumed to be equal; every reply names its source. Words that cannot be matched are reported, never dropped. Questions are supported in English only.

Up to six variables can be shown together ("solar and wind electricity in India", "add wind", "remove solar"). Their values are never converted, and variables with different units are listed but not ranked. "And wind?" replaces a single variable; "add wind" keeps it. GraphMaker actions are offered for one variable only.

Common quantities can be named in plain words ("coal use", "oil and gas demand", "temperature rise"; rules in `apps/server/src/turn/everyday.ts`). They apply only when every word is understood, and the reply says how an ambiguous name was read: "emissions" is CO2, fuel use is primary energy. GDP still asks for MER or PPP. When the closest variable is wider than the question ("offshore", "coal"), the assistant asks instead of showing it. An unknown place, model or year is reported, never replaced. Messages in a non-Latin script get a request to write in English.

A place named in the request is never replaced by another region: without data the assistant asks. Every scenario named is shown, or the reply says which one has no data. Averages, cumulative totals, shares and per-capita values are not calculated, and the reply says so.

A dropped connection to the IAMPARIS API, or a 429/502/503/504 reply, is tried twice more within about 1.5 seconds. If it still fails, or after a 20-second timeout, the reply says the service cannot be reached and the query is kept; an outage is never reported as missing data.

## Requirements

- Node.js 24+, pnpm 11
- Python 3.12 (tested), and `uv` or another way to create a virtual environment
- Ollama on port 11434 with `qwen3:4b`, `qwen3:0.6b-q4_K_M` and `nomic-embed-text`. No OpenAI key is needed.
- Both repositories side by side, or `IAM_PYTHON_REPO` set to the Python one

```bash
cd iamparis-assistant && pnpm install --frozen-lockfile
cd ../iam-data-chatbot && uv venv --python 3.12 .venv && uv pip install --python .venv/bin/python -r requirements.txt
```

## Start, check, stop

```bash
scripts/local-stack.sh start         # Python, then the UI build and the assistant
scripts/local-stack.sh status
scripts/local-stack.sh stop          # assistant, then Python
scripts/local-stack.sh stop-python   # or start-python: the assistant keeps running
```

Open http://127.0.0.1:8788. Start Ollama first. With a warm cache Python is ready in about 20 seconds; the first start downloads every study and can take several minutes. The script never stops a process it did not start. Logs, process ids and the generated service key are in `.run/` (ignored by git).

| Service | Port | Health check |
|---|---|---|
| Assistant and UI | 8788 (`PORT`) | `GET /api/status`: `discovery` is `ready`, `unavailable` or `off` |
| Python Discovery | 8000 (`IAM_PYTHON_PORT`) | `GET /health`: `"status":"ready"` |
| Ollama | 11434 | `GET /api/tags` |

## Configuration

Assistant (see `.env.example`):

- `IAM_HYBRID_DISCOVERY_ENABLED`: master switch. Anything but `1` means Python is never called.
- `IAM_HYBRID_DISCOVERY_MODE`: `active`
- `IAM_DISCOVERY_NATURAL_ENABLED`: `1` sends plain-English availability questions to Python
- `IAM_DISCOVERY_BASE_URL`, `IAM_DISCOVERY_API_KEY`, `IAM_DISCOVERY_ACTIVE_BUDGET_MS`
- `IAM_DISCOVERY_ACTIVE_ENABLED`, `IAM_DISCOVERY_EXPLICIT_*_ENABLED`, `IAM_DISCOVERY_SHADOW_ENABLED`: the earlier fixed-grammar pilot; not needed, off by default

Python:

- `IAM_DISCOVERY_API_KEY`: must match the assistant's; unset disables Discovery
- `IAM_API_KEY`: protects `/query`, `/status` and `/monitoring`
- `REST_MODELS_URL`, `REST_API_FULL`, `LOCAL_LLM_MODEL`, `LOCAL_LLM_REASONING_EFFORT`, `IAM_EMBEDDING_MODEL`
- `IAM_RATE_LIMIT_PER_MINUTE`: all users arrive from the assistant's address and each answer takes two calls, so the default of 30 allows only 15 answers a minute. The script sets 1200.
- `IAM_CACHE_MAX_AGE_HOURS`: cache refresh
- `IAM_EVAL_FEEDBACK_ENABLED=0`: keeps the tracked evaluation log unchanged

## Authentication boundaries

- Browser to assistant: an opaque session id separates conversations; it is not a login. Origins and hosts are allow-listed.
- Assistant to Python: `X-API-Key`, sent by the server only. The browser never reaches Python.
- Both services listen on loopback.

## Deploying (needs approval)

Follow `docs/deployment.md` for the assistant. Run Python on the same machine on loopback, or behind HTTPS (the client refuses plain HTTP to other hosts). Set the same `IAM_DISCOVERY_API_KEY` on both. Python loads about 630,000 rows into memory, so size the machine for it. `bin/start.sh` in the Python repository binds to all interfaces and is not suitable for a private service as it stands.

Pushing to `main` of this repository deploys to the EOSC VM automatically.

## Rollback

1. Set `IAM_HYBRID_DISCOVERY_ENABLED=0` and restart the assistant. Availability questions are then answered from the live API, and Python can be stopped.
2. To remove the code as well, return to the previous commits: assistant `7ad11d8`, Python `c13355b`. Stored conversations need no migration.

## Direct answers

"How much does it drop?", "when does it peak?" and "which model is highest?" are computed in `turn/insights.ts` from the values in the table shown, for each series separately. Nothing is averaged, interpolated or converted. A highest value in the first or last reported year is not called a peak.

## Which studies have this data

"Which studies have CO2 emissions data for Spain?" is answered from the live results API, under every code the place is published with (ES, ESP, Spain): the Python cache can lack newer studies. "Which studies cover steel?" is still a search by topic. Other availability questions go to Python as before.

## Follow-ups and descriptions

A correction ("no, I meant France", "sorry, 2040", "not Germany, France") changes that part of the query and keeps the rest; "no GCAM" still removes GCAM. After a model is described, "show its CO2 emissions for China" shows that model's data only. When the data is published under another name, the reply says it may be another version.

- The last query that gave a result is kept (`conversation.kept`) through side questions, pages and messages the assistant cannot read. "Start over" clears it. `turn/followups.ts` reads remove, only, replace, both and all by wording, without the classifier.
- `turn/knowledge.ts` answers questions about models, projects and studies from the model registry, `data/projects.json` (copied verbatim from the IAMPARIS CMS) and `data/studies.json`. It quotes these sources and does not write or rank anything itself.
