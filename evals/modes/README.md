# When parts are missing: no model, faulty model, faulty results API, readers who leave, load, the VM

Measured on 25 December 2026. Questions come from `../questions/dev.json`; scoring is `../run.mjs`. The held-out set was not used.

| Commit | Called here | What it is |
| --- | --- | --- |
| 2235186 | before | first full version of v2 |
| 6aa2eb9 | after (files `after-*`) | turns stop when the reader leaves, model calls end on time, failed lookups are reported |
| 151cb4f | head (files `head-*`) | newest commit when the work ended |

Local machine: Windows 11, i7-13700KF, 32 GB, GeForce RTX 5070 Ti (16 GB), Node 24.12.0, Ollama 0.40.13, qwen3:4b (Q4_K_M).
VM: 16 cores AMD EPYC-Rome, 62 GB, no GPU, Node 24.22.3, Ollama 0.40.13 (`results/vm-environment.txt`).

## Results

| Mode | Turns right | Median | Slowest |
| --- | --- | --- | --- |
| Model, before / head | 373/401 (93%) / 373/401 (93%) | 1.4 / 2.0 s | 12.5 / 20.0 s |
| No model, before / head | 306/401 (76%) / 317/401 (79%) | 0.01 / 0.01 s | 2.3 / 3.2 s |
| VM, before only | 39/39 easy sample | 1.4 s | 14.4 s |
| The same 39 turns locally, before | 39/39 | 1.1 s | 12.5 s |

Faults, on 40 cases (55 turns): `results/faults-model.md`, `faults-results.md` (before), `after-faults-*.md` (after).
Leaving readers: `results/disconnect.json`, `after-disconnect.json`. Load, after, 32 questions shared out: `results/load.json`.

| People at once | Answered | Refused as busy | Median | Slowest |
| --- | --- | --- | --- | --- |
| 1 | 32 | 0 | 0.5 s | 1.2 s |
| 4 | 32 | 0 | 1.1 s | 3.6 s |
| 8 | 32 | 0 | 1.4 s | 6.5 s |
| 12 | 20 | 12 | 1.3 s | 4.4 s |

## After the fixes for outages (commit 14b37b4, files `fixed-*`)

| Mode | Turns right | Median | Slowest |
| --- | --- | --- | --- |
| No model | 344/401 (86%) | 0.01 s | 2.9 s |
| Model hangs / stalls | 52/55 / 52/55 | 0.0 s | 25.4 / 25.3 s |
| Results API hangs / stalls | 27/55 / 27/55, 23 honest errors each, no turn without a reply | 17.5 / 17.8 s | 44.7 / 46.6 s |
| 8 people at once | 32 answered, 0 refused | 1.9 s | 7.7 s |
| 12 people at once | 20 answered, 12 refused | 1.5 s | 3.4 s |

With a hung model the first 7 turns, asked together, waited 25 s; the rest were answered by rules at once.
The wordings for the no-model mode were written after reading its failures on this same question set, so 86% is flattering.
The model mode was not run again on this commit.

## Results service left alone after a time-out (commit c959adb, measured on 6e13bae, files `rest-*`)

After a lookup times out and no other succeeded, further lookups fail at once for 30 s, then one is tried.

| Results API | Turns right | Honest errors | No reply | Median | Slowest |
| --- | --- | --- | --- | --- | --- |
| hangs | 28/55 (was 27) | 23 | 0 | 2.3 s (was 17.5) | 16.6 s (was 44.7) |
| stalls | 28/55 (was 27) | 23 | 0 | 2.3 s (was 17.8) | 17.2 s (was 46.6) |

The slowest turns are the first ones, asked together: they wait out the limit once, plus the model's time. Each run was
over before the 30 s had passed, so the single try afterwards is covered by the unit tests only. Part of the gain comes
from the lower limit, and answers of other parts changed between the two commits as well.

The limit went from 20 to 12 s after timing 224 healthy lookups on the live API from the development machine
(`latency-*`, commit 5dd2cf1): median 0.12 s, 95% within 0.33 s, slowest 1.3 s. That is one short run on one day, not from the VM.

## How far to trust this

- Other programs used the same GPU during most runs except the load test, so times of different runs do not compare well. The
  `after` fault runs (healthy median about 5 s) and the head model run were affected.
- The load test asks without pauses, one run per size, on a GPU. It says nothing about several people on the VM.
- The VM sample is the first question of each kind plus one conversation, the ones most worked on. 39/39 is not an accuracy estimate.
  It ran on the `before` commit, after a minute of warming up, with nobody else using the model.
- `flood` was stopped by hand both times. `complete-timeout.mjs` tests that case directly.
- In `disconnect.json`, `conversationFreeAfterMs` includes answering the next message.
- In `faults-*.md`, `says "not published"` is a word search: with a faulty model the single hit is "China has no results for this": the rules
  take China for a model, though the numbers for China are shown. `empty` cannot be told apart from an API that really has no data.
- `after-*` results were taken with ASSISTANT_DEBUG=1, which adds the trace to replies.

## Files

- `snapshot.sh DIR [COMMIT]`: frozen copy to test, without held-out files.
- `PORT=8786 IAM_CLASSIFIER_PROVIDER=manual bash evals/try.sh NAME` inside the copy: the run without a model. `compare.mjs` sets two runs side by side, `show.mjs` prints replies.
- `faults.mjs`, with `fake-ollama.mjs` and `fake-results.mjs`: the faults. The latter passes reads on to the live API once and keeps them.
- `disconnect.mjs`, `load.mjs`, `vm-run.sh` (runs inside a copy on the VM).
- `complete-timeout.mjs`, `results-timeout.mjs`: does one call end when its time is up, while garbage is being collected?
- `proposed-llm-timeout.patch`: the fix as first proposed for `before`; the code has its own version since 6aa2eb9.
- `results/`: raw replies, reports and logs of the stand-ins.
