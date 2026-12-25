# v2-dev-8-1

Set `dev` against http://127.0.0.1:8794/api, 2026-12-25 15:37 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 153/165 (93%) |
| ... and keep every rule | 153/165 (93%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 1999 ms, 90% within 6162 ms |

Not what was asked (turns): mentions 12
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 2/5 (40%) | 2/5 (40%) | 4 |
| which-model | 6/9 (67%) | 6/9 (67%) | 770 |
| study-finding | 14/17 (82%) | 14/17 (82%) | 7560 |
| compare-scenarios | 5/6 (83%) | 5/6 (83%) | 2515 |
| trust | 5/6 (83%) | 5/6 (83%) | 3 |
| model-profile | 8/9 (89%) | 8/9 (89%) | 1262 |
| number | 22/22 (100%) | 22/22 (100%) | 1798 |
| trend | 19/19 (100%) | 19/19 (100%) | 1922 |
| target | 9/9 (100%) | 9/9 (100%) | 2239 |
| rank | 8/8 (100%) | 8/8 (100%) | 2584 |
| compare-models | 7/7 (100%) | 7/7 (100%) | 2622 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 1895 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 2881 |
| study-content | 7/7 (100%) | 7/7 (100%) | 2305 |
| which-study | 9/9 (100%) | 9/9 (100%) | 1543 |
| which-tool | 7/7 (100%) | 7/7 (100%) | 696 |
| define | 13/13 (100%) | 13/13 (100%) | 5010 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 4 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/1 (0%) | 0/1 (0%) | 8 |
| city | 6/8 (75%) | 6/8 (75%) | 2545 |
| phd | 19/22 (86%) | 19/22 (86%) | 2625 |
| policy | 19/21 (90%) | 19/21 (90%) | 1879 |
| utility | 10/11 (91%) | 10/11 (91%) | 1857 |
| investor | 12/13 (92%) | 12/13 (92%) | 2239 |
| modeller | 12/13 (92%) | 12/13 (92%) | 2031 |
| ngo | 17/18 (94%) | 17/18 (94%) | 2453 |
| journalist | 18/18 (100%) | 18/18 (100%) | 1931 |
| first | 11/11 (100%) | 11/11 (100%) | 296 |
| analyst | 11/11 (100%) | 11/11 (100%) | 1839 |
| teacher | 11/11 (100%) | 11/11 (100%) | 1922 |
| officer | 7/7 (100%) | 7/7 (100%) | 6126 |

## Failures, worst first

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 3837 ms): The price of oil in Germany rises by about 78% between 2020 and 2050 in the “Where is the world headed, 2021” scenario. ⏎ NEMESIS is the only model in this study that covers this, going from $12 to $21 per GJ [1]. ⏎ In the “Net zero with EU policies” scenario the picture is almost the same.
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (8 ms): PROMETHEUS is an energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 2515 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1]. All figures come from E3ME.
- **mentions** decentrali

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (4422 ms): No page answers that directly; the closest is from “Global impacts of NDCs”. ⏎ Impacts of NDCs and LTTs: Buildings sector: Global CO2 emissions from buildings sector will experience a 12% reduction in the GCAM model in 2030 (in the NDC constrained scenarios relative to CP) and a more substantial 17% in PROMETHEUS due to the more holistic representation of several energy efficiency options such as building retrofits t
- **mentions** transport

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (3 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (4509 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (13881 ms): Without pipelines, Poland spends more and produces less. ⏎ Then it drops to 4.8 Mt in 2040 while domestic clinker use stays at 7.3 Mt [1].
- **mentions** 60% / 820 / cost / investment

### dev-which-model-01: Which model can look at rooftop PV adoption by households?

- Wanted: ATOM
- Got (925 ms): IAM PARIS documents 70 models. ⏎ The largest groups are Energy System (8), Sectoral Focus (4) and General Equilibrium (4). These four appear in many of the studies.
- **mentions** atom

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (8 ms): OSeMOSYS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-which-model-05: is there a model for sea level rise and coasts

- Wanted: DIVA
- Got (777 ms): IAM PARIS documents 70 models. ⏎ The largest groups are Energy System (8), Sectoral Focus (4) and General Equilibrium (4). These four appear in many of the studies.
- **mentions** diva

### dev-trust-03: how reliable are projections to 2100

- Wanted: Uncertainty grows; use ranges
- Got (2731 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** uncertain / range / assum / not forecast

### dev-study-finding-16: is solar on your own roof worth it in Aalborg or Copenhagen?

- Wanted: Payback times from Power to the People
- Got (6034 ms): In Aalborg, home solar panels pay for themselves in 1.6 to 3.4 years. ⏎ In Copenhagen, home solar panels pay for themselves in 1.9 to 4.3 years [1].
- **mentions** payback / net metering / profit
