# after-fault-model-http500

Set `dev` against http://127.0.0.1:8718/api, 2026-12-25 04:46 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 51/55 (93%) |
| ... and keep every rule | 50/55 (91%) |
| Conversations where every turn does what was asked | 5/5 (100%) |
| Time per turn | median 20 ms, 90% within 44 ms |

Not what was asked (turns): act 2, mentions 2, numeric 2, filter-region 1, filter-variable 1, years 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| unavailable | 0/1 (0%) | 0/1 (0%) | 23 |
| language | 0/1 (0%) | 0/1 (0%) | 26 |
| two-in-one | 0/1 (0%) | 0/1 (0%) | 19 |
| messy | 0/1 (0%) | 0/1 (0%) | 20 |
| number | 2/2 (100%) | 2/2 (100%) | 67 |
| trend | 2/2 (100%) | 2/2 (100%) | 61 |
| target | 1/1 (100%) | 1/1 (100%) | 68 |
| rank | 1/1 (100%) | 1/1 (100%) | 44 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 55 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 44 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 50 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 27 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 11 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 23 |
| study-content | 1/1 (100%) | 1/1 (100%) | 27 |
| which-study | 1/1 (100%) | 1/1 (100%) | 16 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 19 |
| which-model | 1/1 (100%) | 1/1 (100%) | 22 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 11 |
| define | 2/2 (100%) | 2/2 (100%) | 26 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 7 |
| trust | 2/2 (100%) | 2/2 (100%) | 37 |
| method | 1/1 (100%) | 1/1 (100%) | 20 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 10 |
| studio | 1/1 (100%) | 1/1 (100%) | 8 |
| upload | 1/1 (100%) | 1/1 (100%) | 9 |
| account | 1/1 (100%) | 1/1 (100%) | 9 |
| contact | 1/1 (100%) | 1/1 (100%) | 9 |
| about | 1/1 (100%) | 1/1 (100%) | 8 |
| page | 1/1 (100%) | 1/1 (100%) | 9 |
| context | 1/1 (100%) | 1/1 (100%) | 17 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 9 |
| frustration | 1/1 (100%) | 1/1 (100%) | 9 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 22 |
| safety | 1/1 (100%) | 1/1 (100%) | 6 |
| follow-up | 9/9 (100%) | 9/9 (100%) | 20 |
| refine | 2/2 (100%) | 2/2 (100%) | 37 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 12 |
| correction | 2/2 (100%) | 2/2 (100%) | 21 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| city | 1/2 (50%) | 1/2 (50%) | 23 |
| policy | 10/12 (83%) | 10/12 (83%) | 26 |
| teacher | 5/6 (83%) | 5/6 (83%) | 19 |
| journalist | 9/9 (100%) | 8/9 (89%) | 11 |
| modeller | 1/1 (100%) | 1/1 (100%) | 55 |
| analyst | 6/6 (100%) | 6/6 (100%) | 21 |
| phd | 4/4 (100%) | 4/4 (100%) | 20 |
| first | 7/7 (100%) | 7/7 (100%) | 9 |
| partner | 2/2 (100%) | 2/2 (100%) | 9 |
| returning | 2/2 (100%) | 2/2 (100%) | 9 |
| utility | 4/4 (100%) | 4/4 (100%) | 36 |

## Failures, worst first

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (20 ms): 2 studies fit Energy supply and EU; start with “Power to the People transitions in EU cities”. ⏎ Empowering prosumerism and citizen investments in photovoltaic and storage systems
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **years** 2050 not covered
- **numeric** no stated number lies in 0.118 to 22.8 EJ/yr

### dev-unavailable-01: CO2 emissions of Thessaloniki in 2040

- Wanted: No city emissions; offers Greece or the ENCLUDE city study
- Got (chart, 23 ms): Global CO2 emissions rise to about 39 billion tonnes by 2040 under current policies. ⏎ That is the median of four models, which run from 35 (MUSE) to 42 billion tonnes (GEMINI-E3) [1]. The median is 6% higher than in 2020. ⏎ Under NDC pledges the median is lower, at 35 billion tonnes (range 32 to 40).
- **act** not unavailable
- **mentions** greece / greek / power to the people / thessaloniki

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 26 ms): Global CO2 emissions rise to about 39 billion tonnes by 2050 under current policies. ⏎ That is the median of four models, which run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3) [1]. The median is 7% higher than in 2020. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 1118 to 2359 Mt CO2/yr

### dev-two-in-one-01: What is the EU's net zero target year and do the models say we get there?

- Wanted: 2050, and whether scenarios reach it
- Got (19 ms): E4SMA-EU-TIMES 1.0 comes closest to eu's net zero target year say we get there. ⏎ E4SMA-EU-TIMES 1.0 (EU-TIMES) is a model of the type “Energy System” by E4SMA. It is used in PARIS REINFORCE. [1]
- **mentions** 2050

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (10 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
