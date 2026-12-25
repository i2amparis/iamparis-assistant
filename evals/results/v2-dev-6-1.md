# v2-dev-6-1

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 04:15 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 155/165 (94%) |
| ... and keep every rule | 155/165 (94%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 1259 ms, 90% within 4377 ms |

Not what was asked (turns): mentions 10
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 2/5 (40%) | 2/5 (40%) | 3 |
| study-finding | 13/17 (76%) | 13/17 (76%) | 5550 |
| compare-scenarios | 5/6 (83%) | 5/6 (83%) | 1175 |
| which-model | 8/9 (89%) | 8/9 (89%) | 514 |
| model-profile | 8/9 (89%) | 8/9 (89%) | 494 |
| number | 22/22 (100%) | 22/22 (100%) | 1388 |
| trend | 19/19 (100%) | 19/19 (100%) | 1182 |
| target | 9/9 (100%) | 9/9 (100%) | 1725 |
| rank | 8/8 (100%) | 8/8 (100%) | 1535 |
| compare-models | 7/7 (100%) | 7/7 (100%) | 1259 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 1155 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 1090 |
| study-content | 7/7 (100%) | 7/7 (100%) | 1389 |
| which-study | 9/9 (100%) | 9/9 (100%) | 1509 |
| which-tool | 7/7 (100%) | 7/7 (100%) | 529 |
| define | 13/13 (100%) | 13/13 (100%) | 1720 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 3 |
| trust | 6/6 (100%) | 6/6 (100%) | 5 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/1 (0%) | 0/1 (0%) | 5 |
| phd | 18/22 (82%) | 18/22 (82%) | 1538 |
| policy | 19/21 (90%) | 19/21 (90%) | 1241 |
| utility | 10/11 (91%) | 10/11 (91%) | 1218 |
| investor | 12/13 (92%) | 12/13 (92%) | 1368 |
| modeller | 12/13 (92%) | 12/13 (92%) | 1221 |
| journalist | 18/18 (100%) | 18/18 (100%) | 1347 |
| first | 11/11 (100%) | 11/11 (100%) | 193 |
| analyst | 11/11 (100%) | 11/11 (100%) | 1187 |
| teacher | 11/11 (100%) | 11/11 (100%) | 1033 |
| ngo | 18/18 (100%) | 18/18 (100%) | 1655 |
| officer | 7/7 (100%) | 7/7 (100%) | 2508 |
| city | 8/8 (100%) | 8/8 (100%) | 1161 |

## Failures, worst first

### dev-study-finding-10: is green iron trade worth it?

- Wanted: Saves 2.2 to 3.9% of steel production cost; 12 to 21% of steel from traded iron
- Got (1306 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** steel
- **mentions** 3.9 / 2.2 / cost / 12

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 2065 ms): The price of oil in Germany rises by about 78% between 2020 and 2050 in the “Where is the world headed, 2021” scenario. ⏎ This study has no “chemical recycling” or “stock” scenario for this, so its main ones are shown. ⏎ It is the only model that covers this, going from $12 to $21 per GJ [1]. ⏎ In the “Net zero with EU policies” scenario the picture is almost the same.
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (5 ms): PROMETHEUS is an Energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 819 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1].
- **mentions** decentrali

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (2580 ms): No page answers that directly; the closest is from “Global impacts of NDCs”. ⏎ Impacts of NDCs and LTTs: Buildings sector: Global CO2 emissions from buildings sector will experience a 12% reduction in the GCAM model in 2030 (in the NDC constrained scenarios relative to CP) and a more substantial 17% in PROMETHEUS due to the more holistic representation of several energy efficiency options such as building retrofits t
- **mentions** transport

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (3 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (2597 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (7767 ms): If CO2 pipelines are delayed, Poland spends more and produces less. ⏎ By 2040, output holds near 9 Mt against stable cement demand of 13 Mt. Then it drops to 4.8 Mt in 2040 while domestic clinker use stays at 7.3 Mt [1].
- **mentions** 60% / 820 / cost / investment

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (4 ms): OSeMOSYS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-study-finding-15: Which policy questions did stakeholders bring to IAM COMPACT?

- Wanted: The policy catalogue: 69 questions, 55 covered by at least two models
- Got (1860 ms): An integrated assessment model combines knowledge from several domains, typically the economy, energy system, land use, emissions and climate, in one consistent framework. ⏎ IAMs produce scenarios that are conditional on their assumptions, not predictions. [1]
- **mentions** 69 / policy question / catalogue / stakeholder
