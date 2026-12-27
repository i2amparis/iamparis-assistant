# PORT report: what to bring from B2 into A

Read: A at `4c8ef7b`, B2 at `4730095`. Paths without a prefix are in A's `apps/server/src/`; "B2:" paths are in the colleague's `apps/server/src/`.
**Ran** = I called the code without a model against the live API (scripts in `scratchpad/run/port`). **Read** = from code only. **Claimed** = only in their documents.
Without a model A uses its rule reader, so single results may differ when qwen3 reads the message. Places were also checked against `guard()` with a correct model reading supplied by hand.

## 0. Main findings

1. **A gives wrong or no answers to most availability questions; B2's are much better (ran).** "Which models have data for Greece?": A says "1 model has published results for Greece: GLOBIOM". The API has 12. `modelsFor` (`brain/answer.ts:2321`) asks for region `Greece` only; the data also uses GR, GRC and GREECE.
2. **B2's place reader fixes silent wrong-place answers in A's number route (ran).** This is the most valuable piece, and it is not about availability:

| Message | A today | B2 `namedPlaces` |
|---|---|---|
| CO2 emissions in South Africa | numbers for **Africa** | South Africa (ZAF, South Africa, South_Africa) |
| CO2 emissions in South America | numbers for the **United States** | no code; `unknownPlace` reports it |
| greek emissions in 2030 | numbers for the **world** | Greece |
| the spanish power sector | numbers for the **world** | Spain |
| coal use in the us | numbers for the **world** | United States |

   The model does not rescue the first two: given "South Africa", `guard()` returns "Africa"; given "South America" it returns "United States". It does keep Greece, Spain and the United States for the last three.
3. **Python at run time is not worth it.** Details in section 2.
4. B2's native route has one design limit not to copy: without a named study it answers for one assumed study. It says so, but Greece gives 2 models instead of 12.

## 1. Decision per module

### Discovery client (B2: `integrations/discovery-v1/*`, about 770 lines)
| Module | Decision | Reason |
|---|---|---|
| `client`, `schema`, `request`, `mapper`, `policy` | DROP at run time | Only useful with the Python service. The code is careful: strict contract, https or loopback only, fails closed. Keep it on their branch if the service is ever wanted |
| `active`, `explicit-*`, `context` | DROP | Fixed-grammar pilot; their own document calls it "not needed, off by default" |
| `shadow` | IDEA ONLY | Run a second source beside the answer and compare. Fits an offline check of A against B1 |

### Tools
| Module | Decision | Reason |
|---|---|---|
| `tools/places.ts` (191) | **PORT, adapted, first** | `namedPlaces`, `codesOf`, `unknownPlace`, `findPhrase`. A's `placesIn` (`brain/understand.ts:122`) tests each region alone, so a longer name does not block a shorter one |
| `tools/model-identity.ts` (54) | IDEA ONLY | The case is real: 6 pairs differ only in case (GCAM/gcam, E3ME/e3me, MUSE/muse ...; ran). A picks a study first, then matches inside it (`brain/data.ts:67`, `modelFor`), so rows of twins are not mixed there. Asking "which study?" goes against A's rule to answer and state the assumption. In lists, give the study beside each model |
| `tools/results.ts` retry | **PORT, small** | A has a time limit, a 30 s rest and saved answers (`tools/results.ts`), but no second try after 429/502/503/504 or a dropped link |
| `tools/results.ts` `exactRows` | DROP | A cleans units and gaps on purpose; two row readers would disagree |
| `tools/curation.ts` `detailed()` | ALREADY COVERED | "offshore wind capacity in the EU" gives offshore in A (ran); `brain/variables.ts:77` |

