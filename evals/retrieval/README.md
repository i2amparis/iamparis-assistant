# Does the search find what answers the question?

82 questions, each with the passages, tools or stored answers that would answer it. No language model writes anything; the run takes a few seconds.

```sh
node evals/retrieval/run.mts                  # both halves, three searches
node evals/retrieval/run.mts --half tuning --misses
node scripts/build_embeddings.mjs             # after any change to the data
```

- Questions come from conversations and question lists already used (`evals/conversations/unseen*.json`, `evals/content/*.txt`), a few with the subject written out. Never from the held-out set.
- `accept` holds ids; `*` stands for any ending. They were written from the site's contents, then checked against what the searches returned, before any tuning.
- Every second question is `final`. Settings were chosen on `tuning` only. Do not tune on `--half final`, or on its misses.
- `none` holds questions the site cannot answer, to see that `cover` stays low.

## Results, 27 December 2026

| Search | Half | recall@1 | recall@4 | recall@8 | MRR |
|---|---|---|---|---|---|
| searchKnowledge | tuning | 59% | 66% | 76% | 0.629 |
| searchKnowledge | final | 44% | 59% | 63% | 0.504 |
| words | tuning | 68% | 83% | 90% | 0.761 |
| words | final | 71% | 88% | 90% | 0.778 |
| hybrid | tuning | 85% | 95% | 95% | 0.894 |
| hybrid | final | 88% | 90% | 93% | 0.888 |

Read with care:

- `searchKnowledge` does not hold the tools or `data/evidence.json`, so part of its gap is content, not ranking. On the 68 questions it could answer, both halves together, recall@1/@4/@8 is 62/75/84% for it, 72/85/91% for words and 88/93/94% for hybrid.
- `data/evidence.json` was written by someone who knew which turns had failed. New questions will do worse.
- One question is 2.4 points. The final half was also printed once, in total only, before tuning.

## Choice of the model

On the tuning half, before the last settings: embeddinggemma MRR 0.897, qwen3-embedding:0.6b 0.869, the same recall@4. embeddinggemma also separates questions the site cannot answer better, and takes 0.7 GB instead of 1.0 to 1.2. Cutting its vectors from 768 to 256 numbers changed the MRR by 0.003, so 256 are kept (2 MB).
One question takes about 20 ms to embed on an RTX 3070 and 46 ms on the processor of the same computer. The server has not been measured.
