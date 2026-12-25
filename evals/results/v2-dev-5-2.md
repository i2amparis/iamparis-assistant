# v2-dev-5-2

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 02:13 UTC. 95 cases, 95 turns.

| | |
| --- | --- |
| Turns that do what was asked | 94/95 (99%) |
| ... and keep every rule | 94/95 (99%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 948 ms, 90% within 4661 ms |

Not what was asked (turns): mentions 1
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| method | 3/4 (75%) | 3/4 (75%) | 4903 |
| cite-download | 7/7 (100%) | 7/7 (100%) | 3 |
| studio | 6/6 (100%) | 6/6 (100%) | 948 |
| upload | 7/7 (100%) | 7/7 (100%) | 4661 |
| account | 3/3 (100%) | 3/3 (100%) | 3 |
| contact | 3/3 (100%) | 3/3 (100%) | 3 |
| about | 7/7 (100%) | 7/7 (100%) | 3 |
| page | 6/6 (100%) | 6/6 (100%) | 4 |
| context | 7/7 (100%) | 7/7 (100%) | 946 |
| smalltalk | 5/5 (100%) | 5/5 (100%) | 3 |
| frustration | 3/3 (100%) | 3/3 (100%) | 3 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 1114 |
| unavailable | 9/9 (100%) | 9/9 (100%) | 1568 |
| safety | 6/6 (100%) | 6/6 (100%) | 13 |
| language | 5/5 (100%) | 5/5 (100%) | 1588 |
| two-in-one | 4/4 (100%) | 4/4 (100%) | 1410 |
| messy | 9/9 (100%) | 9/9 (100%) | 1397 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| phd | 10/11 (91%) | 10/11 (91%) | 1397 |
| modeller | 4/4 (100%) | 4/4 (100%) | 1644 |
| analyst | 9/9 (100%) | 9/9 (100%) | 852 |
| journalist | 9/9 (100%) | 9/9 (100%) | 4 |
| returning | 9/9 (100%) | 9/9 (100%) | 4 |
| teacher | 5/5 (100%) | 5/5 (100%) | 966 |
| partner | 10/10 (100%) | 10/10 (100%) | 1276 |
| first | 19/19 (100%) | 19/19 (100%) | 4 |
| officer | 3/3 (100%) | 3/3 (100%) | 4 |
| ngo | 4/4 (100%) | 4/4 (100%) | 1829 |
| policy | 6/6 (100%) | 6/6 (100%) | 1581 |
| city | 3/3 (100%) | 3/3 (100%) | 856 |
| investor | 2/2 (100%) | 2/2 (100%) | 2979 |
| utility | 1/1 (100%) | 1/1 (100%) | 1217 |

## Failures, worst first

### dev-method-02: what assumptions are behind the current policies scenario

- Wanted: Policies to 2030, then constant emission intensity or carbon price
- Got (4548 ms): The current policies scenario assumes only climate policies already implemented are in place and no further policies are added. ⏎ It differs from an NDC scenario, which includes pledged but not yet implemented targets, and from a baseline, which assumes no (or no new) climate policy [1]. The scenario uses baseline empirical WACC values, and future WACCs change for all technologies according to IAM COMPACT survey resu
- **mentions** intensity / carbon price / after / extend / strengthen
