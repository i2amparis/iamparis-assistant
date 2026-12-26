# Independent reading of the conversation verdicts

A second reader judged a random sample of turns without seeing the first verdicts. The sample was drawn with `random.Random(20261226).sample` from all turns: 80 of 330 in `transcripts-3/` and 60 of 103 in `transcripts-unseen/`. The verdicts in `independent.json` were committed before `judgements-3.json` or `judgements-unseen.json` was opened, and were not changed afterwards.

## Result

The first verdicts can be trusted as a reading. They are slightly generous on the 60 conversations and not on the unseen ones.

| | 60 conversations (n = 80) | unseen (n = 60) |
|---|---|---|
| Same verdict | 72, 90% (95% CI 81 to 95) | 57, 95% (86 to 98) |
| Cohen's kappa | 0.71 (0.49 to 0.87) | 0.92 (0.80 to 1.00) |
| Good, this reader | 61, 76% (66 to 84) | 29, 48% (36 to 61) |
| Good, first reader, same turns | 66, 83% (73 to 89) | 28, 47% (35 to 59) |
| Good, first reader, all turns | 249 of 330, 75% | 51 of 103, 50% |
| Good, all turns, corrected by this sample | about 69% (62 to 75) | about 51% (50 to 56) |

Over all 140 turns: 129 agree (92%), kappa 0.85 (0.75 to 0.93).

Shares have Wilson intervals. Kappa and the corrected rows use a bootstrap over conversations. The corrected row is the first reader's share of all turns plus the difference between the two readers on the sample. By the first reader's own verdicts, the 80 sampled turns were easier than average (83% against 75%), so the plain 76% flatters the assistant.

Rows are this reader, columns the first reader:

| 60 conversations | good | weak | wrong |
|---|---|---|---|
| good | 60 | 1 | 0 |
| weak | 5 | 10 | 1 |
| wrong | 1 | 0 | 2 |

| unseen | good | weak | wrong |
|---|---|---|---|
| good | 28 | 1 | 0 |
| weak | 0 | 6 | 2 |
| wrong | 0 | 0 | 23 |

## Disagreements

First reader more generous:

- c02.4 "the highest one", good against **wrong**: the turn before listed shares, with ICES highest at 61%; the reply names TIAM for another quantity (renewables without biomass, in EJ). The only disagreement of two steps.
- c40.4 "in 2050", good against weak: a run of shares with total fossil beside its own parts, renewables missing, and a chart of nuclear only.
- c41.4 "and after that", good against weak: repeats the figures of the answer before.
- c50.4 GDP loss in India, good against weak: "falls below zero, to −$55 billion" does not say whether India gains or loses.
- c51.2 "and TIAM", good against weak: the same words as for GCAM, plus an irrelevant line about recalibrating.
- c53.3 "add Sweden", good against weak: ranges, growth, table and chart are Denmark's only, and not labelled so.

First reader stricter:

- c30.4 a game for younger kids, wrong against weak.
- c44.4 "but in china its going up rite", weak against good: the reply never says "no", though the figures do. Their view is fair.
- c74.4 and c74.5 Africa's electricity demand, wrong against weak: "these results do not answer that" stands above results that do.
- c80.4 Poland's price in 2040, weak against good.

## What goes wrong for a visitor, worst first

1. **It loses the thread and answers about something else, with confidence.** "Tell me more about the first", "who made it" and "is there a similar one" went to an unrelated study, the makers of the website and a Greek scenario (c63). "Open it" opened another study (c39.5); a dropped country came back (c64.6); "the highest one" changed quantity (c02.4); India became the world (c66.2).
2. **Ordinary questions are turned away.** "Gas is clean, why are you against it", "why so high" and "the second" are called out of scope (c75.1, c80.2, c71.5). "Are the models all wrong?" finds nothing (c65.1), though the site has an answer.
3. **It answers a word instead of the question.** The headline "per person" (c69.2), Euro-Calliope as the "odd one out" (c75.5), an emissions package as the Python example (c68.3), how to delete data for someone who wants to add a model (c78.2).
4. **It says it cannot answer and then repeats old numbers,** sometimes above a chart that holds the answer (c74.4, c74.5, c76.6).
5. **It gives something else without saying so.** Carbon price for "compare the policies for Japan" (c47.1), biggest emitters for "behind" (c37.3), generation for access (c74.2), renewables as "the whole" that grids belong to, which is false (c46.4).
6. **Figures that leave the reader stuck.** A negative loss (c50.4), 19 EJ of solar in Germany, as much as the highest figure for the whole EU (c23.3), an EU carbon price that moves from $48 to $31 with no word that the study changed (c18.2), long unreadable lists (c40.4).

Plain requests for a number, a place and a year, and "source?", were nearly always good in both sets.

## Limits

- Both readers are AI models, probably the same one, so they can share blind spots. High agreement shows the verdicts are repeatable, not that visitors would agree. A person should read some of these turns.
- Figures were judged against the reply, its table and its sources, not against the database. A wrong number that looks right would pass both readers.
- One run of each conversation; the questions were written for the test, not taken from real visitors.
- The gap between 69% and 51% is the main finding: the 60 conversations were used to fix the answers, so the unseen figure is the better guide to a new visitor. Once those 20 are used for fixing, they stop being unseen.
