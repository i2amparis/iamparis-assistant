# v2-dev-5-1

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 02:14 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 153/165 (93%) |
| ... and keep every rule | 153/165 (93%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 1302 ms, 90% within 4615 ms |

Not what was asked (turns): mentions 12
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 1/5 (20%) | 1/5 (20%) | 2723 |
| read-chart | 3/4 (75%) | 3/4 (75%) | 3 |
| study-finding | 13/17 (76%) | 13/17 (76%) | 5207 |
| which-model | 7/9 (78%) | 7/9 (78%) | 579 |
| compare-scenarios | 5/6 (83%) | 5/6 (83%) | 1017 |
| number | 22/22 (100%) | 22/22 (100%) | 1437 |
| trend | 19/19 (100%) | 19/19 (100%) | 1280 |
| target | 9/9 (100%) | 9/9 (100%) | 1307 |
| rank | 8/8 (100%) | 8/8 (100%) | 1330 |
| compare-models | 7/7 (100%) | 7/7 (100%) | 1555 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 1126 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 885 |
| study-content | 7/7 (100%) | 7/7 (100%) | 1436 |
| which-study | 9/9 (100%) | 9/9 (100%) | 769 |
| which-tool | 7/7 (100%) | 7/7 (100%) | 561 |
| model-profile | 9/9 (100%) | 9/9 (100%) | 886 |
| define | 13/13 (100%) | 13/13 (100%) | 1963 |
| trust | 6/6 (100%) | 6/6 (100%) | 6 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 9/11 (82%) | 9/11 (82%) | 1316 |
| phd | 18/22 (82%) | 18/22 (82%) | 1433 |
| modeller | 11/13 (85%) | 11/13 (85%) | 1436 |
| policy | 19/21 (90%) | 19/21 (90%) | 1007 |
| utility | 10/11 (91%) | 10/11 (91%) | 1077 |
| investor | 12/13 (92%) | 12/13 (92%) | 1560 |
| journalist | 18/18 (100%) | 18/18 (100%) | 1118 |
| first | 11/11 (100%) | 11/11 (100%) | 1014 |
| analyst | 11/11 (100%) | 11/11 (100%) | 1443 |
| ngo | 18/18 (100%) | 18/18 (100%) | 1487 |
| officer | 7/7 (100%) | 7/7 (100%) | 2905 |
| city | 8/8 (100%) | 8/8 (100%) | 1201 |
| partner | 1/1 (100%) | 1/1 (100%) | 5765 |

## Failures, worst first

### dev-study-finding-10: is green iron trade worth it?

- Wanted: Saves 2.2 to 3.9% of steel production cost; 12 to 21% of steel from traded iron
- Got (2318 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** steel
- **mentions** 3.9 / 2.2 / cost / 12

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 2054 ms): The price of oil in Germany rises by about 78% between 2020 and 2050 in the “Where is the world headed, 2021” scenario. ⏎ This study has no “chemical recycling” or “stock” scenario for this, so its main ones are shown. ⏎ It is the only model that covers this, going from $12 to $21 per GJ [1]. ⏎ In the “Net zero with EU policies” scenario the picture is almost the same.
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 871 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1].
- **mentions** decentrali

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (2194 ms): No page answers that directly; the closest is from “Global impacts of NDCs”. ⏎ Impacts of NDCs and LTTs: Buildings sector: Global CO2 emissions from buildings sector will experience a 12% reduction in the GCAM model in 2030 (in the NDC constrained scenarios relative to CP) and a more substantial 17% in PROMETHEUS due to the more holistic representation of several energy efficiency options such as building retrofits t
- **mentions** transport

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (3740 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-04: If scientists all use the same data why isn't there one answer

- Wanted: Plain-language reason models differ
- Got (4140 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** assum / differ / structure / represent / own way

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (2723 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (7991 ms): No page answers that directly; the closest is from “Decarbonising the Polish cement sector”. ⏎ Without pipelines, Poland spends more and produces less: Polish output holds near 9 Mt through 2035 against stable cement demand of 13 Mt. [1]
- **mentions** 60% / 820 / cost / investment

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (603 ms): OSeMOSYS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-which-model-04: open source models on the platform

- Wanted: OSeMOSYS, GCAM, OPEN-PROM, Calliope...
- Got (3 ms): The team publishes code on GitHub under i2amparis, each repository with its own licence. ⏎ Repositories there include tools for checking and displaying model results. The site does not say that every part of the platform is open source, so ask the team about a part you do not find.
- **mentions** osemosys / gcam / open-prom / calliope / omnia

### dev-read-chart-03: Why are there so many lines on the graph

- Wanted: Each line is a model or scenario
- Got (3 ms): The line is the median of the models, and the band runs from the lowest to the highest model. ⏎ A wide band means the models disagree. It is not a margin of error or a probability. With a single model there is no band.
- **mentions** each

### dev-study-finding-15: Which policy questions did stakeholders bring to IAM COMPACT?

- Wanted: The policy catalogue: 69 questions, 55 covered by at least two models
- Got (796 ms): An integrated assessment model combines knowledge from several domains, typically the economy, energy system, land use, emissions and climate, in one consistent framework. ⏎ IAMs produce scenarios that are conditional on their assumptions, not predictions. [1]
- **mentions** 69 / policy question / catalogue / stakeholder
