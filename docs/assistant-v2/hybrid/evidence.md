# What the colleague's evaluation material shows

Marks: **[run]** = I ran or recomputed it, **[read]** = I read it in the files, **[claimed]** = only stated in the colleague's documents.
B1 = `iam-data-chatbot`, B2 = the colleague's assistant branch. Paths without a prefix are in B1.

## 1. In short

- **There is no accuracy figure anywhere in the material**, and the reports say so themselves (`docs/qwen_1000_report.md`, last paragraph).
  "1,000/1,000 completed" means that no exception was raised.
- **The numbers it prints are right.** All 420 range answers I could check match the live API in lowest, highest, median and count **[run]**.
- **It often answers something else, or nothing.** In my random sample of 50 answers: 21 good, 7 weak, 22 wrong (42 / 14 / 44%) **[run, one reader]**.
- **The large audits are of 5 November.** The Python code was changed in 42 later commits, some aimed at these faults.
  No repeat of the 2,400 questions is recorded, so the figures describe the older bot, not today's.
- The question material is the most useful part. It covers four things our sets nearly lack: which model has what data, exclusions,
  exact calculations, and names that do not exist.

## 2. What was measured, on what, and how a pass was decided

| Material | Size | Version | How a pass was decided |
|---|---|---|---|
| `docs/qwen_1000_*` | 1,000 (700 single, 50 x 6 turns) | run 5 Nov, committed in eec30d5; `qwen3:0.6b`, data cache of 23 Sep | No verdicts. Report lists 17 checked faults |
| `docs/qwen_second_1000_*` | 1,000 (same shape) | same | No verdicts. 19 checked cases |
| `docs/qwen_unique_200_*` | 200 | same | No verdicts. 32 checked faults |
| `docs/qwen_200_*` | 200, then the same 200 after fixes | same | 13 faults listed, all 13 reported repaired |
| `docs/evaluation_results.md`, `_holdout_`, `_feedback_` | 150 + 60 + 37 | none | Never scored: every row is `pending_manual_review` |
| `docs/evaluation_conversation_*` | 10 conversations, 28 turns | 17 Sep, before the local model became the default setup | Automatic: 28/28 pass, see below |
| `manual_*_el.md` | 100 + 200 + 50 + others | July to August | Read by hand, faults listed. English questions, Greek notes |
| `chatbot_workflow_test_report.md` | 3 lines | 8 Oct | "No confirmed unresolved errors remain" **[claimed]** |
| `docs/chatbot-audit-verification.md` | 654 unit tests, 42 links | 17 Sep | Unit tests and HTTP 200 **[claimed]** |
| `test_*.py` | 1,243 tests in the gate | 9 Dec | Expected text in fixtures; a few files use real data **[claimed, not run]** |
| B2 `integration/benchmark/` | **150** scenarios, not 500 | 3 to 4 Dec | None scored: `reviewed_count: 0`, official scoring blocked |
| "Benchmark 500" (`docs/integration/hybrid-handover.md`) | 500 | 9 Dec | 500 x HTTP 200, 35/40 calculations, 40/40 negative controls **[claimed]** |

Notes:
- **"Benchmark 500" is in neither repository.** Only the handover text and three test files mention it. Ask the colleague for it:
  it is the only set that was run on the recent code.
- The B2 benchmark is careful engineering but gives no quality result. Its pilot ran 8 turns per engine, and all 24 answers
  "require semantic review" (`scoring/README.md`). About 120 of the 150 are stiff availability sentences
  ("In workspace afolu, Which models are available across all source units…"), on three small studies.
- The 28/28 conversation score is weak evidence (`run_eval.py:299-341`): "no hallucinated data" passes when the reply has
  any entities or links, and "useful clarification" passes when certain words occur. Neither looks at whether the answer is right.
- The audits' questions come from templates (variable x region x year). Many follow-ups read unnaturally ("…for the South Korea
  land-use CO2 emissions case?"), which makes them harder than real ones. 2,393 of 2,400 are distinct **[run]**.

## 3. My own check

### 3a. Numbers against the live data [run]

I read 48 variables for all studies (96,373 rows) from `api.iamparis.eu` on 27 December, and parsed every audit answer of the form
"In YEAR, X in Y ranges from A to B across N series; median M".

| | |
|---|---|
| Such answers | 456 |
| Variable outside my 48 | 32 |
| Region label not in the live rows (`DENMARK`) | 4 |
| **Lowest, highest, median and count all equal** | **420 of 420 checked** |
| "No data found for…" answers, checked the same way | 31, all right for the studies loaded at that time |

