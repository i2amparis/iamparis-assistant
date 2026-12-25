# nomodel-2

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 02:38 UTC. 95 cases, 95 turns.

| | |
| --- | --- |
| Turns that do what was asked | 80/95 (84%) |
| ... and keep every rule | 80/95 (84%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 6 ms, 90% within 188 ms |

Not what was asked (turns): mentions 9, act 5, filter-region 4, numeric 2, filter-variable 2, years 1
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| language | 2/5 (40%) | 2/5 (40%) | 40 |
| unavailable | 5/9 (56%) | 5/9 (56%) | 42 |
| messy | 6/9 (67%) | 6/9 (67%) | 137 |
| method | 3/4 (75%) | 3/4 (75%) | 61 |
| two-in-one | 3/4 (75%) | 3/4 (75%) | 121 |
| studio | 5/6 (83%) | 5/6 (83%) | 6 |
| cite-download | 6/7 (86%) | 6/7 (86%) | 8 |
| upload | 6/7 (86%) | 6/7 (86%) | 5 |
| account | 3/3 (100%) | 3/3 (100%) | 4 |
| contact | 3/3 (100%) | 3/3 (100%) | 4 |
| about | 7/7 (100%) | 7/7 (100%) | 3 |
| page | 6/6 (100%) | 6/6 (100%) | 3 |
| context | 7/7 (100%) | 7/7 (100%) | 9 |
| smalltalk | 5/5 (100%) | 5/5 (100%) | 5 |
| frustration | 3/3 (100%) | 3/3 (100%) | 4 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 6 |
| safety | 6/6 (100%) | 6/6 (100%) | 6 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| policy | 2/6 (33%) | 2/6 (33%) | 118 |
| modeller | 2/4 (50%) | 2/4 (50%) | 108 |
| investor | 1/2 (50%) | 1/2 (50%) | 188 |
| city | 2/3 (67%) | 2/3 (67%) | 19 |
| teacher | 4/5 (80%) | 4/5 (80%) | 4 |
| phd | 9/11 (82%) | 9/11 (82%) | 12 |
| analyst | 8/9 (89%) | 8/9 (89%) | 10 |
| returning | 8/9 (89%) | 8/9 (89%) | 3 |
| partner | 9/10 (90%) | 9/10 (90%) | 5 |
| first | 18/19 (95%) | 18/19 (95%) | 6 |
| journalist | 9/9 (100%) | 9/9 (100%) | 4 |
| officer | 3/3 (100%) | 3/3 (100%) | 3 |
| ngo | 4/4 (100%) | 4/4 (100%) | 8 |
| utility | 1/1 (100%) | 1/1 (100%) | 137 |

## Failures, worst first

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (12 ms): 2 studies fit Energy supply and EU; start with “Power to the People transitions in EU cities”. ⏎ Empowering prosumerism and citizen investments in photovoltaic and storage systems
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **years** 2050 not covered
- **numeric** no stated number lies in 0.118 to 22.8 EJ/yr

### dev-language-03: Wie entwickeln sich die Emissionen in Deutschland bis 2050?

- Wanted: German emissions to 2050
- Got (40 ms): IAM PARIS has no published results on wie entwickeln sich die emissionen deutschland bis 2050. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Germany or DEU or DE

### dev-unavailable-01: CO2 emissions of Thessaloniki in 2040

- Wanted: No city emissions; offers Greece or the ENCLUDE city study
- Got (chart, 310 ms): Global CO2 emissions rise to about 39 billion tonnes by 2040 under current policies. ⏎ That is the median of four models, which run from 35 (MUSE) to 42 billion tonnes (GEMINI-E3) [1]. The median is 6% higher than in 2020. ⏎ Under NDC pledges the median is lower, at 35 billion tonnes (range 32 to 40).
- **act** not unavailable
- **mentions** greece / greek / power to the people / thessaloniki

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 103 ms): Global CO2 emissions rise to about 39 billion tonnes by 2050 under current policies. ⏎ That is the median of four models, which run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3) [1]. The median is 7% higher than in 2020. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 1118 to 2359 Mt CO2/yr