### Turn
| Module | Decision | Reason |
|---|---|---|
| `natural-discovery.ts` (512) | **PORT, rewritten to about 200 lines** | Keep `availabilityTarget`, "report an unmatched word, never drop it", and follow-ups ("which scenarios?", "and for Spain?"). Replace the assumed study by a search over all studies; use A's `candidatePaths` for variables |
| `catalogue.ts` (150) | **PORT in part** | Take: rewording ("is Greece available?"), variable typed as its code, scenario code. Skip: greetings (`brain/talk.ts`), "list studies" (A answers it, though without the list) |
| `model-availability.ts` (204) | DROP | Fixed sentence form ("In workspace X, which ... across all source units"). Their document says it fails for models with about 40,000 rows |
| `everyday.ts` (98) | ALREADY COVERED, one idea | `candidatePaths` reads coal use, oil demand, emissions, temperature rise (ran). Idea: `uncovered()` names a fuel the shown variable leaves out; A has a similar `onlyPartOf` (`brain/variables.ts:208`) |
| `followups.ts` (154) | ALREADY COVERED mostly; port tests | Ran in A: "no, I meant France", "sorry, 2040", "only GCAM", "remove GCAM", "show its CO2 emissions for China" are right. Wrong: "not Germany, France" shows both. Not understood: "undo", "show both scenarios" |
| `insights.ts` (165) | ALREADY COVERED, port `notComputed` | A computes change, peak and rank (`brain/insight.ts` `composeInsight`), shares and per person. But "cumulative CO2 ... 2020 to 2050" and "average ... between" return the plain trend without saying so (ran) |
| `knowledge.ts` (366), `data/projects.json` | ALREADY COVERED | Models, studies and projects: `brain/knowledge.ts`, `aboutModels`, `aboutStudy`, `contents` (`brain/answer.ts:708`), agent tools `model` and `study` |
| `variables.ts` (171) | IDEA ONLY, `variableEdit` | "add wind" after solar replaces solar in A (ran, no model); B2 keeps both. Check with the model first |
| `scenarios.ts` (29) | ALREADY COVERED | `scenarioFor` (`brain/data.ts:77`) |
| `scientific-intent/binding/calculation` (137) | DROP | Needs all six labels in one fixed sentence. A calculates from normal questions. Idea kept as a test: refuse a percentage from a zero start |
| `workspace-selection.ts` (34) | ALREADY COVERED | `studiesNamed` (`brain/data.ts:98`) and `named.codes` in `findData` |

### Web, scripts, benchmark
| Module | Decision | Reason |
|---|---|---|
| `DiscoveryResults.tsx`, `discovery-display.ts` | IDEA ONLY | Search box over a long list. A's reply blocks already have `list`. The live panel is in `i2amparis-frontend`, not here |
| `scripts/local-stack.sh` + test | DROP | Starts two services; only one remains |
| `integration/benchmark` scenarios | IDEA ONLY | 150 scenarios, but the package itself says all 150 reviews are pending and no official score may be drawn. Take question forms, compute the truth fresh from the API |
| adapters, scoring, freeze-v2 | DROP | Tied to local captures and to the old `handleTurn`; A has `evals/` |

## 2. Availability questions

### How each answers today (ran, live API)
| Question | A | B2 native | API truth, all studies |
|---|---|---|---|
| models with hydrogen data for Greece | "TIMES-CAC comes closest" (a text match) | "couldn't match hydrogen to one variable", offers 6 | 5: ALADIN, EU-TIMES, FORECAST, OPEN-PROM, OSeMOSYS-GR |
| models with data for Greece | "1 model: GLOBIOM" (**wrong**) | 2 in one assumed study | 12 |
| studies with CO2 data for Spain | 16 studies "about Spain" (page labels, not data) | 3, right | 3 in the catalogue |
| which studies cover Spain | the same 16 | 3 with data | both readings are fair; say which is meant |
| which studies include Brazil | 5, by text | 10, right | 10 |
| list studies | "28 published studies", link, no list | 29 listed (with the demo) | 28 without the demo |
| is Greece available | "no published results on greece available" (**wrong**) | 6 studies | 6 |
| years for primary energy in India | a chart, no list of years | 20 years, 2005 to 2100, right | the same |
| what years does GCAM have | "model page does not say" | asks: GCAM or gcam | needs a variable |
| scenarios for final energy, EU | a chart | 1, in the assumed study eu-headed | 13 codes under region EU |
| models with data for Fiji | lists all 70 models | says Fiji is not matched | none |

A does have good parts: `contents` lists models, scenarios, regions and variables of a **named** study; the agent has `list_models` and `list_studies`, but both search page records, not published data (read: `brain/agent/tools.ts:555`, `:608`). Turning the agent on therefore does not fix this.

### Through Python Discovery
- The contract requires study, variable **and** region unless one is the target (B2: `integrations/discovery-v1/schema.ts`, `scope()`), and exactly one study. So "which models have data for Greece?", hydrogen in any form, and "list studies" never reach it.
- "Which studies ...?" always uses the live API by their own choice, because the cache can lack newer studies (B2: `natural-discovery.ts`, near `parseRequest`).
- An empty Python answer is checked again against the live API. Python therefore only decides cases the live API could decide too. I did not run the Python service (read and claimed only).

