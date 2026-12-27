# hybrid-tune-1-0

Set `hybrid-tune` against http://127.0.0.1:8870/api, 2026-12-27 14:51 UTC. 34 cases, 48 turns.

| | |
| --- | --- |
| Turns that do what was asked | 48/48 (100%) |
| ... and keep every rule | 48/48 (100%) |
| Conversations where every turn does what was asked | 4/4 (100%) |
| Time per turn | median 1610 ms, 90% within 4507 ms |

Not what was asked (turns): none
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| availability | 9/9 (100%) | 9/9 (100%) | 940 |
| exclusion | 5/5 (100%) | 5/5 (100%) | 3870 |
| calculation | 3/3 (100%) | 3/3 (100%) | 1327 |
| identity | 3/3 (100%) | 3/3 (100%) | 2680 |
| no-data | 3/3 (100%) | 3/3 (100%) | 1917 |
| number | 7/7 (100%) | 7/7 (100%) | 1273 |
| trend | 2/2 (100%) | 2/2 (100%) | 2063 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 7 |
| page | 2/2 (100%) | 2/2 (100%) | 1763 |
| refine | 9/9 (100%) | 9/9 (100%) | 1458 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 1473 |
| follow-up | 2/2 (100%) | 2/2 (100%) | 8991 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 4507 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 11/11 (100%) | 11/11 (100%) | 1403 |
| analyst | 26/26 (100%) | 26/26 (100%) | 1965 |
| journalist | 3/3 (100%) | 3/3 (100%) | 1917 |
| policy | 5/5 (100%) | 5/5 (100%) | 1162 |
| phd | 1/1 (100%) | 1/1 (100%) | 7 |
| returning | 2/2 (100%) | 2/2 (100%) | 1763 |

## Failures, worst first

