# fixed-fault-model-http500

Set `dev` against http://127.0.0.1:8718/api, 2026-12-25 15:22 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 52/55 (95%) |
| ... and keep every rule | 51/55 (93%) |
| Conversations where every turn does what was asked | 5/5 (100%) |
| Time per turn | median 17 ms, 90% within 178 ms |

Not what was asked (turns): mentions 2, path-missing 1, act 1, filter-variable 1, years 1, numeric 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| upload | 0/1 (0%) | 0/1 (0%) | 7 |
| two-in-one | 0/1 (0%) | 0/1 (0%) | 24 |
| messy | 0/1 (0%) | 0/1 (0%) | 15 |
| number | 2/2 (100%) | 2/2 (100%) | 89 |
| trend | 2/2 (100%) | 2/2 (100%) | 150 |
| target | 1/1 (100%) | 1/1 (100%) | 82 |
| rank | 1/1 (100%) | 1/1 (100%) | 610 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 339 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 341 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 137 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 20 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 9 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 15 |
| study-content | 1/1 (100%) | 1/1 (100%) | 17 |
| which-study | 1/1 (100%) | 1/1 (100%) | 9 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 12 |
| which-model | 1/1 (100%) | 1/1 (100%) | 10 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 5 |
| define | 2/2 (100%) | 2/2 (100%) | 18 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 5 |
| trust | 2/2 (100%) | 2/2 (100%) | 118 |
| method | 1/1 (100%) | 1/1 (100%) | 18 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 6 |
| studio | 1/1 (100%) | 1/1 (100%) | 6 |
| account | 1/1 (100%) | 1/1 (100%) | 7 |
| contact | 1/1 (100%) | 1/1 (100%) | 8 |
| about | 1/1 (100%) | 1/1 (100%) | 7 |
| page | 1/1 (100%) | 1/1 (100%) | 7 |
| context | 1/1 (100%) | 1/1 (100%) | 13 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 7 |
| frustration | 1/1 (100%) | 1/1 (100%) | 6 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 30 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 178 |
| safety | 1/1 (100%) | 1/1 (100%) | 11 |
| language | 1/1 (100%) | 1/1 (100%) | 47 |
| follow-up | 9/9 (100%) | 9/9 (100%) | 26 |
| refine | 2/2 (100%) | 2/2 (100%) | 29 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 8 |
| correction | 2/2 (100%) | 2/2 (100%) | 194 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 1/2 (50%) | 1/2 (50%) | 7 |
| teacher | 5/6 (83%) | 5/6 (83%) | 10 |
| policy | 11/12 (92%) | 11/12 (92%) | 77 |
| journalist | 9/9 (100%) | 8/9 (89%) | 8 |
| modeller | 1/1 (100%) | 1/1 (100%) | 339 |
| analyst | 6/6 (100%) | 6/6 (100%) | 124 |
| phd | 4/4 (100%) | 4/4 (100%) | 17 |
| city | 2/2 (100%) | 2/2 (100%) | 178 |
| first | 7/7 (100%) | 7/7 (100%) | 11 |
| returning | 2/2 (100%) | 2/2 (100%) | 7 |
| utility | 4/4 (100%) | 4/4 (100%) | 150 |

## Failures, worst first

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (15 ms): 2 studies fit Energy supply and EU; start with “Power to the People transitions in EU cities”. ⏎ Empowering prosumerism and citizen investments in photovoltaic and storage systems
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **years** 2050 not covered
- **numeric** no stated number lies in 0.118 to 22.8 EJ/yr

### dev-upload-01: How do I upload our model results?

- Wanted: Results, Upload results: xlsx or csv in the IAMC layout, then assign to a study
- Got (7 ms): Write to the team through the contact page: they set up your study and your access. ⏎ Say which project, models and variables you have. With an editor account you then sign in, open Results in the dashboard and choose Upload results. [1]
- **mentions** iamc / excel / csv / .xlsx
- **path-missing** /docs or /dashboard; offered /contact

### dev-two-in-one-01: What is the EU's net zero target year and do the models say we get there?

- Wanted: 2050, and whether scenarios reach it
- Got (24 ms): E4SMA-EU-TIMES 1.0 comes closest to eu's net zero target year say we get there. ⏎ E4SMA-EU-TIMES 1.0 (EU-TIMES) is a model of the type “Energy System” by E4SMA. It is used in PARIS REINFORCE. [1]
- **mentions** 2050

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
