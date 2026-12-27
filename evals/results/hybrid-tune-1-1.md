# hybrid-tune-1-1

Set `hybrid-tune` against http://127.0.0.1:8871/api, 2026-12-27 14:51 UTC. 34 cases, 44 turns.

| | |
| --- | --- |
| Turns that do what was asked | 41/44 (93%) |
| ... and keep every rule | 41/44 (93%) |
| Conversations where every turn does what was asked | 4/4 (100%) |
| Time per turn | median 1756 ms, 90% within 5203 ms |

Not what was asked (turns): mentions 2, act 1
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| model-profile | 0/1 (0%) | 0/1 (0%) | 6 |
| no-data | 1/2 (50%) | 1/2 (50%) | 5203 |
| define | 1/2 (50%) | 1/2 (50%) | 3522 |
| availability | 8/8 (100%) | 8/8 (100%) | 510 |
| exclusion | 5/5 (100%) | 5/5 (100%) | 2813 |
| calculation | 4/4 (100%) | 4/4 (100%) | 1792 |
| identity | 4/4 (100%) | 4/4 (100%) | 1101 |
| number | 6/6 (100%) | 6/6 (100%) | 2296 |
| trend | 3/3 (100%) | 3/3 (100%) | 2065 |
| page | 1/1 (100%) | 1/1 (100%) | 667 |
| messy | 1/1 (100%) | 1/1 (100%) | 1080 |
| refine | 5/5 (100%) | 5/5 (100%) | 1756 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 1859 |
| follow-up | 1/1 (100%) | 1/1 (100%) | 5076 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 0/1 (0%) | 0/1 (0%) | 3310 |
| phd | 0/1 (0%) | 0/1 (0%) | 6 |
| journalist | 1/2 (50%) | 1/2 (50%) | 5203 |
| modeller | 11/11 (100%) | 11/11 (100%) | 510 |
| analyst | 22/22 (100%) | 22/22 (100%) | 2296 |
| policy | 5/5 (100%) | 5/5 (100%) | 1447 |
| returning | 1/1 (100%) | 1/1 (100%) | 667 |
| first | 1/1 (100%) | 1/1 (100%) | 1080 |

## Failures, worst first

### col-no-data-07: How many models cover an imaginary sector called moon mining?

- Wanted: None
- Got (749 ms): IAM PARIS documents 70 models. ⏎ The largest groups are Energy System (8), Sectoral Focus (4) and General Equilibrium (4). These four appear in many of the studies.
- **act** not unavailable

### col-define-02: What is the difference between installed capacity and electricity generation?

- Wanted: Capacity is what plants could produce at most (GW); generation is what they do produce over a year (TWh, EJ)
- Got (3310 ms): Secondary energy is energy produced by converting primary energy, such as electricity, refined fuels, hydrogen or district heat. ⏎ In IAM PARIS, “electricity generation” is electricity generation, usually in EJ/yr. [1]
- **mentions** /\bgw\b|gigawatt|maximum|could|power/

### col-model-profile-04: is REMIND a general equilibrium model?

- Wanted: REMIND couples a macro-economic growth model (Ramsey type) with an energy system; answers yes or no with that
- Got (6 ms): REMIND is not among the 70 models documented here. ⏎ REMIND-MFA mentions it on its page.
- **mentions** /equilibrium|growth|macro|optimi/
