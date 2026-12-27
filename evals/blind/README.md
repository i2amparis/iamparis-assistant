# Blind test material

`unseen-6.json`: 20 conversations, 100 turns, written before round 2 was joined. Not run, not read.
**Whoever builds or tunes the assistant must not open it.** Run it once per system on frozen code, then move it to `evals/conversations/`.

`packets.mjs` makes shuffled A/B packets of two runs, `JUDGE.md` is what the judges get, `score.mjs` adds up their verdicts.

`hybrid-check.json`: 60 questions and 7 conversations taken from the colleague's material, the half kept for checking; `results/` holds its runs. The same rule holds.
The other half, `evals/questions/hybrid-tune.json`, is for tuning. To run the check half, copy it to `evals/questions/`, read the totals only, and move it and its results back.
Before the two projects were joined (4c8ef7b, agent off): check 44 of 88 turns, tune 68 of 92.
