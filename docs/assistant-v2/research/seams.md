# Our architecture and its seams

Assistant `iamparis-assistant`, branch assistant-v2-integrations, HEAD 4d0c16a. Panel `i2amparis-frontend`, branch assistant/v2-integrations.
Paths are relative to `apps/server/src` unless said otherwise; `answer.ts` means `brain/answer.ts`.
Checked: `vitest run` gives 607 passed, 1 skipped, 22 files, about 8 s. No model evaluation was run, no held-out file opened, no project file changed.
Read in full: the server's turn path, state, knowledge, tools, app and store. Read only by signature and in part: the bodies of `names.ts` and `insight.ts`, and the panel's display components.
Parts marked PROPOSED are my design, not existing code.

## 1. Path of a turn

1. `index.ts:7-18`: `openStore(DATABASE_PATH)`, `liveResults()`, `createApp(store, results)`, then `void warmUp(results)` (`brain/warm.ts:8`: prompts understand, rewrite, write; `distinct("variable")` for every study).
2. `app.ts:87 createApp(store, results: Results, model: Complete | null = complete)`. Middleware: host and origin (98), CORS (108), body limit 32,000 (117), session UUID for `/api/conversations/*` (121).
3. `app.ts:156 POST /api/conversations/:id/turn`
   - Body `turnSchema` (41), strict: `{text, context?}` or `{token, option, context?}`. Unknown fields give 400.
   - Limits: conversation busy 409; 3 per session 429; `maxBusy` 8 overall 429; 200 messages 400.
   - `run(show)` (205) races `gone` (reader left) with `answerTurn(conversation, input, {api, write, status, delta})`. `api` and `write` are wrapped in `until(signal, ...)`, which is how a stop reaches the model.
   - Then: user message pushed (`asked`, 199), assistant message pushed, `store.save`, `outward()` (61; strips session and trace unless `ASSISTANT_DEBUG=1`).
   - JSON (246-255), or SSE (256-281) when Accept asks: events `status {text}`, `headline {text}`, `delta {text}`, `done <Conversation>`, `error {error,status}`.
4. `answer.ts:185 answerTurn(conversation: Conversation, input: TurnInput, tools: TurnTools): Promise<Reply>`, one function up to 2754. `TurnTools` (37) = `{api: Results; write?: Complete; status?(text); delta?(text, headline?); whole?: boolean}`.
   - Normalise (192-203): `translate` (model, foreign text only), `inFull`, strip greeting, `yearsLater`, `ordinal`, `correctSpelling`.
   - Subject inputs (204-208): `chart`, `here = pageSubject(path)`, `last`, `before = parseLine(last.line)`, `lastDraft`.
   - `respond()` (2518), below.
   - Miss handling (2692-2701): `fromScreen()`, then `inWhole()`.
   - Finish (2702-2753): `last.measure`, name cleaning, stale-data note, repeated-headline handling, cards on dead ends, follow-up filter, then `{...answer, followups, blocks, title, trace, ms}`.

### Order inside `respond()` (first match wins)

| Line | Step |
| --- | --- |
| 2519 | option tokens: always "belongs to an earlier version" |
| 2520 | reset words |
| 2527-2561 | "how does it work", "studies on that", thanks, bye, doubts, small FAQs |
| 2562 | `smallTalk` |
| 2564 | `onSubject` (1115): the open or last subject |
| 2566 | `leaning` (2054): most follow-ups; includes `moves`, `operate`, `whence`, `reasons`, `perPersonAsked`, `aboutTool`, `forPeople` |
| 2568-2591 | `aboutChart`, `onLastAnswer`, "open it", `plainly`, `cite`, `contents` |
| 2596-2614 | page rules, glossary, `matchFaq` |
| 2616-2625 | `REWRITE` gate: `inWhole()` = rewrite, then `answerTurn` again on an empty conversation |
| **2627** | `understand(text, context, tools.write, trace)`: the only planning model call (about 70 tokens out) |
| 2629-2648 | corrections; `inWhole` again when confidence is below 0.6 |
| 2649-2673 | `switch(request.act)`: data/study to `eitherSide`; studies to `listStudies`; model to `aboutModels`; tool to `findTools`; page, platform, chat, off; default FAQ or `explain` |

Two main ends: **data** (333) = `findData` → `offerable` → `dataReply` → `composeInsight` (code words the numbers). **explain** (591) = `searchKnowledge` → `writeAnswer` (up to 3 passages; each sentence verified) → fallbacks.

Model calls per turn: 0 for rules, usually 1 for data, 1 + 1 + one verification per sentence and source for prose. All are sequential on one Ollama.

## 2. State and subject

