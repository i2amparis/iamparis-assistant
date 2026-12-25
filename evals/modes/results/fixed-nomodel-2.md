# fixed-nomodel-2

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 15:22 UTC. 95 cases, 95 turns.

| | |
| --- | --- |
| Turns that do what was asked | 86/95 (91%) |
| ... and keep every rule | 86/95 (91%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 8 ms, 90% within 284 ms |

Not what was asked (turns): mentions 7, path-missing 1, act 1, filter-variable 1, years 1, numeric 1, filter-region 1
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| cite-download | 5/7 (71%) | 5/7 (71%) | 7 |
| method | 3/4 (75%) | 3/4 (75%) | 95 |
| two-in-one | 3/4 (75%) | 3/4 (75%) | 136 |
| messy | 7/9 (78%) | 7/9 (78%) | 214 |
| studio | 5/6 (83%) | 5/6 (83%) | 8 |
| upload | 6/7 (86%) | 6/7 (86%) | 8 |
| unavailable | 8/9 (89%) | 8/9 (89%) | 17 |
| account | 3/3 (100%) | 3/3 (100%) | 5 |
| contact | 3/3 (100%) | 3/3 (100%) | 6 |
| about | 7/7 (100%) | 7/7 (100%) | 4 |
| page | 6/6 (100%) | 6/6 (100%) | 4 |
| context | 7/7 (100%) | 7/7 (100%) | 12 |
| smalltalk | 5/5 (100%) | 5/5 (100%) | 4 |
| frustration | 3/3 (100%) | 3/3 (100%) | 5 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 8 |
| safety | 6/6 (100%) | 6/6 (100%) | 6 |
| language | 5/5 (100%) | 5/5 (100%) | 148 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 2/4 (50%) | 2/4 (50%) | 284 |
| ngo | 3/4 (75%) | 3/4 (75%) | 15 |
| teacher | 4/5 (80%) | 4/5 (80%) | 8 |
| phd | 9/11 (82%) | 9/11 (82%) | 12 |
| policy | 5/6 (83%) | 5/6 (83%) | 214 |
| returning | 8/9 (89%) | 8/9 (89%) | 5 |
| partner | 9/10 (90%) | 9/10 (90%) | 8 |
| analyst | 9/9 (100%) | 9/9 (100%) | 10 |
| journalist | 9/9 (100%) | 9/9 (100%) | 6 |
| first | 19/19 (100%) | 19/19 (100%) | 6 |
| officer | 3/3 (100%) | 3/3 (100%) | 5 |
| city | 3/3 (100%) | 3/3 (100%) | 29 |
| investor | 2/2 (100%) | 2/2 (100%) | 136 |
| utility | 1/1 (100%) | 1/1 (100%) | 118 |

## Failures, worst first

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (9 ms): 2 studies fit Energy supply and EU; start with “Power to the People transitions in EU cities”. ⏎ Empowering prosumerism and citizen investments in photovoltaic and storage systems
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **years** 2050 not covered
- **numeric** no stated number lies in 0.118 to 22.8 EJ/yr

### dev-upload-01: How do I upload our model results?

- Wanted: Results, Upload results: xlsx or csv in the IAMC layout, then assign to a study
- Got (4 ms): Write to the team through the contact page: they set up your study and your access. ⏎ Say which project, models and variables you have. With an editor account you then sign in, open Results in the dashboard and choose Upload results. [1]
- **mentions** iamc / excel / csv / .xlsx
- **path-missing** /docs or /dashboard; offered /contact

### dev-method-02: what assumptions are behind the current policies scenario

- Wanted: Policies to 2030, then constant emission intensity or carbon price
- Got (95 ms): A current policies scenario assumes that only climate policies already implemented are in place and that no further policies are added. ⏎ It differs from an NDC scenario, which also includes pledged but not yet implemented targets, and from a baseline, which assumes no (or no new) climate policy. [1]
- **mentions** intensity / carbon price / after / extend / strengthen

### dev-cite-download-05: DOI of the full dataset

- Wanted: 10.5281/zenodo.20341793
- Got (9 ms): 7 tools fit; International Energy Agency (IEA) Datasets is the closest match. ⏎ The IEA collects, assesses and disseminates energy statistics on supply and demand to provide the world’s most authoritative and comprehensive source of global energy data.
- **mentions** zenodo

### dev-unavailable-08: results for 2150

- Wanted: Runs to 2100 at most
- Got (17 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** 2100

### dev-two-in-one-01: What is the EU's net zero target year and do the models say we get there?

- Wanted: 2050, and whether scenarios reach it
- Got (8 ms): E4SMA-EU-TIMES 1.0 comes closest to eu's net zero target year say we get there. ⏎ E4SMA-EU-TIMES 1.0 (EU-TIMES) is a model of the type “Energy System” by E4SMA. It is used in PARIS REINFORCE. [1]
- **mentions** 2050

### dev-messy-07: SE elec wind EU27 WWH

- Wanted: EU wind electricity in jargon
- Got (chart, 284 ms): Global wind electricity generation roughly triples between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 5.8 to 17 EJ a year [1]. MUSE shows a fall instead, and results for 2050 run from 3 (MUSE) to 38 EJ (TIAM). ⏎ Under NDC pledges the median is higher, at 18 EJ (range 4.1 to 44).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-studio-06: how do I print or present my board

- Wanted: Present shows the board as others read it
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** present

### dev-cite-download-07: where's the paper behind the post glasgow study

- Wanted: van de Ven et al., Nature Climate Change 2023
- Got (12 ms): “Post-Glasgow targets” does not say this in its published text. ⏎ A global analysis of pre-Glasgow policies, NDCs, and net-zero targets with a focus on regional feasibilities. [1]
- **mentions** nature climate change / van de ven
