# RAGFlow: conversation, prompts and citations, and what to port

Upstream read at `03efdff6` (26 Dec 2026, Apache-2.0). Paths starting `internal/` are RAGFlow; `brain/` is `iamparis-assistant/apps/server/src/brain/`.
No project file was changed, no model was called. The draft prompts below are **untested**. I did not open the held-out files or the final set (`*-unseen-4`); the measurements use the already-read sets `unseen` 1 to 3.

## 1. Short answer

1. **RAGFlow has no mechanism that stops a nearby answer.** Its chat path has a rewrite, a similarity threshold and an "empty response" that fires only when *zero* chunks reach the prompt. Closest useful ideas are in its newer memory code: say the gap in the first sentence, never substitute an adjacent fact, and update/replace memory by subject + attribute.
2. **Our rewriter is not the bottleneck; what happens after it is.** We already rewrite better than RAGFlow does. But when the rewritten question gets no acceptable answer, `inWhole()` returns `undefined` (`brain/answer.ts:2508-2510`), the full question is forgotten, and the ordinary route answers the short message unchecked (2622-2673). In the old transcripts this gives "Are we on track to meet the EU emissions target for 2040?" -> *world, net zero, 2050*.
3. **Do not build the gate from left-over words.** I measured it: it flags 36 of 56 good number replies. Use typed slots in code, plus one short model verdict only where code cannot tell.

## 2. RAGFlow mechanisms

### 2.1 Order of the chat pipeline (`internal/service/chat_pipeline.go`)
SQL on structured data first, and if it answers, stop (674-743) -> full question (836) -> cross-language (851) -> metadata filter (874) -> keywords (884) -> retrieval (950) -> empty response (1160) -> prompt, trim (1257) -> generate -> citations (3532). Refinement steps are optional and each is a separate model call: up to four before the answer.

### 2.2 Full-question rewriting
- `generator.go:230-291` template, `303-364` call. Runs if `refine_multiturn` is on and there is more than one user question (`chat_pipeline.go:836`).
- Input is the **whole** conversation, user and assistant, citation markers removed (316-325). No trimming of its own.
- Constraints, in full: generate a full question that would follow the conversation; turn relative dates into absolute ones (today, yesterday, tomorrow are given); if already complete, return it unchanged; generate nothing except the refined question; same language as the user (or a given one). Three examples.
- The user message is only `Output: `. Any error, empty text or `**ERROR**` falls back to the last user message (347-362).
- **No faithfulness check at all.** Ours (`brain/rewrite.ts:69 faithful`) rejects new numbers, places, models and capitalised names. Keep ours.
- After rewriting, only the rewritten text is searched, but the *answering* model still gets the original messages.

### 2.3 Cross-language
`generator.go:125-226`, prompts `internal/rag/prompts/cross_languages_{sys,user}_prompt.md`. Temperature 0.2; one call for all languages, answers split on `===`; translations **replace** the question (`chat_pipeline.go:861`). Failure keeps the original. Ours translates to English before anything else (`understand.ts translate`), which suits an English-only corpus.

### 2.4 Keywords
`generator.go:56-114`, `keyword_prompt.md`: top N (3 in chat, `chat_pipeline.go:888`), same language, comma separated, "Output keywords ONLY", temperature 0.2. Appended with a comma so the last question word and first keyword do not fuse (36-50).

### 2.5 Answer prompts and "nothing found"
- Default chat prompt (`internal/service/chat.go:933-940`): when *all* content is irrelevant, the answer must contain "The answer you are looking for is not found in the dataset!".
- Default empty response (943): "Sorry! No relevant content was found in the knowledge base!". It applies only when no passage reached the prompt and there are no attachments (`chat_pipeline.go:2664`); no model is called; no sources are attached if the passages never fitted in the prompt (2673).
- Search summary (`ask_summary.md:5-6`): if the knowledge is only partly relevant, *point out the mismatch* and summarise the closest content; refuse only if completely irrelevant.
- Memory answers (`memory_answer.go:127-160`) are the strictest: no "substituting adjacent facts"; if the rows do not hold the fact, **the very first sentence says so**, related context only afterwards. Best wording to borrow.
- `memory_context_guards.go:72-101` evidence floor: if the best *semantic* score is under the floor, return no rows; if there is no semantic score, do not fire. Opt-in, no default value.
- Agentic path: a judge scores passage **relevance** (not sufficiency) against the step and the whole question, keeps at p >= 0.30, and keeps everything if the judge fails (`internal/agentic_rag/decision_judge.go`). Relevance does not detect a nearby answer.

