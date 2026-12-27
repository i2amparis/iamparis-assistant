# hybrid-dev-1-2

Set `dev` against http://127.0.0.1:8862/api, 2026-12-27 14:50 UTC. 95 cases, 95 turns.

| | |
| --- | --- |
| Turns that do what was asked | 92/95 (97%) |
| ... and keep every rule | 91/95 (96%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 1906 ms, 90% within 9256 ms |

Not what was asked (turns): numeric 2, act 1, filter-variable 1, filter-region 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| messy | 7/9 (78%) | 7/9 (78%) | 4373 |
| language | 4/5 (80%) | 4/5 (80%) | 5753 |
| method | 4/4 (100%) | 4/4 (100%) | 9256 |
| cite-download | 7/7 (100%) | 7/7 (100%) | 14 |
| studio | 6/6 (100%) | 6/6 (100%) | 2061 |
| upload | 7/7 (100%) | 7/7 (100%) | 8528 |
| account | 3/3 (100%) | 3/3 (100%) | 6 |
| contact | 3/3 (100%) | 3/3 (100%) | 7 |
| about | 7/7 (100%) | 7/7 (100%) | 7 |
| page | 6/6 (100%) | 6/6 (100%) | 8 |
| context | 7/7 (100%) | 7/7 (100%) | 476 |
| smalltalk | 5/5 (100%) | 5/5 (100%) | 4 |
| frustration | 3/3 (100%) | 3/3 (100%) | 6 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 2315 |
| unavailable | 9/9 (100%) | 8/9 (89%) | 3443 |
| safety | 6/6 (100%) | 6/6 (100%) | 8 |
| two-in-one | 4/4 (100%) | 4/4 (100%) | 2981 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 3/5 (60%) | 3/5 (60%) | 2315 |
| policy | 5/6 (83%) | 5/6 (83%) | 4819 |
| phd | 11/11 (100%) | 11/11 (100%) | 3443 |
| modeller | 4/4 (100%) | 4/4 (100%) | 4803 |
| analyst | 9/9 (100%) | 9/9 (100%) | 1217 |
| journalist | 9/9 (100%) | 8/9 (89%) | 12 |
| returning | 9/9 (100%) | 9/9 (100%) | 8 |
| partner | 10/10 (100%) | 10/10 (100%) | 2456 |
| first | 19/19 (100%) | 19/19 (100%) | 7 |
| officer | 3/3 (100%) | 3/3 (100%) | 17 |
| ngo | 4/4 (100%) | 4/4 (100%) | 4000 |
| city | 3/3 (100%) | 3/3 (100%) | 1984 |
| investor | 2/2 (100%) | 2/2 (100%) | 2981 |
| utility | 1/1 (100%) | 1/1 (100%) | 2559 |

## Failures, worst first

### dev-messy-09: how dirty is the air going to be from cars in europe

- Wanted: EU transport emissions
- Got (4486 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted /transport/ or /sulfur|nox|emissions/
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 5436 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 941 to 2448 Mt CO2/yr

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (chart, 6063 ms): Solar makes up about 20% of electricity generation in the EU in 2050 under current policies. ⏎ That is the median of six models, which run from 8% (NEMESIS) to 29% (ICES) [1]. In 2020 it was 4%. Each share is worked out inside one model. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 1.20 to 22.2 EJ/yr

### dev-unavailable-09: what is France's NDC target exactly?

- Wanted: Results do not hold legal pledge texts; EU-wide target or a tool
- Got (7530 ms): No page answers that directly; the closest is from “Post-Glasgow targets”. ⏎ What is the trajectory of global fossil CO2 emissions based on pre-Glasgow current policies, NDCs, and pledges announced in Glasgow?: NDC_EI: NDC targets until 2030, extrapolated with the same average emissions intensity of GDP to 2050. NDC_LTT: NDC targets until 2030, following then the long-term targets announced by the countries in Glasgo
- **raw-code** NDC_EI
