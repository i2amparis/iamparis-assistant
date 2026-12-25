# Where assistant v2 stands (25 December 2026, 18:25)

Stopped at the owner's request in the middle of the last round. Nothing is pushed, merged or deployed.

| Where | What |
| --- | --- |
| `assistant-v2` at bc31806 (this branch) | The last finished state: typecheck clean, 583 tests pass |
| `assistant-v2-wip` | Unfinished: numbers or text chosen in one place (`brain/side.ts`), labels for the reading prompt. One test fails |
| `i2amparis-frontend`, branch `assistant/v2` at bb1c33b | The new panel, finished; must ship together with this branch |

## Scores

| Measure | Old assistant | v2 | Taken at |
| --- | --- | --- | --- |
| Development questions right (tuned on) | 90/401 | 379/401 | df48b1b |
| The same, without a model | | 344/401 | 14b37b4 |
| Held-out questions right | 26/183 | **not run yet** | |
| 60 conversations, replies good / weak / wrong (tuned on) | | 249 / 57 / 24 of 330 (first round 113 / 61 / 156) | df48b1b |
| 20 unseen conversations | | 51 / 12 / 40 of 103 | df48b1b |
| New questions on studies, models, tools (fresh5) | | 18 / 8 / 18 of 44 | d1d6b5b + 93c8476 |
| Replies with a wrong fact, 254 number questions (tuned on) | | 0 (28 before the fixes) | evals/truth |
| Pathways walked: steps with a problem | | 14 of 4,830 | b268bdb and earlier, see PATHWAYS.md |

The scores on unseen questions are what a new visitor meets. The verdicts come from the agents that also made the fixes; someone else should read a sample.

## Known weak spots

1. Numbers or text: a question about a study's finding can get a chart, and the other way round.
2. Short follow-ups in unusual words. The rewriting step (`brain/rewrite.ts`, 7bd0517) is in, but its test on 20 new conversations (c81 to c100) has not run.
3. Written answers still make an unsupported claim now and then: 5 of 170 by estimate.
4. PATHWAYS.md is older than the last fixes.

## To finish

1. Decide on the work in `assistant-v2-wip`.
2. Run c81 to c100 once, `evals/try.sh NAME dev`, then `evals/try.sh NAME heldout` (read the totals only).
3. Walk all pathways again and write PATHWAYS.md with `node evals/paths.mjs --map … --typed …`.
4. Put the numbers before and after into case-study.md; add a README for `evals/results`.
5. With the owner's OK: push, merge and deploy both parts together (docs/deployment.md is up to date).
