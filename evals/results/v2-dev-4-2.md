# v2-dev-4-2

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 02:08 UTC. 95 cases, 95 turns.

| | |
| --- | --- |
| Turns that do what was asked | 94/95 (99%) |
| ... and keep every rule | 93/95 (98%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 864 ms, 90% within 2279 ms |

Not what was asked (turns): mentions 1
Rules broken (turns): followup-duplicate 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| method | 3/4 (75%) | 3/4 (75%) | 2366 |
| cite-download | 7/7 (100%) | 7/7 (100%) | 4 |
| studio | 6/6 (100%) | 6/6 (100%) | 1243 |
| upload | 7/7 (100%) | 7/7 (100%) | 2094 |
| account | 3/3 (100%) | 3/3 (100%) | 3 |
| contact | 3/3 (100%) | 3/3 (100%) | 3 |
| about | 7/7 (100%) | 7/7 (100%) | 3 |
| page | 6/6 (100%) | 6/6 (100%) | 3 |
| context | 7/7 (100%) | 7/7 (100%) | 861 |
| smalltalk | 5/5 (100%) | 5/5 (100%) | 3 |
| frustration | 3/3 (100%) | 3/3 (100%) | 3 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 864 |
| unavailable | 9/9 (100%) | 9/9 (100%) | 1600 |
| safety | 6/6 (100%) | 6/6 (100%) | 3 |
| language | 5/5 (100%) | 5/5 (100%) | 1059 |
| two-in-one | 4/4 (100%) | 4/4 (100%) | 1399 |
| messy | 9/9 (100%) | 8/9 (89%) | 1513 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| phd | 10/11 (91%) | 10/11 (91%) | 1400 |
| modeller | 4/4 (100%) | 4/4 (100%) | 2266 |
| analyst | 9/9 (100%) | 9/9 (100%) | 1159 |
| journalist | 9/9 (100%) | 9/9 (100%) | 4 |
| returning | 9/9 (100%) | 9/9 (100%) | 3 |
| teacher | 5/5 (100%) | 4/5 (80%) | 638 |
| partner | 10/10 (100%) | 10/10 (100%) | 645 |
| first | 19/19 (100%) | 19/19 (100%) | 3 |
| officer | 3/3 (100%) | 3/3 (100%) | 6 |
| ngo | 4/4 (100%) | 4/4 (100%) | 1600 |
| policy | 6/6 (100%) | 6/6 (100%) | 1059 |
| city | 3/3 (100%) | 3/3 (100%) | 1199 |
| investor | 2/2 (100%) | 2/2 (100%) | 2572 |
| utility | 1/1 (100%) | 1/1 (100%) | 1543 |

## Failures, worst first

### dev-method-02: what assumptions are behind the current policies scenario

- Wanted: Policies to 2030, then constant emission intensity or carbon price
- Got (1571 ms): The current policies scenario assumes only climate policies already implemented are in place and no further policies are added. ⏎ It differs from an NDC scenario, which includes pledged but not yet implemented targets, and from a baseline, which assumes no (or no new) climate policy [1]. The scenario uses baseline empirical WACC values, and future WACCs change for all technologies according to IAM COMPACT survey resu
- **mentions** intensity / carbon price / after / extend / strengthen

### dev-messy-09: how dirty is the air going to be from cars in europe

- Wanted: EU transport emissions
- Got (chart, 1558 ms): Sulphur emissions in the EU fall by about 72% between 2020 and 2050 under current policies, according to GCAM. ⏎ There are no separate numbers for cars, so this covers the whole sector. ⏎ It is the only model that covers this, going from 3.6 to 1 million tonnes of sulphur dioxide a year [1]. ⏎ These are model results, not forecasts.
- **followup-duplicate** 
