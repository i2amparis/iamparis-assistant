# hybrid-dev-1-1

Set `dev` against http://127.0.0.1:8861/api, 2026-12-27 14:51 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 158/165 (96%) |
| ... and keep every rule | 156/165 (95%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 2774 ms, 90% within 6289 ms |

Not what was asked (turns): mentions 6, path-missing 1
Rules broken (turns): raw-code 1, too-long 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 2/5 (40%) | 2/5 (40%) | 13 |
| which-study | 8/9 (89%) | 8/9 (89%) | 1936 |
| which-model | 8/9 (89%) | 8/9 (89%) | 940 |
| model-profile | 8/9 (89%) | 8/9 (89%) | 1178 |
| study-finding | 16/17 (94%) | 15/17 (88%) | 4062 |
| number | 22/22 (100%) | 22/22 (100%) | 3546 |
| trend | 19/19 (100%) | 19/19 (100%) | 2463 |
| target | 9/9 (100%) | 9/9 (100%) | 3345 |
| rank | 8/8 (100%) | 8/8 (100%) | 3094 |
| compare-models | 7/7 (100%) | 6/7 (86%) | 2919 |
| compare-scenarios | 6/6 (100%) | 6/6 (100%) | 4588 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 2722 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 4456 |
| study-content | 7/7 (100%) | 7/7 (100%) | 1809 |
| which-tool | 7/7 (100%) | 7/7 (100%) | 1728 |
| define | 13/13 (100%) | 13/13 (100%) | 4043 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 16 |
| trust | 6/6 (100%) | 6/6 (100%) | 7 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/1 (0%) | 0/1 (0%) | 12 |
| city | 7/8 (88%) | 7/8 (88%) | 2526 |
| policy | 19/21 (90%) | 19/21 (90%) | 2619 |
| phd | 20/22 (91%) | 20/22 (91%) | 3390 |
| modeller | 12/13 (92%) | 11/13 (85%) | 2719 |
| journalist | 18/18 (100%) | 18/18 (100%) | 2512 |
| first | 11/11 (100%) | 11/11 (100%) | 368 |
| utility | 11/11 (100%) | 11/11 (100%) | 4275 |
| investor | 13/13 (100%) | 12/13 (92%) | 4201 |
| analyst | 11/11 (100%) | 11/11 (100%) | 2273 |
| teacher | 11/11 (100%) | 11/11 (100%) | 2722 |
| ngo | 18/18 (100%) | 18/18 (100%) | 3191 |
| officer | 7/7 (100%) | 7/7 (100%) | 3365 |

## Failures, worst first

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (4090 ms): The PROMETHEUS and TIAM models cover the EU28, while the GCAM model focuses on the EU27 (excluding the UK). ⏎ Source: Tech-constrained EU pathways to net zero: Harmonisation: Model Intercomparison [1].
- **mentions** transport
- **mentions** conservative / supply / efficien / structure / electri

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (12 ms): PROMETHEUS is an energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (13 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (4024 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (3214 ms): Lacking pipelines and onshore storage, the sector cannot substitute local production with cheaper imports, so it front-loads capital into retrofitting kilns with post-combustion capture while depending on sub-optimal logistics. ⏎ Source: Decarbonising the Polish cement sector: Without pipelines, Poland spends more and produces less [1].
- **mentions** 60% / 820 / cost / investment

### dev-which-study-05: Do you have research on cities and rooftop solar?

- Wanted: Power to the People
- Got (1764 ms): “research cities rooftop” matches nothing in the results; without that, yes, IAM PARIS has published results on solar in 16 studies. ⏎ Among the models: GCAM-PR 5.3, TIAM Grantham, GCAM 7.0, GEMINI-E3 7.0, PROMETHEUS V1 and Model “42”. They come from 16 studies; versions of one model are counted apart, as each study names them. [1]
- **path-missing** /results/enclude; offered /models, /results

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (18 ms): OSeMOSYS covers water land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-compare-models-03: GEMINI-E3 vs NEMESIS EU emissions

- Wanted: Both named
- Got (chart, 3152 ms): GEMINI-E3 7.0 gives higher CO2 emissions in the EU than NEMESIS 5.0 in 2050: 2.3 against 2.2 billion tonnes under current policies. ⏎ The gap is 0.11 billion tonnes [1]. ⏎ In 2020 it was the other way round: 3.5 for NEMESIS 5.0 and 3.2 for GEMINI-E3 7.0. GEMINI-E3 here is the model record “GEMINI-E3 7.0”; gemini_e3 has this too, in other studies. NEMESIS here is the model record “NEMESIS 5.0”; NEMESIS 5.1 has this to
- **raw-code** gemini_e3

### dev-study-finding-03: what does the research say about financing costs and climate targets?

- Wanted: The cost of capital study
- Got (4496 ms): “Cost of capital evolution effects on regional mitigation pathways: Main findings” tests the effect of cheaper finance on clean energy, with scenarios in which borrowing for clean energy gets cheaper, the gap between rich and poor countries grows, or a subsidy of about $1,000 billion goes to countries where capital is expensive. ⏎ Its text does not say how much it helps; the figures are on its Data page. [1] If count
- **too-long** 115 words
