# fixed-nomodel-1

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 15:22 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 151/165 (92%) |
| ... and keep every rule | 150/165 (91%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 37 ms, 90% within 478 ms |

Not what was asked (turns): mentions 12, act 2, path-missing 2, filter-scenario 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 2/5 (40%) | 2/5 (40%) | 4 |
| compare-scenarios | 4/6 (67%) | 4/6 (67%) | 186 |
| which-model | 7/9 (78%) | 7/9 (78%) | 7 |
| define | 11/13 (85%) | 11/13 (85%) | 9 |
| which-tool | 6/7 (86%) | 6/7 (86%) | 6 |
| study-finding | 15/17 (88%) | 15/17 (88%) | 9 |
| which-study | 8/9 (89%) | 8/9 (89%) | 7 |
| model-profile | 8/9 (89%) | 8/9 (89%) | 7 |
| number | 22/22 (100%) | 22/22 (100%) | 548 |
| trend | 19/19 (100%) | 19/19 (100%) | 394 |
| target | 9/9 (100%) | 8/9 (89%) | 214 |
| rank | 8/8 (100%) | 8/8 (100%) | 341 |
| compare-models | 7/7 (100%) | 7/7 (100%) | 105 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 290 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 88 |
| study-content | 7/7 (100%) | 7/7 (100%) | 8 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 7 |
| trust | 6/6 (100%) | 6/6 (100%) | 7 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/1 (0%) | 0/1 (0%) | 5 |
| utility | 9/11 (82%) | 9/11 (82%) | 116 |
| phd | 18/22 (82%) | 18/22 (82%) | 8 |
| ngo | 15/18 (83%) | 15/18 (83%) | 19 |
| city | 7/8 (88%) | 7/8 (88%) | 198 |
| first | 10/11 (91%) | 10/11 (91%) | 6 |
| modeller | 12/13 (92%) | 12/13 (92%) | 94 |
| policy | 20/21 (95%) | 20/21 (95%) | 14 |
| journalist | 18/18 (100%) | 18/18 (100%) | 200 |
| investor | 13/13 (100%) | 13/13 (100%) | 12 |
| analyst | 11/11 (100%) | 11/11 (100%) | 397 |
| teacher | 11/11 (100%) | 11/11 (100%) | 237 |
| officer | 7/7 (100%) | 6/7 (86%) | 9 |

## Failures, worst first

### dev-compare-scenarios-03: What changes for the EU if it goes for net zero instead of current policies?

- Wanted: Net zero against current policies for the EU
- Got (chart, 90 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Only the current policies scenario has results here, so there is nothing to set it against. Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%.
- **filter-scenario** got PR_WWH_CP, PR_WWH_CP, Current policies; wanted /nze|net.?zero|ltt|lts/
- **mentions** net zero / net-zero

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (5 ms): GCAM and PROMETHEUS are different kinds of model: Partial equilibrium and Energy system model. ⏎ Both cover Energy sources, Energy transformation, Energy storage and Industry. Only GCAM is documented as covering Agriculture, forestry and land use, Land use change and forestry measures and Land-use CO₂ [1].
- **mentions** transport
- **mentions** conservative / supply / efficien / structure / electri

### dev-which-study-05: Do you have research on cities and rooftop solar?

- Wanted: Power to the People
- Got (chart, 198 ms): Global solar electricity generation grows about ninefold between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3 to 27 EJ a year [1]. Results for 2050 run from 17 (MUSE) to 52 EJ (GCAM). ⏎ Under NDC pledges the median is higher, at 28 EJ (range 16 to 55).
- **mentions** power to the people
- **path-missing** /results/enclude; offered /results/paris-reinforce/where-is-the-world-headed/policy_questions, /analysis

### dev-which-model-06: power market model for Europe?

- Wanted: EPMM
- Got (chart, 104 ms): Electricity generation in the EU grows by about 40% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 13.4 to 18.7 EJ a year [1]. Results for 2050 run from 15 (NEMESIS) to 78 EJ (ICES).
- **mentions** epmm / psm-eu / euro-calliope / expanse
- **path-missing** /models; offered /results/paris-reinforce/where-is-the-eu-headed/policy_questions, /analysis

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (5 ms): PROMETHEUS is an Energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 292 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1]. All figures come from E3ME.
- **mentions** decentrali

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (3 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (chart, 94 ms): Under current policies, all six models show the carbon price in the EU rising by 2050, but they are far apart on how much. ⏎ In 2050, GEMINI-E3 is lowest at $56 per tonne and ICES highest at $669 per tonne, 12 times as much [1]. The median of the six is $126 per tonne. ⏎ Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.
- **act** answered with a data query

### dev-study-finding-09: how much mitigation can forests deliver?

- Wanted: 738 to 1394 Mt CO2 a year, depending on constraints
- Got (8 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** forest

### dev-which-tool-03: where can i compare countries' climate pledges

- Wanted: NDC explorer tools or Climate Watch
- Got (7 ms): Current policies keeps only the climate policies already in place, NDC adds countries' pledges, and net zero reaches a set end point. ⏎ A baseline is the reference to compare with, and studies differ on whether it includes policies already in force. NDC scenarios follow the pledges made under the Paris Agreement, mostly for 2030. [1]
- **act** not tools

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (7 ms): OSeMOSYS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-define-04: difference between primary and final energy

- Wanted: Before and after conversion
- Got (10 ms): No page answers that directly; the closest is from “Primary energy”. ⏎ primary energy: Primary energy is energy embodied in natural resources (coal, oil, gas, uranium, biomass, renewable flows) before any conversion. In IAM PARIS it is reported as the variable family `Primary Energy`, usually in EJ/yr. [1]
- **mentions** final

### dev-define-13: what's an exajoule in normal terms

- Wanted: A unit of energy, with a comparison
- Got (8 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** twh / 278 / kwh / 10^18 / quintillion / billion

### dev-study-finding-13: where did all the covid recovery money go?

- Wanted: The insight page: 2.47 trillion dollars, price relief the largest category
- Got (8 ms): PARIS REINFORCE has 6 published studies on IAM PARIS: Where is the world headed?; Where is the EU headed?; Index decomposition analysis; COVID recovery packages; Post-Glasgow targets; EU path to net zero. ⏎ Its 16 models: 42, ALADIN, CONTO, E3ME 6.1, E4SMA-EU-TIMES 1.0, FORECAST, GCAM, GEMINI-E3, ICES-XPS 1.0, MAPLE, MARKAL-India, MUSE, NATEM, NEMESIS 5.0, TIAM_Grantham, TIMES-CAC. It received European Union funding 
- **mentions** 2.47 / price relief / low-carbon

### dev-target-07: is fit for 55 achieved in the scenarios

- Wanted: Whether the EU reaches 55% below 1990 by 2030, or which studies look at it
- Got (6 ms): However, here EU emissions reductions are achieved with emissions constraints, and no inclusion of the current climate policies, allowing the models to choose the cost-optimal pathway to reduce emissions. ⏎ For other global regions, the same scenario protocol from the NDC_LTT is modelled, including both current climate policies and emissions targets. [1]
- **raw-code** NDC_LTT