Stored in SQLite, `conversations(id,title,state,updated,session)`, where `state` is the whole `Conversation` JSON (`db/store.ts:7`). Type: `shared/types.ts:325`.

- `last {line, study?, model?, places?(≤4), ranking?, measure?}`: `line` is the request DSL `act|ask|topic|places|models|scenarios|years`.
- `draft`: filters, years, goal, assumed dimensions of the last numbers.
- `messages[].reply`: whole replies, re-read by `ordinal`, `toolShown`, `operate`, `fromScreen`, `whence`, `leaning`.
- `brief`, `finder`, `pending`, `subject` are legacy; v2 does not use them.

**There is no explicit subject.** It is derived again each turn by at least ten competing resolvers: `ordinal`, `onSubject`, `leaning`, `moves`, `operate`, `onLastAnswer`, `plainly`, `understand` with `guard` and `settle`, `findData(keep)`, and `rewrite`/`inWhole`. Three weaknesses follow:

- `explain` writes `last` only when it is scoped, or when there is no `before`, or `before` was explain. After numbers, an explained concept is therefore not remembered, and "and why does that matter?" goes back to the numbers.
- `inWhole` is skipped on study pages and after studies, unless the last answer missed.
- The DSL has no slot for a concept, an app, a list just shown, or a project.

A subject record belongs in `conversation` as a new optional field. The store needs no migration, since state is JSON. `outward()` sends the conversation, so a new field also reaches the panel (additive, but strip it if internal).

## 3. Reusable capabilities

"Pure" = no I/O and no conversation. Files that load JSON do so at import.

### Numbers
| Capability | Signature | Notes |
| --- | --- | --- |
| Data query, ranking, comparison, share, "when" | `brain/data.ts:236 findData(request: Request, text: string, api: Results, trace: Decision[], keep: {study?, previous?} = {}): Promise<Found \| Missing>` | I/O through `api`; pushes to `trace`; throws service errors. **Ranking, share and pair detection read `text`, not only `request`.** |
| Wording | `brain/insight.ts:2161 composeInsight(given: InsightInput): Insight` | Sync. Gives headline, text, blocks, scope, followups, sources, notes. `ask`: trend, value, highest, lowest, compare, when, agreement, overview. Input: `{plan, ask, question, assumed, years, target?, simple?, notice?, alternatives?}`. Also reads `question` and the `goalOf` WeakMap (74). |
| Order of places | `data.ts:151 topPlaces(rows, scenario, wanted, lowest, n, change?)` | pure |
| Names to codes | `data.ts` `regionFor` 41, `modelFor` 67, `scenarioFor` 77, `studiesNamed(text)` 98, `oneUnit(rows)` 120 | pure |
| Topic to variable | `brain/variables.ts` `candidatePaths(topic)` 77, `resolveVariable(topic, available, study?)` 330, `splitTopics` 344, `mixOf` 214, `pairOf` 242, `shareOf` 274, `changeAsked` 304 | pure |
| Conversions and verdicts | `brain/again.ts` `perHead` 42, `convert` 69, `rankHeads` 99, `goalVerdict` 132, `timesReached` 188 | pure |
| Labels and units | `brain/names.ts` `variableName` 1129, `describeVariable` 1114, `regionLabel` 1240, `modelLabel` 1282, `scenarioName` 1322, `scenarioMeaning` 1350, `formatValue` 1364, `unitName` 1475 | pure, memoised |
| Raw results | `tools/results.ts:6 Results {distinct(dimension, filters), rows(filters, saved?), models?()}`; `liveResults()` 133 | network, cached, 12 s timeout |
| Rows to plan | `turn/analysis.ts:5 buildPlan(draft, rows): Plan` | pure; throws on empty rows or mixed units |

`Found = {kind, draft, plan, assumed, notices, notes, alternatives, standing?}`; `Missing = {what: "topic"|"place"|"rows", topic, place?, places?, variables?}`.

