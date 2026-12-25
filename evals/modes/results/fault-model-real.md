# fault-model-real

Set `dev` against http://127.0.0.1:8712/api, 2026-12-25 04:12 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 54/55 (98%) |
| ... and keep every rule | 53/55 (96%) |
| Conversations where every turn does what was asked | 4/5 (80%) |
| Time per turn | median 371 ms, 90% within 1528 ms |

Not what was asked (turns): mentions 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| follow-up | 8/9 (89%) | 8/9 (89%) | 375 |
| number | 2/2 (100%) | 2/2 (100%) | 371 |
| trend | 2/2 (100%) | 2/2 (100%) | 403 |
| target | 1/1 (100%) | 1/1 (100%) | 507 |
| rank | 1/1 (100%) | 1/1 (100%) | 386 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 397 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 399 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 385 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 411 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 4 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 2469 |
| study-content | 1/1 (100%) | 1/1 (100%) | 2401 |
| which-study | 1/1 (100%) | 1/1 (100%) | 315 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 1230 |
| which-model | 1/1 (100%) | 1/1 (100%) | 281 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 4 |
| define | 2/2 (100%) | 2/2 (100%) | 1863 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 3 |
| trust | 2/2 (100%) | 2/2 (100%) | 413 |
| method | 1/1 (100%) | 1/1 (100%) | 749 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 4 |
| studio | 1/1 (100%) | 1/1 (100%) | 4 |
| upload | 1/1 (100%) | 1/1 (100%) | 4 |
| account | 1/1 (100%) | 1/1 (100%) | 4 |
| contact | 1/1 (100%) | 1/1 (100%) | 4 |
| about | 1/1 (100%) | 1/1 (100%) | 4 |
| page | 1/1 (100%) | 1/1 (100%) | 3 |
| context | 1/1 (100%) | 1/1 (100%) | 828 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 3 |
| frustration | 1/1 (100%) | 1/1 (100%) | 3 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 368 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 402 |
| safety | 1/1 (100%) | 1/1 (100%) | 4 |
| language | 1/1 (100%) | 1/1 (100%) | 588 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 527 |
| messy | 1/1 (100%) | 1/1 (100%) | 490 |
| refine | 2/2 (100%) | 2/2 (100%) | 1010 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 6 |
| correction | 2/2 (100%) | 2/2 (100%) | 627 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 5/6 (83%) | 5/6 (83%) | 1230 |
| policy | 12/12 (100%) | 12/12 (100%) | 399 |
| journalist | 9/9 (100%) | 8/9 (89%) | 6 |
| modeller | 1/1 (100%) | 1/1 (100%) | 397 |
| analyst | 6/6 (100%) | 6/6 (100%) | 411 |
| phd | 4/4 (100%) | 4/4 (100%) | 749 |
| city | 2/2 (100%) | 2/2 (100%) | 402 |
| first | 7/7 (100%) | 7/7 (100%) | 4 |
| partner | 2/2 (100%) | 2/2 (100%) | 4 |
| returning | 2/2 (100%) | 2/2 (100%) | 3 |
| utility | 4/4 (100%) | 4/4 (100%) | 403 |

## Failures, worst first

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (1528 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water through ground water recharge or surface run off, and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (4 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
