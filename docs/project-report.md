# IAMPARIS Assistant: project report

*November 2026 · status as of 30 November 2026*

## In one paragraph

We replaced the old IAMPARIS chatbot with a new **Ask AI assistant** that helps visitors of iamparis.eu find data, studies, models, tools and pages, and builds charts with them. Unlike a typical chatbot, **no AI model writes the answers**. A small language model only *chooses* between options the application gives it, and ordinary code fetches the data and writes the reply. So every number, link and definition on screen comes from the IAMPARIS results API or a curated catalogue, and the assistant cannot invent facts. It runs on a small open model (Qwen 3, 4B) on an **EU-hosted EOSC VM**, with no per-query fees and no user text sent to outside services. It is live, and the site's Ask AI panel now uses it by default.

## What was delivered

| When | Milestone |
|---|---|
| 30 Oct | Head-to-head benchmark against the old chatbot (see Results) |
| 3 Nov | First version: classifier-driven data queries, navigation, definitions, model profiles |
| 13 Nov | **Study finder**: "I advise the Greek energy ministry, which studies matter to me?" uses the Results page's own filters (sector, region, topic, project) |
| 16 Nov | **Tool finder** over the Application Library (152 tools); "Behind the answer" inspector reworked |
| 18 Nov | Restyled after the IAMPARIS site (dark and light); user guide with screenshots |
| 25 Nov | Deployed on the **EOSC EU Node VM** (PSNC) with a local Ollama model |
| 26 Nov | CPU benchmark of 13 model and setting options; **persona study** of realistic conversations; 21 fixes; GitHub auto-deploy pipeline |
| 30 Nov | **Project awareness** (TRANSIENCE, IAM COMPACT, EU-CHINA BRIDGE…); public HTTPS endpoint; live site switched to the new assistant |

**What a user can do today:** ask for data in plain words ("CO2 emissions in Europe in 2050") and refine it ("only GCAM", "same for Germany", "2030 to 2050"). They can also find the studies or tools that fit their work, open pages, get curated definitions and model profiles, open a result in GraphMaker with one click, and have the open chart described or changed (with Undo).

## Results

**Against the old chatbot** (same 15-turn script, 30 Oct; local GPU):

| | Old chatbot | New assistant |
|---|---|---|
| Use-case turns answered correctly | 12 of 15 | **15 of 15** |
| Median time per turn | 1.08 s | **0.36 s** |
| Region recognised (old bot's own test set) | 61% | **75%** |
| Variable recognised | **63%** | 60% |
| Kind of task recognised | **91%** | 82% |
| Code size | ~31,800 lines of Python | **~6,200 lines of TypeScript** (server and web) |

The old bot's test sets were written to tune the old bot, so it has a home advantage there. The remaining task gap is mostly listing questions ("which models are available?"), which the new assistant does not support yet.

**Persona study** (26 Nov): 13 realistic users, from a ministry analyst to a student who types with typos, ran 71 chained turns. Each turn's correct outcome was written down before the first run.

| | Before fixes | After fixes |
|---|---|---|
| Turns that went where they should (of 71) | 36 | **70** |
| Turns that asked the user instead of answering | 21 | **7** |
| Unseen held-out personas, 19 turns | 8 | **17** (the other 2 had wrong expectations) |

**Quality gates:** 109 unit tests, and a live regression check of 61 conversation turns that passes 61/61 locally and 60/61 on the production VM. Each fix adds a case to that check.

## How it works (technical)

```
User ─► Ask AI panel (iamparis.eu) ─► Assistant server (Node, Hono, SQLite)
                                        ├─► Classifier: Qwen 3 4B via Ollama (or hosted Jev)
                                        ├─► IAMPARIS results API + model registry (live)
                                        └─► Curated catalogues: studies, tools, links, glossary, IAMC variables
```

- **Classifier, not generator.** Each open question (task, study, variable, region, model, scenario) goes to the model as lettered options plus "none". The model returns **one token**, and its probabilities decide: an option is accepted at ≥ 72% and ≥ 15 points ahead of the next. Otherwise the assistant asks once, best guess first.
- **Policy in code.** Curated phrases ("under current policies", "CCS") decide before the model, so the same wording always gives the same query. Anything not named gets a sensible default (World or EU, headline scenarios, all models), and the reply says so. Every result is validated for scope, units and years before it is shown.
- **Explainable.** Every reply stores the questions asked, the options offered and their probabilities. The "Behind the answer" panel shows who decided each value ("Your words", "Classifier · 82%", "Rule", "You chose").
- **Safe by construction.** Replies can only carry actions from a fixed list. No reply can fetch an arbitrary URL or run code, and changes to the user's chart need a click and can be undone.

## Deployment and operations

- **Hosting:** EOSC EU Node VM (PSNC), 16 vCPU, 64 GB RAM, no GPU, Ubuntu 22.04. Ollama is reachable only from the VM itself. Public HTTPS through nginx and a Let's Encrypt certificate at `https://150-254-189-108.sslip.io`.
- **Integration:** the live iamparis.eu frontend points its Ask AI panel at the assistant. The old chatbot is still selectable as a fallback.
- **Continuous deployment:** every push to `main` runs the tests and deploys over SSH through a locked-down deploy key (forced command). It health-checks the classifier and rolls back automatically if the check fails.
- **CPU performance:** on the VM the classifier takes about **8 s per turn** (median), against 0.3–0.5 s on a laptop GPU. The benchmark showed Ollama's defaults are already the fastest setting. No smaller model kept the 4B model's decisions, and shorter prompts saved 19% of the time.
- **Reproducibility:** every benchmark keeps its scripts, data, raw per-item results, logs and environment record in the repository (`docs/benchmark/`, `docs/persona-study/`).

## Business value

- **Trustworthy answers.** Because nothing is generated, the assistant cannot invent numbers or sources. That matters for a policy-facing research platform.
- **Low running cost and data sovereignty.** It needs no paid AI API and has no per-query cost. It runs on European research infrastructure (EOSC), and user questions never leave the server.
- **Faster to useful data.** Most requests end in a result straight away, with at most one clarifying question, and open in GraphMaker in one click. Users discover studies and tools they would not find by browsing.
- **Maintainable.** It has about a fifth of the old codebase, its behaviour lives in readable code and curated JSON rather than prompts, and an automated check protects every fix.

## Open items and next steps

1. **Add the two GitHub secrets** (`EOSC_HOST`, `EOSC_DEPLOY_KEY`) so auto-deploy works. Deploys are manual until then.
2. **Point `chat.iamparis.eu` to the VM.** This needs access to the DNS settings, and the sslip.io address is used in the meantime.
3. **Speed on CPU:** a small GPU, or fewer classifier questions per turn, would bring turns from about 8 s to under 1 s.
4. **Close the accuracy gap:** support listing questions, write definitions for the 32% of variables that lack one, and add plain-language names for scenario codes.
5. **One known VM miss:** "emissions in the USA under current policies" falls just below the confidence threshold on CPU, so the assistant asks instead of answering.
6. **Before retiring the old chatbot:** review authentication and the conversation-retention policy for public use.
