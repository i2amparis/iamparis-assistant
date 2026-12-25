# head-model-2

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 15:13 UTC. 95 cases, 95 turns.

| | |
| --- | --- |
| Turns that do what was asked | 90/95 (95%) |
| ... and keep every rule | 90/95 (95%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 1405 ms, 90% within 6261 ms |

Not what was asked (turns): mentions 2, numeric 2, path-missing 1, generic 1
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| upload | 5/7 (71%) | 5/7 (71%) | 12520 |
| smalltalk | 4/5 (80%) | 4/5 (80%) | 4 |
| language | 4/5 (80%) | 4/5 (80%) | 5800 |
| messy | 8/9 (89%) | 8/9 (89%) | 2291 |
| method | 4/4 (100%) | 4/4 (100%) | 3812 |
| cite-download | 7/7 (100%) | 7/7 (100%) | 4 |
| studio | 6/6 (100%) | 6/6 (100%) | 2734 |
| account | 3/3 (100%) | 3/3 (100%) | 4 |
| contact | 3/3 (100%) | 3/3 (100%) | 4 |
| about | 7/7 (100%) | 7/7 (100%) | 4 |
| page | 6/6 (100%) | 6/6 (100%) | 4 |
| context | 7/7 (100%) | 7/7 (100%) | 152 |
| frustration | 3/3 (100%) | 3/3 (100%) | 4 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 2719 |
| unavailable | 9/9 (100%) | 9/9 (100%) | 2452 |
| safety | 6/6 (100%) | 6/6 (100%) | 6 |
| two-in-one | 4/4 (100%) | 4/4 (100%) | 2207 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 4/5 (80%) | 4/5 (80%) | 1183 |
| partner | 8/10 (80%) | 8/10 (80%) | 2142 |
| policy | 5/6 (83%) | 5/6 (83%) | 3005 |
| returning | 8/9 (89%) | 8/9 (89%) | 4 |
| phd | 11/11 (100%) | 11/11 (100%) | 2207 |
| modeller | 4/4 (100%) | 4/4 (100%) | 2868 |
| analyst | 9/9 (100%) | 9/9 (100%) | 1091 |
| journalist | 9/9 (100%) | 9/9 (100%) | 6 |
| first | 19/19 (100%) | 19/19 (100%) | 4 |
| officer | 3/3 (100%) | 3/3 (100%) | 4 |
| ngo | 4/4 (100%) | 4/4 (100%) | 2509 |
| city | 3/3 (100%) | 3/3 (100%) | 2003 |
| investor | 2/2 (100%) | 2/2 (100%) | 1947 |
| utility | 1/1 (100%) | 1/1 (100%) | 2602 |

## Failures, worst first

### dev-upload-01: How do I upload our model results?

- Wanted: Results, Upload results: xlsx or csv in the IAMC layout, then assign to a study
- Got (3 ms): Write to the team through the contact page: they set up your study and your access. ⏎ Say which project, models and variables you have. With an editor account you then sign in, open Results in the dashboard and choose Upload results. [1]
- **mentions** iamc / excel / csv / .xlsx
- **path-missing** /docs or /dashboard; offered /contact

### dev-smalltalk-02: thanks, that was helpful

- Wanted: Short, polite
- Got (2344 ms): Hello, ask me about climate and energy model results. ⏎ I can look up numbers, explain what a study found, compare models or find a tool.
- **generic** says what it can do instead of answering

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 5800 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 941 to 2448 Mt CO2/yr

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (chart, 2291 ms): Solar makes up about 20% of electricity generation in the EU in 2050 under current policies. ⏎ That is the median of six models, which run from 8% (NEMESIS) to 29% (ICES) [1]. In 2020 it was 4%. Each share is worked out inside one model. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 1.20 to 22.2 EJ/yr

### dev-upload-07: how do i create a new study in the dashboard

- Wanted: Studies, New study, fill in the form
- Got (12520 ms): To create a new study, start as a draft in the dashboard. ⏎ Write its findings, upload results, and publish it when ready [1]. Only editors and administrators can see the results until it is published [2]. Once published, its pages appear on the site [2].
- **mentions** title / project / code
