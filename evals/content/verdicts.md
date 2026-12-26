# Verdicts

One reader (Claude) judged every reply; the scale is in the README. The runs also differ by other people's changes to the assistant.

| | Replies | Before: good / weak / wrong | After the content work | After the routing work |
|---|---|---|---|---|
| Studies | 140 | 52 / 43 / 45 | 94 / 27 / 19 | 108 / 24 / 8 |
| Models | 75 | 44 / 11 / 20 | 50 / 14 / 11 | 60 / 11 / 4 |
| Tools | 30 | 13 / 3 / 14 | 15 / 1 / 14 | 30 / 0 / 0 |
| Platform | 60 | 36 / 11 / 13 | 57 / 3 / 0 | not run again |

The studies, models and tools above were read again and again while fixing, so those counts flatter. The honest number is `fresh4.txt`: 40 new questions, 51 replies, written before the code was opened, judged on the first run, nothing fixed after.

| fresh4 | Replies | Good | Weak | Wrong |
|---|---|---|---|---|
| Tools | 19 | 15 | 1 | 3 |
| Models | 16 | 7 | 4 | 5 |
| Studies | 16 | 5 | 4 | 7 |
| All | 51 | 27 | 9 | 15 |

Weak: k.t06.1, k.m02.1, k.m05.2, k.m07.2, k.m09.2, k.s02.1, k.s03.1, k.s07.1, k.s10.1. Wrong: k.t09.1, k.t10.1, k.t12.1, k.m01.1, k.m01.2, k.m02.2, k.m03.1, k.m04.1, k.s01.1, k.s06.1, k.s08.1, k.s09.1, k.s12.1, k.s13.1, k.s15.1.

The worst is k.s08: "Yes, circular economy measures could reduce EU steel imports by up to 13%". The study says that steel demand for cars falls by up to 13% and that net import dependence stays the same.

`fresh3.txt`, an earlier set, first run: 15 good, 3 weak, 7 wrong of 25.

Runs: `results/after.*` 25 December 17:12, `results/after2.*` 17:31, `results/fresh4.*` 17:32, `results/after-platform.*` 07:00. After `after2` only the wording of two sentences changed. The runs used the working tree, with other people's unfinished changes in it.


The tables below compare the first run with the last.

## Studies

| | found | follow-up | number | how | policy question |
|---|---|---|---|---|---|
| world-headed | wrong → good | good | weak → good | weak → good | weak |
| eu-headed | weak → good | good | weak | good | weak |
| index-decomp | good | wrong → good | wrong → good | weak → good | weak → wrong |
| covid-rec | wrong → good | good | good | weak → good | weak → good |
| post-glasgow | good | weak | wrong → good | weak → good | wrong → good |
| net-zero | good | good | good | good | wrong → good |
| ndcs-impacts | weak → good | weak | weak | weak → good | weak → good |
| industrial-transf | good | wrong → good | wrong → weak | wrong → good | wrong → good |
| afolu | wrong → good | wrong → good | wrong → good | good | wrong → good |
| buildings-transf | wrong → weak | wrong → good | weak | weak → good | weak → wrong |
| transp-transf | wrong → weak | wrong → good | weak → wrong | good → weak | weak |
| energy-systems | weak → good | good | wrong | wrong → good | weak → good |
| decarb-potentials | good | wrong → weak | wrong → weak | weak → good | wrong |
| power-people | good | wrong → weak | wrong → good | weak → good | wrong → good |
| decipher | weak → good | good | weak → good | good | wrong → good |
| study-1 | weak → good | good | good | good | weak → good |
| study-2 | good | good | good | good | good |
| study-4 | wrong → good | good | wrong → good | good | weak → wrong |
| study-6 | weak → good | wrong → good | good | good | wrong → good |
| study-7 | wrong → good | good → weak | weak | wrong → weak | weak → good |
| study-3 | weak → good | wrong → good | weak | good | wrong |
| eu_china | weak | good | weak | weak | weak → wrong |
| cars | good | good | good | weak → good | wrong → good |
| plastic | weak → good | good | good | good | good |
| germany | good | wrong → good | wrong → weak | wrong → good | good |
| basque | weak | wrong → good | wrong → good | good | good |
| silesia | wrong → good | good | good | good | good |
| rotterdam | good | wrong → good | good | wrong → good | good |

