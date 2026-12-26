# Numbers, or what a study says?

`apps/server/src/brain/side.ts` decides this in one place: rules first, and one short question to the model when the rules are unsure. `sides-questions.json` holds the labelled questions, `sides.mts` scores them, `results/sides.json` has every choice.

249 questions: 142 from the content sets, 91 from the development set and 16 first turns of development conversations. "Before" is what the reader of the question had chosen on its own.

| Right side | Questions | Before | Now |
|---|---|---|---|
| Text, content, half A | 66 | 48 | 60 |
| Text, content, half B | 64 | 53 | 62 |
| Numbers, content | 3 | 3 | 3 |
| Numbers, development, half A | 44 | 43 | 43 |
| Numbers, development, half B | 44 | 43 | 42 |
| Text, development | 3 | 3 | 3 |
| Numbers, conversations | 16 | 16 | 16 |
| Either is fine | 9 | 9 | 9 |

- **The first design failed on the half it was not tuned on.** It got 64 of 66 text and 43 of 44 numbers in half A, but only 29 of 44 numbers in half B. It was redesigned after half B had been read, so neither half is unseen. Only the 16 conversation turns were new to the second design, and all of them ask for numbers.
- One labeller, who had seen the answers. Six content questions with no clear side were left out.
- The score is about the choice of side, not about whether the answer is right.
- The other side is added as a card and a next step only when it has something: a chart for the question, or a study passage that matches well enough. In `fresh6` 9 of 30 replies carry one.
