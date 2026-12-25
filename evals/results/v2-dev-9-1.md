# v2-dev-9-1

Set `dev` against http://127.0.0.1:8794/api, 2026-12-25 15:43 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 157/165 (95%) |
| ... and keep every rule | 157/165 (95%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 1520 ms, 90% within 4933 ms |

Not what was asked (turns): mentions 8
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 2/5 (40%) | 2/5 (40%) | 4 |
| compare-scenarios | 5/6 (83%) | 5/6 (83%) | 1838 |
| study-finding | 15/17 (88%) | 15/17 (88%) | 6071 |
| which-model | 8/9 (89%) | 8/9 (89%) | 624 |
| model-profile | 8/9 (89%) | 8/9 (89%) | 578 |
| number | 22/22 (100%) | 22/22 (100%) | 1631 |
| trend | 19/19 (100%) | 19/19 (100%) | 1489 |
| target | 9/9 (100%) | 9/9 (100%) | 1520 |
| rank | 8/8 (100%) | 8/8 (100%) | 1886 |
| compare-models | 7/7 (100%) | 7/7 (100%) | 1250 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 1572 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 1497 |
| study-content | 7/7 (100%) | 7/7 (100%) | 897 |
| which-study | 9/9 (100%) | 9/9 (100%) | 831 |
| which-tool | 7/7 (100%) | 7/7 (100%) | 508 |
| define | 13/13 (100%) | 13/13 (100%) | 3727 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 4 |
| trust | 6/6 (100%) | 6/6 (100%) | 4 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/1 (0%) | 0/1 (0%) | 6 |
| city | 7/8 (88%) | 7/8 (88%) | 1538 |
| policy | 19/21 (90%) | 19/21 (90%) | 1489 |
| utility | 10/11 (91%) | 10/11 (91%) | 1437 |
| phd | 20/22 (91%) | 20/22 (91%) | 1906 |
| modeller | 12/13 (92%) | 12/13 (92%) | 1318 |
| journalist | 18/18 (100%) | 18/18 (100%) | 1477 |
| first | 11/11 (100%) | 11/11 (100%) | 278 |
| investor | 13/13 (100%) | 13/13 (100%) | 1590 |
| analyst | 11/11 (100%) | 11/11 (100%) | 1497 |
| teacher | 11/11 (100%) | 11/11 (100%) | 1593 |
| ngo | 18/18 (100%) | 18/18 (100%) | 2074 |
| officer | 7/7 (100%) | 7/7 (100%) | 3953 |

## Failures, worst first

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (6 ms): PROMETHEUS is an energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 1657 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1]. All figures come from E3ME.
- **mentions** decentrali

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (2895 ms): No page answers that directly; the closest is from “Global impacts of NDCs”. ⏎ Impacts of NDCs and LTTs: Buildings sector: Global CO2 emissions from buildings sector will experience a 12% reduction in the GCAM model in 2030 (in the NDC constrained scenarios relative to CP) and a more substantial 17% in PROMETHEUS due to the more holistic representation of several energy efficiency options such as building retrofits t
- **mentions** transport

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (4 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (2571 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (9768 ms): Without pipelines, Poland spends more and produces less. ⏎ Then it drops to 4.8 Mt in 2040 while domestic clinker use stays at 7.3 Mt [1].
- **mentions** 60% / 820 / cost / investment

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (9 ms): OSeMOSYS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-study-finding-16: is solar on your own roof worth it in Aalborg or Copenhagen?

- Wanted: Payback times from Power to the People
- Got (4422 ms): In Aalborg, home solar panels pay for themselves in 1.6 to 3.4 years. ⏎ In Copenhagen, home solar panels pay for themselves in 1.9 to 4.3 years [1].
- **mentions** payback / net metering / profit
