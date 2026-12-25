# Verdicts

One reader (Claude) judged every reply; the scale is in the README. The two runs also differ by other people's changes to the assistant.

| | Replies | Before: good / weak / wrong | After: good / weak / wrong |
|---|---|---|---|
| Studies | 140 | 52 / 43 / 45 | 94 / 27 / 19 |
| Models | 75 | 44 / 11 / 20 | 50 / 14 / 11 |
| Tools | 30 | 13 / 3 / 14 | 15 / 1 / 14 |
| Platform | 60 | 36 / 11 / 13 | 57 / 3 / 0 |

`fresh3.txt`, first run, never tuned for: 15 good, 3 weak, 7 wrong of 25. Weak: h.02, h.05, h.08. Wrong: h.01, h.03, h.12, h.14, h.15, h.18, h.21; the last two were fixed afterwards.

Studies, models and tools: `results/after.*`, run on 25 December at 17:12. Platform: `results/after-platform.*`, run at 07:00 the same day, before the later changes. After the 17:12 run only one reply was asked again: s.study-3.policy is now good, and still counts as wrong above.


## Studies

| | found | follow-up | number | how | policy question |
|---|---|---|---|---|---|
| world-headed | wrong → good | good | weak | weak → good | weak |
| eu-headed | weak → good | good | weak | good | weak |
| index-decomp | good | wrong → good | wrong → good | weak → good | weak → wrong |
| covid-rec | wrong → good | good → weak | good | weak → good | weak → good |
| post-glasgow | good | weak | wrong | weak | wrong → good |
| net-zero | good | good | good | good | wrong → weak |
| ndcs-impacts | weak → good | weak | weak | weak → good | weak → wrong |
| industrial-transf | good | wrong | wrong | wrong → good | wrong → good |
| afolu | wrong → good | wrong → good | wrong → good | good | wrong → good |
| buildings-transf | wrong → weak | wrong → good | weak | weak → good | weak → wrong |
| transp-transf | wrong → weak | wrong → good | weak → wrong | good → weak | weak → good |
| energy-systems | weak → good | good | wrong | wrong → good | weak → good |
| decarb-potentials | good | wrong → weak | wrong → weak | weak → good | wrong |
| power-people | good | wrong → weak | wrong → good | weak → good | wrong → good |
| decipher | weak → good | good → weak | weak → good | good | wrong |
| study-1 | weak | good | good | good | weak → good |
| study-2 | good | good | good | good | good |
| study-4 | wrong → weak | good | wrong | good | weak → wrong |
| study-6 | weak → good | wrong → good | good | good | wrong |
| study-7 | wrong → good | good → weak | weak | wrong | weak → wrong |
| study-3 | weak → good | wrong → good | weak | good | wrong |
| eu_china | weak | good | weak | weak | weak → wrong |
| cars | good | good | good | weak → good | wrong → good |
| plastic | weak → good | good | good | good | good |
| germany | good | wrong → good | wrong → weak | wrong → good | good |
| basque | weak → good | wrong → good | wrong → good | good | good |
| silesia | wrong → good | good | good | good | good |
| rotterdam | good | wrong | good | wrong | good |

## Models

| | first | second | third |
|---|---|---|---|
| gcam | good | weak | wrong → weak |
| tiam | weak | good | good |
| prometheus | good | wrong | wrong → good |
| e3me | weak → good | good | wrong |
| gemini | good | wrong → good | good |
| nemesis | good | weak | weak → good |
| muse | good | good | wrong |
| aladin | good | good | good |
| forecast | good | wrong → weak | wrong |
| eutimes | wrong | wrong | wrong |
| osemosys | good | wrong → good | weak |
| wiliam | good | good | good |
| energyplan | good | good | good |
| openprom | good | weak → good | good |
| geme3 | good | wrong | good |
| diva | good | good | good |
| atom | good | good | weak |
| dreem | good | wrong | good |
| mario | good | good → weak | wrong → weak |
| remindmfa | good | good | good |
| wisee | good | wrong | wrong → good |
| ices | good | weak | wrong → weak |
| 42 | good | good | good |
| climacred | good | wrong | weak |
| calliope | weak | wrong → weak | good |

## Tools

| | first | second |
|---|---|---|
| actracker | wrong | wrong |
| enroads | good | good |
| ndcexplorer | good | wrong → good |
| ar6 | good | weak → wrong |
| ngfs | wrong | wrong |
| barriers | wrong | wrong |
| netzerotracker | good | wrong → good |
| solar | good | good → wrong |
| adaptation | good | good |
| finance | good | wrong |
| landuse | wrong | weak → wrong |
| ets | wrong | good |
| sbti | good | wrong |
| pyam | wrong → weak | weak → wrong |
| recovery | good | wrong → good |

## Platform

Before, wrong: p.04, p.08, p.26, p.28, p.30, p.33, p.34, p.39, p.40, p.41, p.42, p.48, p.56. Before, weak: p.05, p.11, p.14, p.25, p.37, p.38, p.45, p.47, p.50, p.53, p.59. After, weak: p.08 and p.11 give the general steps rather than the reason, p.55 is hard to follow.

## Why the rest is not good yet

- A chart is drawn where the study's text answers: world-headed number and policy, eu-headed number and policy, net-zero policy, ndcs-impacts follow-up and policy, buildings policy, decarb-potentials follow-up and policy, power-people follow-up, study-4 number and policy, study-3 number, post-glasgow number, industrial-transf number, germany number (153 Mt in one scenario of the data; the page says around 200 Mt under current policies).
- The list behind a count is missing: covid-rec and decipher follow-ups, post-glasgow how; industrial-transf follow-up answers another question with it.
- The model that writes says yes where the study states no result: study-6 and study-7 policy, decipher policy.
- "How was ... modelled?" goes to a model's page: study-7 and rotterdam how.
- The follow-up leaves the study or the model: rotterdam, prometheus 2, e3me 3, muse 3, forecast 3, geme3 2, dreem 2, wisee 2, climacred 2.
- The page is found but the wrong passage is quoted, or none: index-decomp policy, energy-systems number, transp number.
- The studies have no findings in words: buildings, transp, eu_china, study-1, study-4. The answer says so, which is the best it can do.
- EU-TIMES opens TIMES-CAC instead of E4SMA-EU-TIMES.
- Tools not found by their name: actracker, ngfs, barriers. Their follow-ups then answer about the platform or a study.
