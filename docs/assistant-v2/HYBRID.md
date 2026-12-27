# One assistant from two: joining with `iam-data-chatbot`

27 December 2026, branch `assistant-v2-hybrid`. Local only: not pushed, merged or deployed. Reports behind this: [hybrid/](hybrid/).

## Decision
**One service, ours, with the colleague's strengths built in.** Their Python service is not called at run time: it reads the same public results
as we do, needs about 4.6 GB of memory and 46 seconds (first start: 8 minutes) to start, and its Discovery interface answers only
questions that already fix study, variable and region. Their earlier integration (`review/hybrid-integration-20261209`) hangs on
`turn/turn.ts`, which v2 no longer has, so the useful parts were rebuilt here and credited in the code.

## What we took: what the visitor names is binding
| Now | Where |
|---|---|
| Places: longest name wins, every published code, adjectives. South Africa is no longer Africa | `brain/places.ts` |
| "Which models, studies, years … have data for …?" read from the results, not from text | `brain/availability.ts` |
| Exact model versions and scenario codes, in a study that has them | `brain/scope.ts`, `brain/data.ts` |
| "Excluding China", "not GCAM": removed before calculating, said in the reply, kept in follow-ups | `brain/scope.ts` |
| A check before a numbers reply goes out; what could not be kept is said first | `brain/scope.ts` |
| CO2 stored is not CO2 emitted; 199 more definitions (IAMconsortium, CC0) | `brain/variables.ts`, `data/variables.json` |
| Totals over years, averages, yearly growth (new; neither system had them) | `brain/calculate.ts` |
| Impossible source values are noted and left out | `tools/clean.ts` |

**Not taken:** the routing chain (about two thirds wording rules), the cloud defaults, the reply format, the Discovery client. All of this
works without the language model being asked about names; the model still reads the question and writes text answers.

## Scores (agent off unless said)
| Measure | Before | After |
|---|---|---|
| Locked questions from the colleague's material, **never seen by the builders** (88 turns) | 44 (50%) | **66 (75%)** |
| 20 new conversations, **blind**, good of 100, two judges | 25 and 27 | **25 and 27** (agent on: 29 and 29) |
| The same 60 questions to both systems, good (builders could use them) | 21, their bot 16 | 53 |
| … answered for something else without saying so | 28, their bot 12 | 3 |
| Development questions (tuned) | 376 of 401 | 379 of 401 |

The first two rows were run at `fc94124`; three small fixes came after, found on the 60 questions.
The 60 were judged twice: first in the open (17 good for their bot, 21 ours), then blind by another judge, who is the source of this table.
All judges are AI.

**What this means.** Questions about data got much better. Free conversation did not move at all: those conversations are mostly about what studies
say, which this work did not touch. The usual fault there is "the study does not state this" when it does. That is reading, by a 4B model.

## Still open
1. Reading study texts, the main limit now. Next test: a larger model on the same conversations, before more rules.
2. The agent stays off: 29 against 26 good is not proven (range -5.5 to +11).
3. When a named model has no results, the reply says so but then shows other models' numbers.
4. Not measured: speed on the server without a GPU, the panel with this server, the locked questions with the agent on.

## To tell others
- **Colleague:** their bot reads `NDC_LTT` as `NDC-LTT`, a scenario of a German study (`canonical_aliases.py:519`), so it finds no data for it.
  Preferring the spelling as typed fixed 2 of 60 questions in a test copy. Nothing was changed in their repository.
- **Data owners:** GCAM, Baseline, world CO2 in `net-zero` is -100 in 2030 (neighbours 38,300 and 45,595); 23 series of 658,336 look like this.
