# v2-dev-7-1

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 04:39 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 155/165 (94%) |
| ... and keep every rule | 155/165 (94%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 6057 ms, 90% within 26793 ms |

Not what was asked (turns): mentions 8, act 2, filter-variable 2, filter-region 2, years 1
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 2/5 (40%) | 2/5 (40%) | 4 |
| compare-scenarios | 5/6 (83%) | 5/6 (83%) | 7943 |
| study-finding | 15/17 (88%) | 15/17 (88%) | 16867 |
| which-model | 8/9 (89%) | 8/9 (89%) | 4972 |
| model-profile | 8/9 (89%) | 8/9 (89%) | 6252 |
| trend | 18/19 (95%) | 18/19 (95%) | 5476 |
| number | 21/22 (95%) | 21/22 (95%) | 4062 |
| target | 9/9 (100%) | 9/9 (100%) | 5928 |
| rank | 8/8 (100%) | 8/8 (100%) | 6961 |
| compare-models | 7/7 (100%) | 7/7 (100%) | 6883 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 6356 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 5091 |
| study-content | 7/7 (100%) | 7/7 (100%) | 7312 |
| which-study | 9/9 (100%) | 9/9 (100%) | 7918 |
| which-tool | 7/7 (100%) | 7/7 (100%) | 6353 |
| define | 13/13 (100%) | 13/13 (100%) | 18772 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 4 |
| trust | 6/6 (100%) | 6/6 (100%) | 3 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/1 (0%) | 0/1 (0%) | 5 |
| officer | 6/7 (86%) | 6/7 (86%) | 24271 |
| utility | 10/11 (91%) | 10/11 (91%) | 5127 |
| phd | 20/22 (91%) | 20/22 (91%) | 6588 |
| investor | 12/13 (92%) | 12/13 (92%) | 6421 |
| modeller | 12/13 (92%) | 12/13 (92%) | 6883 |
| journalist | 17/18 (94%) | 17/18 (94%) | 5896 |
| ngo | 17/18 (94%) | 17/18 (94%) | 6531 |
| policy | 20/21 (95%) | 20/21 (95%) | 5532 |
| first | 11/11 (100%) | 11/11 (100%) | 197 |
| analyst | 11/11 (100%) | 11/11 (100%) | 5476 |
| teacher | 11/11 (100%) | 11/11 (100%) | 6201 |
| city | 8/8 (100%) | 8/8 (100%) | 6398 |

## Failures, worst first

### dev-trend-17: What happens to employment in the EU?

- Wanted: Models disagree or change little
- Got (4 ms): Models disagree on GDP, but the two that report jobs find that today's EU climate policies raise employment a little or more in the long run. ⏎ Two models (GEMINI-E3 and ICES) show a loss of GDP compared with no policy, NEMESIS shows almost no effect, and E3ME shows a gain. NEMESIS and E3ME both find a positive effect on total employment. The difference comes from how each model describes the economy.
- **act** not data
- **filter-variable** got nothing; wanted Employment
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered

### dev-number-10: how hot will it get by 2100

- Wanted: Global warming by 2100 across models and scenarios
- Got (6 ms): No: under the policies already in place, warming reaches about 2.2 to 2.9 °C by 2100 in the models used here. ⏎ That is the middle result for each case, from a study that ran several models. Keeping national pledges gives lower temperatures than current policies, but the Paris Agreement asks for well below 2 °C. These are model results for given assumptions, not forecasts.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD

### dev-study-finding-10: is green iron trade worth it?

- Wanted: Saves 2.2 to 3.9% of steel production cost; 12 to 21% of steel from traded iron
- Got (12870 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** steel
- **mentions** 3.9 / 2.2 / cost / 12

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (5 ms): PROMETHEUS is an Energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 8540 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1].
- **mentions** decentrali

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (15562 ms): No page answers that directly; the closest is from “Global impacts of NDCs”. ⏎ Impacts of NDCs and LTTs: Buildings sector: Global CO2 emissions from buildings sector will experience a 12% reduction in the GCAM model in 2030 (in the NDC constrained scenarios relative to CP) and a more substantial 17% in PROMETHEUS due to the more holistic representation of several energy efficiency options such as building retrofits t
- **mentions** transport

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (4 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (15668 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (6 ms): OSeMOSYS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-study-finding-13: where did all the covid recovery money go?

- Wanted: The insight page: 2.47 trillion dollars, price relief the largest category
- Got (4 ms): Solar power: the best packages for jobs and emission cuts put over half of their clean energy money into it, and over a tenth into onshore wind. ⏎ The rest depends on the country, on whether jobs or emissions come first, and on the model. In the EU, well spent recovery money could close 7% to 48% of the gap to the 2030 CO2 target and offset up to about 9% of the jobs lost in the pandemic.
- **mentions** 2.47 / price relief / low-carbon
