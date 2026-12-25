# Evaluating the assistant

`run.mjs` asks a running assistant every question of a set, as a visitor would, and scores what comes back.

```
node evals/run.mjs                                  # dev set against http://127.0.0.1:8798/api
node evals/run.mjs --only dev-trend,dev-chat --name try1
node evals/run.mjs --followups 40                   # also click 40 offered next steps
node evals/run.mjs --set heldout --name release-1   # the honest measure, now and then
node evals/run.mjs --rescore try1                   # after changing a check: score saved replies again
node evals/run.mjs --verify                         # check the questions against the live results
node evals/checks.mjs --self-test
```

Other options: `--api URL`, `--jobs 4`, `--seed 1` (which follow-ups are clicked), `--strict` (exit code 1 on any failure).
Results go to `results/<name>.md` (rates by goal and persona, failures worst first) and `results/<name>.json` (every reply).

## The sets

- `questions/dev.json`: 260 questions and 40 conversations (3 to 5 turns). Tune against these.
- `questions/heldout.json`: 124 questions and 20 conversations with other wording, places and variables.
  **Whoever writes or tunes the assistant must not read this file, nor `results/*heldout*`.** Look at the printed totals only.
- `questions/MAP.md`: who asks what, and how, on this site.

A turn has `id`, `persona`, `goal`, `text`, `context` (the open page or chart), `want` (what a good answer does, in words) and
`expect` (what is checked). A conversation has `turns`; a turn's own `goal` overrides the conversation's.

## Two scores

1. **Does what was asked**: every check in the turn's `expect` holds.
2. **... and keeps every rule**: also none of the rules that hold for all replies is broken.

They are separate because the old assistant shows raw variable names in almost every data reply, which would hide everything else.

### `expect`

| Field | Holds when |
| --- | --- |
| `act` | The reply is of one of these kinds, judged from what it shows: data, model, models, study, studies, finding (says what a study found, not just a link), tools, page, define, about, howto, trust, chat, offtopic, unavailable, clarify |
| `all` | The reply is of all of these kinds (two questions in one) |
| `filters` | variable, region, modelName, scenario: one of the values is used, from `filters`, `plan` or `scope`; `/…/` is a pattern. years: each is covered |
| `mentions` | From each group, one of the strings is shown in the headline, text or blocks (`/…/` is a pattern) |
| `notMentions` | None is in the headline or text |
| `path` | One of these site paths, or one below it, is offered |
| `hasChart`, `maxWords` | As named |
| `asksBack: false` | The reply answers rather than only asking |
| `generic`, `notGeneric` | "I can show results, models…" is fine here; or is not, even for small talk |
| `numeric` | The answer agrees with numbers the harness reads itself from `api.iamparis.eu` |

`numeric` reads the live results for the variable, region and year, in the study, scenarios and models the reply says it used,
and never uses the assistant's own rows. `op`:

- `value`: a stated number lies within the range of the models (5% margin, other units if named)
- `direction`: says up, down, or mixed as the lines do; `change`: also the size, as a percentage or both ends
- `reaches`: says yes, no or "it depends" as the lines reach `target` or not
- `rank`: names the highest or lowest model, region or technology (`over`), or one within `tol` of it

Answers from the API are kept in `.cache/` (not in git); delete it after new results are published.

### Rules for every reply

No bare menu, raw variable path or scenario code, em dash, "Type a change", or broken text (undefined, NaN); a headline of one
sentence; about 90 words at most (105 is where the check fails); `[n]` marks have a source; paths start with "/"; every number in the
answer to a data question is in its own blocks or follows by a simple difference or percentage; not the same reply twice in a row.
For v2 also 2 to 4 follow-ups, without duplicates and not the question itself.

## What the scores do not say

The checks read words, not meaning. A pass means nothing required is missing and no number contradicts the data; it does not mean the
answer is well written. `mentions` can fail a good answer that uses other words: read the failures, and if a sensible person would
accept the reply, fix the check, not the assistant. Answers in other languages are checked for the right data, not for the language.
The numeric check trusts the study and scenario the reply says it used; `filters` catches the wrong region or variable.

## Baseline: the old assistant, 25 December 2026

| | dev | heldout |
| --- | --- | --- |
| Turns that do what was asked | 90/401 (22%) | 26/183 (14%) |
| ... and keep every rule | 57/401 (14%) | 20/183 (11%) |
| Conversations right in every turn | 1/40 | 0/20 |
| Follow-ups clicked that led to a real answer | 14/26 | 1/9 |
| Time per turn, median | 1.4 s | 1.4 s |

Times were measured while other programs used the same GPU, so they are only a rough guide.
Replies: `results/baseline-dev.*` and `results/baseline-heldout.*`. The checks were adjusted after reading replies of the old
assistant (both sets) and of the first v2 run (dev only), then both baselines were scored again with the final checks.
