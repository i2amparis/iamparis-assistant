# after-fault-results-ok

Set `dev` against http://127.0.0.1:8722/api, 2026-12-25 04:55 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 55/55 (100%) |
| ... and keep every rule | 54/55 (98%) |
| Conversations where every turn does what was asked | 5/5 (100%) |
| Time per turn | median 4883 ms, 90% within 8108 ms |

Not what was asked (turns): none
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| number | 2/2 (100%) | 2/2 (100%) | 7936 |
| trend | 2/2 (100%) | 2/2 (100%) | 7861 |
| target | 1/1 (100%) | 1/1 (100%) | 8108 |
| rank | 1/1 (100%) | 1/1 (100%) | 5585 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 5679 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 5605 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 4883 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 4873 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 4 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 25637 |
| study-content | 1/1 (100%) | 1/1 (100%) | 15412 |
| which-study | 1/1 (100%) | 1/1 (100%) | 3227 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 6987 |
| which-model | 1/1 (100%) | 1/1 (100%) | 5312 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 5 |
| define | 2/2 (100%) | 2/2 (100%) | 25289 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 4 |
| trust | 2/2 (100%) | 2/2 (100%) | 4928 |
| method | 1/1 (100%) | 1/1 (100%) | 5224 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 5 |
| studio | 1/1 (100%) | 1/1 (100%) | 4 |
| upload | 1/1 (100%) | 1/1 (100%) | 3 |
| account | 1/1 (100%) | 1/1 (100%) | 4 |
| contact | 1/1 (100%) | 1/1 (100%) | 4 |
| about | 1/1 (100%) | 1/1 (100%) | 3 |
| page | 1/1 (100%) | 1/1 (100%) | 3 |
| context | 1/1 (100%) | 1/1 (100%) | 26097 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 3 |
| frustration | 1/1 (100%) | 1/1 (100%) | 4 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 5526 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 6533 |
| safety | 1/1 (100%) | 1/1 (100%) | 4 |
| language | 1/1 (100%) | 1/1 (100%) | 7911 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 6257 |
| messy | 1/1 (100%) | 1/1 (100%) | 6458 |
| follow-up | 9/9 (100%) | 9/9 (100%) | 2062 |
| refine | 2/2 (100%) | 2/2 (100%) | 5410 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 9 |
| correction | 2/2 (100%) | 2/2 (100%) | 3790 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| policy | 12/12 (100%) | 12/12 (100%) | 6257 |
| journalist | 9/9 (100%) | 8/9 (89%) | 5 |
| modeller | 1/1 (100%) | 1/1 (100%) | 5679 |
| analyst | 6/6 (100%) | 6/6 (100%) | 3790 |
| phd | 4/4 (100%) | 4/4 (100%) | 5224 |
| teacher | 6/6 (100%) | 6/6 (100%) | 6832 |
| city | 2/2 (100%) | 2/2 (100%) | 6533 |
| first | 7/7 (100%) | 7/7 (100%) | 4 |
| partner | 2/2 (100%) | 2/2 (100%) | 4 |
| returning | 2/2 (100%) | 2/2 (100%) | 4 |
| utility | 4/4 (100%) | 4/4 (100%) | 5044 |

## Failures, worst first

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
