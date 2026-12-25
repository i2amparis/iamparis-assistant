# latency-fault-results-ok

Set `dev` against http://127.0.0.1:8722/api, 2026-12-25 15:29 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 52/55 (95%) |
| ... and keep every rule | 51/55 (93%) |
| Conversations where every turn does what was asked | 5/5 (100%) |
| Time per turn | median 311 ms, 90% within 1795 ms |

Not what was asked (turns): numeric 2, mentions 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| which-model | 0/1 (0%) | 0/1 (0%) | 277 |
| language | 0/1 (0%) | 0/1 (0%) | 382 |
| messy | 0/1 (0%) | 0/1 (0%) | 864 |
| number | 2/2 (100%) | 2/2 (100%) | 1795 |
| trend | 2/2 (100%) | 2/2 (100%) | 1789 |
| target | 1/1 (100%) | 1/1 (100%) | 1893 |
| rank | 1/1 (100%) | 1/1 (100%) | 465 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 998 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 667 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 550 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 179 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 5 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 2275 |
| study-content | 1/1 (100%) | 1/1 (100%) | 1963 |
| which-study | 1/1 (100%) | 1/1 (100%) | 272 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 1258 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 6 |
| define | 2/2 (100%) | 2/2 (100%) | 2335 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 5 |
| trust | 2/2 (100%) | 2/2 (100%) | 1104 |
| method | 1/1 (100%) | 1/1 (100%) | 418 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 5 |
| studio | 1/1 (100%) | 1/1 (100%) | 5 |
| upload | 1/1 (100%) | 1/1 (100%) | 6 |
| account | 1/1 (100%) | 1/1 (100%) | 5 |
| contact | 1/1 (100%) | 1/1 (100%) | 5 |
| about | 1/1 (100%) | 1/1 (100%) | 4 |
| page | 1/1 (100%) | 1/1 (100%) | 10 |
| context | 1/1 (100%) | 1/1 (100%) | 1841 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 4 |
| frustration | 1/1 (100%) | 1/1 (100%) | 5 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 1222 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 946 |
| safety | 1/1 (100%) | 1/1 (100%) | 3 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 259 |
| follow-up | 9/9 (100%) | 9/9 (100%) | 300 |
| refine | 2/2 (100%) | 2/2 (100%) | 811 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 115 |
| correction | 2/2 (100%) | 2/2 (100%) | 549 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| city | 1/2 (50%) | 1/2 (50%) | 946 |
| teacher | 5/6 (83%) | 5/6 (83%) | 864 |
| policy | 11/12 (92%) | 11/12 (92%) | 529 |
| journalist | 9/9 (100%) | 8/9 (89%) | 5 |
| modeller | 1/1 (100%) | 1/1 (100%) | 998 |
| analyst | 6/6 (100%) | 6/6 (100%) | 384 |
| phd | 4/4 (100%) | 4/4 (100%) | 418 |
| first | 7/7 (100%) | 7/7 (100%) | 5 |
| partner | 2/2 (100%) | 2/2 (100%) | 6 |
| returning | 2/2 (100%) | 2/2 (100%) | 10 |
| utility | 4/4 (100%) | 4/4 (100%) | 811 |

## Failures, worst first

### dev-which-model-01: Which model can look at rooftop PV adoption by households?

- Wanted: ATOM
- Got (277 ms): IAM PARIS documents 70 models. ⏎ The largest groups are Energy System (8), Sectoral Focus (4) and General Equilibrium (4). These four appear in many of the studies.
- **mentions** atom

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 382 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 941 to 2448 Mt CO2/yr

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (chart, 864 ms): Solar makes up about 20% of electricity generation in the EU in 2050 under current policies. ⏎ That is the median of six models, which run from 8% (NEMESIS) to 29% (ICES) [1]. In 2020 it was 4%. Each share is worked out inside one model. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 1.20 to 22.2 EJ/yr

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