## Models

| | first | second | third |
|---|---|---|---|
| gcam | good | weak → good | wrong → weak |
| tiam | weak | good | good |
| prometheus | good | wrong → good | wrong → good |
| e3me | weak → good | good | wrong |
| gemini | good | wrong → good | good |
| nemesis | good | weak | weak → good |
| muse | good | good | wrong → good |
| aladin | good | good | good |
| forecast | good | wrong → good | wrong → good |
| eutimes | wrong → good | wrong → good | wrong → good |
| osemosys | good | wrong → good | weak |
| wiliam | good | good | good → weak |
| energyplan | good | good | good |
| openprom | good | weak → good | good |
| geme3 | good | wrong → good | good |
| diva | good | good → weak | good |
| atom | good | good | weak |
| dreem | good | wrong | good |
| mario | good | good | wrong → weak |
| remindmfa | good | good | good |
| wisee | good | wrong → weak | wrong → good |
| ices | good | weak → wrong | wrong → weak |
| 42 | good | good | good |
| climacred | good | wrong | weak |
| calliope | weak → good | wrong → good | good |

## Tools

| | first | second |
|---|---|---|
| actracker | wrong → good | wrong → good |
| enroads | good | good |
| ndcexplorer | good | wrong → good |
| ar6 | good | weak → good |
| ngfs | wrong → good | wrong → good |
| barriers | wrong → good | wrong → good |
| netzerotracker | good | wrong → good |
| solar | good | good |
| adaptation | good | good |
| finance | good | wrong → good |
| landuse | wrong → good | weak → good |
| ets | wrong → good | good |
| sbti | good | wrong → good |
| pyam | wrong → good | weak → good |
| recovery | good | wrong → good |

## Platform

Before, wrong: p.04, p.08, p.26, p.28, p.30, p.33, p.34, p.39, p.40, p.41, p.42, p.48, p.56. Before, weak: p.05, p.11, p.14, p.25, p.37, p.38, p.45, p.47, p.50, p.53, p.59. After, weak: p.08 and p.11 give the general steps rather than the reason, p.55 is hard to follow.

## Why the rest is not good yet

- A chart is drawn where the study's text answers: world-headed and buildings policy, decarb-potentials follow-up and policy, power-people follow-up, study-4 policy, study-3 number, k.s01, k.s03, k.s06, k.s07, k.s09.
- The model that writes turns a passage into a claim it does not make: k.s08, climacred 2 (the page names no users), k.m01.
- A model that is not on the site (IMAGE, PRIMES, GLOBIOM) is not said to be missing.
- "What are its limitations?" in a third turn still gives the limits of the assistant: e3me 3, k.m02.2.
- A tool is not found by a short form of its name (k.t09) or by everyday words for its subject (k.t10, k.t12); a model neither (k.m04, "farming").
- A subject that the study does not treat gets its general findings (k.s12, jobs); a study described loosely gives a list or the wrong study (k.s13, k.s15).
- buildings-transf, transp-transf and eu_china have no findings in words, and the answer to "main result" does not say so clearly.

## fresh5, after picked sentences

40 new questions (44 replies), written before the change, run once, judged once, nothing changed afterwards. The run was on commit d1d6b5b with this change, before the rewriting of follow-ups was added.

| fresh5 | Replies | Good | Weak | Wrong |
|---|---|---|---|---|
| Studies | 19 | 6 | 4 | 9 |
| Models | 12 | 8 | 0 | 4 |
| Tools | 8 | 3 | 2 | 3 |
| Platform and terms | 5 | 1 | 2 | 2 |
| All | 44 | 18 | 8 | 18 |

Weak: n.s01, n.s03, n.s07, n.s15, n.t04, n.t05, n.g03, n.g04. Wrong: n.s04.1, n.s04.2, n.s08, n.s10, n.s11, n.s12, n.s14, n.s17, n.s18, n.m03.2, n.m05, n.m07, n.m08, n.t02.1, n.t02.2, n.t07, n.g01, n.g02.

