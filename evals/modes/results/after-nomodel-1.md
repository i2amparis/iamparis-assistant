# after-nomodel-1

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 04:41 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 133/165 (81%) |
| ... and keep every rule | 131/165 (79%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 89 ms, 90% within 419 ms |

Not what was asked (turns): mentions 27, act 9, filter-variable 4, filter-region 3, numeric 2, years 2, path-missing 2, filter-scenario 1
Rules broken (turns): raw-code 1, em-dash 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| compare-scenarios | 2/6 (33%) | 2/6 (33%) | 106 |
| why-differ | 2/5 (40%) | 2/5 (40%) | 6 |
| study-finding | 9/17 (53%) | 8/17 (47%) | 8 |
| trust | 4/6 (67%) | 4/6 (67%) | 7 |
| define | 9/13 (69%) | 9/13 (69%) | 5 |
| target | 7/9 (78%) | 6/9 (67%) | 107 |
| which-study | 7/9 (78%) | 7/9 (78%) | 5 |
| which-model | 7/9 (78%) | 7/9 (78%) | 9 |
| which-tool | 6/7 (86%) | 6/7 (86%) | 5 |
| rank | 7/8 (88%) | 7/8 (88%) | 107 |
| model-profile | 8/9 (89%) | 8/9 (89%) | 5 |
| number | 20/22 (91%) | 20/22 (91%) | 455 |
| trend | 19/19 (100%) | 19/19 (100%) | 196 |
| compare-models | 7/7 (100%) | 7/7 (100%) | 93 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 192 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 93 |
| study-content | 7/7 (100%) | 7/7 (100%) | 9 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 9 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/1 (0%) | 0/1 (0%) | 5 |
| first | 8/11 (73%) | 8/11 (73%) | 9 |
| utility | 8/11 (73%) | 8/11 (73%) | 101 |
| teacher | 8/11 (73%) | 8/11 (73%) | 7 |
| city | 6/8 (75%) | 6/8 (75%) | 139 |
| investor | 10/13 (77%) | 10/13 (77%) | 8 |
| phd | 17/22 (77%) | 17/22 (77%) | 10 |
| journalist | 14/18 (78%) | 14/18 (78%) | 87 |
| ngo | 15/18 (83%) | 15/18 (83%) | 11 |
| policy | 18/21 (86%) | 18/21 (86%) | 91 |
| officer | 6/7 (86%) | 4/7 (57%) | 5 |
| modeller | 12/13 (92%) | 12/13 (92%) | 88 |
| analyst | 11/11 (100%) | 11/11 (100%) | 266 |

## Failures, worst first

### dev-number-10: how hot will it get by 2100

- Wanted: Global warming by 2100 across models and scenarios
- Got (7 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **years** 2100 not covered
- **numeric** no stated number lies in 1.70 to 3.34 °C

### dev-number-08: How many people will live on Earth in 2050 according to these models?

- Wanted: World population in 2050, about 9 billion
- Got (7 ms): CONTO comes closest to many people live on earth 2050 according these. ⏎ In Russia, crucial attention is paid to the issue of sparking economic growth after a long recession. [1]
- **act** not data
- **filter-variable** got nothing; wanted Population
- **filter-region** got nothing; wanted World or WORLD
- **numeric** no stated number lies in 9330 to 9440 million

### dev-target-02: Are we on track for 1.5 degrees?

- Wanted: No with current policies: models show more than 1.5 by mid-century
- Got (11 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD

### dev-rank-05: Who pollutes more in 2030, China or the USA?

- Wanted: China, with both figures
- Got (4 ms): IMACLIM-China is developed by Tsinghua University. ⏎ From its page in the model registry [1].
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **years** 2030 not covered

### dev-define-04: difference between primary and final energy

- Wanted: Before and after conversion
- Got (chart, 366 ms): Global primary energy supply in 2050 is about 9% lower under NDC pledges than under current policies. ⏎ Across the six models that cover both, the median is 750 EJ (range 599 to 812) under current policies and 683 (597 to 798) under NDC pledges [1]. Five of the six models give the higher figure under current policies. ⏎ Models differ from each other by more than that, so read the difference with care.
- **act** answered with a data query
- **mentions** final
- **mentions** conver / loss / deliver / consum / user

### dev-compare-scenarios-02: How much difference do the climate pledges make?

- Wanted: Emissions or warming with pledges compared with current policies
- Got (8 ms): No page answers that directly; the closest is from “Nationally Determined Contribution (NDC)”. ⏎ ndc, ndcs, nationally determined contribution, nationally determined contributions: A Nationally Determined Contribution (NDC) is a country's climate pledge under the Paris Agreement, setting out its emission-reduction targets and actions. In IAM studies, an NDC scenario models the emission pathway implied by these pledge
- **act** not data
- **mentions** current polic

### dev-compare-scenarios-03: What changes for the EU if it goes for net zero instead of current policies?

- Wanted: Net zero against current policies for the EU
- Got (chart, 100 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%.
- **filter-scenario** got PR_WWH_CP, PR_WWH_CP, Current policies; wanted /nze|net.?zero|ltt|lts/
- **mentions** net zero / net-zero

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (5 ms): GCAM and PROMETHEUS are different kinds of model: Partial equilibrium and Energy system model. ⏎ All of them cover Energy sources, Energy transformation, Energy storage and Industry. Only GCAM is documented as covering Agriculture, forestry and land use, Land use change and forestry measures and Land-use CO₂ [1].
- **mentions** transport
- **mentions** conservative / supply / efficien / structure / electri

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (chart, 95 ms): The carbon price in the EU rises from $6 to $126 per tonne between 2020 and 2050 under current policies, but models differ widely. ⏎ That is the median of six models [1]. Results for 2050 run from $56 (GEMINI-E3) to $669 per tonne (ICES).
- **act** answered with a data query
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-05: Can circular economy measures cut Europe's need for steel in cars?

- Wanted: Yes, up to about 13% less steel demand, but import dependence hardly changes
- Got (chart, 302 ms): GDP at purchasing power parity in the EU grows by about 51% between 2020 and 2050 under current policies. ⏎ There are no separate numbers for cars, so this covers the whole sector. ⏎ Across seven models, the median goes from $20 to $30 trillion [1]. Results for 2050 run from $24 (ICES) to $39 trillion (NEMESIS).
- **mentions** 13 / 6.6
- **mentions** steel

### dev-study-finding-08: Does more citizen participation change Greece's power system?

- Wanted: Decentralised case needs more capacity, more solar and storage
- Got (chart, 96 ms): Electricity generation in Greece roughly triples between 2020 and 2050 under current policies. ⏎ E3ME goes from 0.21 to 0.27 EJ; ICES goes from 0.063 to 0.53 EJ [1]. ⏎ Under NDC pledges the two give 0.22 to 0.53 EJ.
- **mentions** solar / capacity / storage
- **mentions** decentrali / citizen

### dev-study-finding-10: is green iron trade worth it?

- Wanted: Saves 2.2 to 3.9% of steel production cost; 12 to 21% of steel from traded iron
- Got (4 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** steel
- **mentions** 3.9 / 2.2 / cost / 12

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 323 ms): The price of oil in Germany rises by about 78% between 2020 and 2050 in the “Where is the world headed, 2021” scenario. ⏎ It is the only model that covers this, going from $12 to $21 per GJ [1]. ⏎ In the “Net zero with EU policies” scenario the picture is almost the same.
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-which-study-05: Do you have research on cities and rooftop solar?

- Wanted: Power to the People
- Got (chart, 100 ms): Global solar electricity generation grows about ninefold between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3 to 27 EJ a year [1]. Results for 2050 run from 17 (MUSE) to 52 EJ (GCAM). ⏎ Under NDC pledges the median is higher, at 28 EJ (range 16 to 55).
- **mentions** power to the people
- **path-missing** /results/enclude; offered /results/paris-reinforce/where-is-the-world-headed/policy_questions, /analysis

### dev-which-model-06: power market model for Europe?

- Wanted: EPMM
- Got (chart, 95 ms): Electricity generation in the EU grows by about 40% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 13 to 19 EJ a year [1]. Results for 2050 run from 15 (NEMESIS) to 78 EJ (ICES).
- **mentions** epmm / psm-eu / euro-calliope / expanse
- **path-missing** /models; offered /results/paris-reinforce/where-is-the-eu-headed/policy_questions, /analysis

### dev-define-06: whats ccs

- Wanted: Carbon capture and storage
- Got (chart, 234 ms): CO2 captured with CCS worldwide grows from almost nothing to 1.6 billion tonnes by 2050 under current policies, but models differ widely. ⏎ That is the median of four models [1]. Results for 2050 run from 0 (GEMINI-E3) to 2.6 billion tonnes (GCAM). ⏎ Under NDC pledges the median is higher, at 2.6 billion tonnes (range 0.39 to 5.1).
- **act** answered with a data query
- **mentions** stor

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (5 ms): PROMETHEUS is an Energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-target-09: do emissions in China go below 5 Gt by 2050 under current policies

- Wanted: Models stay above 5 Gt
- Got (chart, 131 ms): CO2 emissions in China fall to about 8.1 billion tonnes by 2050 under current policies. ⏎ China has no results for this, so these are the models that do. ⏎ That is the median of four models, which run from 6.5 (MUSE) to 9.9 billion tonnes (GEMINI-E3) [1]. The median is 31% lower than in 2020.
- **mentions** 5 billion / 5 gt / 5,000 / 5000

### dev-compare-scenarios-04: what if there is limited CCS in the EU?

- Wanted: The tech-constrained study's limited CCS scenario
- Got (chart, 107 ms): CO2 captured with CCS in the EU grows from almost nothing to 324 million tonnes by 2050 under current policies, but models differ widely. ⏎ That is the median of six models [1]. Results for 2050 run from 0 (GEMINI-E3) to 871 million tonnes (GCAM).
- **mentions** tech-constrained / limited / limits / limccs

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 217 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1].
- **mentions** decentrali

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (6 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (chart, 89 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ There are no separate numbers for cement, so this covers the whole sector. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **mentions** 60% / 820 / cost / investment

### dev-study-finding-09: how much mitigation can forests deliver?

- Wanted: 738 to 1394 Mt CO2 a year, depending on constraints
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** forest

### dev-which-study-09: whats the newest research about energy security

- Wanted: Resilience related studies
- Got (chart, 101 ms): Global final energy use grows by about 39% between 2020 and 2050 under current policies. ⏎ Across six models, the median goes from 390 to 544 EJ a year [1]. Results for 2050 run from 441 (MUSE) to 601 EJ (ICES). ⏎ Under NDC pledges the median is lower, at 508 EJ (range 440 to 583).
- **mentions** resilien / security / import

### dev-which-tool-03: where can i compare countries' climate pledges

- Wanted: NDC explorer tools or Climate Watch
- Got (5 ms): IAM COMPACT is an EU-funded research project aimed at effectively supporting the assessment of global climate goals, progress, and feasibility space, as well as the design of the next round of NDCs and policy planning beyond 2030 for major emitters and non-high-income countries. ⏎ IAM COMPACT: Supports the assessment of global climate goals and the design of the next round of NDCs and policy beyond 2030. [1]
- **act** not tools

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (10 ms): OSeMOSYS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-define-02: explain net zero like I'm 12

- Wanted: Plain words: what goes in equals what is taken out
- Got (4 ms): 4 studies fit Net zero; start with “Index decomposition analysis”. ⏎ An assessment of current policy and net-zero emissions scenarios through an index decomposition and sectoral benchmarking exercise
- **mentions** balance / remov / take / absorb

### dev-define-13: what's an exajoule in normal terms

- Wanted: A unit of energy, with a comparison
- Got (10 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** twh / 278 / kwh / 10^18 / quintillion / billion

### dev-trust-03: how reliable are projections to 2100

- Wanted: Uncertainty grows; use ranges
- Got (8 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** uncertain / range / assum / not forecast

### dev-trust-05: do you make up numbers?

- Wanted: No: figures come from the results database
- Got (7 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** result / database / stud / data

### dev-study-finding-13: where did all the covid recovery money go?

- Wanted: The insight page: 2.47 trillion dollars, price relief the largest category
- Got (7 ms): PARIS REINFORCE has 6 published studies on IAM PARIS: Where is the world headed?; Where is the EU headed?; Index decomposition analysis; COVID recovery packages; Post-Glasgow targets; EU path to net zero. ⏎ Its 16 models: 42, ALADIN, CONTO, E3ME 6.1, E4SMA-EU-TIMES 1.0, FORECAST, GCAM, GEMINI-E3, ICES-XPS 1.0, MAPLE, MARKAL-India, MUSE, NATEM, NEMESIS 5.0, TIAM_Grantham, TIMES-CAC. It received European Union funding 
- **mentions** 2.47 / price relief / low-carbon

### dev-study-finding-16: is solar on your own roof worth it in Aalborg or Copenhagen?

- Wanted: Payback times from Power to the People
- Got (chart, 139 ms): Global solar electricity generation grows about ninefold between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3 to 27 EJ a year [1]. Results for 2050 run from 17 (MUSE) to 52 EJ (GCAM). ⏎ Under NDC pledges the median is higher, at 28 EJ (range 16 to 55).
- **mentions** payback / net metering / profit

### dev-target-07: is fit for 55 achieved in the scenarios

- Wanted: Whether the EU reaches 55% below 1990 by 2030, or which studies look at it
- Got (5 ms): However, here EU emissions reductions are achieved with emissions constraints, and no inclusion of the current climate policies, allowing the models to choose the cost-optimal pathway to reduce emissions. ⏎ For other global regions, the same scenario protocol from the NDC_LTT is modelled, including both current climate policies and emissions targets. [1]
- **raw-code** NDC_LTT

### dev-study-finding-11: Port of Rotterdam decarbonisation: what are the side effects?

- Wanted: Climate impact falls but critical materials such as lithium and iridium rise
- Got (4 ms): This trajectory is mainly driven by the fall in production volume and the higher share of recycled metal supply assumed in the background database. ⏎ The assessment does not separate these two effects. Charts 4 and 5 — "Cutting carbon raises demand for the metals that make it possible" Two panels: lithium extraction and iridium extraction, kg per year, 2025–2050, stacked by product. [1]
- **em-dash** 
