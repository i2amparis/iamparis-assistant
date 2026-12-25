# fault-results-slow4000

Set `dev` against http://127.0.0.1:8728/api, 2026-12-25 04:27 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 54/55 (98%) |
| ... and keep every rule | 52/55 (95%) |
| Conversations where every turn does what was asked | 4/5 (80%) |
| Time per turn | median 5118 ms, 90% within 14161 ms |

Not what was asked (turns): mentions 1
Rules broken (turns): raw-code 2

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| follow-up | 8/9 (89%) | 8/9 (89%) | 5118 |
| number | 2/2 (100%) | 2/2 (100%) | 18120 |
| trend | 2/2 (100%) | 2/2 (100%) | 17865 |
| target | 1/1 (100%) | 1/1 (100%) | 17992 |
| rank | 1/1 (100%) | 1/1 (100%) | 9780 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 18375 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 10484 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 14161 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 5822 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 4 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 13504 |
| study-content | 1/1 (100%) | 1/1 (100%) | 12638 |
| which-study | 1/1 (100%) | 1/1 (100%) | 2755 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 2201 |
| which-model | 1/1 (100%) | 1/1 (100%) | 2134 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 4 |
| define | 2/2 (100%) | 2/2 (100%) | 9018 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 4 |
| trust | 2/2 (100%) | 2/2 (100%) | 12764 |
| method | 1/1 (100%) | 0/1 (0%) | 11070 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 5 |
| studio | 1/1 (100%) | 1/1 (100%) | 6 |
| upload | 1/1 (100%) | 1/1 (100%) | 4 |
| account | 1/1 (100%) | 1/1 (100%) | 4 |
| contact | 1/1 (100%) | 1/1 (100%) | 4 |
| about | 1/1 (100%) | 1/1 (100%) | 4 |
| page | 1/1 (100%) | 1/1 (100%) | 4 |
| context | 1/1 (100%) | 1/1 (100%) | 1870 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 3 |
| frustration | 1/1 (100%) | 1/1 (100%) | 4 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 3339 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 18263 |
| safety | 1/1 (100%) | 1/1 (100%) | 4 |
| language | 1/1 (100%) | 1/1 (100%) | 6898 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 5993 |
| messy | 1/1 (100%) | 1/1 (100%) | 13040 |
| refine | 2/2 (100%) | 2/2 (100%) | 12651 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 4050 |
| correction | 2/2 (100%) | 2/2 (100%) | 12383 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 5/6 (83%) | 5/6 (83%) | 3217 |
| policy | 12/12 (100%) | 12/12 (100%) | 9017 |
| journalist | 9/9 (100%) | 8/9 (89%) | 2556 |
| modeller | 1/1 (100%) | 1/1 (100%) | 18375 |
| analyst | 6/6 (100%) | 6/6 (100%) | 8860 |
| phd | 4/4 (100%) | 3/4 (75%) | 11070 |
| city | 2/2 (100%) | 2/2 (100%) | 18263 |
| first | 7/7 (100%) | 7/7 (100%) | 4 |
| partner | 2/2 (100%) | 2/2 (100%) | 4 |
| returning | 2/2 (100%) | 2/2 (100%) | 4 |
| utility | 4/4 (100%) | 4/4 (100%) | 12651 |

## Failures, worst first

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (3217 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water through ground water recharge or surface run off, and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-method-01: How are the scenarios harmonised between models?

- Wanted: Common socio-economic and technology inputs and where to read more
- Got (11070 ms): Harmonisation is a study’s page that shows models, scenarios and harmonisation. ⏎ It is created when the study has a page_harmonization [1].
- **raw-code** page_harmonization

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
