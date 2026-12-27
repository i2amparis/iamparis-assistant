# Number questions

`cases.json` holds questions with the variables, places, years and operation that a right answer shows.
`run.mts` puts them to `numbers` (apps/server/src/brain/agent/numbers.ts) and to the route before it
(`answerTurn` on the question alone), and checks the figures in the wording against a second
calculation from rows it reads from the results service itself.

    node evals/numbers/run.mts --half tuning|final|fresh [--only numbers|today] [--id a,b] [--name x]

It needs Ollama with qwen3:4b and embeddinggemma. The questions with `focus` have a study open or a
result shown: `numbers` is told, the route before is not. Only the first run of the final and the fresh
questions counts as unseen; both have been looked at since.

After a new study is published: `node scripts/build_variable_embeddings.mjs`.
