# Where assistant v2 stands (26 December 2026)

**Newer: [OVERVIEW.md](OVERVIEW.md) and [HYBRID.md](HYBRID.md), 27 December, branch `assistant-v2-hybrid`.** What follows describes d3c135d.

The code is frozen at d3c135d on `assistant-v2`: typecheck clean, 608 tests pass. Nothing is merged or deployed. A push or merge to
`main` deploys to the server by itself: do not use `main` before the owner agrees. The panel is `i2amparis-frontend`, branch
`assistant/v2` at f8ee5e5; both must ship together. `assistant-v2-wip` is finished and part of this branch.

## Continue on another computer

```
git clone https://github.com/i2amparis/iamparis-assistant.git
cd iamparis-assistant && git switch assistant-v2
npx -y pnpm@11.25.0 install
ollama pull qwen3:4b
npx -y pnpm@11.25.0 typecheck
npx -y pnpm@11.25.0 exec vitest run
```

Copy `.env.example` to `.env` and fill it in; `.env` files are not in Git. Ask the assistant something without the website:
`PORT=8797 evals/with.sh node evals/talk.mjs --api http://127.0.0.1:8797/api "CO2 emissions in the EU" "why?"`

The panel: clone `i2amparis/i2amparis-frontend`, `git switch assistant/v2`, with its own `.env` from the old computer.

## Scores

| Measure | Old assistant | v2, final |
| --- | --- | --- |
| Held-out questions right (never tuned on, automatic checks) | 26/183 (14%) | **139/183 (76%)** |
| Final 20 new conversations, good / weak / wrong, judged by an agent that made no fixes | | **43 / 17 / 40 of 100** |
| Development questions right (tuned on) | 90/401 | 381/401 |
| Pathway steps with a problem | | 14 of 4,797 |

Good for numbers, places, years and sources. Not good enough yet as a free conversation partner. All measures: case-study.md.

## Known weak spots

1. It loses what the conversation is about, or answers a nearby question without saying so.
2. Explaining ideas and methods (discount rates, kinds of models): 3 of 14 good.
3. Content the site has is missed: barriers in Kenya and Ethiopia, the MUSE code link, file validation.
4. Citing, downloading and uploading in held-out questions: 1 of 5 and 2 of 5.
5. Written answers still make an unsupported claim now and then.
6. Not measured: speed on the server with the new rewriting prompt; Firefox and Safari for the panel.
7. To check in the results data: EU energy imports in ICES are about 300 times those in GEMINI-E3, perhaps a unit error.

## Next

1. Try a stronger model that reads the whole conversation and looks things up with tools, numbers still worded by code, on the same
   conversations, before building anything. More fixes of single faults did not raise the score on new conversations.
2. A person should read some of the verdicts: all readers so far are AI.
3. Merge and deploy only with the owner's OK (docs/deployment.md).