### 2.6 Fitting the context window
- `messageFitIn` (`chat_pipeline.go:3158-3211`), budget 95% of the window: all fits -> unchanged; otherwise keep **only system messages and the last message** (all history goes at once); still too long -> if the system part is over 80% of the two, save the last message first, else the system part first.
- Room for passages = window - system - citation rules - answer reserve (5505); reserve = configured `max_tokens`, else min(catalogue limit or 4096, a quarter of the window) (5487). Passages are added until over 97% of that room (3118); the one that crosses the line is kept here, but dropped in `kb_prompt.go:73-82`.
- The trim is a cliff: one long session and the subject is gone. Do not copy it.

### 2.7 Conversation memory
- **Types today:** `raw` (always stored) and `memory_facts`; the older three type bits survive only as a legacy mask (`internal/dao/memory.go:37-44`). Derived rows: observations, topics, transcript chunks, entities.
- **Extraction** (`internal/ingestion/knowledge_compile/templates/memory_facts.yaml`): one claim per row, readable alone, references and dates resolved, a verbatim quote as support, `event` or `conversation`, `world` or `assistant`. Earlier turns are passed as "context only, do not extract from it" (`memory_extractor.go:744`). Illustrative examples by the assistant must never become the user's facts.
- **Consolidation** (`memory_consolidation_prompt.go:94-151`): one observation per *subject and attribute*; actions `create | update | merge | delete | skip`; an update keeps "; previously ...". Merge check only above cosine 0.90, triage from 0.75, at most 3 candidates (`memory_consolidation.go:73-97`). Any unclear verdict means *keep separate*.
- **Forgetting:** the only policy is FIFO (`memory.go:88-99`), size limit 5 MB (55). A forgotten message gets a `forget_at` stamp and its facts, topics and transcript go with it (1269-1388), observations do not. I found the policy and size validated and stored, but no other non-test Go file uses them, so I found no code that evicts.
- **Ranking:** reciprocal rank fusion with k = 60; optional multipliers: recency 1 +/- 0.10 over 365 days, superseded x 0.95, repeated evidence up to x 1.05 (`memory_retrieval_rank.go:189-346`).

### 2.8 Citations
- Prompt (`citation_prompt.md`, about 2,000 tokens by their own comment): `[ID:i]`, end of sentence, at most 4 per sentence, no ranges, no content outside the context; numbers, dates, causes, comparisons, definitions and forecasts must be cited.
- Inserted by similarity only if the answer has **no** marker (`chat_pipeline.go:3603`). `citation.go:114-333`: split into sentences (code blocks kept, under 5 bytes skipped); embed; `sim = a.b / (|a||b|)`; for each sentence `m = 0.99 * max(sim)`; if `m >= t`, cite chunks with `sim > m`, at most 4. `t` starts at 0.63 and falls by x 0.8 while `t > 0.3` **and nothing at all was cited**: 0.63, 0.504, 0.403, 0.323. A chunk is marked once only, at its first sentence (228-238).
- Go uses pure cosine. (Word overlap is not part of this score.)
- Repair (`citation.go:43-99, 397-423`): `(ID: 12)`, `【ID: 12】`, `[ref 12]`, `ref=12` (not inside URLs) become `[ID:12]`; out-of-range numbers are ignored when read (384). Old answers lose their markers before re-use in history, or the model copies them (`chat_pipeline.go:2905-2928`).
- A similar chunk is **not** a supporting chunk: falling to 0.32 to find *something* manufactures citations.

### 2.9 Related questions
`related_question.go:35-77`, `related_question.md`: 5 to 10 rephrasings, "broadens, not narrows", temperature 0.9 by default. Nothing checks that they can be answered.

## 3. Our side: where the subject is lost

Read: `rewrite, write, prompts, subject, talk, side, pick, understand` and the turn end of `answer.ts`.