### Text and catalogue
| Capability | Signature | Notes |
| --- | --- | --- |
| Knowledge search | `brain/knowledge.ts:484 searchKnowledge(query, {limit?, kinds?, study?, model?, project?} = {}): Hit[]` | **Sync**, pure, BM25 over 2,440 passages (model 1,708, study 502, docs 117, story 33, project 29, glossary 26, page 25). `Hit {passage, score}`; a fused rank needs a new optional field |
| Study, model | `studyBrief(code)` 844, `modelSheet(id)` 869, `modelIndex()` 880 | pure; 29 studies, 70 models |
| FAQ | `matchFaq(text): {faq, score} \| undefined` 801, `faqById` 750, `faqList` 749 | pure; 103 entries |
| Glossary | `tools/catalog.ts:93 terms`, `variableDescription` 99, `mentions` 169, `matchOption` 194 | pure; only 26 terms, one reason concepts fail |
| Studies by facet | `tools/studies.ts` `filterStudies(selection)` 67, `namedFacets(key, text)` 98, `studyCard` 131 | pure |
| Apps | `tools/apps.ts:207 searchApps(query, selection): {hits: {app, score, words}[], words, unknown}`, `namedApps` 96, `appCard` 277 | pure; 152 apps |
| Pages | `brain/pages.ts` `pageAsked` 23, `pageAt` 33; `catalog.ts` `namedPage` 248, `namedSitePage` 277 | pure |
| Checked prose | `brain/write.ts:186 writeAnswer(question, passages, write, trace, onText?, quotable = "always"): Promise<Written \| undefined>` | model; `Written {headline, text, sources}` |
| One check | `write.ts` `problemWith(sentence, passages, question)` 47 (pure), `carriedBy` 96 (model) | |
| Relevance parts | `brain/subject.ts` `subjectShare(question, shown, places = [])` 369 (0 to 1), `uncovered` 343, `subjectOf` 362, `missingName` 308; `brain/rewrite.ts` `speaksTo(full, reply, names)` 83, `noAnswer(reply)` 49 | pure |
| Standalone question | `rewrite.ts:89 rewrite(text, conversation, write, trace)` | model; needs `conversation.messages` |
| Page control | `turn/chart.ts` `chartFilters` 16, `planPatch` 23 | pure |

### Not callable today
These are closures in `answerTurn`: `dataReply` (217, Found to Reply), `contents` 698, `aboutStudy` 725, `listStudies` 795, `aboutModels` 897, `profileOf` 975, `compareModels` 1009, `listModels` 1033, `findTools` 1285, `modelsFor` 2311, `growthByModel` 2326, `aboutTool` 2345, `perPersonAsked` 1779. `studyToCard`, `modelToCard`, `passageCards` are module-level but not exported.
PROPOSED: tools build thin versions on the exported functions. Do not start by splitting `answer.ts`; that blocks everyone. The conductor may only add `export` to the card helpers, or move them to `brain/cards.ts`, before the others start.

## 4. Seams (PROPOSED)

Read flags at call time, as `REWRITE` is (2502, 2617), so tests can use `vi.stubEnv`. All default to today's behaviour.

### A. Agent path: `ASSISTANT_AGENT=off|gate|first`
New `brain/agent/`; one entry `runAgent({text, conversation, before, here, chart, api, write, status, delta, trace}): Promise<Omit<Reply,"trace"> | undefined>`; `undefined` = go on as before.

- `gate`: call just before `understand` (**answer.ts:2627**). Exact rules, FAQs and clicks stay free of model calls.
- `first`: call before `onSubject` (**2564**). Needed to fix lost subjects, because `leaning` takes most follow-ups before 2627. Start with `gate`, but measure `first`: `gate` alone cannot repair the main weakness.
- Returning from inside `respond()` keeps the finishing pass (names, follow-ups, stale note).
- Skip it when `tools.whole`. Snapshot `conversation.last` and `draft`; restore both on `undefined`.
- Set `conversation.last` with `lineOf(request)` using one of the existing acts, or the next turn loses `before`.
- Numbers only through `findData` + `composeInsight`; prose only through `writeAnswer`. The model picks a tool and arguments, never a figure.
- `complete` (`llm.ts:48`) is raw completion without JSON schema or native tool calls. A line DSL as in `understandPrompt` fits; constrained JSON needs an additive `format` option there.
- On production CPU (100 uncached prompt tok/s, 14 output tok/s), a step with 300 new prompt tokens and 40 output tokens takes about 6 s. Allow one planning step, at most two.

Alternative without touching `answer.ts`: choose the turn function at `app.ts:208`. It loses the closures and the finishing pass, so use it only for a shadow comparison.

### B. Hybrid retrieval: `ASSISTANT_RETRIEVAL=bm25|hybrid`
Keep `searchKnowledge` as it is: about 20 callers use it synchronously and compare its **absolute** score with 8, 12, 13, 14, 15 or 25. Fused scores would silently change the routing.

- New `brain/retrieve/hybrid.ts`: `retrieve(query, options, signal?): Promise<Hit[]>`: BM25 top 40 + cosine top 40, rank fusion, original BM25 `score` left in the hit, fused rank separate. On any embedding failure: `searchKnowledge`.
- New `brain/embed.ts` (Ollama `/api/embed`, short timeout of its own) and `scripts/build_embeddings.mjs` writing vectors keyed by passage id plus a content hash. 2,440 vectors need no database.
- Use only at `explain` (**604**), `platform` (**1366**) and in the agent's search tool. Both are already async.