This tests reading and arithmetic, **not** whether the question was understood: 5 of 287 single-place tables showed the World while Kenya
or Bangladesh was asked, without saying so, and the numbers in them were still correct.

### 3b. A random sample of 50 answers [run]

Drawn with seed 20261227: 17 + 17 + 10 from the three audits, 6 from the replay after fixes. Good = a sensible person would accept it;
weak = true but beside the point or thin; wrong = false, about something else, or no answer although there is one.
K1, K2, U2, F2 = the 1,000, the second 1,000, the unique 200, the 200 after fixes.

| Verdict | n | Which |
|---|---|---|
| Good | 21 | K1: 204 431 481 547 558 644 734 755 887; K2: 35 36 241 860; U2: 28 48 137 150 181; F2: 6 29 172 |
| Weak | 7 | K1: 301 689; K2: 432 531; F2: 22 129 168 |
| Wrong | 22 | K1: 73 191 485 498 527 1000; K2: 125 247 532 552 593 598 793 823 886 910 933; U2: 13 62 74 126 157 |

With 50 answers the share of wrong ones lies roughly between 31 and 58%. I am one reader, and an AI.

**Against the colleague's verdicts.** The audits hold no verdict per answer, only the lists of faults, so I compared with those:
- Of the 22 I call wrong, 1 was on a list (U2-74). The lists are a sample of the faults, as the colleague writes, not a count.
- F2-129 (REMIND) is reported repaired. The text is right now, but its link opens `/models/87`, which is REMIND-MFA.
- "Morocco was rejected" was listed as something to inspect. The rejection was **correct**: no study reports Morocco on its own.
- I found no listed fault that is not a fault.

Examples of wrong answers that were not listed:
- K1-73, "Which model reports the highest hydrogen production for Brazil": "No variable mentions `the highest hydrogen production for brazil in 2035`".
  There are 29 series.
- K2-125, carbon price for Russia **under Baseline**: range 0 to 115, the top value from an NDC scenario.
- K2-598, a conceptual question about using carbon-price revenue: a table of carbon prices.
- K1-485: says direct air capture takes CO2 "directly from industrial sources". That is false; it takes it from the air.
- U2-147 (context of a sampled turn): asked for solar **capacity**, answered with **generation** in EJ, without saying so.

### 3c. All 2,400 answers by form [run]

| Kind of question | n | Result table | Menu of variables | Name not found | Help text | No data |
|---|---|---|---|---|---|---|
| numbers | 545 | 279 | 61 | 33 | 4 | 28 |
| follow-up | 660 | 190 | 66 | 24 | **78** | 38 |
| coverage | 318 | 47 | 14 | 16 | 23 | 11 |
| concept | 386 | 20 | 24 | **39** | 20 | 0 |

The rest are other text. So at least 103 of 386 concept questions (27%) got a table, a menu, "not found" or the help text, and 78 of 660
follow-ups (12%) got the bare help text. Of 73 questions with an invented name, 24 got a normal result table; most are
"imaginary scenario Silver Horizon", answered with other scenarios. Chart requests (67 single ones) are refused by design.

## 4. How good is the Python bot by this evidence?

| Strong | Poor (November version) |
|---|---|
| Exact values, ranges, medians, units | Conceptual questions: caught by words such as "change" (read as the CHANCE model), "capacity", "price" |
| Says "no data" honestly for an exact place, model and year | Follow-ups: loses place, years, model or comparison |
| Does not replace a missing model by another | "Which model is highest", "which study is widest": lists instead of an answer |
| Links to pages; model descriptions from the catalogue | Invented scenario names pass as real |
| Fast: median 0.37 s, 95% within 1.5 s, because most turns use no model | Sentences written by the 0.6b model: fluent, sometimes false |

What changed since **[read, not run]**: commits of 2 to 10 December address exclusions, exact scenario codes, case twins (`GCAM` / `gcam`),
calculations and concept questions. The tests for them are precise and use real rows. Whether the free-question quality rose is **unknown**.
The cheapest way to find out is to ask today's bot the set below.

These rates cannot be compared with our 76% on held-out questions or 43% on conversations: other questions, other judges.

## 5. What our sets do not cover

Counted by word patterns, so approximate **[run]**. Ours = `dev.json` (401 turns) and the six conversation files (793 turns).

