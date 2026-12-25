# Are the numbers right?

Asks a running assistant 335 questions and recomputes every number and claim in the headline and text from the published rows.
The arithmetic, units, names and wording rules are written again here: nothing is imported from `apps/`.

```
PORT=8783 bash evals/with.sh node evals/truth/ask.mjs run3      # ask everything, 4 conversations at a time (about 2 minutes)
node evals/truth/check.mjs run3                                 # check; --all lists the replies that pass as well
node evals/truth/check.mjs run3 --self-test                     # plant one error at a time and see whether it is noticed
cd apps/server && node --import tsx ../../evals/truth/replay.ts run5 replay5   # the same questions without the language model (20 seconds)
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
| `run3` | f0a829c, live | first 254 | 116 | 29 |
| `before5` | f0a829c, replay of the readings in run5 | first 254 / 81 new | 113 / 30 | 31 / 7 |
| `run5` | f43b9fc, live | first 254 / 81 new | 12 / 6 | 1 / 3 |
| `replay5` | after the last fixes, same readings | first 254 / 81 new | 11 / 4 | 0 / 2 |

The 81 new questions (q217 on) were written after the fixes and first asked in run5; replay5 includes fixes made after reading them.
All four are scored with the same version of `check.mjs`. "Wrong" counts the kinds number, claim, count, sign, unit, model and scenario.

Not checked: charts, tables, stat blocks and follow-up buttons, and answers written from the study texts.

## Environment

Windows 11, Node 24.12, Ollama with qwen3:4b on the local GPU (shared with other programs), results as published on 25 December 2026.
The reading of a question by the model can differ between runs, so a few replies change without a change in the code.
