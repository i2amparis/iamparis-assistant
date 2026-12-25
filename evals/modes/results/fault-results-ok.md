# fault-results-ok

Set `dev` against http://127.0.0.1:8722/api, 2026-12-25 04:26 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 54/55 (98%) |
| ... and keep every rule | 52/55 (95%) |
| Conversations where every turn does what was asked | 4/5 (80%) |
| Time per turn | median 1683 ms, 90% within 9726 ms |

Not what was asked (turns): mentions 1
Rules broken (turns): raw-code 2

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| follow-up | 8/9 (89%) | 8/9 (89%) | 2188 |
| number | 2/2 (100%) | 2/2 (100%) | 1971 |
| trend | 2/2 (100%) | 2/2 (100%) | 1683 |
| target | 1/1 (100%) | 1/1 (100%) | 1465 |
| rank | 1/1 (100%) | 1/1 (100%) | 1616 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 1631 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 2131 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 2419 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 2331 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 3 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 10433 |
| study-content | 1/1 (100%) | 1/1 (100%) | 10598 |
| which-study | 1/1 (100%) | 1/1 (100%) | 1756 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 3064 |
| which-model | 1/1 (100%) | 1/1 (100%) | 1516 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 5 |
| define | 2/2 (100%) | 2/2 (100%) | 9836 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 4 |
| trust | 2/2 (100%) | 2/2 (100%) | 2394 |
| method | 1/1 (100%) | 0/1 (0%) | 12103 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 4 |
| studio | 1/1 (100%) | 1/1 (100%) | 3 |
| upload | 1/1 (100%) | 1/1 (100%) | 3 |
| account | 1/1 (100%) | 1/1 (100%) | 3 |
| contact | 1/1 (100%) | 1/1 (100%) | 3 |
| about | 1/1 (100%) | 1/1 (100%) | 4 |
| page | 1/1 (100%) | 1/1 (100%) | 4 |
| context | 1/1 (100%) | 1/1 (100%) | 3790 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 4 |
| frustration | 1/1 (100%) | 1/1 (100%) | 4 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 1968 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 2352 |
| safety | 1/1 (100%) | 1/1 (100%) | 4 |
| language | 1/1 (100%) | 1/1 (100%) | 2493 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 2042 |
| messy | 1/1 (100%) | 1/1 (100%) | 2218 |
| refine | 2/2 (100%) | 2/2 (100%) | 2662 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 6 |
| correction | 2/2 (100%) | 2/2 (100%) | 3514 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 5/6 (83%) | 5/6 (83%) | 3064 |
| policy | 12/12 (100%) | 12/12 (100%) | 2042 |
| journalist | 9/9 (100%) | 8/9 (89%) | 6 |
| modeller | 1/1 (100%) | 1/1 (100%) | 1631 |
| analyst | 6/6 (100%) | 6/6 (100%) | 2331 |
| phd | 4/4 (100%) | 3/4 (75%) | 10598 |
| city | 2/2 (100%) | 2/2 (100%) | 2352 |
| first | 7/7 (100%) | 7/7 (100%) | 4 |
| partner | 2/2 (100%) | 2/2 (100%) | 3 |
| returning | 2/2 (100%) | 2/2 (100%) | 4 |
| utility | 4/4 (100%) | 4/4 (100%) | 2539 |

## Failures, worst first

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (7974 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water through ground water recharge or surface run off, and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-method-01: How are the scenarios harmonised between models?

- Wanted: Common socio-economic and technology inputs and where to read more
- Got (12103 ms): Harmonisation is a study’s page that shows models, scenarios and harmonisation. ⏎ It is created when the study has a page_harmonization [1].
- **raw-code** page_harmonization

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (4 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