| # | Cause | Where | Seen in |
|---|---|---|---|
| A | A rewritten question that got no good answer is thrown away; the ordinary route then answers unchecked | `answer.ts:2503-2510`, 2622-2673 | c105.2, c105.4, c97.3 |
| B | The check covers number replies reached by the rewrite only. A first question is never checked | `rewrite.ts:83 speaksTo`, one caller, `answer.ts:2510` | c112.1 "steel demand in Germany" -> "Demand in Germany rises 52%" from a chemicals study |
| C | Place, year and *kind of question* are not checked. `askedWords` drops words under 3 letters ("EU"), "world", "Europe" and digits | `subject.ts:334-338` | c105.2; c106.2 "when does solar overtake" -> a growth trend |
| D | Memory is one line plus ids, written in 1 place whatever the reply's quality; `explain` does not write it after a data, study or tool turn | `answer.ts:210-214, 593` | c102: a wrong first pick (CLEWs) is carried faithfully for 4 turns |
| E | A miss freezes the old subject: the rewrite moves on, the memory does not | `answer.ts:2508` | c101: "air pollution", then 3 replies on "health impacts of climate change" |
| F | "The first", "these" need the shown list; the rewriter sees at most 4 titles as text, and "of these" on a page's list is handled for models only (`answer.ts:2542`) | `rewrite.ts:60-64` | c104.2, c102.1 |

### What I measured (number replies: 116; all judged replies: 263; sets c61-c112, old code, verdicts by AI)
- **Wrong breeds wrong.** After a good reply 35 of 95 next replies are wrong (37%); after a wrong one 40 of 75 (53%).
- **Word-overlap gate** (`uncovered` on every number reply, extended stop list): flags 36 of 56 good, 16 of 37 wrong. Unusable: "drop", "outlook", "nothing at all" count as subjects.
- **Typed place and year check:** 0 of 56 good flagged, but only 1 of 37 wrong and 3 of 23 weak. Safe, small gain by itself.
- **`speaksTo` on a rewritten question at the end of the turn:** of 15 number replies with a rewrite, 14 fail it and none of the 15 was good. It only shows that these turns were already in trouble (the rewrite runs then), not that the check generalises. Nine of the 14 already said "These results do not answer that".
- Past result to respect: rewriting on versus off gave 42 against 41 good of 100, and 26 against 23 of 60. **More rewriting alone will not help.**
- In these sets wrong replies are spread over kinds: 37 number replies, 49 written ones. A gate on numbers alone misses more than half.

A gate turns *wrong* into *weak but honest*. It does not create content. Expect fewer harmful replies first, and a higher "good" share only together with better retrieval.

## 4. Proposals, ranked

Time per call is estimated for the server from the brief (100 uncached prompt tokens/s, 14 output tokens/s).