### C. Relevance gate: `ASSISTANT_GATE=off|log|on`
New `brain/relevance.ts`: `judge(question, reply, {places, before}): {verdict: "ok"|"partial"|"off", missing: string[]}`, rules first (`subjectShare`, `uncovered`, `speaksTo`), a model check only when unsure.

- Call **after the miss handling, between answer.ts:2701 and 2702**, not when `tools.whole`.
- `off`: try `inWhole()` once, then say what is not covered and offer the near answer. `partial`: name the difference in the headline.
- Run `log` first (a Decision in `trace` only), then set the threshold on dev conversations.
- Prose may already be streamed. `done` replaces it in the panel, so the text visibly changes. For prose it is better to judge the *passages* before `writeAnswer` (in `explain`); data replies do not stream.
- Existing partial gates, not to be duplicated: `noAnswer`, `speaksTo` (only in `inWhole`), `sharesSubject`/`saysOfIt`, `yesHolds`, `unstated`, `withNumbers`.

### D. AG-UI endpoint: `ASSISTANT_AGUI=1`
`app.ts:178-244` (abort, `asked`, `run`, `keepQuestion`, `free`) must become a shared `startTurn(...)`; otherwise the busy and stop rules exist twice. Then new `agui.ts` registers `POST /api/conversations/:id/agui`, which inherits the session check.

| Ours | AG-UI |
| --- | --- |
| start | RUN_STARTED |
| `status` | STEP_STARTED / STEP_FINISHED |
| `headline`, `delta` | TEXT_MESSAGE_START, CONTENT, END |
| agent tool (new optional `TurnTools.step`) | TOOL_CALL_START, ARGS, END, RESULT |
| `done` | CUSTOM `iamparis.reply` or STATE_SNAPSHOT, then RUN_FINISHED |
| `error` | RUN_ERROR |

- AG-UI clients send the whole message history: more than the 32,000 body limit, and refused by the strict `turnSchema`. Give it its own schema, use only the last user message; the server's state stays the truth.
- Replies without streaming (numbers) emit no `delta`: send headline and text once at the end.
- CORS allows only Content-Type and X-IAMPARIS-Session, GET and POST.
- Panel: the wire format is known only to `src/lib/assistant/stream.js` (`readEvents`) and `sendTurn` in `src/lib/utils/api/assistant.js:217-253`, which maps to `onstatus`, `onheadline`, `ondelta`. A second client with the same `Client` interface (`state/assistantThread.svelte.js`) is enough; components do not change. Keep the 409 retry and the 404 "start again" behaviour.

## 5. How tests stub things

- Results: an object of type `Results`. `app.test.ts`: `nothing = {distinct: async () => [], rows: async () => []}`. `brain/turn.test.ts`: a small made-up published table; helper `say(c, text, {results, path, chart})` calls `answerTurn(c, {text, context}, {api})` without a model and pushes the messages itself.
- Model: a `Complete` function, `async () => ({text, confidence, ms, tokens, model})`; `rewrite.test.ts` also records the prompts; `app.test.ts` has `hanging()` for stops. `createApp(store, results, null)` = no model.
- HTTP: `createApp(openStore(":memory:"), ...)` and `app.request(...)`. `llm.test.ts` uses a real local server, `vi.stubEnv` and fake timers.
- `brain/fixtures/live.json` for `insight` tests. No vitest config.
- **Consequence:** `turn.test.ts` runs without a model, so it pins the rules path only. An agent needs a scripted `Complete` that answers by prompt; stub `embed` as an injected function too.
- `evals/*-probe.ts` and `evals/content/*` import `findData`, `understand`, `lineOf`, `complete`, `matchFaq`, `searchKnowledge`, `studyBrief`, `writeAnswer`, `sideOf`, `studiesNamed`, `placesIn` and prompts. Vitest does not run these; keep the signatures. `evals/with.sh` passes flags on from the environment.
- Panel: `tests/unit/assistant/*` (answer, chart, client, feedback, stream, suggestions), `tests/unit/state/assistant*.test.js`, and `tests/assistant-stub/{server,replies}.mjs` (port 8795) for `tests/e2e/assistant.spec.js`. The stub speaks our SSE; add AG-UI there.

## 6. Ownership (PROPOSED)

