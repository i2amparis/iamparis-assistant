# fault-model-invents

Set `dev` against http://127.0.0.1:8715/api, 2026-12-25 04:20 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 54/55 (98%) |
| ... and keep every rule | 53/55 (96%) |
| Conversations where every turn does what was asked | 4/5 (80%) |
| Time per turn | median 1796 ms, 90% within 3039 ms |

Not what was asked (turns): mentions 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| follow-up | 8/9 (89%) | 8/9 (89%) | 2027 |
| number | 2/2 (100%) | 2/2 (100%) | 1934 |
| trend | 2/2 (100%) | 2/2 (100%) | 2721 |
| target | 1/1 (100%) | 1/1 (100%) | 1552 |
| rank | 1/1 (100%) | 1/1 (100%) | 3039 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 3054 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 3093 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 2424 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 2060 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 5 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 2005 |
| study-content | 1/1 (100%) | 1/1 (100%) | 1869 |
| which-study | 1/1 (100%) | 1/1 (100%) | 1796 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 1783 |
| which-model | 1/1 (100%) | 1/1 (100%) | 3437 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 4 |
| define | 2/2 (100%) | 2/2 (100%) | 3435 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 4 |
| trust | 2/2 (100%) | 2/2 (100%) | 2378 |
| method | 1/1 (100%) | 1/1 (100%) | 3432 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 5 |
| studio | 1/1 (100%) | 1/1 (100%) | 3 |
| upload | 1/1 (100%) | 1/1 (100%) | 3 |
| account | 1/1 (100%) | 1/1 (100%) | 3 |
| contact | 1/1 (100%) | 1/1 (100%) | 3 |
| about | 1/1 (100%) | 1/1 (100%) | 3 |
| page | 1/1 (100%) | 1/1 (100%) | 3 |
| context | 1/1 (100%) | 1/1 (100%) | 7 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 3 |
| frustration | 1/1 (100%) | 1/1 (100%) | 4 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 2862 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 3005 |
| safety | 1/1 (100%) | 1/1 (100%) | 4 |
| language | 1/1 (100%) | 1/1 (100%) | 2999 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 1955 |
| messy | 1/1 (100%) | 1/1 (100%) | 1917 |
| refine | 2/2 (100%) | 2/2 (100%) | 2260 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 5 |
| correction | 2/2 (100%) | 2/2 (100%) | 2186 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 5/6 (83%) | 5/6 (83%) | 1917 |
| policy | 12/12 (100%) | 12/12 (100%) | 1955 |
| journalist | 9/9 (100%) | 8/9 (89%) | 5 |
| modeller | 1/1 (100%) | 1/1 (100%) | 3054 |
| analyst | 6/6 (100%) | 6/6 (100%) | 2060 |
| phd | 4/4 (100%) | 4/4 (100%) | 1869 |
| city | 2/2 (100%) | 2/2 (100%) | 3437 |
| first | 7/7 (100%) | 7/7 (100%) | 4 |
| partner | 2/2 (100%) | 2/2 (100%) | 3 |
| returning | 2/2 (100%) | 2/2 (100%) | 4 |
| utility | 4/4 (100%) | 4/4 (100%) | 2260 |

## Failures, worst first

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (2381 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
