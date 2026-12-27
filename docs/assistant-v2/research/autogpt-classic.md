# AutoGPT classic: what to take for the IAM PARIS assistant

Read at AutoGPT commit 40827f0 and assistant commit 4d0c16a. Nothing was executed from upstream, no model was run, no project file was changed. No held-out file was opened.

**Bottom line.** Take the ReWOO shape, not the AutoGPT agent: one model call writes a short plan over typed tools, code checks and runs it, and code words the numbers. Its main gain for us is not multi-step questions. It is replacing the present cascade (read, choose side, rewrite, try again) with one reading that names *which thing on screen* the visitor means. Test it as a probe before building, because two earlier attempts to improve reading with this model did not carry over.

Marks used below: **[seen]** read in the code or counted from files; **[calc]** arithmetic from the brief's speeds; **[judgement]** my view, untested.

## 1. Licence

- `LICENSE:1-4` (repository root): everything outside `autogpt_platform/` is MIT. MIT text at the end of the same file, "Copyright (c) 2023 Toran Bruce Richards". `classic/pyproject.toml:6` also says MIT.
- There is no other licence file in `classic/` or `docs/`, so MIT covers every upstream file cited here.
- `classic/forge/forge/components/platform_blocks/` is a client for the platform. It is MIT by location, but not needed; skipped to stay clear of the Polyform part.
- If code is ported closely, keep the copyright line and MIT text in a notice file. The proposals below are small re-implementations; a comment naming the origin is still fair.

Paths below: `S/` = `classic/original_autogpt/autogpt/agents/prompt_strategies/`, `A/` = `classic/original_autogpt/autogpt/agents/`, `F/` = `classic/forge/forge/`, `B/` = `classic/direct_benchmark/direct_benchmark/`. Ours: `brain/` = `iamparis-assistant/apps/server/src/brain/`.

## 2. What our own evidence says first

Counted from `evals/conversations/transcripts-unseen-3/on` with the verdicts in `judgements-unseen-3.json` (60 turns, code bc6fcfc) **[seen]**:

| Recorded model calls in the turn | Good | Weak | Wrong | Median time (dev GPU, shared) |
|---|---|---|---|---|
| 0 | 10 | 2 | 1 | 5 ms |
| 1 | 11 | 5 | 6 | 1.6 s |
| 2 to 3 | 5 | 3 | 8 | 4.5 s |
| 4 or more | **0** | 1 | 8 | 6.2 s |

- Turns that kept trying never recovered. This is a correlation (hard questions cause more tries), on 60 turns. But it shows the extra calls buy nothing visible.
- The real number of calls is higher: the second reading of each written sentence (`brain/write.ts:101`, `carriedBy`) leaves no trace entry.
- The cascade: `understand` (`answer.ts:2627`), `sideOf`, pick or write plus one check per sentence, then `inWhole` (`answer.ts:2497-2516`) rewrites the message and runs **all of `answerTurn` again**.
- The memory between turns is one seven-field line plus a study and a model id (`shared/types.ts:338`). A failed turn overwrites it. In c101, after "no published results on health impacts of climate change", the next three questions (air pollution, which country, in ten years) got the same sentence.
- From the headlines of the 34 turns that were not good, about 15 lost the subject or the thing pointed at (c102: "what does it conclude", "for which countries", "when was it published", "give me the link"). Only about 5 truly needed two lookups (c105.2, c105.3, c112.2, c112.4, c110.3). **[judgement, my own reading]**
- Two warnings against optimism: writing follow-ups out in full gave 42 good against 41 without (c81 to c100), and 22 variants of the reading prompt gave no gain on the second half of the labels (case-study.md, "What did not work").

## 3. Mechanisms

