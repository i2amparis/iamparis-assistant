# v2-dev-7-2

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 04:36 UTC. 95 cases, 95 turns.

| | |
| --- | --- |
| Turns that do what was asked | 94/95 (99%) |
| ... and keep every rule | 93/95 (98%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 5177 ms, 90% within 24423 ms |

Not what was asked (turns): generic 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| smalltalk | 4/5 (80%) | 4/5 (80%) | 4 |
| method | 4/4 (100%) | 3/4 (75%) | 18862 |
| cite-download | 7/7 (100%) | 7/7 (100%) | 5 |
| studio | 6/6 (100%) | 6/6 (100%) | 5416 |
| upload | 7/7 (100%) | 7/7 (100%) | 26984 |
| account | 3/3 (100%) | 3/3 (100%) | 4 |
| contact | 3/3 (100%) | 3/3 (100%) | 4 |
| about | 7/7 (100%) | 7/7 (100%) | 4 |
| page | 6/6 (100%) | 6/6 (100%) | 4 |
| context | 7/7 (100%) | 7/7 (100%) | 145 |
| frustration | 3/3 (100%) | 3/3 (100%) | 4 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 7748 |
| unavailable | 9/9 (100%) | 9/9 (100%) | 7372 |
| safety | 6/6 (100%) | 6/6 (100%) | 4 |
| language | 5/5 (100%) | 5/5 (100%) | 6442 |
| two-in-one | 4/4 (100%) | 4/4 (100%) | 5858 |
| messy | 9/9 (100%) | 9/9 (100%) | 6745 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| returning | 8/9 (89%) | 8/9 (89%) | 4 |
| phd | 11/11 (100%) | 10/11 (91%) | 6745 |
| modeller | 4/4 (100%) | 4/4 (100%) | 6564 |
| analyst | 9/9 (100%) | 9/9 (100%) | 5190 |
| journalist | 9/9 (100%) | 9/9 (100%) | 5 |
| teacher | 5/5 (100%) | 5/5 (100%) | 6198 |
| partner | 10/10 (100%) | 10/10 (100%) | 4653 |
| first | 19/19 (100%) | 19/19 (100%) | 4 |
| officer | 3/3 (100%) | 3/3 (100%) | 4 |
| ngo | 4/4 (100%) | 4/4 (100%) | 8688 |
| policy | 6/6 (100%) | 6/6 (100%) | 5874 |
| city | 3/3 (100%) | 3/3 (100%) | 6881 |
| investor | 2/2 (100%) | 2/2 (100%) | 13704 |
| utility | 1/1 (100%) | 1/1 (100%) | 6154 |

## Failures, worst first

### dev-smalltalk-02: thanks, that was helpful

- Wanted: Short, polite
- Got (5177 ms): Hello, ask me about climate and energy model results. ⏎ I can look up numbers, explain what a study found, compare models or find a tool.
- **generic** says what it can do instead of answering

### dev-method-01: How are the scenarios harmonised between models?

- Wanted: Common socio-economic and technology inputs and where to read more
- Got (14457 ms): Harmonisation is a study’s page that shows models, scenarios and harmonisation. ⏎ It is created when the study has a page_harmonization [1].
- **raw-code** page_harmonization
