# Integrated assistant: running and operating it

The TypeScript assistant is the only user-facing application and owns all conversation state. The Python service (`iam-data-chatbot`; integration branch `feature/chatbot-assistant-integration` on its remote, local work on `feature/canonical-scientific-identity`) is a stateless helper that answers one kind of question: which models, scenarios, variables, regions, years or studies have data for an exact scope.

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
- `IAM_PYTHON_REPO` set to the Python repository to run. The script assumes no default location, so another checkout (for example an older copy beside this one) is never picked up by accident.
- A Python interpreter with the Python requirements and `uvicorn`: `$IAM_PYTHON_REPO/.venv/bin/python`, or any other one named in `IAM_PYTHON_BIN` (for example a conda environment)

```bash
cd iamparis-assistant && pnpm install --frozen-lockfile
cd ../iam-data-chatbot && uv venv --python 3.12 .venv && uv pip install --python .venv/bin/python -r requirements.txt
```

## Start, check, stop

```bash
export IAM_PYTHON_REPO=/path/to/iam-data-chatbot
export IAM_PYTHON_BIN=/path/to/python          # optional; default $IAM_PYTHON_REPO/.venv/bin/python
export IAM_PYTHON_PORT=8001 PORT=8788          # optional; these are the defaults
export DATABASE_PATH=/path/to/conversations.db # optional; default .run/conversations.db
scripts/local-stack.sh config        # what would be used; prints no secret
scripts/local-stack.sh start         # Python, then the UI build and the assistant
scripts/local-stack.sh status
scripts/local-stack.sh stop          # assistant, then Python
scripts/local-stack.sh stop-python   # or start-python: the assistant keeps running
```

Open http://127.0.0.1:8788. Start Ollama first. With a warm cache Python is ready in about 20 seconds; the first start downloads every study and can take several minutes.

- **Ports.** Python uses 8001 by default, so a Python service already running on 8000 (for example a standalone `/query` instance) is left alone. A port that is already in use stops the start; nothing is taken over or killed.
- **Processes.** `stop` stops only the processes this script started: it checks the pid file in `.run/`, the process's command line and its recorded start time (so a reused pid is not trusted) before sending a signal.
- **Reuse.** Each start records its launch configuration (repository, interpreter and port for Python; port, database and Python port for the assistant) in `.run/python.config` and `.run/web.config`, without any key. A later `start` reuses a running instance only if its configuration is the same; otherwise it reports both configurations, exits with an error, and leaves the running process alone. An instance started by an older version of this script has no recorded configuration and is never reused; `stop` it first. `status` says whether the running instances match the current configuration. `IAM_STACK_RUN_DIR` selects another run directory, for a second isolated stack on other ports.
- **Cache.** The Results API and models URLs (`REST_API_FULL`, `REST_MODELS_URL`) and the local LLM come from the Python repository's own `.env`; the script does not set them. The results cache file is named after the Results URL, so the existing cache is reused and no new download starts. Setting either URL in the shell overrides the `.env` and can start a full download into a new cache file; `config` says which applies.
- **Database.** The assistant stores conversations in `DATABASE_PATH`, by default `.run/conversations.db`, separate from the `data/conversations.db` used without the script.
- **Files.** Logs, process ids, the generated service key, the Python evaluation-feedback log and monitoring counters are in `.run/` (ignored by git). The tracked evaluation log in the Python repository is not written.

| Service | Port | Health check |
|---|---|---|
| Assistant and UI | 8788 (`PORT`) | `GET /api/status`: `discovery` is `ready`, `unavailable` or `off` |
| Python Discovery | 8001 (`IAM_PYTHON_PORT`) | `GET /health`: `"status":"ready"` |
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
- `REST_MODELS_URL`, `REST_API_FULL`, `LOCAL_LLM_MODEL`, `LOCAL_LLM_REASONING_EFFORT`, `IAM_EMBEDDING_MODEL`: read from the Python `.env`; the script passes them on only if set in the shell
- `IAM_RATE_LIMIT_PER_MINUTE`: all users arrive from the assistant's address and each answer takes two calls, so the default of 30 allows only 15 answers a minute. The script sets 1200.
- `IAM_CACHE_MAX_AGE_HOURS`: cache refresh
- `IAM_EVAL_FEEDBACK_ENABLED=0`, `IAM_EVAL_FEEDBACK_LOG`, `IAM_MONITORING_STATE`: set by the script so the tracked evaluation log is unchanged