### 3.1 Components and pipelines
- An agent is a set of components; each implements protocols: directives, commands, messages, after-parse, after-execute (`F/agent/protocols.py:13-46`). `run_pipeline` calls one method on every component in order (`F/agent/base.py:177-253`).
- Order comes from `run_after` and a topological sort (`F/agent/components.py:32`, `base.py:296-317`). Each component can be switched off with a reason, and every run leaves a trace (`base.py:193-233`).
- Retries: a component error repeats that component, a pipeline error restarts the pipeline with the original arguments, up to 3 times (`base.py:195-250`). When the tries are used up the loop simply ends and returns what it has. The docs say it raises (`docs/classic/forge/component-agent-introduction/components.md:235`); the code does not.
- Trap: `_run_after` is one list on the base class (`components.py:17`) and is appended to in place (`:37`), so ordering rules leak to all components.

### 3.2 Action history and compression
- An episode is action + result + optional summary (`F/components/action_history/model.py:22-56`). Success, error and "stopped by the user" are separate result kinds.
- The last 4 episodes are shown in full, older ones as one line each, newest first until a token budget is full (`action_history.py:28`, `:63-92`).
- Compression is one model call per old episode, run in parallel, only when a prompt is really built (`model.py:136-197`, `action_history.py:124-139`). It is skipped while a ReWOO plan is being executed (`A/agent.py:297-307`). The instruction asks for one line that keeps the facts (`model.py:154-159`).
- User feedback is put last in the prompt, once, as its own message (`action_history.py:105-115`).
- Trap: the 4 full episodes are added without a limit check (`:65-78`), so the budget only limits summaries.

### 3.3 Prompt strategies and their price in model calls

Calls assume no parse failure. Each call may be repeated up to 3 times (3.5).

| Strategy | Pattern | Calls for a task with n tool steps |
|---|---|---|
| One-shot, the default (`S/one_shot.py:81-90`, `A/agent.py:664`) | Choose one command, look, choose again. Prompt grows each time | n + 1 (last one is `finish`) |
| **ReWOO** (`S/rewoo.py`) | Plan all, run without the model, then write | **2**, plus more if the last call decides the job is not done |
| Plan and execute (`S/plan_execute.py`) | Plan, then a call for every step; new plan after 3 failures of a step, at most 3 new plans (`:221-228`, `:805-817`, `:345`) | about n + 1; the plan call also does step 1 (`:270-272`) |
| Reflexion (`S/reflexion.py`) | Act, then reflect, also after success (`:192-193`) | about 2n |
| Tree of thoughts (`S/tree_of_thoughts.py:354-364`) | Generate 3, score, select, depth up to 5 | several per step |
| LATS (`S/lats.py`), debate (`S/multi_agent_debate.py:108-124`) | Tree search; 3 debaters, 2 rounds | tens if the sub-agents ran. Their methods (`lats.py:352`, `multi_agent_debate.py:339`, `:428`) are defined, but I found no caller |

Reflexion's default judge searches the output for words such as "error", "cannot" or "not found" (`reflexion.py:466-525`). On our texts that would be wrong often.

### 3.4 ReWOO in detail
- **Format**: `Plan: reason` then `#E1 = tool(arg="value")`; later steps may use `#E1` (`rewoo.py:209-233`). At most 10 steps (`:293`).
- **Parsing**: regular expressions (`:651-712`). References become `depends_on` (`:701`).
- **Execution without a model**: `build_prompt` raises `UseCachedActionException` with the next step (`:354-365`); the agent catches it and skips the call (`A/agent.py:318-340`).
- **References** are replaced in strings, lists and objects; `#E1` does not match inside `#E10` (`:51`, `:179-189`).
- **Failure**: a failed step marks every step that depends on it as "Not executed, because there is no #E1"; independent steps still run, and the writer is told (`:142-154`; test `classic/original_autogpt/tests/unit/test_prompt_strategies.py:187-225`). This is the best part.
- **Refused step**: the plan is dropped and the model goes on from what it has (`:937-952`).
- **Writing**: each result cut to 500 characters (`:537-554`). The writer is warned that evidence may be noise (`:271-281`).