| Owner | Only this person edits | Creates |
| --- | --- | --- |
| **1 Conductor** | `brain/answer.ts`, `app.ts`, `index.ts`, `shared/types.ts`, `brain/warm.ts`, `brain/llm.ts`, `config.ts`, `.env.example`, `package.json` and lockfile, `turn.test.ts`, `app.test.ts` | `turn-runner.ts` |
| **2 Agent and state** | `brain/understand.ts`, `brain/data.ts` and their tests | `brain/agent/{run,tools,plan,state,prompt}.ts` + tests |
| **3 Retrieval and content** | `brain/knowledge.ts`, `data/*.json`, `scripts/build_*` | `brain/retrieve/*`, `brain/embed.ts`, `scripts/build_embeddings.mjs` |
| **4 Relevance and grounding** | `brain/{write,pick,rewrite,subject,side,prompts}.ts` and tests | `brain/relevance.ts` |
| **5 AG-UI and panel** | the panel's assistant files, tests and stub | `agui.ts`, `agui.test.ts`, the panel's AG-UI client |

Nobody edits `insight.ts`, `names.ts`, `variables.ts`, `again.ts`, `tools/*`, `turn/*`; ask the conductor. `evals/` and docs: conductor, after the merge.

Order:
1. Conductor, first and alone: interfaces, `startTurn`, the hooks behind flags calling stubs that return `undefined`, card helpers exported.
2. 2 to 5 in parallel, one git worktree each, since a shared checkout shares its test runs and index.
3. Merge 3, 4, 2, 5; evaluate one flag at a time, because the GPU is shared.

Freeze in step 1: `runAgent`, `Tool {name, description, args: zod, run(args, ctx): Promise<ToolResult>}`, `retrieve`, `judge`, `TurnTools.step?`, the subject field in `Conversation`, and the flag names.

## 7. Dangers

**Routing**
- First match wins, and `respond()` has dozens of wording rules before the model. A new rule catches more than intended. `leaning` runs before `understand`.
- **Wording drives control flow.** `noAnswer` (`rewrite.ts:49`), `deadEnd` (answer.ts:501) and 2692 match our own headlines ("I could not find..."). `last.ranking` depends on a note starting "Ranked among" (441), `last.measure` on `per person` or a percentage in the headline (2702-2704). Rewording a headline, or a gate that rewrites one, changes later routing.
- BM25 thresholds are absolute: adding many passages (more glossary, for example) moves IDF and scores, so routing can shift without a code change. Rerun tests and dev questions after content changes.

**State**
- `conversation` is mutated during the turn. Speculative `data()` and `aboutStudy()` calls are undone by hand (509-516, 544-546, 576-585, 1151-1157, 1274-1280, 1709-1712). An agent that tries two tools has the same problem: run tools on a copy.
- The user's message is **not** in `conversation.messages` during `answerTurn`.
- `lineOf`/`parseLine` lose information: 120 characters, commas split, "|" replaced, year ranges collapse. An unknown `act` parses to `undefined` and the subject is lost.
- `goalOf` is a WeakMap keyed by the plan object: cloning or serialising a plan between `findData` and `composeInsight` drops the goal.
- Whole replies with plan rows and trace are saved every turn; agent observations in the trace make the row grow.

**Module-level**
- `llm.ts:36-37` `restUntil`: one unanswered timeout pauses **all** model calls for 60 s. An embedding or judge call through `complete` could switch the writer off. Embeddings need their own breaker.
- `tools/results.ts` caches and its 30 s rest; `names.ts` memo; `app.ts` `busy` map: single process only.
- `knowledge`, `catalog`, `apps`, `spelling` read `../../../../data` at import: moving files breaks paths, and a bad data file stops the server.
- Imports run one way: `rewrite` and `side` → `subject` → `understand` → `knowledge`; `data` → `understand`. New modules import from these, never the reverse.

**Model**
- `num_ctx` is fixed at 4096. Prompts are kept byte-stable for Ollama's prefix cache, and only three are warmed; another prompt competes for cache slots on the CPU server. Put changing text last, and warm any new prompt.
- An embedding model shares 8 GB (dev) or the 16 cores (production) with qwen3:4b; check that Ollama keeps both loaded.
- `understandPrompt` serves clicks, follow-ups and evaluations alike; editing it moves everything. Give the agent its own prompt.

**Contract**
- Streamed `delta` text cannot be withdrawn, only replaced by `done`.
- `turnSchema` is strict: a panel sending a new field to an old server gets 400. Deploy the server first.
- The panel changes the page only through `navigate` and `chart.apply`, on a click, after `sanitizeChartPatch`. AG-UI front-end tools must use the same `assistantBridge.run`, never execute by themselves.
- The panel checkout has an uncommitted change that is not ours: `tests/unit/charts/__snapshots__/golden.test.ts.snap`. Do not commit it.
