# fault-results-slow1000

Set `dev` against http://127.0.0.1:8725/api, 2026-12-25 04:26 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 54/55 (98%) |
| ... and keep every rule | 53/55 (96%) |
| Conversations where every turn does what was asked | 4/5 (80%) |
| Time per turn | median 2894 ms, 90% within 7539 ms |

Not what was asked (turns): mentions 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| follow-up | 8/9 (89%) | 8/9 (89%) | 3920 |
| number | 2/2 (100%) | 2/2 (100%) | 5479 |
| trend | 2/2 (100%) | 2/2 (100%) | 5830 |
| target | 1/1 (100%) | 1/1 (100%) | 5699 |
| rank | 1/1 (100%) | 1/1 (100%) | 4282 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 6342 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 4338 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 4879 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 3514 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 5 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 12373 |
| study-content | 1/1 (100%) | 1/1 (100%) | 11423 |
| which-study | 1/1 (100%) | 1/1 (100%) | 1297 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 2446 |
| which-model | 1/1 (100%) | 1/1 (100%) | 2511 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 4 |
| define | 2/2 (100%) | 2/2 (100%) | 9484 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 3 |
| trust | 2/2 (100%) | 2/2 (100%) | 5126 |
| method | 1/1 (100%) | 1/1 (100%) | 2279 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 5 |
| studio | 1/1 (100%) | 1/1 (100%) | 3 |
| upload | 1/1 (100%) | 1/1 (100%) | 3 |
| account | 1/1 (100%) | 1/1 (100%) | 3 |
| contact | 1/1 (100%) | 1/1 (100%) | 3 |
| about | 1/1 (100%) | 1/1 (100%) | 3 |
| page | 1/1 (100%) | 1/1 (100%) | 3 |
| context | 1/1 (100%) | 1/1 (100%) | 2357 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 4 |
| frustration | 1/1 (100%) | 1/1 (100%) | 4 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 2117 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 5079 |
| safety | 1/1 (100%) | 1/1 (100%) | 6 |
| language | 1/1 (100%) | 1/1 (100%) | 2842 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 2894 |
| messy | 1/1 (100%) | 1/1 (100%) | 5390 |
| refine | 2/2 (100%) | 2/2 (100%) | 6328 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 1007 |
| correction | 2/2 (100%) | 2/2 (100%) | 4076 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 5/6 (83%) | 5/6 (83%) | 5390 |
| policy | 12/12 (100%) | 12/12 (100%) | 4315 |
| journalist | 9/9 (100%) | 8/9 (89%) | 1007 |
| modeller | 1/1 (100%) | 1/1 (100%) | 6342 |
| analyst | 6/6 (100%) | 6/6 (100%) | 3854 |
| phd | 4/4 (100%) | 4/4 (100%) | 2279 |
| city | 2/2 (100%) | 2/2 (100%) | 5079 |
| first | 7/7 (100%) | 7/7 (100%) | 6 |
| partner | 2/2 (100%) | 2/2 (100%) | 3 |
| returning | 2/2 (100%) | 2/2 (100%) | 4 |
| utility | 4/4 (100%) | 4/4 (100%) | 5830 |

## Failures, worst first

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (7539 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water (through ground water recharge or surface run off) and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
