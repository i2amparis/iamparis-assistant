# hybrid-tune-2

Set `hybrid-tune` against http://127.0.0.1:8935/api, 2026-12-27 15:09 UTC. 68 cases, 92 turns.

| | |
| --- | --- |
| Turns that do what was asked | 89/92 (97%) |
| ... and keep every rule | 89/92 (97%) |
| Conversations where every turn does what was asked | 8/8 (100%) |
| Time per turn | median 1051 ms, 90% within 2820 ms |

Not what was asked (turns): mentions 2, act 1
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| define | 1/2 (50%) | 1/2 (50%) | 1727 |
| model-profile | 1/2 (50%) | 1/2 (50%) | 7 |
| no-data | 4/5 (80%) | 4/5 (80%) | 996 |
| availability | 17/17 (100%) | 17/17 (100%) | 599 |
| exclusion | 10/10 (100%) | 10/10 (100%) | 2077 |
| calculation | 7/7 (100%) | 7/7 (100%) | 1204 |
| identity | 7/7 (100%) | 7/7 (100%) | 616 |
| number | 13/13 (100%) | 13/13 (100%) | 1086 |
| trend | 5/5 (100%) | 5/5 (100%) | 911 |
| page | 3/3 (100%) | 3/3 (100%) | 930 |
| messy | 1/1 (100%) | 1/1 (100%) | 831 |
| refine | 14/14 (100%) | 14/14 (100%) | 1150 |
| compare-scenarios | 2/2 (100%) | 2/2 (100%) | 996 |
| follow-up | 3/3 (100%) | 3/3 (100%) | 2720 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 3077 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 0/1 (0%) | 0/1 (0%) | 1727 |
| phd | 1/2 (50%) | 1/2 (50%) | 7 |
| journalist | 4/5 (80%) | 4/5 (80%) | 996 |
| modeller | 22/22 (100%) | 22/22 (100%) | 610 |
| analyst | 48/48 (100%) | 48/48 (100%) | 1150 |
| policy | 10/10 (100%) | 10/10 (100%) | 1114 |
| returning | 3/3 (100%) | 3/3 (100%) | 930 |
| first | 1/1 (100%) | 1/1 (100%) | 831 |

## Failures, worst first

### col-no-data-07: How many models cover an imaginary sector called moon mining?

- Wanted: None
- Got (245 ms): IAM PARIS documents 70 models. ⏎ The largest groups are Energy System (8), Sectoral Focus (4) and General Equilibrium (4). These four appear in many of the studies.
- **act** not unavailable

### col-define-02: What is the difference between installed capacity and electricity generation?

- Wanted: Capacity is what plants could produce at most (GW); generation is what they do produce over a year (TWh, EJ)
- Got (1727 ms): Secondary energy is energy produced by converting primary energy, such as electricity, refined fuels, hydrogen or district heat. ⏎ In IAM PARIS, “electricity generation” is electricity generation, usually in EJ/yr. [1]
- **mentions** /\bgw\b|gigawatt|maximum|could|power/

### col-model-profile-04: is REMIND a general equilibrium model?

- Wanted: REMIND couples a macro-economic growth model (Ramsey type) with an energy system; answers yes or no with that
- Got (5 ms): REMIND is not among the 70 models documented here. ⏎ REMIND-MFA mentions it on its page.
- **mentions** /equilibrium|growth|macro|optimi/
