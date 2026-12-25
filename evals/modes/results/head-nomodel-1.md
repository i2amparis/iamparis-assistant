# head-nomodel-1

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 15:10 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 134/165 (81%) |
| ... and keep every rule | 132/165 (80%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 105 ms, 90% within 606 ms |

Not what was asked (turns): mentions 26, act 9, filter-variable 4, filter-region 3, path-missing 2, numeric 1, years 1, filter-scenario 1
Rules broken (turns): raw-code 1, em-dash 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| compare-scenarios | 2/6 (33%) | 2/6 (33%) | 229 |
| why-differ | 2/5 (40%) | 2/5 (40%) | 4 |
| study-finding | 10/17 (59%) | 9/17 (53%) | 11 |
| trust | 4/6 (67%) | 4/6 (67%) | 8 |
| define | 9/13 (69%) | 9/13 (69%) | 5 |
| target | 7/9 (78%) | 6/9 (67%) | 238 |
| which-study | 7/9 (78%) | 7/9 (78%) | 7 |
| which-model | 7/9 (78%) | 7/9 (78%) | 9 |
| which-tool | 6/7 (86%) | 6/7 (86%) | 6 |
| rank | 7/8 (88%) | 7/8 (88%) | 220 |
| model-profile | 8/9 (89%) | 8/9 (89%) | 7 |
| number | 20/22 (91%) | 20/22 (91%) | 584 |
| trend | 19/19 (100%) | 19/19 (100%) | 391 |
| compare-models | 7/7 (100%) | 7/7 (100%) | 149 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 398 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 115 |
| study-content | 7/7 (100%) | 7/7 (100%) | 14 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 8 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/1 (0%) | 0/1 (0%) | 7 |
| first | 8/11 (73%) | 8/11 (73%) | 8 |
| utility | 8/11 (73%) | 8/11 (73%) | 248 |
| teacher | 8/11 (73%) | 8/11 (73%) | 7 |
| city | 6/8 (75%) | 6/8 (75%) | 211 |
| phd | 17/22 (77%) | 17/22 (77%) | 8 |
| journalist | 14/18 (78%) | 14/18 (78%) | 219 |
| ngo | 15/18 (83%) | 15/18 (83%) | 44 |
| investor | 11/13 (85%) | 11/13 (85%) | 11 |
| policy | 18/21 (86%) | 18/21 (86%) | 127 |
| officer | 6/7 (86%) | 4/7 (57%) | 20 |
| modeller | 12/13 (92%) | 12/13 (92%) | 113 |
| analyst | 11/11 (100%) | 11/11 (100%) | 414 |

## Failures, worst first

### dev-number-08: How many people will live on Earth in 2050 according to these models?

- Wanted: World population in 2050, about 9 billion
- Got (6 ms): GCAM comes closest to many people live on earth 2050 according these. ⏎ The Global Change Assessment Model (GCAM) is a global integrated assessment model that represents both human and Earth system dynamics. It explores the behaviour and interactions between the energy system, agriculture and land use, the economy and climate. [1]
- **act** not data
- **filter-variable** got nothing; wanted Population
- **filter-region** got nothing; wanted World or WORLD
- **numeric** no stated number lies in 9330 to 9440 million

### dev-number-10: how hot will it get by 2100

- Wanted: Global warming by 2100 across models and scenarios
- Got (9 ms): Under the climate policies already in place, the world warms by about 2.2 to 2.9 °C by 2100 in the models of one study. ⏎ That is the middle result for each case, from a study that ran several models. Keeping national pledges gives lower temperatures than current policies, but the Paris Agreement asks for well below 2 °C. These are model results for given assumptions, not forecasts. [1]
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD

### dev-target-02: Are we on track for 1.5 degrees?

- Wanted: No with current policies: models show more than 1.5 by mid-century
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD

### dev-rank-05: Who pollutes more in 2030, China or the USA?

- Wanted: China, with both figures
- Got (10 ms): IMACLIM-China is developed by Tsinghua University. ⏎ From its page in the model registry [1].
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **years** 2030 not covered

### dev-define-04: difference between primary and final energy

- Wanted: Before and after conversion
- Got (chart, 739 ms): Global primary energy supply in 2050 is about 9% lower under NDC pledges than under current policies. ⏎ Across the six models that cover both, the median is 750 EJ (range 599 to 812) under current policies and 683 (597 to 798) under NDC pledges [1]. Five of the six models give the higher figure under current policies. ⏎ Models differ from each other by more than that, so read the difference with care.
- **act** answered with a data query
- **mentions** final
- **mentions** conver / loss / deliver / consum / user

### dev-compare-scenarios-02: How much difference do the climate pledges make?

- Wanted: Emissions or warming with pledges compared with current policies
- Got (11 ms): No page answers that directly; the closest is from “Post-Glasgow targets”. ⏎ Main findings: Countries' laws fall well short of their Glasgow pledges: 24 to 30 Gt of CO2 a year in 2050 with policies in force before COP26, against 10 to 13 Gt if every pledge is kept. [1]
- **act** not data
- **mentions** current polic

### dev-compare-scenarios-03: What changes for the EU if it goes for net zero instead of current policies?

- Wanted: Net zero against current policies for the EU
- Got (chart, 137 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%.
- **filter-scenario** got PR_WWH_CP, PR_WWH_CP, Current policies; wanted /nze|net.?zero|ltt|lts/
- **mentions** net zero / net-zero

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (4 ms): GCAM and PROMETHEUS are different kinds of model: Partial equilibrium and Energy system model. ⏎ Both cover Energy sources, Energy transformation, Energy storage and Industry. Only GCAM is documented as covering Agriculture, forestry and land use, Land use change and forestry measures and Land-use CO₂ [1].
- **mentions** transport
- **mentions** conservative / supply / efficien / structure / electri

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (chart, 120 ms): The carbon price in the EU rises from $6 to $126 per tonne between 2020 and 2050 under current policies, but models differ widely. ⏎ That is the median of six models [1]. Results for 2050 run from $56 (GEMINI-E3) to $669 per tonne (ICES).
- **act** answered with a data query
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-05: Can circular economy measures cut Europe's need for steel in cars?

- Wanted: Yes, up to about 13% less steel demand, but import dependence hardly changes
- Got (chart, 358 ms): GDP at purchasing power parity in the EU grows by about 51% between 2020 and 2050 under current policies. ⏎ There are no separate numbers for cars, so this covers the whole sector. ⏎ Across seven models, the median goes from $20 to $30 trillion [1]. Results for 2050 run from $24 (ICES) to $39 trillion (NEMESIS).
- **mentions** 13 / 6.6
- **mentions** steel

### dev-study-finding-08: Does more citizen participation change Greece's power system?

- Wanted: Decentralised case needs more capacity, more solar and storage
- Got (chart, 248 ms): Electricity generation in Greece grows by about 27% in E3ME but about eightfold in ICES between 2020 and 2050 under current policies. ⏎ E3ME goes from 0.21 to 0.27 EJ; ICES goes from 0.063 to 0.53 EJ [1]. ⏎ Under NDC pledges the two give 0.22 to 0.53 EJ.
- **mentions** solar / capacity / storage
- **mentions** decentrali / citizen

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 360 ms): The price of oil in Germany rises by about 78% between 2020 and 2050 in the “Where is the world headed, 2021” scenario. ⏎ NEMESIS is the only model in this study that covers this, going from $12 to $21 per GJ [1]. ⏎ In the “Net zero with EU policies” scenario the picture is almost the same.
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-which-study-05: Do you have research on cities and rooftop solar?

- Wanted: Power to the People
- Got (chart, 204 ms): Global solar electricity generation grows about ninefold between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3 to 27 EJ a year [1]. Results for 2050 run from 17 (MUSE) to 52 EJ (GCAM). ⏎ Under NDC pledges the median is higher, at 28 EJ (range 16 to 55).
- **mentions** power to the people
- **path-missing** /results/enclude; offered /results/paris-reinforce/where-is-the-world-headed/policy_questions, /analysis

### dev-which-model-06: power market model for Europe?

- Wanted: EPMM
- Got (chart, 121 ms): Electricity generation in the EU grows by about 40% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 13.4 to 18.7 EJ a year [1]. Results for 2050 run from 15 (NEMESIS) to 78 EJ (ICES).
- **mentions** epmm / psm-eu / euro-calliope / expanse
- **path-missing** /models; offered /results/paris-reinforce/where-is-the-eu-headed/policy_questions, /analysis

### dev-define-06: whats ccs

- Wanted: Carbon capture and storage
- Got (chart, 329 ms): CO2 captured with CCS worldwide grows from almost nothing to 1.6 billion tonnes by 2050 under current policies, but models differ widely. ⏎ That is the median of four models [1]. Results for 2050 run from 0 (GEMINI-E3) to 2.6 billion tonnes (GCAM). ⏎ Under NDC pledges the median is higher, at 2.6 billion tonnes (range 0.39 to 5.1).
- **act** answered with a data query
- **mentions** stor

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (7 ms): PROMETHEUS is an Energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-target-09: do emissions in China go below 5 Gt by 2050 under current policies

- Wanted: Models stay above 5 Gt
- Got (chart, 254 ms): CO2 emissions in China fall to about 8.1 billion tonnes by 2050 under current policies. ⏎ China has no results for this, so these are the models that do. ⏎ That is the median of four models, which run from 6.5 (MUSE) to 9.9 billion tonnes (GEMINI-E3) [1]. The median is 31% lower than in 2020.
- **mentions** 5 billion / 5 gt / 5,000 / 5000

### dev-compare-scenarios-04: what if there is limited CCS in the EU?

- Wanted: The tech-constrained study's limited CCS scenario
- Got (chart, 145 ms): CO2 captured with CCS in the EU grows from almost nothing to 324 million tonnes by 2050 under current policies, but models differ widely. ⏎ That is the median of six models [1]. Results for 2050 run from 0 (GEMINI-E3) to 871 million tonnes (GCAM).
- **mentions** tech-constrained / limited / limits / limccs

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 426 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1]. All figures come from E3ME.
- **mentions** decentrali

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (4 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (chart, 246 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ There are no separate numbers for cement, so this covers the whole sector. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3). ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **mentions** 60% / 820 / cost / investment

### dev-study-finding-09: how much mitigation can forests deliver?

- Wanted: 738 to 1394 Mt CO2 a year, depending on constraints
- Got (8 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** forest

### dev-which-study-09: whats the newest research about energy security

- Wanted: Resilience related studies
- Got (chart, 232 ms): Global final energy use grows by about 39% between 2020 and 2050 under current policies. ⏎ Across six models, the median goes from 390 to 544 EJ a year [1]. Results for 2050 run from 441 (MUSE) to 601 EJ (ICES). ⏎ Under NDC pledges the median is lower, at 508 EJ (range 440 to 583).
- **mentions** resilien / security / import

### dev-which-tool-03: where can i compare countries' climate pledges

- Wanted: NDC explorer tools or Climate Watch
- Got (6 ms): Current policies keeps only the climate policies already in place, NDC adds countries' pledges, and net zero reaches a set end point. ⏎ A baseline is the reference to compare with, and studies differ on whether it includes policies already in force. NDC scenarios follow the pledges made under the Paris Agreement, mostly for 2030. [1]
- **act** not tools

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (7 ms): OSeMOSYS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-define-02: explain net zero like I'm 12

- Wanted: Plain words: what goes in equals what is taken out
- Got (5 ms): 4 studies fit Net zero; start with “Index decomposition analysis”. ⏎ An assessment of current policy and net-zero emissions scenarios through an index decomposition and sectoral benchmarking exercise
- **mentions** balance / remov / take / absorb

### dev-define-13: what's an exajoule in normal terms

- Wanted: A unit of energy, with a comparison
- Got (9 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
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
- Got (285 ms): PARIS REINFORCE has 6 published studies on IAM PARIS: Where is the world headed?; Where is the EU headed?; Index decomposition analysis; COVID recovery packages; Post-Glasgow targets; EU path to net zero. ⏎ Its 16 models: 42, ALADIN, CONTO, E3ME 6.1, E4SMA-EU-TIMES 1.0, FORECAST, GCAM, GEMINI-E3, ICES-XPS 1.0, MAPLE, MARKAL-India, MUSE, NATEM, NEMESIS 5.0, TIAM_Grantham, TIMES-CAC. It received European Union funding 
- **mentions** 2.47 / price relief / low-carbon

### dev-study-finding-16: is solar on your own roof worth it in Aalborg or Copenhagen?

- Wanted: Payback times from Power to the People
- Got (chart, 211 ms): Global solar electricity generation grows about ninefold between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3 to 27 EJ a year [1]. Results for 2050 run from 17 (MUSE) to 52 EJ (GCAM). ⏎ Under NDC pledges the median is higher, at 28 EJ (range 16 to 55).
- **mentions** payback / net metering / profit

### dev-target-07: is fit for 55 achieved in the scenarios

- Wanted: Whether the EU reaches 55% below 1990 by 2030, or which studies look at it
- Got (20 ms): However, here EU emissions reductions are achieved with emissions constraints, and no inclusion of the current climate policies, allowing the models to choose the cost-optimal pathway to reduce emissions. ⏎ For other global regions, the same scenario protocol from the NDC_LTT is modelled, including both current climate policies and emissions targets. [1]
- **raw-code** NDC_LTT

### dev-study-finding-11: Port of Rotterdam decarbonisation: what are the side effects?

- Wanted: Climate impact falls but critical materials such as lithium and iridium rise
- Got (6 ms): This trajectory is mainly driven by the fall in production volume and the higher share of recycled metal supply assumed in the background database. ⏎ The assessment does not separate these two effects. Charts 4 and 5 — "Cutting carbon raises demand for the metals that make it possible" Two panels: lithium extraction and iridium extraction, kg per year, 2025–2050, stacked by product. [1]
- **em-dash** 