### Is Python at run time worth it? No.
| For | Against |
|---|---|
| Counts only series with real values | Second deployment (Dokku), second owner, shared secret, versions that must match |
| Snapshot id in each answer | About 660,000 rows in memory (claimed); data can be older than the live site |
| | 2,071 rows not addressable because of outer spaces (claimed) |
| | A wrong key gives refused answers, not a fallback (claimed) |
| | Answers only the narrowest questions, and one study at a time |

It does not protect against an outage of the public API either: B2 looks up every name there first (`resolveIn`, `api.distinct` for regions, models, scenarios and variables) and only then calls Python (read).
Outages do matter: during these runs the live API timed out several times, partly from my own parallel calls, and A then failed or answered from another study with a notice. The cure is inside A: one retry, fewer calls at once, and lists saved on disk.
Counting only real values is cheap in A: one `api.rows` call for a narrow scope (346 rows for hydrogen in Greece took 0.7 s; the 5 models found all had values).

### Best design in one service
`distinct` accepts several values per field and works across studies. "Models with hydrogen data for Greece" is one call with 4 region codes and 195 variables: 0.2 s when the API is healthy (ran).
1. Find the target noun (models, studies, scenarios, regions, years, variables).
2. Read place (all its codes), variable, model and study from the words. Any other word is reported, not dropped.
3. Ask across all catalogue studies, leaving out demo studies and the code `-`. A named or open study narrows it.
4. Say the count, the names and the split per study. Years come from rows with values.
5. No result: say so, then offer the nearest scope that has data.

I built this as a 25-line prototype (`scratchpad/run/port/availability.ts`). It gave 5 models for hydrogen in Greece, 3 studies for CO2 in Spain, 10 for Brazil, 20 years for India and 8 models for South Africa, mostly in 0.4 to 1.4 s, up to 6 s in slow spells. One question ran into the API time limit.

## 3. Where it plugs in

**New `brain/places.ts`** (from B2 `tools/places.ts`)
```ts
export type Place = { start: number; end: number; text: string; ids: string[] };
export function namedPlaces(text: string, regions: string[]): Place[];
export function codesOf(place: Place, regions: string[]): string[];
export function unknownPlace(text: string, except?: string[]): string | undefined;
```
`placesIn(text): string[]` in `brain/understand.ts` keeps its signature and calls it, so its many callers (over 50 in `answer.ts` alone) stay as they are. Three things to watch:
- Keep A's label form and its extra words. B2 returns "Türkiye" and "the United States" where A says "Turkey" and "United States", and it misses "globally".
- `placesIn` is not async, and A's `data/regions.json` has no ZAF. The colleague already added that line; take it, and add other missing published codes.
- On A's 401 development messages the two readers differ in 6, mostly in the label form (ran). The risk is small.

**New `brain/availability.ts`**
```ts
export type Target = "modelName" | "scenario" | "region" | "variable" | "workspace_code" | "year";
export type Scope = { target: Target; filters: Filters; topic?: string; unmatched: string[] };
export function availabilityAsked(text: string): Target | undefined;
export async function readScope(text: string, target: Target, api: Results, held?: { filters?: Filters; study?: string }): Promise<Scope>;
export async function availability(scope: Scope, api: Results):
  Promise<{ values: string[]; perStudy: { study: string; values: string[] }[] }>;
```

**Rules, agent off (the default).** In `respond()` in `brain/answer.ts`, after `if (tools.request) return carryOut(...)` and before `byAgent()`:
```ts
const has = await whatHasData();   // inner function: availabilityAsked, readScope, availability, words the reply
if (has) return has;
```
It returns a normal `Draftless`: `headline`, `text`, a `list` or `cards` block, `filters`, `followups`. It needs no model, so it helps with the agent off **and** on. `modelsFor` then calls the same module.
Do not claim "which models cover SDG 13" or "which studies cover steel": without a place or a word such as data or results they are subject questions. On the 401 development messages B2's test claims 3; "cover SDG 13" is the one that must be left alone (ran).

