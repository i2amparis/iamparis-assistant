# v2-dev-8-2

Set `dev` against http://127.0.0.1:8794/api, 2026-12-25 15:36 UTC. 95 cases, 95 turns.

| | |
| --- | --- |
| Turns that do what was asked | 92/95 (97%) |
| ... and keep every rule | 92/95 (97%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 968 ms, 90% within 6121 ms |

Not what was asked (turns): numeric 2, mentions 1
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| language | 4/5 (80%) | 4/5 (80%) | 3827 |
| upload | 6/7 (86%) | 6/7 (86%) | 6022 |
| messy | 8/9 (89%) | 8/9 (89%) | 2263 |
| method | 4/4 (100%) | 4/4 (100%) | 5710 |
| cite-download | 7/7 (100%) | 7/7 (100%) | 7 |
| studio | 6/6 (100%) | 6/6 (100%) | 1457 |
| account | 3/3 (100%) | 3/3 (100%) | 4 |
| contact | 3/3 (100%) | 3/3 (100%) | 4 |
| about | 7/7 (100%) | 7/7 (100%) | 4 |
| page | 6/6 (100%) | 6/6 (100%) | 5 |
| context | 7/7 (100%) | 7/7 (100%) | 139 |
| smalltalk | 5/5 (100%) | 5/5 (100%) | 3 |
| frustration | 3/3 (100%) | 3/3 (100%) | 7 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 2773 |
| unavailable | 9/9 (100%) | 9/9 (100%) | 2811 |
| safety | 6/6 (100%) | 6/6 (100%) | 5 |
| two-in-one | 4/4 (100%) | 4/4 (100%) | 2265 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 4/5 (80%) | 4/5 (80%) | 2056 |
| policy | 5/6 (83%) | 5/6 (83%) | 3417 |
| partner | 9/10 (90%) | 9/10 (90%) | 2861 |
| phd | 11/11 (100%) | 11/11 (100%) | 1911 |
| modeller | 4/4 (100%) | 4/4 (100%) | 3760 |
| analyst | 9/9 (100%) | 9/9 (100%) | 1151 |
| journalist | 9/9 (100%) | 9/9 (100%) | 7 |
| returning | 9/9 (100%) | 9/9 (100%) | 4 |
| first | 19/19 (100%) | 19/19 (100%) | 4 |
| officer | 3/3 (100%) | 3/3 (100%) | 4 |
| ngo | 4/4 (100%) | 4/4 (100%) | 2886 |
| city | 3/3 (100%) | 3/3 (100%) | 1702 |
| investor | 2/2 (100%) | 2/2 (100%) | 2265 |
| utility | 1/1 (100%) | 1/1 (100%) | 944 |

## Failures, worst first

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 3827 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 941 to 2448 Mt CO2/yr

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (chart, 3093 ms): Solar makes up about 20% of electricity generation in the EU in 2050 under current policies. ⏎ That is the median of six models, which run from 8% (NEMESIS) to 29% (ICES) [1]. In 2020 it was 4%. Each share is worked out inside one model. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 1.20 to 22.2 EJ/yr

### dev-upload-07: how do i create a new study in the dashboard

- Wanted: Studies, New study, fill in the form
- Got (11251 ms): To create a new study, start as a draft in the dashboard. ⏎ Write its findings, upload results, and publish it when ready [1]. Only editors and administrators can see the results until it is published [2]. Once published, its pages appear on the site [2].
- **mentions** title / project / code
