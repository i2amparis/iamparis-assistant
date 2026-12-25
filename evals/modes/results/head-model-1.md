# head-model-1

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 15:14 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 157/165 (95%) |
| ... and keep every rule | 157/165 (95%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 2610 ms, 90% within 8927 ms |

Not what was asked (turns): mentions 8
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 3/5 (60%) | 3/5 (60%) | 5 |
| study-finding | 14/17 (82%) | 14/17 (82%) | 8532 |
| compare-scenarios | 5/6 (83%) | 5/6 (83%) | 1864 |
| which-model | 8/9 (89%) | 8/9 (89%) | 1008 |
| model-profile | 8/9 (89%) | 8/9 (89%) | 1734 |
| number | 22/22 (100%) | 22/22 (100%) | 2315 |
| trend | 19/19 (100%) | 19/19 (100%) | 4078 |
| target | 9/9 (100%) | 9/9 (100%) | 3697 |
| rank | 8/8 (100%) | 8/8 (100%) | 2369 |
| compare-models | 7/7 (100%) | 7/7 (100%) | 2587 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 2507 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 2612 |
| study-content | 7/7 (100%) | 7/7 (100%) | 2863 |
| which-study | 9/9 (100%) | 9/9 (100%) | 2445 |
| which-tool | 7/7 (100%) | 7/7 (100%) | 941 |
| define | 13/13 (100%) | 13/13 (100%) | 6086 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 6 |
| trust | 6/6 (100%) | 6/6 (100%) | 4 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/1 (0%) | 0/1 (0%) | 4 |
| city | 7/8 (88%) | 7/8 (88%) | 5844 |
| policy | 19/21 (90%) | 19/21 (90%) | 2610 |
| utility | 10/11 (91%) | 10/11 (91%) | 2369 |
| phd | 20/22 (91%) | 20/22 (91%) | 2829 |
| modeller | 12/13 (92%) | 12/13 (92%) | 2587 |
| journalist | 18/18 (100%) | 18/18 (100%) | 3184 |
| first | 11/11 (100%) | 11/11 (100%) | 525 |
| investor | 13/13 (100%) | 13/13 (100%) | 4078 |
| analyst | 11/11 (100%) | 11/11 (100%) | 2524 |
| teacher | 11/11 (100%) | 11/11 (100%) | 2092 |
| ngo | 18/18 (100%) | 18/18 (100%) | 3697 |
| officer | 7/7 (100%) | 7/7 (100%) | 4718 |

## Failures, worst first

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 2022 ms): The price of oil in Germany rises by about 78% between 2020 and 2050 in the “Where is the world headed, 2021” scenario. ⏎ This study has no “chemical recycling” or “stock” scenario for this, so its main ones are shown. ⏎ NEMESIS is the only model in this study that covers this, going from $12 to $21 per GJ [1]. ⏎ In the “Net zero with EU policies” scenario the picture is almost the same.
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (4 ms): PROMETHEUS is an Energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 1909 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1]. All figures come from E3ME.
- **mentions** decentrali

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (5 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (4239 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (16236 ms): Without pipelines, Poland spends more and produces less. ⏎ Then it drops to 4.8 Mt in 2040 while domestic clinker use stays at 7.3 Mt [1].
- **mentions** 60% / 820 / cost / investment

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (7 ms): OSeMOSYS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-study-finding-16: is solar on your own roof worth it in Aalborg or Copenhagen?

- Wanted: Payback times from Power to the People
- Got (7279 ms): In Aalborg, home solar panels pay for themselves in 1.6 to 3.4 years. ⏎ In Copenhagen, home solar panels pay for themselves in 1.9 to 4.3 years [1].
- **mentions** payback / net metering / profit
