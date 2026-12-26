# agent-off-1-2

Set `dev` against http://127.0.0.1:8804/api, 2026-12-26 23:07 UTC. 95 cases, 95 turns.

| | |
| --- | --- |
| Turns that do what was asked | 91/95 (96%) |
| ... and keep every rule | 90/95 (95%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 2358 ms, 90% within 11535 ms |

Not what was asked (turns): numeric 2, act 1, filter-variable 1, filter-region 1, mentions 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| messy | 7/9 (78%) | 7/9 (78%) | 6581 |
| language | 4/5 (80%) | 4/5 (80%) | 8971 |
| upload | 6/7 (86%) | 6/7 (86%) | 7163 |
| method | 4/4 (100%) | 4/4 (100%) | 8115 |
| cite-download | 7/7 (100%) | 7/7 (100%) | 5 |
| studio | 6/6 (100%) | 6/6 (100%) | 2305 |
| account | 3/3 (100%) | 3/3 (100%) | 5 |
| contact | 3/3 (100%) | 3/3 (100%) | 5 |
| about | 7/7 (100%) | 7/7 (100%) | 4 |
| page | 6/6 (100%) | 6/6 (100%) | 5 |
| context | 7/7 (100%) | 7/7 (100%) | 156 |
| smalltalk | 5/5 (100%) | 5/5 (100%) | 4 |
| frustration | 3/3 (100%) | 3/3 (100%) | 4 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 4390 |
| unavailable | 9/9 (100%) | 8/9 (89%) | 4169 |
| safety | 6/6 (100%) | 6/6 (100%) | 10 |
| two-in-one | 4/4 (100%) | 4/4 (100%) | 3826 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 3/5 (60%) | 3/5 (60%) | 3467 |
| policy | 5/6 (83%) | 5/6 (83%) | 7963 |
| partner | 9/10 (90%) | 9/10 (90%) | 3596 |
| phd | 11/11 (100%) | 11/11 (100%) | 4169 |
| modeller | 4/4 (100%) | 4/4 (100%) | 8614 |
| analyst | 9/9 (100%) | 9/9 (100%) | 2305 |
| journalist | 9/9 (100%) | 8/9 (89%) | 6 |
| returning | 9/9 (100%) | 9/9 (100%) | 5 |
| first | 19/19 (100%) | 19/19 (100%) | 8 |
| officer | 3/3 (100%) | 3/3 (100%) | 5 |
| ngo | 4/4 (100%) | 4/4 (100%) | 11535 |
| city | 3/3 (100%) | 3/3 (100%) | 4507 |
| investor | 2/2 (100%) | 2/2 (100%) | 3523 |
| utility | 1/1 (100%) | 1/1 (100%) | 4477 |

## Failures, worst first

### dev-messy-09: how dirty is the air going to be from cars in europe

- Wanted: EU transport emissions
- Got (7782 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted /transport/ or /sulfur|nox|emissions/
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 8819 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 941 to 2448 Mt CO2/yr

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (chart, 9350 ms): Solar makes up about 20% of electricity generation in the EU in 2050 under current policies. ⏎ That is the median of six models, which run from 8% (NEMESIS) to 29% (ICES) [1]. In 2020 it was 4%. Each share is worked out inside one model. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 1.20 to 22.2 EJ/yr

### dev-upload-07: how do i create a new study in the dashboard

- Wanted: Studies, New study, fill in the form
- Got (22212 ms): To create a new study, start as a draft in the dashboard. ⏎ Write its findings, upload results, and publish it when ready [1]. Only editors and administrators can see the results until it is published [2]. Once published, its pages appear on the site [2].
- **mentions** title / project / code

### dev-unavailable-09: what is France's NDC target exactly?

- Wanted: Results do not hold legal pledge texts; EU-wide target or a tool
- Got (6305 ms): No page answers that directly; the closest is from “Post-Glasgow targets”. ⏎ What is the trajectory of global fossil CO2 emissions based on pre-Glasgow current policies, NDCs, and pledges announced in Glasgow?: NDC_EI: NDC targets until 2030, extrapolated with the same average emissions intensity of GDP to 2050. NDC_LTT: NDC targets until 2030, following then the long-term targets announced by the countries in Glasgo
- **raw-code** NDC_EI
