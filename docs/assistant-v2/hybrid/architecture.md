# How the Python chatbot (B1) answers, and what assistant A can take from it

B1 = iam-data-chatbot `ba611d4`. A = iamparis-assistant, branch assistant-v2-hybrid. Paths without a prefix are B1; `A:` means `A apps/server/src/`.

**Evidence.** [read] = read in code. [run] = executed by me on a copy of B1 in `scratchpad/arch-run`, with the live results (658,336 records)
and a stub in place of every chat and embedding model. No real model was called, so the quality of model prose is not judged here.
A was run on the live API with its model absent, so A's replies below are its rules only; the model may read some messages better.
Raw output: `arch-run/up.json`, `up2.json`, `down2.json`, `down3.json`; scripts in `arch-run/code`.

## 1. Stages of POST /query

| # | Where | Decides |
|---|---|---|
| 0 | `fastapi_app.py:342-430` | Startup: loads all studies into memory, FAISS index, raw identity index, caches. Measured 442 s cold, 41 s from cache, about 2.5 GB |
| 1 | `fastapi_app.py:2057-2127` | API key, rate limit, session, slot, deadline (504) |
| 2 | `fastapi_app.py:1921-2018` | Session lock; snapshots the manager's state and restores it on error or timeout |
| 3 | `manager.py:8947-9004` `route_query` | Builds one typed `TurnIntent` (`turn_intent.py:454`), merges carried exclusions, applies reset, builds the exclusion guard |
| 4 | `manager.py:9036-9055` | With exclusions: the turn runs on a copy of the data without the excluded records |
| 5 | `manager.py:9249-9364` | In order: explanation; unclear exclusion; component, region or model exclusion; exact scenario; specific variable; exact availability; pending unresolved model; Greek translation; splitting of several questions |
| 6 | `manager.py:6094-8886` `_route_single` | 2,793 lines, 117 `return`s. First match wins: strict calculation, natural calculation, fixed explanations, unknown model or year, downloads, special comparisons, charts (refused, link given), small talk, glossary, navigation, conceptual question, follow-ups, clarifications |
| 7 | `query_plan.py:144` | Used by 6: availability or answer, output form, follow-up, which dimension to replace, years |
| 8 | `query_extractor.py:336-381` | Quantity, place, scenario, model, years: rules first, **model only if the rules found nothing strong** (`:383`) |
| 9 | `manager.py:2762-2916` | Rule route to one of five agents. Only if none fits: **router model** (`:8792`, `:2933`) |
| 10 | `agents.py` | data_query, model_explanation, modelling_suggestions: code only. data_plotting is turned into data_query (`manager.py:8803`). general_qa: **model with retrieval** |
| 11 | `data_utils.py` (6,204 lines) | Selects records and writes tables and sentences by code |
| 12 | `link_router.py:937` | Scores and adds links by weights (`:29-50`), no model |
| 13 | `manager.py:9063` | Final exclusion check; a violating answer is replaced by a refusal |
| 14 | `manager.py:9180`, `answer_fulfilment.py:264` | Diagnostic comparison of asked and delivered. Logged only; never changes the answer and is not in the API response |
| 15 | `fastapi_app.py:1951-2007` | Splits plot and notices, adds provenance, no-data reason, next questions |

`main.py` is the loader and command line; `main.py:625 create_qa_chain` is the command-line version of general QA.
The docstring at `manager.py:9250` ("using LLM-based classification") is out of date.

**/api/v1/discovery** is separate (`discovery_http.py:96`, `discovery_v1.py:151`): no text, session, history or model. It takes exact raw
identifiers, needs at least two of the first three identity filters, intersects in-memory indexes, returns at most 500 options and carries snapshot id, digest
and series count. Unknown values give `no_data`; conflicting values give `SOURCE_CONFLICT`; the scope is never widened. It is a data endpoint, not a chatbot.

## 2. Where a model is called