What it does not do, and we must:
1. Check the plan. Text plans skip `validate_tool_calls`; an unknown tool shows up only when it runs (`A/agent.py:575-582`).
2. Reject references to later or missing steps; the placeholder would go through as text (`:182-184`).
3. Run in parallel. `get_executable_steps` and `allow_parallel_execution` exist (`:118`, `:294`) but nothing uses them.
4. Survive a `)` inside an argument: the pattern is `\(([^)]*)\)` (`:669`).
5. Keep two calls of the same tool apart. Parallel results are stored under the tool's name (`A/agent.py:557-561`), so a second call overwrites the first. For "Spain and Italy" that would lose a country. Store by step id.

### 3.5 Commands, validation and retry
- `@command` takes names, description and a schema per parameter; it fails at start-up if schema and function signature differ (`F/command/decorator.py:16-60`, `F/command/command.py:32-61`). The same specification feeds the prompt and the validator (`F/llm/providers/utils.py:20-90`).
- On a bad reply the reply and an error text are added to the chat, and the model tries again, 3 tries in all (`F/llm/providers/_openai_base.py:180-278`, `schema.py:195`). The error names the field and what was given against what was expected (`_openai_base.py:421-440`).
- A tool result larger than a third of the prompt limit is replaced by an error that says not to repeat the call (`A/agent.py:434-439`).

### 3.6 Watchdog
- Compares the new command and arguments with the previous one; equal means "looping", and it should think again with the larger model (`F/components/watchdog/watchdog.py:32-63`).
- As written it does little: it is off by default because `big_brain` is true (`base.py:60`, `watchdog.py:37`), it sets the flag on itself instead of the config (`:60`), and the retry only repeats the after-parse pipeline, with no new model call (`A/agent.py:366-380`). Take the idea, not the code.

### 3.7 Context and permissions
- Files or folders can be kept open as numbered items, which the model closes by number (`F/components/context/context.py:18-65`, `:141-163`). **Short numbers instead of names** is useful to us.
- Permissions: deny lists before allow lists, then ask; no one to ask means deny (`F/permissions.py:66-180`). A refusal goes back as a result that lists what is allowed (`A/agent.py:396-411`).
- Budgets on depth, sub-agents and cycles (`F/agent/execution_context.py:38-74`).

### 3.8 Benchmark
- **Format**: `data.json` with task, category, time limit, difficulty and ground truth (`should_contain`, `should_not_contain`, or a test to run) (`challenges/CHALLENGE.md`, `B/models.py:202-214`).
- **Scoring**: all or nothing, pass at 0.9; a timeout never passes but still shows "would have passed" (`B/evaluator.py:61-70`, `:95-120`). A challenge that checks nothing raises an error (`:100-101`). Reference solutions are themselves tested (`test_benchmark_evaluator.py`). The `llm` judge is not implemented (`evaluator.py:50-53`).
- **Matrix**: strategy x model x challenge x attempt, with steps, cost and time each (`B/models.py:145-242`), a comparison report (`B/report.py:127-198`), and resume after a crash (`B/state.py:101-134`).
- **Regression**: `challenges_already_beaten.json` gives three states (true: always passed; false: sometimes; absent: never), selected with `--maintain`, `--improve`, `--explore` (`B/challenge_loader.py:49-125`). Nothing in the harness updates that file, `is_regression` is always written as false (`report.py:63`), and `--no-dep` is passed along but not used. The idea is good, the bookkeeping is manual.
- **Failure classes**: over-planning, tool loop, missing key action, timeout, unrecovered error, by rules over the steps (`classic/direct_benchmark/analyze_failures.py:66-76`, `:285-340`).

## 4. Would ReWOO help qwen3:4b on 16 CPU cores?

**Cost [calc]**, at 100 uncached prompt tokens/s and 14 output tokens/s, with fixed prompts cached:

| Part | New tokens in | Out | Time |
|---|---|---|---|
| Today's reading (17 output tokens, median, counted) | ~40 | 17 | ~1.6 s |
| Rewrite, when it runs | ~100 | 13 | ~2 s |
| **Plan with a list of things on screen** | ~200 | 20 to 50 | **3.5 to 5.5 s** |
| Pick sentences by number | ~400 | 3 | ~4 s |
| Write from 3 passages | ~450 | 60 to 90 | 9 to 11 s |
| Check one sentence | ~150 | 3 | ~1.7 s |

- Numeric turns: **1 call**. Code words the answer, so ReWOO's second call falls away. This is better than ReWOO itself.
- Text turns: 2 calls when sentences are picked; 2 + number of sentences when written.
- An observe-and-decide loop (one-shot style) costs a call of 3 to 5 s per step and gives a 4B model a chance to go wrong each time. Not affordable.
- Caching matters more than anything: `num_ctx` is 4096 (`brain/llm.ts:85`), and the reading prompt is about 1,330 tokens, or 13 s when not cached. We already have six fixed prompts, of which three are warmed (`warm.ts:11-15`). A plan prompt should **replace** reading, rewriting and choosing a side, not become a seventh. Whether several stay cached on the server has to be measured (`evals/cache-probe.py`).

**For it**: one decision instead of four; plan mistakes are visible and can be tested without running anything; two-part questions become possible; code can compare plan and evidence.

**Against it**: the model reads today's single line right in about 83 to 85% of labelled sentences (88 to 90 of 105, the less-used half). Every extra step multiplies that risk. A plan made without seeing results cannot adapt, for example when a study turns out not to exist. And the plan can be wrong with full confidence.

**So [judgement]**: at most 3 steps, the present line format per step, short handles for things on screen, repair by code, and one fixed fallback per kind of failure instead of re-planning.

## 5. Port proposals, ranked

### P1. One plan call over typed tools (ReWOO, reduced)
Value: high if the probe passes. Effort: L (probe S, 1 step of the work). Calls: 1 for numbers, 2 or more for text; replaces reading + rewrite + side + the second run of `answerTurn`.
Files: new `brain/plan.ts`, `brain/tools.ts`; `prompts.ts` (`planPrompt`), `understand.ts` (keep `parseLine`, `guard`), `answer.ts` (`respond` from line 2616 on; the plain routes before it stay), `warm.ts`.

What the model writes, one line per step, same fields as now plus one for the thing meant:

```
On screen: @1 study "EU steel industry relocation"  @2 model GCAM  @3 chart: CO2 emissions, EU, current policies
Message: does another study say otherwise
E1 = read   | @1 | main result | ...
E2 = studies | not @1 | steel industry | EU ...
```

```ts
type StepId = `E${1 | 2 | 3}`;
type Step = { id: StepId; tool: ToolName; on?: Handle[]; request: Request; needs: StepId[] };
type Plan = { steps: Step[]; by: "model" | "rules"; confidence: number };
type Evidence =
  | { step: StepId; ok: true; rows?: Found; passages?: Passage[]; cards?: Card[] }
  | { step: StepId; ok: false; why: "missing" | "failed" | "skipped"; missing?: Missing; needs?: StepId };

parsePlan(text: string): Plan | undefined;
checkPlan(plan: Plan, ledger: Ledger, message: string): { plan: Plan; repairs: string[]; fatal?: string };
runPlan(plan: Plan, tools: Tools, signal: AbortSignal): Promise<Evidence[]>;   // no model calls
```

- `runPlan` runs independent steps together, stores by step id, and passes failure on to dependent steps (from `rewoo.py:142-154`).
- Only code may use step results as input ("the study found in E1"); no free text is pasted into arguments.
- **Gate before building**: a probe like `evals/understand-probe.ts`. Take the 211 sentences in `evals/review/reading-labels.json` plus about 60 newly written follow-ups with the thing they point at. Compare: today's `understand` against the plan prompt. Go on only if singles do not get worse and the right referent rises clearly. Otherwise keep P2 to P4, which do not depend on it.