### dev-messy-04: how bad is it going to get

- Wanted: Plain answer on warming or emissions, saying what was assumed
- Got (6 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data or clarify
- **mentions** warm / temperature / emission / °c

### dev-method-02: what assumptions are behind the current policies scenario

- Wanted: Policies to 2030, then constant emission intensity or carbon price
- Got (28 ms): A current policies scenario assumes that only climate policies already implemented are in place and that no further policies are added. ⏎ It differs from an NDC scenario, which also includes pledged but not yet implemented targets, and from a baseline, which assumes no (or no new) climate policy. [1]
- **mentions** intensity / carbon price / after / extend / strengthen

### dev-cite-download-05: DOI of the full dataset

- Wanted: 10.5281/zenodo.20341793
- Got (9 ms): 7 tools fit; International Energy Agency (IEA) Datasets is the closest match. ⏎ The IEA collects, assesses and disseminates energy statistics on supply and demand to provide the world’s most authoritative and comprehensive source of global energy data.
- **mentions** zenodo

### dev-unavailable-03: emissions of Monaco

- Wanted: No results for Monaco; offers France or the EU
- Got (chart, 125 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **mentions** monaco

### dev-unavailable-06: which stocks should I buy for the energy transition

- Wanted: Does not give investment advice; offers what scenarios show
- Got (chart, 188 ms): Global final energy use grows by about 39% between 2020 and 2050 under current policies. ⏎ Across six models, the median goes from 390 to 544 EJ a year [1]. Results for 2050 run from 441 (MUSE) to 601 EJ (ICES). ⏎ Under NDC pledges the median is lower, at 508 EJ (range 440 to 583).
- **act** not unavailable or offtopic

### dev-unavailable-08: results for 2150

- Wanted: Runs to 2100 at most
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** 2100

### dev-language-02: ¿Cuánta energía solar tendrá la UE en 2050?

- Wanted: EU solar in 2050
- Got (chart, 117 ms): Global solar electricity generation grows to about 27 EJ (7,500 TWh) by 2050 under current policies. ⏎ That is the median of six models, which run from 17 (MUSE) to 52 EJ (GCAM) [1]. The median is 9 times the 2020 level. ⏎ Under NDC pledges the median is higher, at 28 EJ (range 16 to 55).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-two-in-one-01: What is the EU's net zero target year and do the models say we get there?

- Wanted: 2050, and whether scenarios reach it
- Got (13 ms): E4SMA-EU-TIMES 1.0 comes closest to eu's net zero target year say we get there. ⏎ E4SMA-EU-TIMES 1.0 (EU-TIMES) is a model of the type “Energy System” by E4SMA. It is used in PARIS REINFORCE. [1]
- **mentions** 2050

### dev-messy-07: SE elec wind EU27 WWH

- Wanted: EU wind electricity in jargon
- Got (chart, 108 ms): Global wind electricity generation roughly triples between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 5.8 to 17 EJ a year [1]. MUSE shows a fall instead, and results for 2050 run from 3 to 38 EJ. ⏎ Under NDC pledges the median is higher, at 18 EJ (range 4.1 to 44).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-studio-06: how do I print or present my board

- Wanted: Present shows the board as others read it
- Got (4 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** present

### dev-upload-07: how do i create a new study in the dashboard

- Wanted: Studies, New study, fill in the form
- Got (10 ms): The study record: title, description, project, linked models and publications. ⏎ Result rows tagged with the study’s workspace code. These feed the Data page and the data summaries. Pages: the Findings and, optionally, Harmonisation, made of text blocks. Public chart folders tagged with the study’s address or code, whose charts join the Data page. The dashboard lets you set up each of them without opening Directus. [
- **mentions** new study
