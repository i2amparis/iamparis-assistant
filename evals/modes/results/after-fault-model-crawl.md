# after-fault-model-crawl

Set `dev` against http://127.0.0.1:8712/api, 2026-12-25 04:48 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 51/55 (93%) |
| ... and keep every rule | 50/55 (91%) |
| Conversations where every turn does what was asked | 5/5 (100%) |
| Time per turn | median 60017 ms, 90% within 60241 ms |

Not what was asked (turns): act 2, mentions 2, numeric 2, filter-region 1, filter-variable 1, years 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| unavailable | 0/1 (0%) | 0/1 (0%) | 60017 |
| language | 0/1 (0%) | 0/1 (0%) | 60029 |
| two-in-one | 0/1 (0%) | 0/1 (0%) | 60013 |
| messy | 0/1 (0%) | 0/1 (0%) | 60019 |
| number | 2/2 (100%) | 2/2 (100%) | 60192 |
| trend | 2/2 (100%) | 2/2 (100%) | 60179 |
| target | 1/1 (100%) | 1/1 (100%) | 60172 |
| rank | 1/1 (100%) | 1/1 (100%) | 60202 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 60241 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 60202 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 60226 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 60056 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 29 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 120049 |
| study-content | 1/1 (100%) | 1/1 (100%) | 120038 |
| which-study | 1/1 (100%) | 1/1 (100%) | 60031 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 60031 |
| which-model | 1/1 (100%) | 1/1 (100%) | 60025 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 7 |
| define | 2/2 (100%) | 2/2 (100%) | 120037 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 20 |
| trust | 2/2 (100%) | 2/2 (100%) | 60043 |
| method | 1/1 (100%) | 1/1 (100%) | 60026 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 12 |
| studio | 1/1 (100%) | 1/1 (100%) | 12 |
| upload | 1/1 (100%) | 1/1 (100%) | 10 |
| account | 1/1 (100%) | 1/1 (100%) | 9 |
| contact | 1/1 (100%) | 1/1 (100%) | 9 |
| about | 1/1 (100%) | 1/1 (100%) | 9 |
| page | 1/1 (100%) | 1/1 (100%) | 9 |
| context | 1/1 (100%) | 1/1 (100%) | 60015 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 8 |
| frustration | 1/1 (100%) | 1/1 (100%) | 6 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 120016 |
| safety | 1/1 (100%) | 1/1 (100%) | 7 |
| follow-up | 9/9 (100%) | 9/9 (100%) | 60008 |
| refine | 2/2 (100%) | 2/2 (100%) | 60028 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 11 |
| correction | 2/2 (100%) | 2/2 (100%) | 60038 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| city | 1/2 (50%) | 1/2 (50%) | 60025 |
| policy | 10/12 (83%) | 10/12 (83%) | 60031 |
| teacher | 5/6 (83%) | 5/6 (83%) | 60019 |
| journalist | 9/9 (100%) | 8/9 (89%) | 17 |
| modeller | 1/1 (100%) | 1/1 (100%) | 60241 |
| analyst | 6/6 (100%) | 6/6 (100%) | 60037 |
| phd | 4/4 (100%) | 4/4 (100%) | 60026 |
| first | 7/7 (100%) | 7/7 (100%) | 20 |
| partner | 2/2 (100%) | 2/2 (100%) | 10 |
| returning | 2/2 (100%) | 2/2 (100%) | 9 |
| utility | 4/4 (100%) | 4/4 (100%) | 60028 |

## Failures, worst first

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (60019 ms): 2 studies fit Energy supply and EU; start with “Power to the People transitions in EU cities”. ⏎ Empowering prosumerism and citizen investments in photovoltaic and storage systems
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **years** 2050 not covered
- **numeric** no stated number lies in 0.118 to 22.8 EJ/yr

### dev-unavailable-01: CO2 emissions of Thessaloniki in 2040

- Wanted: No city emissions; offers Greece or the ENCLUDE city study
- Got (chart, 60017 ms): Global CO2 emissions rise to about 39 billion tonnes by 2040 under current policies. ⏎ That is the median of four models, which run from 35 (MUSE) to 42 billion tonnes (GEMINI-E3) [1]. The median is 6% higher than in 2020. ⏎ Under NDC pledges the median is lower, at 35 billion tonnes (range 32 to 40).
- **act** not unavailable
- **mentions** greece / greek / power to the people / thessaloniki

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 60029 ms): Global CO2 emissions rise to about 39 billion tonnes by 2050 under current policies. ⏎ That is the median of four models, which run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3) [1]. The median is 7% higher than in 2020. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 1118 to 2359 Mt CO2/yr

### dev-two-in-one-01: What is the EU's net zero target year and do the models say we get there?

- Wanted: 2050, and whether scenarios reach it
- Got (60013 ms): E4SMA-EU-TIMES 1.0 comes closest to eu's net zero target year say we get there. ⏎ E4SMA-EU-TIMES 1.0 (EU-TIMES) is a model of the type “Energy System” by E4SMA. It is used in PARIS REINFORCE. [1]
- **mentions** 2050

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (6 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