## Authentication boundaries

- Browser to assistant: an opaque session id separates conversations; it is not a login. Origins and hosts are allow-listed.
- Assistant to Python: `X-API-Key`, sent by the server only. The browser never reaches Python.
- Both services listen on loopback.
- The Discovery key is one shared secret for the whole assistant: it identifies the assistant, not a user, and is not rotated automatically. Delete `.run/discovery.key` and restart both services to change it. Python accepts any caller holding it; there is no per-user scope or rate limit behind it.

## Live tests against a running stack

The live tests use the configured endpoint and key, on any port:

```bash
export IAM_DISCOVERY_BASE_URL=http://127.0.0.1:8001
export IAM_DISCOVERY_API_KEY="$(cat .run/discovery.key)"
IAM_DISCOVERY_ACTIVE_LIVE=1 pnpm --filter server exec vitest run src/turn/benchmark-hybrid-policy.test.ts
```

## Known limitations

- **Source model names that differ only in case** (`GCAM` in the net-zero study, `gcam` in "Where is the world headed?"; also E3ME/e3me, MUSE/muse, ALADIN/aladin, FORECAST/forecast, GEMINI-E3/Gemini-E3/gemini_e3) are different source models. Without a named study the assistant asks which study is meant, instead of assuming one; inside a named study the study's own model is used.
- **Identifiers with outer whitespace.** Discovery v1 rejects identifiers with leading or trailing spaces, so 2,071 of the 658,336 cached rows (0.31%: for example `South Korea ` in decipher, `Benchmarking|Buildings|CO2 intensity ` in index-decomp) cannot be addressed through it. A trimmed name returns `no_data`; nothing is widened. A fix needs a contract decision (v1.1) and is not part of v1.
- **Discovery key and scope.** The v1 key identifies series by six fields (study, model name, scenario, variable, region, unit), without `modelId` or `resultId`.
- **Cache coverage.** The Python cache can lack newer studies, so empty Python answers are re-checked against the live API.
- **Precision.** Three things differ and are easy to confuse:
  - *Upstream source:* the live IAMPARIS results API returns full double-precision values (for example `0.9162963117528021`).
  - *Python cache:* the cache file is written with pandas `to_json()` at its default `double_precision=10`, so cached values keep at most 10 digits after the decimal point (`0.9162963118` for the same value). Python answers, Discovery and the Python scientific calculations read these cached values. The cache writer and the cached dataset are unchanged for now.
  - *Arithmetic:* calculations (in both Python and the assistant) use binary64 arithmetic on the values they read. The assistant's native answers use the live API's full values, so a Python answer and a native answer for the same series can differ beyond the 10th decimal place.
  A newer upstream snapshot can also differ from the cache until it refreshes (`IAM_CACHE_MAX_AGE_HOURS`).
- **Two identity policies.** Python and the assistant implement model identity separately, with the same aim (distinct source models are never merged) but different details:
  - Python resolves an exact raw name whose label is not shared (`gcam` with no study named); the assistant asks which study whenever the name has a case twin.
  - Python discloses a unique case variant inside a study (`E3ME` read as `e3me` in world-headed); the assistant matches case-insensitively inside the chosen study and prefers an exact case-sensitive name over a family match.
  - If the assistant cannot check which source models a named model refers to, it reports that and assumes no study.