**Agent.** No new tool name: the plan prompt is tuned, and a tenth choice could disturb it. In `brain/agent/tools.ts`, `listModels` and `listStudies` first call `availabilityAsked(call.question)` and return `ok(reply, { last })`. This catches questions that only become availability questions once the planner has written them out in full.

**After the numbers.** `notComputed` becomes one line in `dataReply()` (`notices`), for averages over years and cumulative totals only; A does compute shares and per person.

**Follow-ups.** `conversation.last` gets an optional `available?: { target: Target; filters: Filters }`, so "which scenarios?" and "and for Spain?" work. Today both fail in A (ran).

## 4. Tests to bring over

A's `brain/turn.test.ts` already has a fake `Results` and a `say()` helper of the same shape as theirs, so most need only new names and `headline` in place of `text`.
| B2 test | Change | What it checks in A |
|---|---|---|
| `natural-discovery.test.ts`: places, `unknownPlace` | import path | South Africa is not Africa; every code of the Netherlands; Atlantis, Fiji, Narnia unknown |
| the same: `availabilityTarget` | import path | value questions and "cover steel" are not claimed |
| the same: live fallback, unmatched words, studies, follow-ups | drop the Python cases; expect all studies | a zero counts as data, null does not; unknown words are reported |
| `catalogue.test.ts` | keep rewording, code and scenario cases | "is Greece available?", `Emissions|CO2`, `PR_NDC_CP` |
| `followups.test.ts` | run as turns through `say()` | corrections; adds "not Germany, France" |
| `user-questions.test.ts`: adjectives, unknown place or model, changes from zero | rewrite the expected reply | wrong place never shown |
| `everyday.test.ts` | table against `candidatePaths` | plain names of quantities. Expected paths differ in places, so review each |
| `model-identity.test.ts`: "lists each source model on its own" | expected text | GCAM and gcam keep their studies apart |

Not usable: the discovery-*, shadow, scientific-*, restricted, benchmark-policy, workspace-selection and local-stack tests; they test dropped code.
Add new unseen availability questions with truth from the API. The development set has almost none, so a gain here will not show in the 376 of 401.

## 5. Plan, by value for risk

| # | Step | Files | Test | Lines |
|---|---|---|---|---|
| 1 | Fix the wrong count: `modelsFor` asks for all codes of a place and leaves out `-` | `brain/answer.ts`; use `regionLabel` over `distinct("region", {})` | Greece gives every model under GR, GRC, GREECE and Greece | 15 |
| 2 | Place reader | new `brain/places.ts`, `brain/understand.ts`, `data/regions.json` | their place tests, the five rows in section 0, full development run | 170 + 60 test |
| 3 | Availability module and hook | new `brain/availability.ts`, `brain/answer.ts` | ported tests; the table in section 2 as cases | 200 + 120 test |
| 4 | Rewordings: "is X available", variable and scenario codes; "list studies" shows the list | `brain/availability.ts` | `catalogue.test.ts` | 60 + 40 test |
| 5 | Follow-ups of an availability answer | `shared/types.ts`, `brain/answer.ts` | "which scenarios?", "and for Spain?" | 40 + 30 test |
| 6 | One retry on 429/502/503/504 and dropped links, not on time-outs; at most about 6 calls at once | `tools/results.ts` | fake `fetch` | 40 + 30 test |
| 7 | Say when an average or total is not calculated | `brain/answer.ts` | cumulative and average questions | 15 + 10 test |
| 8 | Agent: the two list tools use the module | `brain/agent/tools.ts` | `run.test.ts` with a fixed plan | 20 + 20 test |
| 9 | Small follow-up gaps: "not Germany, France", "both scenarios", "undo" | `brain/again.ts` or `brain/answer.ts` | `followups.test.ts` | 50 + 20 test |
| 10 | Later: save the lists on disk so they survive a restart during an outage | `tools/results.ts` | restart with the API off | 40 |

Sizes are estimates. Steps 1 to 3 give most of the gain. After steps 2 and 3, run the development set and compare with 376: both sit early in the route and can take messages that other rules answer today.
Steps 1 and 2 also need a check with the model on, because all runs here were without it.

## 6. Limits of this report
- No model calls and no Python service. Statements about Python come from its contract code in B2 and the colleague's documents.
- Live API timings varied from 0.1 to 12 s and other agents may have been using it, so treat them as rough.
- Reading of `turn/turn.ts` (2,828 lines) was limited to the places where the listed modules are called.
