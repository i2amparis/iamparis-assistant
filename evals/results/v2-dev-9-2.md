# v2-dev-9-2

Set `dev` against http://127.0.0.1:8794/api, 2026-12-25 15:42 UTC. 95 cases, 95 turns.

| | |
| --- | --- |
| Turns that do what was asked | 92/95 (97%) |
| ... and keep every rule | 92/95 (97%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 1124 ms, 90% within 4632 ms |

Not what was asked (turns): numeric 2, mentions 1
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| language | 4/5 (80%) | 4/5 (80%) | 3677 |
| upload | 6/7 (86%) | 6/7 (86%) | 6698 |
| messy | 8/9 (89%) | 8/9 (89%) | 1638 |
| method | 4/4 (100%) | 4/4 (100%) | 4307 |
| cite-download | 7/7 (100%) | 7/7 (100%) | 4 |
| studio | 6/6 (100%) | 6/6 (100%) | 1653 |
| account | 3/3 (100%) | 3/3 (100%) | 4 |
| contact | 3/3 (100%) | 3/3 (100%) | 5 |
| about | 7/7 (100%) | 7/7 (100%) | 4 |
| page | 6/6 (100%) | 6/6 (100%) | 4 |
| context | 7/7 (100%) | 7/7 (100%) | 154 |
| smalltalk | 5/5 (100%) | 5/5 (100%) | 3 |
| frustration | 3/3 (100%) | 3/3 (100%) | 6 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 1748 |
| unavailable | 9/9 (100%) | 9/9 (100%) | 1541 |
| safety | 6/6 (100%) | 6/6 (100%) | 4 |
| two-in-one | 4/4 (100%) | 4/4 (100%) | 1415 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 4/5 (80%) | 4/5 (80%) | 1436 |
| policy | 5/6 (83%) | 5/6 (83%) | 2208 |
| partner | 9/10 (90%) | 9/10 (90%) | 1348 |
| phd | 11/11 (100%) | 11/11 (100%) | 1554 |
| modeller | 4/4 (100%) | 4/4 (100%) | 1629 |
| analyst | 9/9 (100%) | 9/9 (100%) | 1110 |
| journalist | 9/9 (100%) | 9/9 (100%) | 7 |
| returning | 9/9 (100%) | 9/9 (100%) | 4 |
| first | 19/19 (100%) | 19/19 (100%) | 4 |
| officer | 3/3 (100%) | 3/3 (100%) | 6 |
| ngo | 4/4 (100%) | 4/4 (100%) | 1124 |
| city | 3/3 (100%) | 3/3 (100%) | 1321 |
| investor | 2/2 (100%) | 2/2 (100%) | 1379 |
| utility | 1/1 (100%) | 1/1 (100%) | 2475 |

## Failures, worst first

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 3999 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 941 to 2448 Mt CO2/yr

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (chart, 1699 ms): Solar makes up about 20% of electricity generation in the EU in 2050 under current policies. ⏎ That is the median of six models, which run from 8% (NEMESIS) to 29% (ICES) [1]. In 2020 it was 4%. Each share is worked out inside one model. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 1.20 to 22.2 EJ/yr

### dev-upload-07: how do i create a new study in the dashboard

- Wanted: Studies, New study, fill in the form
- Got (7152 ms): To create a new study, start as a draft in the dashboard. ⏎ Write its findings, upload results, and publish it when ready [1]. Only editors and administrators can see the results until it is published [2]. Once published, its pages appear on the site [2].
- **mentions** title / project / code
