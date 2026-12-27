# Conversations as people type them

Whole conversations with spelling mistakes, half sentences and changes of mind. Each reply was read and judged. The questions were written for this test; they do not come from real visitors.

| File | What it is |
| --- | --- |
| `conversations.json` | c01 to c60, 330 turns. **Tuned on**: faults found here were fixed |
| `unseen.json` | c61 to c80, 103 turns. Written before the third round of fixes, without looking at the code (by its own note) |
| `unseen-2.json` | c81 to c100, 100 turns. Written before the rewriting of follow-ups was built. Run once |
| `unseen-3.json` | c101 to c112, 60 turns. Written on 26 December after c81 to c100 were read, before anything was changed for them. Run once |
| `unseen-4.json` | c121 to c140, 100 turns. Written by an agent that had not seen the code or earlier results. Run once on the frozen code, judged by its writer |
| `run.mjs` | Holds the conversations and saves them |
| `brief.py` | Prints each turn with its headline |
| `judgements*.json` | One verdict per turn, in order |
| `independent.md`, `independent.json` | A second reading of 140 turns |

## Rounds

| Round | Transcripts | Verdicts | Code | Good / weak / wrong |
| --- | --- | --- | --- | --- |
| 1, c01 to c60 | `transcripts-first/` | `judgements.json` | unknown | 113 / 61 / 156 of 330 |
| 2, c01 to c60 | `transcripts/` | `judgements-2.json` | unknown | 162 / 74 / 94 of 330 |
| 3, c01 to c60 | `transcripts-3/` | `judgements-3.json` | df48b1b | 249 / 57 / 24 of 330 |
| Unseen, c61 to c80 | `transcripts-unseen/` | `judgements-unseen.json` | df48b1b | 51 / 12 / 40 of 103 |
| Unseen, c81 to c100, as shipped | `transcripts-unseen-2/on/` | `judgements-unseen-2.json`, `on` | bc31806 | 42 / 23 / 35 of 100 |
| The same, `REWRITE=off` | `transcripts-unseen-2/off/` | `judgements-unseen-2.json`, `off` | bc31806 | 41 / 27 / 32 of 100 |
| Unseen, c101 to c112, as shipped | `transcripts-unseen-3/` | `judgements-unseen-3.json` | bc6fcfc | 26 / 11 / 23 of 60 |
| The same, `REWRITE=off` | `transcripts-unseen-3/` | `judgements-unseen-3.json` | bc6fcfc | 23 / 13 / 24 of 60 |
| Replay of c01 to c60, compared but not judged | `transcripts-4/` | | c612818 | |
| **Final, c121 to c140** | `transcripts-unseen-4/` | `judgements-unseen-4.json` | d3c135d | **43 / 17 / 40 of 100** |
| Unseen, c161 to c180, before joining / joined / joined with agent, two blind judges | `transcripts-unseen-6/` | `judgements-unseen-6.json` | 849bebd / fc94124 / fc94124 | good 25, 27 / 25, 27 / 29, 29 of 100 |

With and without the rewriting of follow-ups the result is nearly the same: no measurable gain.

The counts were made again from the verdict files. `.json` has the full reply and the trace of what the model and the rules did; `.txt`, where it was kept, is the same to read.

**Good**: a sensible person would accept the reply. **Weak**: true, but beside the point, incomplete or hard to read. **Wrong**: false, about something else, or no answer although there is one. No written scale was saved with these verdicts; this is how the words are used in [../content](../content/README.md) and in the second reading.

## Second reading

A second reader judged a random sample of 140 turns. Its verdicts were committed (4c8731c) before the comparison (fa5964f). The two agree on 129 of 140 (92%, kappa 0.85). Corrected by this sample, about 69% of the replies are good on c01 to c60 (interval 62 to 75) and about 51% on c61 to c80 (50 to 56). See [independent.md](independent.md).

## Run it

```
PORT=8794 bash evals/with.sh node evals/conversations/run.mjs --api http://127.0.0.1:8794/api --only c01-c20
```

`run.mjs` reads only `conversations.json` and always writes to `transcripts/`, over what is there. The other sets and folders were made by swapping the file and moving the results; no script for that was kept.

## Be careful

- The first verdicts come from the agent that also fixed the answers. The second reader is an AI too, probably the same model. **No person has judged these turns.**
- In round 3 a reply that says the same as in round 2 kept its verdict.
- One run per round. The model's reading can differ between runs.
- Verdicts judge the reply as a visitor sees it. Numbers are checked against the published rows in [../truth](../truth/README.md).
- Once unseen conversations are used for fixing, they are no longer unseen.