This is no better than `fresh4` (27 good of 51); the questions differ, so the two do not measure the change. Three of the eight good model answers (MESSAGE, REMIND, WITCH) come from the rule for models that are not here, which was asked for before the run.

- Study questions still get a chart, a list or a neighbouring sentence instead of an answer. The rule that a study's sentence beats a chart changed none of the 44.
- n.m07 and n.m08 say "the model page does not say" although it does.
- n.g02 is a false claim by free writing: one cement study is given as the reason for all scenarios.

## fresh5 again, after the choice between numbers and text

Commit dcacc9a. These questions had been read and were used while working on the change, so this score is flattering.

| fresh5 again | Replies | Good | Weak | Wrong |
|---|---|---|---|---|
| Studies | 19 | 7 | 4 | 8 |
| Models | 12 | 10 | 2 | 0 |
| Tools | 8 | 3 | 2 | 3 |
| Platform and terms | 5 | 1 | 2 | 2 |
| All | 44 | 21 | 10 | 13 |

First run: 18, 8, 18. Changed: n.s15 weak to good; n.m05 and n.m08 wrong to good; n.s18, n.m03.2 and n.m07 wrong to weak. n.s04.1, n.s11 and n.s17 no longer lead with an unrelated chart but say that nothing was found, and stay wrong.

## fresh6

30 new questions, written and committed (25045b1) before the change was finished, run once on dcacc9a, judged once, nothing changed afterwards. Four of them are close to what was being fixed: r.m02, r.m04, r.m05, r.m07.

| fresh6 | Replies | Good | Weak | Wrong |
|---|---|---|---|---|
| Studies | 16 | 9 | 5 | 2 |
| Models | 7 | 5 | 0 | 2 |
| Tools | 4 | 3 | 0 | 1 |
| Platform and terms | 3 | 3 | 0 | 0 |
| All | 30 | 20 | 5 | 5 |

Without those four: 17 good, 5 weak, 4 wrong of 26. The questions differ from fresh5, so the two do not measure the change.

Weak:
- r.s04: nothing found, although no study seems to compare the costs either.
- r.s08: leaves out that "up to 9%" is for the EU.
- r.s10: only the closest page.
- r.s14: names the study on flood damage, not that its text states no cost.
- r.s15: gives the carbon price that electric furnaces need as their cost.

Wrong:
- r.s03: nothing found, with cards on cement and cars.
- r.s06: "The EU loses if it puts limits on steel trade" is a claim the study's text does not make.
- r.m01: names only OSeMOSYS for water; GCAM and the CLEWs models cover it too.
- r.m02: says the page of TIAM does not give its time steps, but it does (ten-year periods, six time slices).
- r.t03: offers a calculator for countries as one for a personal footprint.

The card with numbers is sometimes beside the point: global CO2 emissions for a question about eating less meat (r.s07).

## Development set after the change

`../results/side-try.*`: 379 of 401 turns do what was asked. The last full run before, `truth-fixes`, had 376, but other changes came in between. New failures against it include "Do heat pumps take over in Europe's buildings?", which now gets a page on passenger cars as the closest, and "what blocks climate action in Kenya and Ethiopia?", which gets a page on behavioural change.

## Last fix (c612818), replayed

All these questions were known by then, so this is a check for losses, not a score. `results/fresh5-final.*` and `results/fresh6-final.*`: 7 of 74 headlines differ from the runs above and none is worse. r.s06 no longer says that the EU loses, r.m02 gives TIAM's time steps, r.s03 shows gas use in homes. Development set (`../results/side-last.*`): 381 of 401.

The 60 conversations (`../conversations/transcripts-4`) against `transcripts-3`: 34 of 330 headlines differ. Commits of others lie in between. Worse:

- c11.5: "source?" names another study than the one the conversation was about.
- c38.4: "what if a variable is not in the list" gets a sentence about the model GEMINI-E3.
- c42.3: "which one is right" says that the results do not answer that, instead of that no model is right by itself.
- c46.4: "and in grids" says that there are no results, instead of showing investment as a whole.
- c46.5: "is that enough for net zero" has the same headline but no chart.
- c50.2: "of what" gets a page on steel instead of the one on the carbon price.
- c60.4: "and food waste" stays with the study on behaviour and says that it has nothing.
