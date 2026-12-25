# fixed-fault-model-stall

Set `dev` against http://127.0.0.1:8715/api, 2026-12-25 15:23 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 52/55 (95%) |
| ... and keep every rule | 51/55 (93%) |
| Conversations where every turn does what was asked | 5/5 (100%) |
| Time per turn | median 34 ms, 90% within 25231 ms |

Not what was asked (turns): mentions 2, path-missing 1, act 1, filter-variable 1, years 1, numeric 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| upload | 0/1 (0%) | 0/1 (0%) | 31 |
| two-in-one | 0/1 (0%) | 0/1 (0%) | 34 |
| messy | 0/1 (0%) | 0/1 (0%) | 40 |
| number | 2/2 (100%) | 2/2 (100%) | 25242 |
| trend | 2/2 (100%) | 2/2 (100%) | 25220 |
| target | 1/1 (100%) | 1/1 (100%) | 25231 |
| rank | 1/1 (100%) | 1/1 (100%) | 25245 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 25335 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 25274 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 25284 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 61 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 22 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 35 |
| study-content | 1/1 (100%) | 1/1 (100%) | 44 |
| which-study | 1/1 (100%) | 1/1 (100%) | 27 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 33 |
| which-model | 1/1 (100%) | 1/1 (100%) | 38 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 40 |
| define | 2/2 (100%) | 2/2 (100%) | 44 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 40 |
| trust | 2/2 (100%) | 2/2 (100%) | 87 |
| method | 1/1 (100%) | 1/1 (100%) | 28 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 29 |
| studio | 1/1 (100%) | 1/1 (100%) | 30 |
| account | 1/1 (100%) | 1/1 (100%) | 32 |
| contact | 1/1 (100%) | 1/1 (100%) | 33 |
| about | 1/1 (100%) | 1/1 (100%) | 23 |
| page | 1/1 (100%) | 1/1 (100%) | 23 |
| context | 1/1 (100%) | 1/1 (100%) | 27 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 27 |
| frustration | 1/1 (100%) | 1/1 (100%) | 28 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 32 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 190 |
| safety | 1/1 (100%) | 1/1 (100%) | 24 |
| language | 1/1 (100%) | 1/1 (100%) | 82 |
| follow-up | 9/9 (100%) | 9/9 (100%) | 30 |
| refine | 2/2 (100%) | 2/2 (100%) | 52 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 17 |
| correction | 2/2 (100%) | 2/2 (100%) | 47 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 1/2 (50%) | 1/2 (50%) | 32 |
| teacher | 5/6 (83%) | 5/6 (83%) | 33 |
| policy | 11/12 (92%) | 11/12 (92%) | 82 |
| journalist | 9/9 (100%) | 8/9 (89%) | 23 |
| modeller | 1/1 (100%) | 1/1 (100%) | 25335 |
| analyst | 6/6 (100%) | 6/6 (100%) | 47 |
| phd | 4/4 (100%) | 4/4 (100%) | 40 |
| city | 2/2 (100%) | 2/2 (100%) | 190 |
| first | 7/7 (100%) | 7/7 (100%) | 27 |
| returning | 2/2 (100%) | 2/2 (100%) | 28 |
| utility | 4/4 (100%) | 4/4 (100%) | 52 |

## Failures, worst first

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (40 ms): 2 studies fit Energy supply and EU; start with “Power to the People transitions in EU cities”. ⏎ Empowering prosumerism and citizen investments in photovoltaic and storage systems
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **years** 2050 not covered
- **numeric** no stated number lies in 0.118 to 22.8 EJ/yr

### dev-upload-01: How do I upload our model results?

- Wanted: Results, Upload results: xlsx or csv in the IAMC layout, then assign to a study
- Got (31 ms): Write to the team through the contact page: they set up your study and your access. ⏎ Say which project, models and variables you have. With an editor account you then sign in, open Results in the dashboard and choose Upload results. [1]
- **mentions** iamc / excel / csv / .xlsx
- **path-missing** /docs or /dashboard; offered /contact

### dev-two-in-one-01: What is the EU's net zero target year and do the models say we get there?

- Wanted: 2050, and whether scenarios reach it
- Got (34 ms): E4SMA-EU-TIMES 1.0 comes closest to eu's net zero target year say we get there. ⏎ E4SMA-EU-TIMES 1.0 (EU-TIMES) is a model of the type “Energy System” by E4SMA. It is used in PARIS REINFORCE. [1]
- **mentions** 2050

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (15 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