### P1. One question object for the whole turn, checked at one exit
**Value high. Effort 2 to 3 days. Model calls 0.** Fixes A, B, C.
Files: new `brain/need.ts`; `answer.ts` (respond's single exit near 2676, `inWhole`); replaces `speaksTo`.

```ts
export type Need = {
  full: string;                       // the question that is being answered; never dropped
  subject?: string;                   // "steel", "solar electricity"
  measure?: "level" | "price" | "cost" | "share" | "target" | "capacity" | "demand" | "effect";
  ask: "value" | "trend" | "when" | "rank" | "compare" | "why" | "define" | "whether" | "who" | "find";
  places: string[]; years: number[]; entity?: Ref;
  explicit: Set<keyof Need>;          // said now, not inherited
};
export type Shown = Omit<Need, "full" | "explicit">;   // from plan rows, filters, cited passages: never from prose
export type Fit = { verdict: "exact" | "nearby" | "miss"; gaps: { slot: keyof Need; asked: string; shown?: string }[] };
export function fit(need: Need, shown: Shown): Fit;
export function sayGap(reply: Reply, f: Fit): Reply;
```
Rules: compare **typed values only**, never left-over words. Unknown slot = no objection. An explicit slot that differs = `nearby`; removed places ("drop Germany") are not asked places. `when` needs a year in the finding; `target`, `cost`, `effect` need a variable or passage of that class. `miss` when subject and measure both differ.
Always set `Need` before routing; after a failed `inWhole`, pass the *same* `Need` on.
Wording by code, gap first (from `memory_answer.go:134-137`): "IAM PARIS has no EU target for 2040. The nearest result: EU emissions fall by ... by 2040." Put the difference in `notes` or a `scope` chip too: no contract change.
Test: slots of old transcripts by hand; must keep all 56 good number replies unflagged.

### P2. A focus record owned by code, written only after the check
**Value high. Effort 2 to 3 days. Model calls 0.** Fixes D, E, F.
Files: new `brain/focus.ts`; `remember` in `answer.ts:210`; optional field on `Conversation`.

```ts
type Focus = {
  about?: Ref;                              // study | model | tool | project | concept | quantity
  slots: { subject?; measure?; places; years; scenarios; models };
  shown: { ref: Ref; label: string }[];     // last list in screen order, at most 8, also from the open page
  open?: { need: Need; gap: string };       // asked and not answered
  past: Focus[];                            // at most 5, first in first out: "back to ..."
};
type Change = { slot: string; do: "keep" | "replace" | "add" | "remove"; value?: string };
export function apply(f: Focus, changes: Change[], fit: Fit): Focus;
export function resolve(text: string, f: Focus): Ref | undefined;  // first, last, these, it, this project
```
Port of the consolidation idea: one entry per attribute, explicit actions, newest wins, keep the previous one; when unsure keep separate. Rules: only `exact` replies change `about`; `nearby` and `miss` set `open` and keep the **asked** subject, not the found one ("air pollution" stays the subject after a miss); an entity named by the user always wins; a remark ("thanks") changes nothing. "This project" resolves by type: a project if one is in focus, never the platform. Two equal candidates: ask one question with both as options (contract allows it).
No model extraction, no vector store: a session is a few turns, and the facts are already structured.

### P3. One short verdict where code cannot tell
**Value high, but must be proven. Effort 1 to 2 days with labels. Model calls 0 or 1**, about 120 uncached tokens + 1 to 3 output, some 1.5 s.
Files: `prompts.ts`, new `brain/fits.ts`, `warm.ts`. Run when P1 says `exact` only because a slot is unknown: written answers (`pickAnswer`, `writeAnswer` in `write.ts`) and number replies whose subject was not resolved. It judges question against headline; today's `verifyPrompt` judges claim against source, so a true and irrelevant sentence passes.
```
Say how a reply fits the question. Same: it answers what was asked. Nearby: true but about another subject, place, quantity or kind of question. None: it answers nothing.

Question: When will wind pass coal in Turkey?
Reply: Wind power in Turkey grows fourfold by 2050.
Fit: Nearby
Question: How much steel does Japan use?
Reply: Total industrial energy use in Japan falls by 20% by 2050.
Fit: Nearby
Question: Is Norway going to use less oil?
Reply: Primary energy from oil in Norway falls by 60% by 2050.
Fit: Same
Question: What does the ferry study say about costs?
Reply: The study runs two models for six scenarios.
Fit: Nearby
Question: What is a baseline scenario?
Reply: A baseline is a run without new climate policy.
Fit: Same
Question: Which countries does the model cover?
Reply: It was developed by a university in Vienna.
Fit: None
Question: {full}
Reply: {headline}
Fit:
```
Raw completion, `stop: ["\n"]`, `maxTokens: 3`, use the first-token probability. `Nearby` -> gap-first wording; `None` -> next passage once, then "not found"; model down or unsure -> keep the reply (as RAGFlow's judge does). **Gate for shipping:** label the 263 replies of sets c61-c112 as same/nearby/none, tune on half; adopt only if it flags under 5% of good and at least 40% of wrong on the other half. If not, drop it.

### P4. Change the rewriter's input, and let it state the change
**Value medium. Effort 1 to 2 days. Model calls: replaces the existing rewrite call, +0.** About 120 uncached tokens + 35 to 45 output, 4 to 5 s.
Files: `rewrite.ts`, `answer.ts:2617-2648`, `warm.ts`.
Give it the focus record instead of a clipped headline, which may itself be the wrong answer. Skip it by code when nothing leans and all slots are named. Keep `faithful()`, and add: slots marked kept must be the focus values. RAGFlow's "already complete: return it" is our `same`.
```
Write the last message as one full question that can be read alone. Use About for what the message leaves out. What the message says replaces About. Add nothing else. Write "same" when the message can be read alone or starts a new subject.

About: rail freight; Austria; 2040
Shown: 1 Rail outlook; 2 Freight tool
Message: and Poland?
Full: How does rail freight develop in Poland by 2040?
About: study "Rail outlook"
Shown: -
Message: who paid for it
Full: Who funded the study "Rail outlook"?
About: heat pumps; Sweden
Shown: 1 HOTMAPS; 2 HeatPlan
Message: is the second one free
Full: Is HeatPlan free to use?
About: noise from wind farms (not found on this site)
Shown: -
Message: which country is worst
Full: Which country has the most noise from wind farms?
About: coal use; India
Shown: -
Message: what is a discount rate
Full: same
About: {focus}
Shown: {list}
Message: {text}
Full:
```
Ordinals and "it" with a single candidate are settled by `resolve()` first; the model sees the rest. Do not merge this with `understandPrompt`: 22 variants of that prompt already failed to carry over.

### P5. Gap-first explanations, and history free of old citations
**Value medium. Effort half a day. Model calls 0 extra.** Files: `prompts.ts writePrompt`, `write.ts:210-262`.
Today the writer has two ways out, answer or `NOT FOUND`; a partial match pushes it to answer the neighbour. Add one form that code can read:
```
When the passages only cover something close, the answer starts with PARTLY: and names what they do not say, then gives what they do say.

Passages:
[1] Rail study: Freight trains cut diesel use by 30% in the fast scenario.
Question: how much do freight trains cost to replace?
Answer: PARTLY: The passages do not give the cost. The rail study does say that freight trains cut diesel use by 30% in its fast scenario [1].
###
```
Code strips `PARTLY:`, treats the reply as `nearby` for P1 and P2, and checks the gap sentence differently: "the passages" is refused by `problemWith` today (`write.ts:48`), so code must word the gap ("I found no ... on IAM PARIS"). Run the current written-answer set before adopting, it changes a tuned prompt. Also strip `[n]` from any earlier answer put in a prompt (`exchanges` does, check `fromScreen`), and accept `(1)`, `【1】`, `[1, 2]` as citations before refusing an answer because "It cites nothing".

### P6. Related questions and keywords made ahead of time
**Value medium (missed content). Effort 1 to 2 days plus one offline run. Model calls per turn 0.** Files: a script beside the knowledge build, `knowledge.ts`.
Turn RAGFlow's related-question and keyword prompts round: at build time write 3 plain questions per passage and index them as extra search text, never shown. This helps "barriers in Kenya", "MUSE code link". Keep a question only if searching for it finds its own passage in the top 3. Follow-ups should come from the passages next to the answer, not from a model.
```
Write three short questions that this text answers, as a visitor with no training would ask them. Use everyday words. One line, separated by " | ".
Text: {title}. {passage}
Questions:
```

### P7. Citations by similarity, as a check only
**Value low. Effort 1 day after an embedding model exists. Embedding calls 1 small batch.** For a written sentence with no marker, use cosine to choose *which* passage to verify first, then the existing number, word and model checks decide. Fixed floor, no descent. Skip until retrieval has embeddings.

**Order:** P1 and P2 together (they share `Need`), then label and test P3, then P4, P5. P6 can run in parallel.
**Measure:** report *silent nearby answers* and *subject held over turns* separately from good/weak/wrong, on new conversations, judged by someone other than the fixer.

## 5. Skip, and why
- **RAGFlow's full-question prompt as is:** whole history on every turn (slow on CPU), no faithfulness check, chat-template style that this qwen3:4b build answers by thinking aloud.
- **Four refinement calls before the answer:** some 10 s or more on the server.
- **Citation prompt:** about 2,000 tokens, half of our 4,096 window; our writer already cites and is checked.
- **Threshold descent to 0.32:** produces a source for an unsupported sentence.
- **`messageFitIn`:** drops all history at once. Our prompts are built from records of bounded size.
- **Memory extraction, graph, consolidation by model, FIFO at 5 MB:** background model calls and a vector store for five-turn chats; also a privacy question. Take only the subject + attribute + action idea.
- **Empty response at zero hits, or a single score floor:** wrong answers here come from *good* hits on a neighbour.
- **Live related questions at temperature 0.9:** unverified next steps break "a next step always works".
- **Cross-language search:** the corpus is English; translating the question once is enough.

## 6. Unknowns
- P3 and all prompts are untested on qwen3:4b. The transcripts are of older commits, so line-level behaviour may differ slightly today.
- Every new fixed prompt must be added to `warm.ts`. Whether Ollama keeps this many prompt prefixes evaluated at once on the server was not checked; if not, each switch costs the whole prompt (300 to 1,300 tokens, 3 to 13 s).
- Ported code needs an Apache-2.0 notice. P1 to P5 port ideas and short wording, not code.

Scripts for section 3: `<scratchpad>/ragconv/gate.mts`, `gate2.mts` (read only, no model).
