# Picked or written answers

Question: does the local model (qwen3:4b) answer better when it picks sentences of the site by number than when it writes? 25 December 2026.

All earlier questions (`questions.txt`, `fresh.txt` to `fresh4.txt`, `unrelated.txt`) were run and every call that writes an answer was kept: 170 different ones. Each was answered both ways from the same passages. One reader (Claude) judged the pairs on a sheet that did not say which side was which. Wording and length often give the side away, so this was only partly blind. Pairs with the same content are counted as "same". Every answer is in `results/pick-ab.json`.

Counts are good / weak / wrong / false claim / no answer although there is one.

| Kind | Pairs | Same | Written | Picked | Used now |
|---|---|---|---|---|---|
| What did a study find | 21 | 0 | 21 / 0 / 0 / 0 / 0 | 19 / 1 / 0 / 0 / 1 | written |
| How was it done | 36 | 0 | 29 / 6 / 0 / 0 / 1 | 15 / 16 / 0 / 0 / 5 | written |
| A fact from a study | 56 | 11 | 31 / 7 / 1 / 3 / 3 | 22 / 12 / 9 / 0 / 1 | picked |
| Yes or no | 13 | 0 | 6 / 2 / 0 / 4 / 1 | 7 / 2 / 3 / 0 / 1 | picked |
| About a model | 27 | 6 | 14 / 3 / 0 / 2 / 2 | 9 / 5 / 7 / 0 / 1 | written |
| About a tool | 4 | 0 | 4 / 0 / 0 / 0 / 0 | 2 / 2 / 0 / 0 / 0 | written |
| About a page being read | 6 | 4 | 0 / 0 / 0 / 2 / 0 | 0 / 1 / 1 / 1 / 0 | written |
| Platform | 6 | 0 | 5 / 1 / 0 / 0 / 0 | 5 / 0 / 1 / 0 / 0 | written |
| A term | 1 | 0 | 0 / 1 / 0 / 0 / 0 | 1 / 0 / 0 / 0 / 0 | written |
| All | 170 | 21 written, 20 picked | 110 / 20 / 1 / 11 / 7 | 80 / 39 / 21 / 1 / 9 | |

Median time per answer on the same machine: 3.4 s written, 0.6 s picked.

- Picking alone is not better: it makes nearly no false claims (1 against 11) but more often shows a true sentence beside the question (21 against 1).
- So it is used for facts and for yes or no questions on studies and data stories, when the model is at least 75% sure of its first number. When it is less sure, a fact is written as before; a yes or no is not written, and the closest page is shown. When it is 90% sure that no sentence answers, nothing is written.
- Applied to these pairs, nearly the same rule gives 111 good, 19 weak, 3 wrong, 5 false, 10 without an answer, 22 same. The limits were chosen on the same pairs, so this flatters. The gain is fewer false claims, not more good answers.
- Not measured: the time on the server, and a fair time for whole turns (other work ran on the machine).
