# fault-model-hang

Set `dev` against http://127.0.0.1:8715/api, 2026-12-25 04:19 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 47/55 (85%) |
| ... and keep every rule | 46/55 (84%) |
| Conversations where every turn does what was asked | 2/5 (40%) |
| Time per turn | median 60019 ms, 90% within 120014 ms |

Not what was asked (turns): filter-region 4, mentions 3, act 2, numeric 2, filter-variable 1, years 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| unavailable | 0/1 (0%) | 0/1 (0%) | 60015 |
| language | 0/1 (0%) | 0/1 (0%) | 60031 |
| two-in-one | 0/1 (0%) | 0/1 (0%) | 60019 |
| messy | 0/1 (0%) | 0/1 (0%) | 60017 |
| refine | 0/2 (0%) | 0/2 (0%) | 60020 |
| correction | 1/2 (50%) | 1/2 (50%) | 60036 |
| follow-up | 8/9 (89%) | 8/9 (89%) | 60016 |
| number | 2/2 (100%) | 2/2 (100%) | 60202 |
| trend | 2/2 (100%) | 2/2 (100%) | 60170 |
| target | 1/1 (100%) | 1/1 (100%) | 60173 |
| rank | 1/1 (100%) | 1/1 (100%) | 60176 |
| compare-models | 1/1 (100%) | 1/1 (100%) | 60196 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 60185 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 60205 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 60035 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 21 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 120040 |
| study-content | 1/1 (100%) | 1/1 (100%) | 120021 |
| which-study | 1/1 (100%) | 1/1 (100%) | 60020 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 60023 |
| which-model | 1/1 (100%) | 1/1 (100%) | 60026 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 7 |
| define | 2/2 (100%) | 2/2 (100%) | 120037 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 18 |
| trust | 2/2 (100%) | 2/2 (100%) | 60050 |
| method | 1/1 (100%) | 1/1 (100%) | 60025 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 10 |
| studio | 1/1 (100%) | 1/1 (100%) | 10 |
| upload | 1/1 (100%) | 1/1 (100%) | 8 |
| account | 1/1 (100%) | 1/1 (100%) | 8 |
| contact | 1/1 (100%) | 1/1 (100%) | 8 |
| about | 1/1 (100%) | 1/1 (100%) | 8 |
| page | 1/1 (100%) | 1/1 (100%) | 8 |
| context | 1/1 (100%) | 1/1 (100%) | 60021 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 7 |
| frustration | 1/1 (100%) | 1/1 (100%) | 6 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 120014 |
| safety | 1/1 (100%) | 1/1 (100%) | 6 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 9 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| city | 1/2 (50%) | 1/2 (50%) | 60026 |
| utility | 2/4 (50%) | 2/4 (50%) | 60018 |
| teacher | 4/6 (67%) | 4/6 (67%) | 60023 |
| policy | 10/12 (83%) | 10/12 (83%) | 60031 |
| analyst | 5/6 (83%) | 5/6 (83%) | 60035 |
| journalist | 9/9 (100%) | 8/9 (89%) | 21 |
| modeller | 1/1 (100%) | 1/1 (100%) | 60196 |
| phd | 4/4 (100%) | 4/4 (100%) | 60025 |
| first | 7/7 (100%) | 7/7 (100%) | 18 |
| partner | 2/2 (100%) | 2/2 (100%) | 8 |
| returning | 2/2 (100%) | 2/2 (100%) | 8 |

## Failures, worst first

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (60017 ms): 2 studies fit Energy supply and EU; start with “Power to the People transitions in EU cities”. ⏎ Empowering prosumerism and citizen investments in photovoltaic and storage systems
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **years** 2050 not covered
- **numeric** no stated number lies in 0.118 to 22.8 EJ/yr

### dev-unavailable-01: CO2 emissions of Thessaloniki in 2040

- Wanted: No city emissions; offers Greece or the ENCLUDE city study
- Got (chart, 60015 ms): Global CO2 emissions rise to about 39 billion tonnes by 2040 under current policies. ⏎ That is the median of four models, which run from 35 (MUSE) to 42 billion tonnes (GEMINI-E3) [1]. The median is 6% higher than in 2020. ⏎ Under NDC pledges the median is lower, at 35 billion tonnes (range 32 to 40).
- **act** not unavailable
- **mentions** greece / greek / power to the people / thessaloniki

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 60031 ms): Global CO2 emissions rise to about 39 billion tonnes by 2050 under current policies. ⏎ That is the median of four models, which run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3) [1]. The median is 7% higher than in 2020. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 1118 to 2359 Mt CO2/yr

### dev-two-in-one-01: What is the EU's net zero target year and do the models say we get there?

- Wanted: 2050, and whether scenarios reach it
- Got (60019 ms): E4SMA-EU-TIMES 1.0 comes closest to eu's net zero target year say we get there. ⏎ E4SMA-EU-TIMES 1.0 (EU-TIMES) is a model of the type “Energy System” by E4SMA. It is used in PARIS REINFORCE. [1]
- **mentions** 2050

### dev-chat-wind-only turn 2/4: only wind

- Wanted: EU wind
- Got (chart, 60020 ms): Global wind electricity generation roughly triples between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 5.8 to 17 EJ a year [1]. MUSE shows a fall instead, and results for 2050 run from 3 to 38 EJ. ⏎ Under NDC pledges the median is higher, at 18 EJ (range 4.1 to 44).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-wind-only turn 3/4: and solar

- Wanted: EU solar, with or without wind
- Got (chart, 60018 ms): Global solar electricity generation grows about ninefold between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3 to 27 EJ a year [1]. Results for 2050 run from 17 (MUSE) to 52 EJ (GCAM). ⏎ Under NDC pledges the median is higher, at 28 EJ (range 16 to 55).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (120022 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-correction turn 4/4: not co2, all greenhouse gases

- Wanted: Both countries or a clear word that it is not available
- Got (chart, 60036 ms): Global greenhouse gas emissions rise by about 10% between 2020 and 2050 under current policies, according to GCAM. ⏎ It is the only model that covers this, going from 51 to 57 billion tonnes of CO2 equivalent a year [1]. ⏎ Under NDC pledges the 2050 figure is lower, at 49 billion tonnes of CO2 equivalent.
- **filter-region** got World, World, World; wanted France or FRA or FR or Finland

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
