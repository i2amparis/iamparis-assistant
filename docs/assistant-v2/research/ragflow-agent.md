# RAGFlow agentic RAG, and a bounded loop for the assistant

RAGFlow read at 03efdff6 (Go paths are under `internal/`). Assistant read at 4d0c16a (paths under `apps/server/src/`).
Read, not run: no upstream code was executed and no model was called. Times marked *est.* are arithmetic from the
brief's 100 uncached prompt tok/s and 14 output tok/s, not measurements.

## 0. Conclusion

- RAGFlow's default agent (up to 120 rounds, eight tools, a 40,000-character final evidence block) cannot run on our CPU. Its **guards**
  are what is worth porting: search before the first model call, check after the answer rather than before, stable
  evidence numbers, errors as observations, a last round without tools.
- Our main gap looks like **choosing what to look at**, not missing content. For most of the "missed" subjects in the last
  judged conversations, today's keyword search already ranks the right page or tool in the top results (section 2).
- Proposal: code searches everything first and shows numbered candidates; the model writes one short line choosing an
  action; code runs it, checks coverage, and words the numbers. **At most 2 model decisions and 3 tool runs a turn**;
  most turns should need one decision.
- It must be shadow-run and measured first. The earlier rewrite step gave no measurable gain (case-study.md, "What did
  not work"), so there is no guarantee that this will.

## 1. Mechanisms in RAGFlow

### Loop control
| Mechanism | Where | Worth |
|---|---|---|
| Agentic RAG cap: 120 iterations, explicit value > env > default, clamped to 1 | `agentic_rag/agent.go:165-181` | Skip the size |
| Canvas agent: default 5 rounds, graph steps = rounds*2+1 | `agent/component/agent.go:235`, `:1304` | Take the idea |
| **Last round forbids tools** and tells the model its budget is spent, to answer from what it has, and not to claim searches it did not do | `agent/component/agent.go:399` (`roundOptions`), `:576` (`roundInput`) | **Port** |
| Harness loop: default 10, stops when no tool call; hitting the cap is an *error* | `harness/core/react_loop.go:35,120-196` | Avoid: ours falls back |
| Token budget cancels the run; charged at each turn boundary. Their comment records 1.82M tokens on one question while a 500k limit never fired, because streaming calls were not counted | `agentic_rag/agent.go:1217-1237`, `common/token_budget.go:53,78`, `service/agentic_pipeline.go:171` | Port: check before each call |
| Recovery after a deadline runs in a context detached from that deadline, but still ends when the user leaves | `agentic_rag/turn_context.go:29` | Port with AbortSignal |

**Repeated calls.** `LoopGuard` hashes tool + raw arguments (`harness/core/tools_node.go:343-400`, used at `:195`). Two
warnings: nothing outside tests ever constructs one or calls `RecordFailure`; and it hashes raw text, so reordered JSON
passes. The agentic path relies on prompt wording. Its "served but unread" watchdogs are empty stubs in the open edition
(`agentic_rag/stub.go`). Take the idea, on *normalised* arguments.

**Unavailable tools** are removed from the list before the run (`agent.go:957`); an unknown tool name returns a plain
observation instead of ending the turn (`agent.go:2001`).

### Tool schemas and argument repair
- Hand-written JSON schemas with bounds (`agentic_rag/tool_search_chunks.go`, `Info`). Values are clamped again in code
  because the model may ignore the schema (`locate_search.go:69-110`). Requested ids must be a subset of the bound scope
  (`helper.go:100`).
- `intent` is a required argument: what *this call* looks for. Passages are judged against it, since a needed middle step
  can look irrelevant to the final question (`decision_judge.go:58-80`).
- Repair is light: alias keys to canonical (`tools_node.go:276`); strip think tags and fences, `jsonrepair`, one retry
  showing the parse error (`service/deep_researcher.go:541-582`, `:651`); exact category match with a default, never
  substring (`categorize.go:369`); key and type checks on structured output (`component/agent.go:2140-2172`).
- A retry costs a full generation. We should repair in code and never ask twice.

### Compressing tool results
- Locate then read. Snippets: whole if at most 600 characters, else the paragraph, else sentence-aligned up to 1,200
  (`helper.go:200-345`).
- **Evidence registry**: each passage gets a stable number when it is first shown; a repeat can be a stub with the same
  number (`evidence_registry.go:38-110`, `helper.go:735-780`). The stub is off by default.
- A search with no hits returns one concrete next move at the moment of deciding (`helper.go:686`).
- Generic middleware cuts outputs to 2,000 characters and blanks older ones (`middlewares/reduction/reduction.go:68-150`),
  or summarises with the model at 100k+ tokens (`middlewares/summarization/`). Both rewrite earlier text.

### Sufficiency
1. **Filter before showing** (`decision_filter.go:292,473`). A separate classifier (`decisionhead`) scores
   question + passage. The first 3 hits are always kept because gating everything lost gold evidence and cost 48.7% more
   tokens through re-reading (`:91-99`). Anything unjudged is kept. A breaker opens after 3 failures for 60 s
   (`decision_breaker.go`). The checkpoint is about 1.7 GB resident, over 2 GB peak and about 0.41 s per 512 tokens
   (`decisionhead.go:24`, `config.go:32`). Thresholds (0.6; 0.30 for the hosted judge) belong to those models: do not copy.
2. **Search, answer, then verify** (`agent.go:889`, `answerFromClaims` `:1691`). One search runs before the loop; the
   model answers or names the missing fact; code requires a citation; a second call looks only for a **near miss**: right
   subject, wrong question (`claimVerifyPrompt` `:1544`). They measured asking "is this enough?" *before* answering and
   rejected it: it refused pages that held every fact (`:1481`). Near miss is exactly our "answers a nearby question
   silently".
3. **DeepResearcher** (`service/deep_researcher.go:43,199`): retrieve, ask if sufficient, make 2-3 sub-queries, recurse to
   depth 3 in parallel. `NewDeepResearcher` has **no caller** in this HEAD. At depth 3 it could make up to 13 sufficiency
   calls, and it returns only the children's text, dropping the parent's (`:315`).

### Sub-questions and follow-ups
Sub-queries come from *named missing information*, not from the question alone (`deep_researcher.go:67`). Follow-ups are
rewritten as full questions, returning the original on error (`service/generator.go:230,303`); our `rewrite.ts` is
already stricter because `faithful()` rejects invented names. `todo_write` and `think` only echo text back.

### Errors and context budget
- A tool error becomes a `<tool_error>` result and the loop goes on (`helper.go:41,87`); panics too (`tools_node.go:186`).
- Canvas nodes declare `goto` or a default text on failure; cancellation is never swallowed (`canvas/node_body.go:187`).
- Blank or failed run: reuse the last real assistant text, else one synthesis call over collected evidence
  (`agent.go:1084-1160`). Its prompt forbids "I could not find" (`:1947`). **Do not copy that**: we need honest misses.
- Context: 97% of the window, keep system + last message, then trim (`agent/chat/message_fit.go`, `tokenizer/message_fit.go:58`).
  Tool schemas are counted in the budget (`agent_anysearch_budget.go:28`).

## 2. What this means for the assistant

**Search finds it; routing misses it.** I ran `searchKnowledge` and `searchApps` (code only, 0-8 ms per pair) on 13 keyword
queries taken from judged faults (`scratchpad/probe-agent.mjs`):

| Fault (unseen-4) | Already found |
|---|---|
| c125.1 barriers in Kenya / Ethiopia | the mitigation barriers story, rank 1 |
| c125.5 energy access map | Energy Access Explorer, rank 1 of tools |
| c136.2 sunshine in Greece | Global Solar Atlas, rank 1 of tools; studies rank only citizen solar |
| c130.4 German chemical industry | that study, ranks 1-4 |
| c139.2 DICE damages | the DICE page, ranks 1-3 |
| c122.1 what these models are | the glossary entry, rank 1 |
| c127.4 checking a file first | validation guide rank 1; the online validation tool rank 2 of tools |
| c132.2 clinker | only the cement study: **no definition, a real content gap** |
| c139.1 discount rate | EU-TIMES and DICE pages, no explanation: **content gap** |

Caveat: I wrote these queries knowing the faults, so this shows reachability, not a success rate. Those conversations are
now tuning data; a new unseen set is needed to judge the result.

**Why the present shape cannot recover.** `respond()` (`brain/answer.ts:2518`) tries many rules in order and the first match
answers. Only at `:2627` does the model read, seeing one `Before:` line, not candidates or earlier answers. A wrong branch
rarely learns it was wrong: `inWhole()` reruns mostly when the headline matches a "not found" pattern.

**What to keep.** `guard`, `faithful`, `speaksTo`, `uncovered`, `findData`, `composeInsight`, `writeAnswer`, `pick`, the
checked FAQs, and every offered click.

## 3. Loop design

New files: `brain/agent/{loop,tools,line,cover}.ts`. `answer.ts` changes only at the hook.

### States
```
PLAIN    clicks, greetings, page names, exact FAQ        no model, as today
PREPARE  code: subject card + search everything          no model, ~10 ms
DECIDE   model writes two lines                          max 2 per turn
RUN      code validates, repairs, runs 1-2 tools         max 3 per turn
COVER    code compares the outcome with the question     no model
  ok -> ANSWER    gap -> DECIDE (once)    nothing left -> MISS
ANSWER   numbers: composeInsight; text: pick / writeAnswer
CHECK    near miss: code first, one-token model check for text (shadow at first)
MISS     says what was looked for and offers the nearest candidates
FALLBACK today's pipeline
```

**Hook.** After the clicks and exact answers, before `status("Reading your question")` (`answer.ts:2616`). The rules before it
(`onSubject`, `leaning`, `onLastAnswer`) also give confident wrong answers, so step 1 of the rollout is to record which
function made each bad reply. Run COVER on their replies; on a clear gap, enter the loop.

**Subject card**, written by code: open page; study, model or project under discussion with its *title*; the last data
line; the last two exchanges (`rewrite.ts:54` `exchanges`). A `project` and a `study` subject must be added to
`Conversation.subject`, today `{kind:"model"}` only. That is the c135 fault.

**Candidates**: `searchKnowledge(q)`, `searchApps(q)`, `matchFaq(q)`, `studiesNamed`, `modelsNamed`. Run once for the message and
once with the subject's title added, merge by reciprocal rank, at most 8, one per page, keeping **at least one of each
kind that scores**. Text shown is about 12 words each. An embedding leg can join here later.

### What the model writes
```
Subject: IAM COMPACT (project), page /projects/iam-compact
Q: ... A: ...
Found: 1 story Barriers in Kenya, Ethiopia ... | 2 tool Energy Access Explorer ...
M: and what holds it back there
Full: What holds back clean energy in Ethiopia?
Do: open | 1 | barriers in Ethiopia
```
- `Full:` is the reference for COVER. If `faithful()` rejects it, use message + subject title.
- Lines, not JSON: this model already does this format, at about 20 tokens against 50 (`prompts.ts:2`). RAGFlow-style JSON
  with a grammar (Ollama `format` + `z.toJSONSchema`, which works in the installed zod 4.6.7) is an A/B, not the start.
  I have not tested `format` together with `raw: true`.
- Raw completion stays; the comment in `llm.ts` says this build thinks aloud in a chat template. No tool-calling API.
- **Append only.** The second decision continues the first prompt, so only the observation is new to evaluate. Never edit
  earlier text as RAGFlow's reduction does: that discards the cached prefix.
- `data` uses the seven fields of `parseLine`, so its examples and `guard` carry over.

### Tools
Parsed from the line, repaired by code, then validated:
```ts
const n = z.int().min(1).max(12);
const short = z.string().trim().min(2).max(80);
const Data = z.strictObject({ tool: z.literal("data"), ask: z.enum(asks).optional(), topic: short,
  places: z.array(short).max(6), models: z.array(short).max(4), scenarios: z.array(short).max(3),
  years: z.array(z.string().regex(/^(19|20|21)\d\d$/)).max(201) });   // a range is expanded by yearsIn
const Open = z.strictObject({ tool: z.literal("open"), items: z.array(n).min(1).max(2), want: short });
const Compare = z.strictObject({ tool: z.literal("compare"), models: z.array(short).min(2).max(3), about: short.optional() });
const List = z.strictObject({ tool: z.literal("list"), what: z.enum(["studies", "models", "tools"]),
  topic: short.optional(), places: z.array(short).max(3) });
const Search = z.strictObject({ tool: z.literal("search"), query: short,
  kind: z.enum(["any", "study", "model", "tool", "help", "concept"]).default("any") });
const Stop = z.strictObject({ tool: z.literal("stop"), why: z.enum(["enough", "missing", "off", "clarify"]), missing: short.optional() });
export const Action = z.discriminatedUnion("tool", [Data, Open, Compare, List, Search, Stop]);
```

| Tool | Existing code | Model sees back |
|---|---|---|
| `data` | `guard` (understand.ts:306) → `findData` (data.ts:236) → `composeInsight` (insight.ts:2161) | `ok: CO2 emissions; Italy; not shown: Canada; 2005-2050; 12 models`. **Never a value** |
| `open` | by kind: `searchKnowledge(want, {study or model})`, `studyBrief`, `modelSheet`, `pageFact`, `appCard`, `faqById` | title, heading, 45 words |
| `compare` | `compareModels` (answer.ts:1009), to be lifted out of the closure | which facts exist for each |
| `list` | `filterStudies`, `modelIndex` + `modelSheet().covers`, `searchApps` | count and up to 6 numbered titles |
| `search` | `searchKnowledge` + `searchApps`, new hits numbered on | up to 5 new candidates |
| `stop` | none | none |

Citing, uploading, funding and contact arrive as FAQ or help *candidates*, not as tools. Six actions is the ceiling.

### Repair, in code, once
1. Alias the tool name (`read`→`open`, `find`→`search`, `trend`→`data`); cut at the newline; trim; clamp lists.
2. `guard()` drops places, models, years and scenarios nobody named.
3. `open` with a title instead of a number: match against the candidates; a number not on the list is invalid.
4. `data` whose topic yields no `candidatePaths` → `search` with the same words.
5. Still invalid: `open 1` if the top candidate leads clearly, else FALLBACK. No second generation to fix syntax.

### Cover: sufficiency by code
A tool returns `Outcome { status: ok|partial|empty|error, reply?, evidence[], shown{places,models,scenarios,years,subject}, missing[] }`.
- Every place, model, year and scenario in `Full` is shown, or listed in `missing`.
- `uncovered()` / `speaksTo()` (rewrite.ts:83) finds the subject words in what is shown.
- Shape: "why" and "what is" are not answered by a chart alone; a person asking for a tool gets a tool; "compare" shows both.
- Same headline as one of the last three replies = gap, unless a repeat was asked for.
- `ok` → answer with **no second decision**. `partial` → keep the reply, say what is missing first ("Canada is not in this
  study"), and spend decision 2 only if another candidate or place could fill it.

**Sub-questions** are the gaps that COVER names, at most one more round. Two parts joined in one message may use two actions
in one decision (two `Do:` lines, independent, run together).

**Near-miss check** (after `claimVerifyPrompt`): only for text answers and only where code is undecided. One token, yes or no,
with the probability `llm.ts` already returns. Log it without acting until its threshold is set on the judged replies we have
(`judgements*.json`), split into fit and test. If the check fails to run, code's verdict stands.

### Budgets
| | Limit |
|---|---|
| Decisions / tool runs / tools at once | 2 / 3 / 2 |
| Same normalised action | once; a repeat is refused and counts as `stop` |
| Two outcomes in a row with no new evidence | stop |
| Errors | 1 per tool, 2 per turn, then answer with what is there or FALLBACK |
| No new decision after | 12 s |
| Whole turn | 35 s; written part gets what is left, at least a quoted passage |
| Output per decision | 60 tokens |
| Prompt | fixed ≤1,100, card ≤160, candidates ≤240, each observation ≤180 tokens: about 2,000 of 4,096 |

Keep `num_ctx` at 4096: a different value makes Ollama reload the model. If over budget, drop low candidates before the call,
never the subject card.

**Time on the CPU server, *est.*, fixed prompt cached**

| Turn | Sum | Total |
|---|---|---|
| Numbers, 1 decision | 340 new tok 3.4 s + 45 out 3.2 s + lookups | about 7 s + API |
| Text, 1 decision | above + 450 in and 80 out 10.2 s + sentence checks about 4 s | about 21 s |
| Text, 2 decisions | above + about 4-5 s | about 26 s |
| Fixed prompt evicted | + up to 11 s each time | main risk |

Picked answers (12 output tokens) are far quicker than written ones. The decision replaces `understand` and `rewrite`; it must
not be added to them. Slowest measured turn today is 14.4 s on an easy sample, so text turns may get slower: show status
lines per step and the checked headline as soon as it passes.

### Fallback ladder
1. Model off, resting or busy → today's rules (`offline()`), no loop.
2. Invalid action → code's choice or today's pipeline.
3. Decision timed out → today's pipeline **with `write` undefined**, so it does not wait a second 25 s.
4. Evidence but no written answer → quote the best passage, named as such.
5. Nothing covers it → MISS. Do not let the old pipeline turn an honest miss into a nearby chart.
6. User left → stop everything, keep nothing.

**State safety.** `data()` and `remember()` change `conversation.last` and `.draft` while working. Tools must run on a copy and commit
only the accepted outcome, as `inWhole()` does. Do not clone a `Plan`: `goalOf` is a WeakMap keyed on the object.

**Trace.** One `Decision` per step (action, repairs, outcome, tokens, ms, stop reason). No contract change is needed.

## 4. Risks
- **Prompt eviction.** `warm.ts` keeps three prompts warm and we would add one. Measure on the server with `evals/cache-probe.py`
  first. If prompts evict each other, one shared prefix for deciding and writing comes before anything else.
- **The 4B model chooses the wrong candidate.** Numbered choices suit it better than free writing, but `pick` still gave true,
  irrelevant sentences. COVER and "one of each kind" limit this.
- **COVER too strict** gives needless misses and second rounds. RAGFlow saw exactly that. Partial beats refusal.
- **`Full:` is wrong** and everything follows it. `faithful()` stops invented names, not a wrong subject; show the subject chip.
- **Concepts.** No loop explains what the site does not hold. About 30-50 sourced glossary entries (discount rate, clinker,
  damages, partial equilibrium) are a separate, cheap job.
- **Two pipelines** for a while. Delete rules when shadow data shows the loop is better, or this only adds code.
- **Load.** Two loops at once on 16 cores roughly double the waits: allow one decision per turn when another turn is running.

## 5. Rollout
1. Attribute each weak or wrong turn of the judged sets to the function that answered. No model needed.
2. PREPARE + COVER only, logged on stored conversations. Measure: right page in the 8 candidates, gap detected.
3. DECIDE offline on about 150 labelled turns: right action, right arguments, right item. Go on only if it beats `understand`.
4. Shadow in the server, then on for turns with a gap, then for all non-plain turns.
5. Judge on **new** conversations, by someone who made no fixes, loop on and off at the same commit. Also run the 401
   development questions: numbers must not get worse.

## 6. Skip, and why
| Skip | Why |
|---|---|
| 120-round ReAct, `think`, `todo_write` | each round costs about 4-7 s here; the last two only echo |
| DeepResearcher recursion | up to 13 checks; no caller upstream |
| `decisionhead` model | about 1.7 GB, trained elsewhere; code coverage first, a small reranker later if needed |
| Asking "is this sufficient?" before answering | RAGFlow measured it as harmful |
| Summarising or trimming history with a model | nothing to summarise in 2,000 tokens; breaks the cache |
| Raw retrieval knobs as arguments (weights, thresholds, top_n) | a 4B model cannot tune them |
| JSON tool calls with repair retries | 2-3 times the output tokens; a retry is another round |
| Graph engine, checkpoints, sub-agents, Categorize node | for user-built workflows; ours is one fixed state machine |
| `run_javascript`, `web_search`, `exesql` | numbers belong to our code; no external sources |
| "Do not say I could not find" synthesis | contradicts our honest-miss rule |

**Licence.** RAGFlow is Apache-2.0. Ideas here are redesigned; if prompt text (`claimVerifyPrompt`) or code (snippet windows,
registry, breaker) is ported, keep the copyright notice, name the source file, and state the changes.
