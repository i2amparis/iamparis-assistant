# Are the numbers right?

Asks a running assistant 335 questions and recomputes every number and claim in the headline and text from the published rows.
The arithmetic, units, names and wording rules are written again here: nothing is imported from `apps/`.

```
PORT=8783 bash evals/with.sh node evals/truth/ask.mjs run3      # ask everything, 4 conversations at a time (about 2 minutes)
node evals/truth/check.mjs run3                                 # check; --all lists the replies that pass as well
node evals/truth/check.mjs run3 --self-test                     # plant one error at a time and see whether it is noticed
cd apps/server && node --import tsx ../../evals/truth/replay.ts run6 replay6   # the same questions without the language model (20 seconds)
```

- `questions.mjs`  the questions, and for each the variable, region, scenario, year and models it must be about
- `ask.mjs`        writes `results/<run>.json`: every reply, the commit, and which files of apps/ and data/ were edited but not committed
- `replay.ts`      runs the code on the way a saved run read each question, so two versions of the code can be compared on equal terms
- `check.mjs`      writes `results/<run>.check.md` (to read) and `.check.json`
- `results/self-test.json`  planted errors that were caught and missed

Rows come from `api.iamparis.eu` (reading only) and are kept in `evals/.cache/truth/`; delete that folder after new results are published.

## What it says

A sentence that matches no known claim is listed as `unread`, never counted as right. Kinds of fault:
`number claim count sign unit model scenario` what is stated differs from the rows; `only` another model of the study has it too;
`only-in-study` another study has it; `zero-gap` a 0 in a year the model did not run is used as a value; `unit-spelling` a model is left
out because its unit is written differently; `ranking` against the median of all models, over all countries; `start-year` the change is
counted from an earlier year than 2020 that nobody asked for; `horizon` later published years change the answer; `two-models` the middle
of two models that are far apart; `asked` another question is answered; `variable region year place-code` other data than asked;
`rounding outlier words` a reader would be misled or stumble; `no-numbers` answered without data; `note` for the reader of the check only.

`ranking`, `zero-gap`, `two-models`, `outlier`, `horizon` and `start-year` are judgements with a threshold; the reasons are next to the code.

A year in which a model's totals (final energy, electricity, population) are 0 counts as not run, so its zeros are no values; a carbon price
of 0 in a year that ran is kept. Figures per person and the sentence about a second thing in another unit are noted, not recomputed.
A ranking that says "All figures come from E3ME" is a note, not a fault.

## Runs

| run | code | questions | flagged | of these a stated fact is wrong |
|---|---|---|---|---|
| `run3` | f0a829c, live | first 254 | 115 | 28 |
| `before5` | f0a829c, replay of the readings in run5 | first 254 / 81 new | 112 / 28 | 30 / 5 |
| `run5` | f43b9fc, live | first 254 / 81 new | 12 / 4 | 1 / 1 |
| `run6` | 8334ecf, live | first 254 / 81 new | 10 / 2 | 0 / 0 |
| `grid-before` | f0a829c, no language model | 1,197 | 211 | 37 |
| `grid-replies` | 8334ecf, no language model | 1,197 | 10 | 7 |

The 81 new questions (q217 on) were written after the first fixes and first asked in run5, so run5 is the fair estimate for unseen
questions; run6 includes fixes made after reading run5. The grid (`grid.mjs`: 19 topics, 9 places, 7 forms of question) skips the language
model; its 1,197 replies were first scored late in the work and then used to find faults too, so its last figure is not a fair estimate.
Of the 7 left there, 6 compare two scenarios a study does not have, which the reply says, and 1 is a sentence this check misreads.
All runs are scored with the same version of `check.mjs`, which was itself corrected along the way: each change of a rule moved the
"before" runs too. "Wrong" counts the kinds number, claim, count, sign, unit, model and scenario.
After the rankings by change and the shares by place were added, the same questions were replayed (`replay7.check.md`: 12 of 335, one of them, q046, a
reply this check misreads) and the grid again (10 of 1,197). These two new kinds of reply are not read by the check; four of their figures were
recomputed separately from the published rows and matched.
The large `grid*.json` files are not kept; `node evals/truth/grid.mjs` and the replay make them again.

Not checked: charts, tables, stat blocks and follow-up buttons, and answers written from the study texts.

## Environment

Windows 11, Node 24.12, Ollama with qwen3:4b on the local GPU (shared with other programs), results as published on 25 December 2026.
The reading of a question by the model can differ between runs, so a few replies change without a change in the code.
