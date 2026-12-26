# The saved runs in this folder

Written on 26 December 2026 from the files themselves. The scores below were read from the `summary` in each `.json` and agree with the `.md` beside it. The held-out files were not opened: their totals come from [../README.md](../README.md).

**How to read a commit here.** `run.mjs`, `paths.mjs` and `followups.mjs` do not save the commit they tested. A commit is given only where another file names it. Otherwise it says "unknown": the code was being edited while it was tested, so the commit nearest in time is not proof. All times are UTC on 25 December 2026, when the run ended; the Git log shows them two hours later.

## Question sets

`node evals/run.mjs --set dev --name NAME`, or `evals/try.sh NAME dev`, which starts the assistant and asks the set in three parts: `-1` and `-2` are single questions (165 and 95 turns), `-3` the 40 conversations (141 turns). Add the parts to get 401.

"Right" means that every check of the turn holds. "And rules" means that no general rule is broken either.

| Run | Ended | Commit | Set | Right | And rules | Whole conversations | Be careful |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `baseline-dev` | 01:56 | old assistant, commit unknown | dev | 90/401 | 57/401 | 1/40 | Scored again after the checks were changed. Rules for v2 only are not applied |
| `baseline-heldout` | not opened | old assistant, commit unknown | held-out | 26/183 | 20/183 | 0/20 | **Do not read if you work on the assistant.** The checks were also adjusted after reading old replies to this set |
| `v2-dev-1` | 01:58 | unknown | dev | 237/401 | 232/401 | 2/40 | 111 turns got no reply and count as failed. Not a measure of quality |
| `v2-dev-2` | 02:00 | unknown | dev | 308/401 | 299/401 | 13/40 | The first full run |
| `v2-dev-3-*` | 02:05 | unknown | dev | 311/401 | 307/401 | 18/40 | 45 turns got no reply |
| `v2-dev-4-*` | 02:08 | unknown | dev | 370/401 | 365/401 | 28/40 | |
| `v2-dev-5-*` | 02:14 | unknown | dev | 373/401 | 371/401 | 30/40 | |
| `v2-dev-6-*` | 04:15 | unknown | dev | 372/401 | 370/401 | 28/40 | |
| `v2-dev-7-*` | 04:39 | unknown | dev | 378/401 | 376/401 | 31/40 | Medians of 5 to 6 s, against 1 to 2 s in other runs. The cause is not recorded; do not use its times |
| `truth-fixes` | 15:26 | unknown | dev | 376/401 | 375/401 | 30/40 | One file, not three. Saved with the work on rankings by change (76f5cce) |
| `v2-dev-8-*` | 15:37 | unknown | dev | 374/401 | 373/401 | 30/40 | |
| `v2-dev-9-*` | 15:43 | df48b1b, by [STATUS.md](../../docs/assistant-v2/STATUS.md) | dev | **379/401** | 378/401 | 31/40 | The last run so far. Later commits have not been run on this set |

The parts of the later runs, right answers only:

| Part | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `-1`, of 165 | 140 | 152 | 153 | 155 | 155 | 153 | 157 |
| `-2`, of 95 | 88 | 94 | 94 | 94 | 94 | 92 | 92 |
| `-3`, of 141 | 83 | 124 | 126 | 123 | 129 | 129 | 130 |

- These questions were used to find and fix faults. 379/401 shows that known faults were fixed. It does not predict the score with new visitors.
- From run 4 on, the totals lie between 370 and 379. Each run was done once, so small steps up or down may be chance.
- The held-out set was run on v2 once: `final-heldout`, d3c135d, 139/183, 131 with every rule kept. Whoever tunes the assistant reads the totals only.
- The final development run is `side-last`: 381/401 on c612818. Runs from 26 December on are listed with commit, time and model in `RUNS.jsonl`.
- Runs without the model, on a server without a GPU, and with faults are in [../modes](../modes/README.md).

## Walks through every pathway

`paths-*.json`, by `evals/paths.mjs` (or `evals/walk.sh`). Each file is a list of steps: what was asked or clicked, the reply, and `problems`. All saved walks go one click deep. No commit is recorded.

| File | Steps | Asked + clicked | With a problem | What it covers |
| --- | --- | --- | --- | --- |
| `paths-a` | 612 | 343 + 269 | 139 | studies, model pages, subjects, who I am |
| `paths-a2` | 336 | 336 + 0 | 31 | studies, model pages, site pages |
| `paths-b` | 1,084 | 412 + 672 | 99 | models, platform, finding models and tools |
| `paths-b2` | 392 | 392 + 0 | 3 | models, platform, tools |
| `paths-c` | 2,322 | 462 + 1,860 | 113 | numbers, lost on any page |
| `paths-t1` | 174 | 58 + 116 | 6 | site pages, vague or outside questions |
| `paths-n1` | 2,039 | 360 + 1,679 | 9 | numbers |
| `paths-n2` | 722 | 270 + 452 | 3 | studies, questions about numbers, any page |
| `paths-m1` | 995 | 343 + 652 | 7 | studies, model pages, subjects, who I am |
| `paths-m2` | 1,414 | 565 + 849 | 1 | models, platform, finding models and tools |
| `paths-m3` | 1,941 | 360 + 1,581 | 3 | numbers |
| `paths-m4` | 480 | 160 + 320 | 3 | questions about numbers, site pages, any page, vague |

- `paths-m1` to `m4` are the walk of 25 December, once in [PATHWAYS.md](../../docs/assistant-v2/PATHWAYS.md): 4,830 steps, 14 with a problem. STATUS.md gives their code as "b268bdb and earlier"; the files cannot confirm it.
- The other walks are earlier ones. They cover different areas and were followed by fixes, so do not compare their shares of problems as a trend.
- "No problem" means that the reply has a headline, a next step and a place that exists, leads to the expected page, and does not repeat the last reply. It does not mean that the answer is right.
- The final walk is `final-paths-1` to `4` (930, 1,298, 2,056 and 513 steps; 8, 5, 1 and 0 with a problem), on b46dfed, the same code as d3c135d. PATHWAYS.md is now written from it, with `final-followups` (146 typed follow-ups, 7 with a problem).

## Follow-ups that people type

`followups-1.json` and `followups-2.json`, by `evals/followups.mjs`: the same 146 short follow-ups after ten kinds of reply. Commits unknown.

| File | Follow-ups | With a problem |
| --- | --- | --- |
| `followups-1` | 146 | 36 |
| `followups-2` | 146 | 3 |

The follow-ups were fixed after reading round 1, so round 2 is a tuned score. The check looks at the kind of reply or at a word in it, not at its meaning.

## To score a saved run again

`node evals/run.mjs --set dev --rescore NAME` uses the saved replies and today's checks, **and overwrites both files**. Copy them first. The numeric checks read the live results, or `evals/.cache/`, which is not in Git: after new results are published the score can change.