### P2. A ledger of what was shown, with handles (episodic history without a model)
Value: high; aimed at the largest fault, the lost subject. Effort: M. Calls: 0.
Files: new `brain/ledger.ts`; `shared/types.ts` (optional field on `Conversation`), `rewrite.ts` (`exchanges`), `answer.ts` (`remember`, line 210; `inWhole`), `subject.ts`.

```ts
type Thing = { id: string; kind: "study" | "model" | "tool" | "project" | "page" | "chart"; label: string; turn: number };
type Episode = { turn: number; asked: string; plan: string; outcome: "answered" | "partly" | "missing" | "failed"; shown: string[]; gist: string };
type Ledger = { things: Thing[]; episodes: Episode[] };
ledgerLines(l: Ledger, words: number): string;          // newest first until full, about 120 tokens
resolve(text: string, l: Ledger): Thing | Thing[] | undefined;   // "the first", "it", "its link"
```

- The gist is the headline, which code already has, so AutoGPT's summarising call is not needed.
- A failed episode must not become the subject. It is kept as "asked, not found", and the last *answered* subject stays available. That is the c101 fault.
- Ids come from what was rendered. The model only ever writes `@2`, so it cannot invent a name, and `faithful` in `rewrite.ts:69` has less to catch.
- Works with today's rules too, so it can ship before P1.

### P3. Compare plan and evidence before speaking, and say what is missing
Value: high; aimed at "answers a nearby question silently". Effort: M. Calls: 0.
Files: new `brain/covers.ts`; `rewrite.ts` (`speaksTo`), `subject.ts` (`uncovered`), `data.ts` (`Found.assumed`, `Missing`), end of `answer.ts`.

```ts
type Gap = { slot: "topic" | "place" | "year" | "scenario" | "model" | "thing" | "ask"; wanted: string; got?: string };
gaps(plan: Plan, evidence: Evidence[]): Gap[];
sayGaps(gaps: Gap[]): { headline?: string; note?: string };   // "There are no results for Germany; this is the EU."
```

- AutoGPT has no such check; its writer model is merely asked whether the task is done. We have typed slots on both sides, so code can do it. The idea taken from ReWOO is that a failed or skipped step is reported, never dropped.
- Rule: wrong topic or wrong thing means no answer from that evidence. Another year, place or scenario means answer, with the difference in the first sentence.
- `speaksTo` already does part of this, but only for numbers after a rewrite (`answer.ts:2510`). Make it apply to every reply.
- Risk: word overlap raises false alarms ("jobs" and "employment"). Compare resolved ids where there are any, words only for the topic.

### P4. A budget and a no-progress guard for each turn
Value: medium to high; mostly speed. Effort: S. Calls: only lowers them; a hard limit such as 2 before writing.
Files: `brain/llm.ts` (wrapper around `Complete`), `answer.ts` (`inWhole`, lines 2691-2733), `write.ts` (trace the checks).

```ts
function budgeted(write: Complete, limit: { calls: number; ms: number }, trace: Decision[]): Complete & { left(): number };
const signature = (plan: Plan, evidence: Evidence[]) => string;   // same as last turn: do not run it again
```

- Replaces the test on equal headlines (`answer.ts:2709-2714`) with a test on equal plan and evidence, before anything is written.
- Every call leaves a trace entry, so evals can show calls and tokens per turn.
- Test first with the budget only: turns with 4 or more calls were good 0 times out of 9, so little can be lost. A cheap A/B on conversations already used for tuning.

### P5. Evals: repeated runs, three-state regression and a comparison matrix
Value: high for deciding P1 to P4 honestly. Effort: S to M. Calls: none in production.
Files: `evals/run.mjs`, `evals/conversations/run.mjs`, new `evals/ledger.json` (dev questions only).

```
node evals/run.mjs --attempts 3 --config plan,today --maintain | --improve
{ "dev-trend-07": { "passed": 3, "of": 3, "state": "always" | "sometimes" | "never", "commit": "…", "calls": 1, "tokens": [1331, 17] } }
```

