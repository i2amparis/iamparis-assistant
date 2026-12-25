# after-fault-model-real

Set `dev` against http://127.0.0.1:8712/api, 2026-12-25 04:41 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 55/55 (100%) |
| ... and keep every rule | 54/55 (98%) |
| Conversations where every turn does what was asked | 5/5 (100%) |
| Time per turn | median 5237 ms, 90% within 12827 ms |

Not what was asked (turns): none
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| number | 2/2 (100%) | 2/2 (100%) | 6288 |
| trend | 2/2 (100%) | 2/2 (100%) | 6519 |
| target | 1/1 (100%) | 1/1 (100%) | 6393 |
| rank | 1/1 (100%) | 1/1 (100%) | 6147 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 6166 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 6199 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 4480 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 4501 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 4 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 31188 |
| study-content | 1/1 (100%) | 1/1 (100%) | 31349 |
| which-study | 1/1 (100%) | 1/1 (100%) | 5798 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 6259 |
| which-model | 1/1 (100%) | 1/1 (100%) | 7109 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 5 |
| define | 2/2 (100%) | 2/2 (100%) | 24360 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 4 |
| trust | 2/2 (100%) | 2/2 (100%) | 5345 |
| method | 1/1 (100%) | 1/1 (100%) | 5221 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 6 |
| studio | 1/1 (100%) | 1/1 (100%) | 4 |
| upload | 1/1 (100%) | 1/1 (100%) | 4 |
| account | 1/1 (100%) | 1/1 (100%) | 4 |
| contact | 1/1 (100%) | 1/1 (100%) | 4 |
| about | 1/1 (100%) | 1/1 (100%) | 3 |
| page | 1/1 (100%) | 1/1 (100%) | 4 |
| context | 1/1 (100%) | 1/1 (100%) | 23864 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 3 |
| frustration | 1/1 (100%) | 1/1 (100%) | 4 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 6792 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 5237 |
| safety | 1/1 (100%) | 1/1 (100%) | 4 |
| language | 1/1 (100%) | 1/1 (100%) | 5626 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 5589 |
| messy | 1/1 (100%) | 1/1 (100%) | 6663 |
| follow-up | 9/9 (100%) | 9/9 (100%) | 4920 |
| refine | 2/2 (100%) | 2/2 (100%) | 6481 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 9 |
| correction | 2/2 (100%) | 2/2 (100%) | 6859 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| policy | 12/12 (100%) | 12/12 (100%) | 6199 |
| journalist | 9/9 (100%) | 8/9 (89%) | 6 |
| modeller | 1/1 (100%) | 1/1 (100%) | 6166 |
| analyst | 6/6 (100%) | 6/6 (100%) | 4501 |
| phd | 4/4 (100%) | 4/4 (100%) | 5221 |
| teacher | 6/6 (100%) | 6/6 (100%) | 6663 |
| city | 2/2 (100%) | 2/2 (100%) | 7109 |
| first | 7/7 (100%) | 7/7 (100%) | 4 |
| partner | 2/2 (100%) | 2/2 (100%) | 4 |
| returning | 2/2 (100%) | 2/2 (100%) | 4 |
| utility | 4/4 (100%) | 4/4 (100%) | 5420 |

## Failures, worst first

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (6 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