| Call | Where | Prompt | Model absent |
|---|---|---|---|
| Extractor | `query_extractor.py:351`, prompt `:186-334` | JSON of 12 fields, with 50 sample variables, 30 regions, 20 scenarios, 20 models (about 5,700 characters) | The rule result is used (`:378`) |
| Router | `manager.py:2935` | One of five agent names | Rule classifier (`:2955`) |
| General QA | `agents.py:226-286`, prompt `:179-191` | 2-5 sentences from context; 350 tokens; matching curated explanation first, else 4 passages | Apology, "general Q&A unavailable" or a link |
| Follow-up rewrite | same chain, only if the text refers back (`agents.py:279`) | LangChain default | as above |
| Translation, Greek letters only | `manager.py:8899` | "Translate…" | Fixed bilingual refusal |
| Embeddings | index at start (`fastapi_app.py:327`), then one per general-QA question without a curated match | - | Starts without the index (`:310-339`) |

Models (`llm_config.py`): unset gives `gpt-4o-mini` twice, `gpt-4o` for QA and `text-embedding-3-small`: **the default is the OpenAI cloud**.
`LOCAL_LLM_MODEL` moves all roles to Ollama. The README states that the project runs on `qwen3:0.6b` and that "most answers do not depend on it".
Our constraints need both local variables set. With the model down, data and glossary questions answered normally [run]. Conceptual ones got
"Sorry, I encountered an error… try rephrasing": `_is_provider_error` (`manager.py:2997`) has no word for "connection refused". The user is told to
rephrase when the service is down (seen with my stub's error; the text of a real Ollama failure should be checked).

### Is it "not dependent on the LLM, everything hardcoded"?
**Largely right for data questions; wrong for open questions; and "hardcoded" needs care.** Numbers are never model-made: they come from
records, as in A. What is fixed is the *reading* of the question (word lists and patterns) and the sentences around the numbers.

Measured share of messages that reach a chat model [run, 967 messages plus 7 probes, each set replayed in order]:

| Set | Messages | Any chat-model call | Model writes the reply |
|---|---|---|---|
| B1's own evaluation files (3) | 240 | 13 (5%) | 3 (1%) |
| A's development questions | 260 | 99 (38%) | 81 (31%) |
| of which plain data questions | 88 | 10 (11%) | 6 (7%) |
| A's development conversations | 141 | 63 (45%) | 47 (33%) |
| A's `conversations.json` | 326 | 163 (50%) | 112 (34%) |

So about 5% on the questions it was built for, about 11% on plain data questions, and about 45% (325 of 727) on mixed visitor messages.
**Limits:** the stub router always answers `general_qa` and the stub extractor finds nothing. "Model writes the reply" is thus an upper bound: 215 of
those 240 came through the router, and only 25 of 727 (3%) went to QA by rule. A's sets are broader than B1's purpose, and none is real traffic.
Median turn without model time: 0.7-1.1 s; p90 about 2 s, on a shared machine. Part of this is `natural_scientific.py:94-120`, which compiles one pattern
per catalogue code per turn and overruns Python's pattern cache (seen in a stack sample).

## 3. General mechanism or phrase patches?

Counts [run on the syntax tree or grep]: `manager.py` has 9,389 lines, 244 literal patterns, 103 distinct route reasons; `data_utils.py` 120 literal
patterns; `canonical_aliases.py` 34 plus alias tables. Curated content: 26 glossary terms, 27 explanations, 19 navigation terms.

My reading of the code, an estimate rather than a count: about **one third general, two thirds wording rules**.

| General | Phrase-specific |
|---|---|
| Data view without excluded records, `exclusion_guard.py:224` | One definition question, `manager.py:325-354` |
| Raw model identity, `canonical_identity.py:272` | IAM against energy-system model, `manager.py:357` |
| Bind exactly one series, then calculate, `scientific_binding.py:94`, `scientific_calculation.py:16` | What a negative value means, `manager.py:395` |
| Typed scope change, `query_plan.py:88-124` | "compare X and Y generation in R in YEAR", two whole-sentence patterns, `electricity_comparison.py:23-30` |
| Successful, attempted and pending scope, `resolved_scope.py:149` | "use the third scenario", `manager.py:8164` |
| Discovery v1 | Seven concept answers on whole-sentence patterns, `scientific_routing.py:28-56` |
| Catalogue-driven label matching | Hard-coded `solar, wind, co2, gcam, remind…`, `manager.py:2820` |

In fairness, **A has the same weakness**: `A:brain/answer.ts` is 2,809 lines with about 530 pattern tests, including whole-sentence replies
(`answer.ts:1985-2040`). A's own OVERVIEW says more wording rules stopped helping. Joining two rule piles would make this worse.

The typed intent covers little: its operation was `unknown` for 855 of the 967 set messages (88%), and the diagnostic returned `not_assessed` for 609. Even
"CO2 emissions for World in 2050" is `unknown`. Exclusions, scope and reset still work then; operation-based checks do not.

## 4. Mechanisms compared with A

### 4.1 Exclusions: the largest real gap in A
A's request form has no field for them (`A:brain/understand.ts:35-47`) and its prompts do not mention them. A handles only a follow-up that is nothing but
"without GCAM" after numbers, and only for models (`A:brain/answer.ts:2001-2013`). `A:brain/relevance.ts` even deletes the excluded words before checking. [run]:

| Question | A (rules only) | B1 |
|---|---|---|
| World CO2 2050 excluding / without GCAM | GCAM included in the median, nothing said | GCAM records removed, and said |
| China CO2 2050 **excluding the baseline scenario** | **Shows only the baseline** | Baselines removed |
| Biggest emitters **excluding China** | **"China has the highest…"** | Refuses, asks for a region (safe, not helpful) |
| "…, **not GCAM**" | GCAM included | **Also fails**: reads GCAM as wanted ("could not find… for the explicitly requested model GCAM", or asks which GCAM) |
| Follow-up "without GCAM" | **Recalculates without it: better** | Lists the remaining models, no values |

- **What it does:** find a trigger and read the label right after it (`turn_intent.py:182-195`, `:343`), remove it from the text, drop records *before* anything is
  calculated, carry it to follow-ups, drop it with a notice on a new question, check the answer at the end.
- **Port:** add `excluded: {models, places, scenarios}` to `Request`, the draft and `Focus`; filter in `findData` before medians and rankings; say it in the reply;
  let `relevance.ts` check it. Medium: roughly 300-450 lines with tests. Write the filter for A's live API, not the in-memory copy.
- **Add what B1 lacks:** a bare "not X", and rankings without a named country.
- **Risk:** "without policy", "without CCS", "not only". Copy B1's weak-trigger rule and its negative tests (`test_release_blockers.py:148`). A wide family can remove too
  much: B1's "baseline" also removed `NDC_LTS vs Baseline`. Removing GCAM also made B1 change study.

### 4.2 Model identity that does not guess
- **B1:** a raw label is resolved only if exact, a case variant, a listed alias or an evidenced mapping; otherwise candidates are shown and nothing is
  bound (`canonical_identity.py:272-329`). Data captured before labels are cleaned (`fastapi_app.py:402`).
- **A:** `modelFor` takes an exact match, else the same first word, else a part of the name (`A:brain/data.ts:67`). [run] With net-zero's names, `GCAM 7.0`
  resolves to `GCAM-PR 5.3`. `modelLabel` prints `GCAM`, `gcam` and `GCAM-PR 5.3` all as "GCAM" (`A:brain/names.ts:1263-1289`). The live study net-zero has
  **both** GCAM and GCAM-PR 5.3, and both Gemini-E3 and GEMINI-E3 7.0, so two series can carry one name. A does not read `modelId` (`A:tools/results.ts:21`).
- **Port, small part first:** in `modelFor`, never cross a stated version or the `-PR` boundary; show the raw label when two models in one reply share a label; name
  the source model in the note. Easy, about 80-120 lines. The colleague's `tools/model-identity.ts` (54 lines, TypeScript) already finds case twins.
- **Do not copy the question.** B1 asks "which GCAM?" where A can pick a study and say so. A answers from one study at a time, which already prevents most mixing.
- **Risk:** more questions back. Keep "say it" as the default; ask only if two match inside one study.

### 4.3 Unknown names must be said, never dropped
[run] "in the scenario called PR_XYZ": A shows current policies without a word; B1 says no record has that code and nothing was substituted
(`manager.py:5920-5960`). A does say so when the reading step hands over the scenario (`A:brain/data.ts:429`); here the rules never captured it.
**Port:** read an explicit "scenario/model called X" and codes with underscores; report what is not found. Easy, about 60 lines. Low risk.

### 4.4 Typed turn intent
Better in B1: "not a value", absolute or percentage change, existence or values, reset. [run] A answered "Explain what Emissions|CO2 represents…, not a value" with values,
"Does GCAM report hydrogen for India?" with a path instead of yes, and "forget the previous question" with a not-found reply while keeping the subject.
"Absolute change" gave a percentage in A; B1 showed a table, and its own check flagged a mismatch.
**Port:** four fields on A's `Request` (`noValues`, `existence`, `change: absolute|percent`, `reset`), not the module. Medium, about 200 lines. Risk: more wording rules; keep them few
and let the model's schema fill the same fields.

### 4.5 Fulfilment diagnostics
B1 compares the *kind* of answer; A's `relevance.ts` compares the *content* (place, year, model, subject) and can act on it, but only
inside the agent, which is off (`A:brain/agent/run.ts:6`). A's is the stronger base. **Port** only the mismatch codes (`answer_fulfilment.py:46-58`) that A lacks: exclusion
violated, exact scenario widened, absolute against percentage, explanation answered with data. Compare structured fields, not text as B1 must. Easy, about 80 lines. Run as a log on every turn first.

### 4.6 Conversation changes
Both keep a typed scope. B1 adds: attempted scope apart from the last good one, eight earlier scopes, state restored after a failure, a typed pending choice.
[run] After "change the year to 2095" and "and for Germany?" B1 kept 2095 and listed the reported years; A said it used 2050 instead. Both are honest.
After an unknown place, "and in 2040?" stayed on the failed place in A, which is defensible.
**Port** only the split between last good and attempted scope, if the conversation tests show a need. Medium, uncertain gain.

### 4.7 No data
B1 names the first filter that empties the result (`fastapi_app.py:1302-1322`). A already says place, topic or rows, offers the nearest and never reads a failed
lookup as "not published" (`A:brain/data.ts:355`): **A is as good or better**. Worth taking: the reported years, and "component of a total cannot be subtracted" (`manager.py:9159`).

### 4.8 Ambiguous quantities
"Carbon capture and storage": B1 offers three named quantities (`manager.py:5880`); A picks `Carbon Sequestration|CCS` silently. **Port as a note plus one-click alternatives**, not a question. Easy.

### 4.9 Strict calculation
One bound series, zero-baseline and overflow checks, inputs shown (`scientific_calculation.py`). Sound but narrow: it needs exact labels. A's medians over models answer
visitors better. Take the edge cases as tests (zero baseline, missing endpoint).

## 5. What not to bring over

1. **The routing chain** (`_route_single`, `_compose_contextual_query`, `data_utils.py`). Order-dependent, 117 exits, and follow-ups are rewritten to text and parsed again.
2. **A second service just for answers.** 2.5 GB, minutes to start, a second identity policy, a second cache that can be older than the live API.
3. **Discovery v1 as a required part.** A's `api.distinct` gets the same lists live. Keep it as a test oracle or an optional switch.
4. **Reply form.** "Scope: scenario `multiple`, model `multiple`", ranges over all scenarios and models at once, raw codes. A's one-sentence median with range is clearer.
5. **Exact-label demands** and long refusals for ordinary visitors.
6. **Cloud defaults and LangChain/FAISS.** A has its own local calls and hybrid search. `qwen3:0.6b` is smaller than A's model.
7. **Greek translation by the small model**: numbers would hang on an unchecked translation.
8. **Suggestions as fixed lists** (`agents.py:288-347`), whole-sentence concept answers. The 26 terms and 27 explanations are useful *content*: add to A's passages after an expert's check.

## 6. Suggested order

1. Exclusions, including bare "not X" and rankings (4.1). Today A can state the opposite of what was asked.
2. Unknown scenario or model always said (4.3).
3. No crossing of model versions; distinct labels (4.2).
4. The four intent fields (4.4), with the mismatch codes as a log (4.5).
5. Notes on ambiguous quantities (4.8); scope history only if tests ask for it (4.6).

Test each on the tuned sets and on newly written questions. The colleague's tests for 1-3 are the best part to carry over:
`test_release_blockers.py`, `test_canonical_identity.py`, `test_turn_intent.py`. I read parts of them and did not run the suite; the handover's figure of 1,243 passing tests is their claim.

**Main risks:** more wording rules on top of about 530; over-broad exclusions; more questions back; joining two identity policies.
