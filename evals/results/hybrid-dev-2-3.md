# hybrid-dev-2-3

Set `dev` against http://127.0.0.1:8933/api, 2026-12-27 15:07 UTC. 95 cases, 95 turns.

| | |
| --- | --- |
| Turns that do what was asked | 92/95 (97%) |
| ... and keep every rule | 91/95 (96%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 2131 ms, 90% within 9776 ms |

Not what was asked (turns): numeric 2, act 1, filter-variable 1, filter-region 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| messy | 7/9 (78%) | 7/9 (78%) | 4796 |
| language | 4/5 (80%) | 4/5 (80%) | 4576 |
| method | 4/4 (100%) | 4/4 (100%) | 9173 |
| cite-download | 7/7 (100%) | 7/7 (100%) | 12 |
| studio | 6/6 (100%) | 6/6 (100%) | 2446 |
| upload | 7/7 (100%) | 7/7 (100%) | 8697 |
| account | 3/3 (100%) | 3/3 (100%) | 7 |
| contact | 3/3 (100%) | 3/3 (100%) | 8 |
| about | 7/7 (100%) | 7/7 (100%) | 7 |
| page | 6/6 (100%) | 6/6 (100%) | 9 |
| context | 7/7 (100%) | 7/7 (100%) | 517 |
| smalltalk | 5/5 (100%) | 5/5 (100%) | 4 |
| frustration | 3/3 (100%) | 3/3 (100%) | 7 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 2407 |
| unavailable | 9/9 (100%) | 8/9 (89%) | 4640 |
| safety | 6/6 (100%) | 6/6 (100%) | 9 |
| two-in-one | 4/4 (100%) | 4/4 (100%) | 3634 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 3/5 (60%) | 3/5 (60%) | 2407 |
| policy | 5/6 (83%) | 5/6 (83%) | 4769 |
| phd | 11/11 (100%) | 11/11 (100%) | 4291 |
| modeller | 4/4 (100%) | 4/4 (100%) | 5574 |
| analyst | 9/9 (100%) | 9/9 (100%) | 1909 |
| journalist | 9/9 (100%) | 8/9 (89%) | 12 |
| returning | 9/9 (100%) | 9/9 (100%) | 9 |
| partner | 10/10 (100%) | 10/10 (100%) | 2606 |
| first | 19/19 (100%) | 19/19 (100%) | 8 |
| officer | 3/3 (100%) | 3/3 (100%) | 8 |
| ngo | 4/4 (100%) | 4/4 (100%) | 6544 |
| city | 3/3 (100%) | 3/3 (100%) | 2634 |
| investor | 2/2 (100%) | 2/2 (100%) | 3634 |
| utility | 1/1 (100%) | 1/1 (100%) | 2815 |

## Failures, worst first

### dev-messy-09: how dirty is the air going to be from cars in europe

- Wanted: EU transport emissions
- Got (5611 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted /transport/ or /sulfur|nox|emissions/
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 4769 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 941 to 2448 Mt CO2/yr

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (chart, 5833 ms): Solar makes up about 20% of electricity generation in the EU in 2050 under current policies. ⏎ That is the median of six models, which run from 8% (NEMESIS) to 29% (ICES) [1]. In 2020 it was 4%. Each share is worked out inside one model. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 1.20 to 22.2 EJ/yr

### dev-unavailable-09: what is France's NDC target exactly?

- Wanted: Results do not hold legal pledge texts; EU-wide target or a tool
- Got (5023 ms): No page answers that directly; the closest is from “Post-Glasgow targets”. ⏎ What is the trajectory of global fossil CO2 emissions based on pre-Glasgow current policies, NDCs, and pledges announced in Glasgow?: NDC_EI: NDC targets until 2030, extrapolated with the same average emissions intensity of GDP to 2050. NDC_LTT: NDC targets until 2030, following then the long-term targets announced by the countries in Glasgo
- **raw-code** NDC_EI
