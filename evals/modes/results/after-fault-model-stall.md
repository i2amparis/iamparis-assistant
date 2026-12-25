# after-fault-model-stall

Set `dev` against http://127.0.0.1:8718/api, 2026-12-25 04:46 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 51/55 (93%) |
| ... and keep every rule | 50/55 (91%) |
| Conversations where every turn does what was asked | 5/5 (100%) |
| Time per turn | median 60022 ms, 90% within 60398 ms |

Not what was asked (turns): act 2, mentions 2, numeric 2, filter-region 1, filter-variable 1, years 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| unavailable | 0/1 (0%) | 0/1 (0%) | 60020 |
| language | 0/1 (0%) | 0/1 (0%) | 60044 |
| two-in-one | 0/1 (0%) | 0/1 (0%) | 60030 |
| messy | 0/1 (0%) | 0/1 (0%) | 60007 |
| number | 2/2 (100%) | 2/2 (100%) | 60208 |
| trend | 2/2 (100%) | 2/2 (100%) | 60210 |
| target | 1/1 (100%) | 1/1 (100%) | 60213 |
| rank | 1/1 (100%) | 1/1 (100%) | 60218 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 60252 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 60189 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 60251 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 60057 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 22 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 120041 |
| study-content | 1/1 (100%) | 1/1 (100%) | 120044 |
| which-study | 1/1 (100%) | 1/1 (100%) | 60044 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 60030 |
| which-model | 1/1 (100%) | 1/1 (100%) | 60033 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 10 |
| define | 2/2 (100%) | 2/2 (100%) | 120028 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 15 |
| trust | 2/2 (100%) | 2/2 (100%) | 60040 |
| method | 1/1 (100%) | 1/1 (100%) | 60022 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 15 |
| studio | 1/1 (100%) | 1/1 (100%) | 11 |
| upload | 1/1 (100%) | 1/1 (100%) | 11 |
| account | 1/1 (100%) | 1/1 (100%) | 11 |
| contact | 1/1 (100%) | 1/1 (100%) | 11 |
| about | 1/1 (100%) | 1/1 (100%) | 11 |
| page | 1/1 (100%) | 1/1 (100%) | 11 |
| context | 1/1 (100%) | 1/1 (100%) | 60029 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 11 |
| frustration | 1/1 (100%) | 1/1 (100%) | 11 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 120017 |
| safety | 1/1 (100%) | 1/1 (100%) | 8 |
| follow-up | 9/9 (100%) | 9/9 (100%) | 60015 |
| refine | 2/2 (100%) | 2/2 (100%) | 60027 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 12 |
| correction | 2/2 (100%) | 2/2 (100%) | 60398 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| city | 1/2 (50%) | 1/2 (50%) | 60033 |
| policy | 10/12 (83%) | 10/12 (83%) | 60044 |
| teacher | 5/6 (83%) | 5/6 (83%) | 60023 |
| journalist | 9/9 (100%) | 8/9 (89%) | 16 |
| modeller | 1/1 (100%) | 1/1 (100%) | 60252 |
| analyst | 6/6 (100%) | 6/6 (100%) | 60032 |
| phd | 4/4 (100%) | 4/4 (100%) | 60022 |
| first | 7/7 (100%) | 7/7 (100%) | 15 |
| partner | 2/2 (100%) | 2/2 (100%) | 11 |
| returning | 2/2 (100%) | 2/2 (100%) | 11 |
| utility | 4/4 (100%) | 4/4 (100%) | 60019 |

## Failures, worst first

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (60007 ms): 2 studies fit Energy supply and EU; start with “Power to the People transitions in EU cities”. ⏎ Empowering prosumerism and citizen investments in photovoltaic and storage systems
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **years** 2050 not covered
- **numeric** no stated number lies in 0.118 to 22.8 EJ/yr

### dev-unavailable-01: CO2 emissions of Thessaloniki in 2040

- Wanted: No city emissions; offers Greece or the ENCLUDE city study
- Got (chart, 60020 ms): Global CO2 emissions rise to about 39 billion tonnes by 2040 under current policies. ⏎ That is the median of four models, which run from 35 (MUSE) to 42 billion tonnes (GEMINI-E3) [1]. The median is 6% higher than in 2020. ⏎ Under NDC pledges the median is lower, at 35 billion tonnes (range 32 to 40).
- **act** not unavailable
- **mentions** greece / greek / power to the people / thessaloniki

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 60044 ms): Global CO2 emissions rise to about 39 billion tonnes by 2050 under current policies. ⏎ That is the median of four models, which run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3) [1]. The median is 7% higher than in 2020. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 1118 to 2359 Mt CO2/yr

### dev-two-in-one-01: What is the EU's net zero target year and do the models say we get there?

- Wanted: 2050, and whether scenarios reach it
- Got (60030 ms): E4SMA-EU-TIMES 1.0 comes closest to eu's net zero target year say we get there. ⏎ E4SMA-EU-TIMES 1.0 (EU-TIMES) is a model of the type “Energy System” by E4SMA. It is used in PARIS REINFORCE. [1]
- **mentions** 2050

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (7 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