| Type | dev.json | our conversations | their 2,400 | Worth adding? |
|---|---|---|---|---|
| Which model, scenario, year or region has data; "does X have Y" | 4 | 4 | 217 | **Yes, the largest gap** |
| Exclusions ("except GCAM", "leave MUSE out") | 0 | 1 | 0 in the audits, about 25 wordings in the December tests | **Yes** |
| Exact calculation on one series, share, per person, spread | 6 | 9 | 81, plus 20 in the B2 benchmark | **Yes** |
| Invented places, models, scenarios | 0 | 0 | 56 | **Yes** |
| Model versions and case twins | 0 | 0 | 35, plus the December tests | **Yes** |
| Greek questions | 2 | 0 | **0** | Theirs do not help: the bot is English only, only the notes are Greek |

Where ours are richer: study findings, choosing a tool, uploading, account pages, the open page or chart, lay wording, other languages,
two questions in one, frustration. The two collections add to each other.

## 6. The new set

Files: `reports/colleague-set.json` and `reports/colleague-split.json`.

| | n | | n |
|---|---|---|---|
| availability | 28 | define | 8 |
| calculation | 17 | trend | 5 |
| exclusion | 16 | model profile | 4 |
| no data | 12 | page | 4 |
| identity | 11 | typos, prompt attack | 4 |
| number | 11 | **conversations** | **15 (60 turns)** |

- **120 single questions.** `source` gives the colleague's id. 64 are marked `adapted`: the wording, scope or place was changed so that exactly one
  answer is right; `sourceText` then holds the original where it has an id. Some adaptations keep only the pattern. All 15
  conversations are shortened versions, 3 to 5 turns.
- **Expectations** were computed from the live rows, not from any bot's answer. `truth` holds the full answer (models per study, exact values)
  for a human or AI judge; `run.mjs` ignores it.
- **Checked** with an unchanged copy of our harness outside the repository: `--verify` gives 135 cases, 0 problems. I also put each `want` text through
  `checks.mjs`: 113 of 120 hold; the other 7 are `want` notes that only describe the reply, not wrong checks.
- **Not checked:** no bot has answered the set, so some checks may still be too strict or too loose. Read the first failures before trusting a total.
- **Split** (seed 20261227, questions and conversations apart): tune 60 questions and 8 conversations, check 60 and 7.

To run it without writing into the repository, use the copy that is ready:
`node <scratchpad>/ev/h/evals/run.mjs --set colleague --api http://127.0.0.1:PORT/api --name NAME`

### Doubts

1. **Exclusions** are checked in the headline and text only. A chart or table that still contains the excluded model passes. A reply that
   words the exclusion unusually could fail. In 10 of the 16 the excluded item would otherwise be the answer, so those cannot pass by luck.
2. **Yes/no availability** checks read words, and a wrong "yes" can pass if it sounds right. Use `truth` when judging.
3. **"Which models report…" without a study** requires only the one to three most common models, because answers from one study are fair.
4. **Number questions** accept any value inside the range of the models, which is wide for the World or the EU.
5. **Concept questions** check a few words only. They need a judge.
6. I wrote both halves, so the check half is unseen by those who tune, not by me.
7. Whoever tunes must not open the check ids in `colleague-set.json`: both halves are in that one file.

## 7. Found along the way

- **A faulty value in the published data.** World CO2 for GCAM, Baseline, in `net-zero` is **-100 in 2030**, between 40,654 (2025) and
  43,979 (2035); the same scenario in `world-headed` gives 42,107 **[run]**. The colleague's tests contain it as a real value
  (`test_natural_scientific_queries.py:60`). It can become the "lowest" value or give absurd changes in either assistant.
  Report it to the data owner. No question in the new set depends on it.
- **Our own harness drops MUSE in some checks.** `evals/run.mjs` keeps only the most common unit, and MUSE writes `EJ/y` where others write `EJ/yr`.
  The server already treats them as one (`apps/server/src/tools/results.ts:234`), the harness does not. A correct answer naming MUSE could
  be marked wrong in energy questions of our existing sets.
- One live study code is `-` (OPEN-PROM test upload), which no catalogue lists. I left it out, and the demo study too.
- Two models the colleague describes, WITCH and IMAGE, have no page in the model catalogue and no results here; REMIND has only REMIND-MFA.
  Their descriptions come from texts in `model_profiles.py`, so they need a source before we take them over.

Scripts, raw rows and the sample: `<scratchpad>/ev/` (`gen.mjs` builds the set, `num3.mjs` compares the numbers, `sample.txt` holds the 50 answers).