- **Large-model native availability (T04, T05).** The assistant's native explicit availability ("In workspace X, which … are available across all source units for model M?") answers `source_unavailable` for models with very many rows (about 40,000, such as `gcam` in world-headed or `E3ME` in decipher), because the bounded retrieval stops before the rows are checked. The answer fails closed and nothing is widened, but no availability is given and the whitespace-row check cannot run. A distinct row-limit status is not implemented.
- **Golden tests.** Three Python golden conversations fail before and after the current changes: `carbon-dioxide-alias`, `renewable-capacity-components` and `session-new-variable-not-overridden`. They are known and tracked, not regressions.

## Deploying (needs approval)

Follow `docs/deployment.md` for the assistant. Run Python on the same machine on loopback, or behind HTTPS (the client refuses plain HTTP to other hosts). Set the same `IAM_DISCOVERY_API_KEY` on both. Python loads about 630,000 rows into memory, so size the machine for it. `bin/start.sh` in the Python repository binds to all interfaces and is not suitable for a private service as it stands.

Pushing to `main` of this repository deploys to the EOSC VM automatically.

For the assistant on EOSC calling the Python service on Dokku (settings, health checks, staging), see `docs/integration/hybrid-handover.md`.

## Rollback

1. Set `IAM_HYBRID_DISCOVERY_ENABLED=0` and restart the assistant. Availability questions are then answered from the live API, and Python can be stopped.
2. To undo only the latest identity and stack corrections, return to assistant `b39b808` and Python `6348191`.
3. To remove the hybrid code as well, return to the commits before it: assistant `7ad11d8`, Python `c13355b`. Stored conversations need no migration.

Rollback is a local checkout of an earlier commit; it does not delete caches, databases or `.run/`.

## Direct answers

"How much does it drop?", "when does it peak?" and "which model is highest?" are computed in `turn/insights.ts` from the values in the table shown, for each series separately. Nothing is averaged, interpolated or converted. A highest value in the first or last reported year is not called a peak.

## Which studies have this data

"Which studies have CO2 emissions data for Spain?" is answered from the live results API, under every code the place is published with (ES, ESP, Spain): the Python cache can lack newer studies. "Which studies include Brazil?" and "is Greece available?" are the same question. "Which studies cover steel?" is still a search by topic. Other availability questions go to Python as before.

## Short questions about what IAM PARIS contains

`apps/server/src/turn/catalogue.ts` answers, before the classifier is asked:

- "list studies": every study, by title and code.
- "what is Capacity|Electricity|Wind?" (a variable typed as its code): its IAMC definition and the studies that publish it. "What is PR_Baseline?" (a scenario code): the studies that publish it.
- "is there a hydrogen variable?", "variables for transport", "is Greece available?", "is Africa a region?", "what does EU mean?": reworded as availability questions, so names are resolved exactly as there. An unknown name ("is MESSAGE available?") is said to be unknown.
- Greetings, help, thanks, "no thanks" and "that's wrong" get a short reply; help keeps the task buttons and adds example questions.

An availability question that names no variable or study ("which countries are covered?", "what regions does TIAM have?") is answered for the main study, and the reply says it was assumed. During an analysis the same question stays with the query on screen. Right after an availability answer, "which models?" asks about the same scope and "and for China?" asks the same question for China; a study that was only assumed is not kept for the new place. A model name shared by two source models ("GCAM" and "gcam") is listed per source model, never merged and never one of them silently.

## Follow-ups and descriptions

A correction ("no, I meant France", "sorry, 2040", "not Germany, France") changes that part of the query and keeps the rest; "no GCAM" still removes GCAM. After a model is described, "show its CO2 emissions for China" shows that model's data only. When the data is published under another name, the reply says it may be another version.

- The last query that gave a result is kept (`conversation.kept`) through side questions, pages and messages the assistant cannot read. "Start over" clears it. `turn/followups.ts` reads remove, only, replace, both and all by wording, without the classifier.
- `turn/knowledge.ts` answers questions about models, projects and studies from the model registry, `data/projects.json` (copied verbatim from the IAMPARIS CMS) and `data/studies.json`. It quotes these sources and does not write or rank anything itself.
