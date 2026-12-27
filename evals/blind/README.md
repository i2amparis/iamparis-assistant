# Blind test material

`hybrid-check.json`: 60 questions and 7 conversations from the colleague's material, the half kept for checking; `results/` holds its runs.
**Whoever builds or tunes the assistant must not open it or its results.** The other half, `evals/questions/hybrid-tune.json`, is for tuning.
To run it, copy it to `evals/questions/`, read the totals only, and move it and its results back.
Turns right: 44 of 88 before the two projects were joined (4c8ef7b), 66 of 88 after (fc94124), agent off.

A new blind set of conversations is needed: `unseen-6` was run and judged on 27 December and is now in `evals/conversations/`.
`packets.mjs` makes shuffled packets of any number of versions, `JUDGE.md` is what the judges get, `score.mjs` adds up their verdicts.
