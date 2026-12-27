# IAMPARIS Assistant

The assistant of [IAM PARIS](https://iamparis.eu): ask in plain words, get the answer first, then the evidence, what was assumed and where to go next. A small local model reads the question and writes answers to open ones; code fetches every number, chooses the study, words the results and checks each written sentence against its source.

It is built with React, Hono and SQLite. [docs/assistant-v2/CONTRACT.md](docs/assistant-v2/CONTRACT.md) describes how an answer is made, the shape of a reply and the event stream.

New to it? [docs/user-guide.md](docs/user-guide.md) explains what version 1 could do, with screenshots; it is not yet rewritten for version 2.

## Run

Node 24+ and pnpm 11 are required.

```powershell
git clone https://github.com/i2amparis/iamparis-assistant.git
cd iamparis-assistant
pnpm install
Copy-Item .env.example .env
# The local model
winget install Ollama.Ollama
ollama pull qwen3:4b
pnpm dev
```

Web: http://127.0.0.1:5174. API: http://127.0.0.1:8788. The IAMPARIS frontend (i2amparis-frontend, Ask AI panel) calls the API from http://localhost:5173. No other API key is needed for public IAMPARIS data.

**Model.** The server talks to Ollama (`OLLAMA_BASE_URL`, `OLLAMA_MODEL`, default `qwen3:4b`) as plain text completion; the prompts in `brain/prompts.ts` are written for this model. The first request after Ollama starts loads it, which can take tens of seconds; the server warms it up at start. With `IAM_CLASSIFIER_PROVIDER=manual`, or when Ollama does not answer, wording rules read the message and open questions are answered with a quote. `/api/status` says whether the model is there.

| Setting | Meaning | Default |
| --- | --- | --- |
| `IAM_CLASSIFIER_PROVIDER` | `ollama`, or `manual` for no model. The version 1 values `auto`, `typesafe` and `local` now mean `ollama` | `ollama` |
| `OLLAMA_MODEL`, `OLLAMA_BASE_URL` | The model and where Ollama listens | `qwen3:4b`, `http://127.0.0.1:11434` |
| `OLLAMA_TIMEOUT` | Seconds one request to the model may take; after a call that runs out of time the model is left alone for a minute and rules answer | `25` |
| `ASSISTANT_DEBUG` | `1` sends the trace and the session with each reply, which the panel "Behind this answer" and the evaluation read; for development only | off |
| `ASSISTANT_TURNS_PER_SESSION` | Questions one session may have answered at the same time | `3` |
| `IAM_RESULTS_URL` | The results API | `https://api.iamparis.eu` |
| `PORT`, `DATABASE_PATH` | Where the server listens and keeps conversations | `8788`, `../../data/conversations.db` |
| `ALLOWED_ORIGINS`, `ALLOWED_HOSTS` | Browser origins and host names that may call the API | local ones |

`TYPESAFE_API_KEY`, `TYPESAFE_MODEL`, `TYPESAFE_BASE_URL` and the `LOCAL_JEV_*` settings of version 1 are no longer read.

To serve the built app from one port:

```powershell
pnpm build
pnpm start
```

Open http://127.0.0.1:8788. Conversations survive restarts in `data/conversations.db`. The server binds to loopback and rejects external Host/Origin values. It is a local, single-user app. Internet deployment requires real authentication, per-user conversation ownership and deployment-specific origin policy.

## What it does

- **Numbers:** a value, trend, comparison, ranking or range for a variable, place, model, scenario and year, from the published results. The study is the general one that has the data, unless the message names another study or project; what was not said is assumed, marked as assumed and easy to change. Models that report another unit are left out, and the reply says so. Nothing is interpolated.
- **Studies:** what a study found, which models, scenarios and regions it has, and which studies fit a sector, country, topic or project, with the Results page's own filter. A country without its own study gets the EU-wide or global ones, and the reply says so. See [docs/study-filtering.md](docs/study-filtering.md).
- **Models:** what a model is, who develops it, what it covers, which studies use it, and how two models differ.
- **Tools:** the Application Library, by name, by need or by type, each with its library page and its own address.
- **Site, concepts and method:** pages, checked answers (`data/faq.json`), the glossary, and open questions answered from at most three passages with their sources.
- **The open page and chart:** the IAM PARIS web app sends where the person is, so "what does this chart show?" and "who made this model?" work.
- **Follow-ups:** "only GCAM", "same for Germany", "add baseline" change one thing and keep the rest. Every reply offers next steps.
- **Behind the answer:** a panel shows how the message was read, what rules decided, and the passages behind a written answer.

Curated wording lives in `data/curation.json`: main scenarios of each study, readable scenario names, and everyday phrases for variables, studies, pages and tool types. `data/variables.json` holds the variable definitions; rebuild it with `python scripts/build_variable_dictionary.py ../iam-data-chatbot/definitions/variable`, then `node scripts/build_variable_embeddings.mjs`. The definitions, notes and units come from [IAMconsortium common-definitions](https://github.com/IAMconsortium/common-definitions) (CC0-1.0), in the copy that `iam-data-chatbot` holds.

## Analysis integration

The existing platform has an in-memory `analysisHandoff` store, not a URL contract for importing filters. The **Open the Studio** link therefore opens the platform without silently claiming to prefill it. The downloadable JSON matches the inspected GraphMaker configuration. No existing frontend was edited.

`integration/analysis-import.ts` is a portable, validated import adapter. Copy it into the platform and call it from a file-input handler after the user downloads a configuration:

```ts
import { goto } from "$app/navigation";
import { analysisHandoff } from "$lib/stores/analysisHandoff";
import { parseAnalysisConfiguration } from "$lib/analysis-import";

async function importChatbotAnalysis(file: File) {
  const config = parseAnalysisConfiguration(await file.text());
  analysisHandoff.set(config);
  await goto("/analysis");
}
```

Catch validation errors in the importing UI and show them to the user. Revalidate availability at execution time; exported configurations are snapshots, not an authorization mechanism. This hook is supplied but not installed in the platform.

## Architecture

`apps/server/src/app.ts` is the HTTP API: sessions, origins, one turn at a time per conversation, JSON or an event stream. `brain/answer.ts` handles a turn; `brain/` also reads the message (`understand.ts`), finds data (`data.ts`, `variables.ts`), words it (`insight.ts`, `names.ts`), searches the site's text (`knowledge.ts`) and writes and checks answers (`write.ts`). `tools/` holds the catalogues (studies, tools, pages, curation) and the results client. `turn/` holds what validates results for export (`analysis.ts`) and reads and changes the open chart (`chart.ts`). `jev/provider.ts` holds the model settings. The web app imports the shared types only.

Replies contain no action outside a fixed set (open a page, change the open chart), and nothing happens until the person clicks. No tool result can name an address to fetch.

## Content provenance

Copied independently from `iam-data-chatbot`: `config/glossary.json` → `data/glossary.json`; `config/workspace_catalog.json` → `data/workspaces.json`; `docs/iamparis_link_catalog.json` → `data/links.json`. The workspace snapshot records verification on 2026-09-17; links and definitions are curated snapshots, not freshly verified facts. Edit these standalone copies as content changes. `data/studies.json` is generated, not copied: `node scripts/build_study_catalogue.mjs ../../i2amparis-frontend` imports the frontend's study taxonomy and runs it over the CMS study list and the results API (29 studies on 2026-11-13). Rebuild it when studies or their facets change. `data/apps.json` is generated too: `node scripts/build_app_catalogue.mjs` reads the CMS collection behind the Application Library (152 applications on 2026-11-16); rebuild it when applications are added or edited in the dashboard. The link catalogue no longer lists applications one by one. Metadata and observations come live from `https://api.iamparis.eu`. The global workspace-distinct endpoint currently fails on null workspace values, so the app uses the curated study list and scopes subsequent API requests by workspace.

## Verification

```powershell
pnpm format
pnpm lint:fix
pnpm test
pnpm typecheck
pnpm build
# Optional live consistency check against a running server (pnpm dev):
node scripts/curation-check.mjs
```

`scripts/curation-check.mjs` sends every conversation in `scripts/curation-cases.json` to the running assistant twice and checks each reply's kind, study, variable, region, model and scenario, and that both runs agree. Add a case whenever a query is fixed, so it stays fixed.

Unit tests need no network or model. `brain/turn.test.ts` runs whole turns without a model against made-up results; the other tests cover wording of numbers, names, search, checks on written sentences, validation, catalogues and the API boundary. [evals/README.md](evals/README.md) describes the larger evaluation: hundreds of questions scored against the live results, and a crawler that clicks every offered next step.

Current scope: public results only. No accounts, no changes to the platform, no publishing.