- Today one run per round is made and the score moves by up to 9 of 401 for no reason (370 to 379). `--maintain` answers "did I break something" quickly.
- Let the tool write the ledger after a clean run; AutoGPT left this manual and it went stale.
- Add rule-based failure classes from the trace: lost referent, wrong act, gap not said, content not retrieved, claim refused, budget used up. This shows which part to fix, which a bare "wrong" does not.
- Take over: a question whose `expect` checks nothing must fail; timed-out replies count as failed but keep "would have passed"; unfinished runs can be continued.
- Held-out stays outside all of this: totals only, no ledger.

### P6. One definition per tool
Value: medium (needed for P1, tidy otherwise). Effort: M. Calls: 0.
Files: `brain/tools.ts`, replacing the switch at `answer.ts:2649-2673`.

```ts
type Tool<I> = { name: ToolName; says: string; input: z.ZodType<I>; example: string; status: (i: I) => string; run(i: I, c: Context): Promise<Evidence> };
```

One place gives the prompt's list, the validation, the status line of the stream and the test table. Keep to about 7 tools: `numbers`, `read`, `studies`, `models`, `apps`, `page`, `about`. Adding a tool changes the cached prompt, so do it rarely and with an eval run.

### P7. Repair by code, then one retry with the error
Value: low to medium. Effort: S. Calls: 0, at most +1.
Files: `brain/plan.ts`.

First repair without the model: nearest tool name, drop references that do not exist, cut to 3 steps. Only if no line can be read, ask once more with the bad line and one sentence of error; at temperature 0 the same prompt would give the same line, so the error text is needed. Then fall back to `offline()`. Record how often it happens; if under 2%, delete the retry.

### P8. Ordered routes with a trace
Value: medium for upkeep, none for the score by itself. Effort: M. Calls: 0.
Files: `answer.ts:2518-2614`.

The many early returns in `respond` become a list `{ name, when, run }`, run in order, each able to be switched off, with the winner in the trace. Then evals can switch one route off and see whether it helps on questions it was not written for. That is the evidence needed to delete rules.

**Suggested order**: P5 (small part: attempts and calls per turn), P4, P2, P3, then the P1 probe, then P6 + P1 if it passes. P8 when touching `respond` anyway.

## 6. Skip, and why

| Mechanism | Why not |
|---|---|
| One-shot loop | A call per step; the prompt grows and 4B models drift |
| Plan-and-execute with re-planning | A call per step, and up to 3 more plans after failures. A fixed fallback in code is cheaper |
| Reflexion | About twice the calls; the default judge is a word list; lessons do not fit single visitors |
| Tree of thoughts, LATS, debate | Many calls; the same 4B model would judge its own work |
| Summaries by the model | A call each, and an invented fact would stay in memory. Headlines and ids are exact |
| Three retries | Up to three times the wait on CPU. Once at most |
| JSON with thoughts, criticism and plan (`one_shot.py:30-36`) | Our prompt file notes JSON costs about 50 tokens against 20 for a line; "thoughts" add seconds without a use |
| The ReWOO writer that may call more tools | Endless turns. Ours writes or says what is missing |
| Switching to a larger model | There is only one |
| Permission prompts, sub-agents, file, shell and web tools | All our tools only read. The one lesson kept: a refusal is reported as a result that names what is possible |
| Component retries | They hide faults; the results service already has its own error path |
| Scoring by exact strings only | `evals/checks.mjs` is already stronger, with numbers read independently |

## 7. What I could not settle

- Whether qwen3:4b can write a valid two-step plan. No model run was allowed here; the P1 probe answers it.
- Whether the server keeps six fixed prompts cached. If not, merging prompts is worth more than anything above.
- The link between many calls and bad replies rests on 60 turns of one set and does not prove cause.
- The multi-step and lost-subject counts are my reading of headlines, not a second full judgement.
