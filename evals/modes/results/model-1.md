# model-1

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 02:40 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 155/165 (94%) |
| ... and keep every rule | 154/165 (93%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 1555 ms, 90% within 8391 ms |

Not what was asked (turns): mentions 10
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 2/5 (40%) | 2/5 (40%) | 3 |
| study-finding | 13/17 (76%) | 13/17 (76%) | 8238 |
| compare-scenarios | 5/6 (83%) | 5/6 (83%) | 1323 |
| which-model | 8/9 (89%) | 8/9 (89%) | 1780 |
| model-profile | 8/9 (89%) | 8/9 (89%) | 1986 |
| number | 22/22 (100%) | 22/22 (100%) | 1463 |
| trend | 19/19 (100%) | 19/19 (100%) | 1156 |
| target | 9/9 (100%) | 8/9 (89%) | 1570 |
| rank | 8/8 (100%) | 8/8 (100%) | 1424 |
| compare-models | 7/7 (100%) | 7/7 (100%) | 1185 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 1233 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 2457 |
| study-content | 7/7 (100%) | 7/7 (100%) | 2208 |
| which-study | 9/9 (100%) | 9/9 (100%) | 2470 |
| which-tool | 7/7 (100%) | 7/7 (100%) | 1630 |
| define | 13/13 (100%) | 13/13 (100%) | 6425 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 3 |
| trust | 6/6 (100%) | 6/6 (100%) | 3 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/1 (0%) | 0/1 (0%) | 3 |
| phd | 18/22 (82%) | 18/22 (82%) | 2122 |
| policy | 19/21 (90%) | 19/21 (90%) | 1233 |
| utility | 10/11 (91%) | 10/11 (91%) | 1584 |
| investor | 12/13 (92%) | 12/13 (92%) | 1963 |
| modeller | 12/13 (92%) | 12/13 (92%) | 1581 |
| journalist | 18/18 (100%) | 18/18 (100%) | 1309 |
| first | 11/11 (100%) | 11/11 (100%) | 1156 |
| analyst | 11/11 (100%) | 11/11 (100%) | 1395 |
| teacher | 11/11 (100%) | 11/11 (100%) | 1202 |
| ngo | 18/18 (100%) | 18/18 (100%) | 1630 |
| officer | 7/7 (100%) | 6/7 (86%) | 2894 |
| city | 8/8 (100%) | 8/8 (100%) | 2514 |

## Failures, worst first

### dev-study-finding-10: is green iron trade worth it?

- Wanted: Saves 2.2 to 3.9% of steel production cost; 12 to 21% of steel from traded iron
- Got (3096 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** steel
- **mentions** 3.9 / 2.2 / cost / 12

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 2122 ms): The price of oil in Germany rises by about 78% between 2020 and 2050 in the “Where is the world headed, 2021” scenario. ⏎ This study has no “chemical recycling” or “stock” scenario for this, so its main ones are shown. ⏎ It is the only model that covers this, going from $12 to $21 per GJ [1]. ⏎ In the “Net zero with EU policies” scenario the picture is almost the same.
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (3 ms): PROMETHEUS is an Energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 1076 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1].
- **mentions** decentrali

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (4081 ms): No page answers that directly; the closest is from “Global impacts of NDCs”. ⏎ Impacts of NDCs and LTTs: Buildings sector: Global CO2 emissions from buildings sector will experience a 12% reduction in the GCAM model in 2030 (in the NDC constrained scenarios relative to CP) and a more substantial 17% in PROMETHEUS due to the more holistic representation of several energy efficiency options such as building retrofits t
- **mentions** transport

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (3 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (3772 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (8238 ms): No page answers that directly; the closest is from “Decarbonising the Polish cement sector”. ⏎ Without pipelines, Poland spends more and produces less: Polish output holds near 9 Mt through 2035 against stable cement demand of 13 Mt. [1]
- **mentions** 60% / 820 / cost / investment

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (6 ms): OSeMOSYS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-study-finding-15: Which policy questions did stakeholders bring to IAM COMPACT?

- Wanted: The policy catalogue: 69 questions, 55 covered by at least two models
- Got (3059 ms): An integrated assessment model combines knowledge from several domains, typically the economy, energy system, land use, emissions and climate, in one consistent framework. ⏎ IAMs produce scenarios that are conditional on their assumptions, not predictions. [1]
- **mentions** 69 / policy question / catalogue / stakeholder

### dev-target-07: is fit for 55 achieved in the scenarios

- Wanted: Whether the EU reaches 55% below 1990 by 2030, or which studies look at it
- Got (4921 ms): The scenarios compare the EU when achieving emissions targets for the NDC and long-term target between a pathway including current climate policies and a cost-optimal pathway. ⏎ The scenarios do not show Fit-for-55 being achieved; instead, they compare the cost-optimal pathway to the NDC_LTT scenario [1].
- **raw-code** NDC_LTT
