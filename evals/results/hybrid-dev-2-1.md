# hybrid-dev-2-1

Set `dev` against http://127.0.0.1:8931/api, 2026-12-27 15:08 UTC. 86 cases, 86 turns.

| | |
| --- | --- |
| Turns that do what was asked | 83/86 (97%) |
| ... and keep every rule | 81/86 (94%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 3502 ms, 90% within 6976 ms |

Not what was asked (turns): mentions 3
Rules broken (turns): raw-code 1, too-long 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 2/5 (40%) | 2/5 (40%) | 16 |
| number | 20/20 (100%) | 20/20 (100%) | 3502 |
| trend | 18/18 (100%) | 18/18 (100%) | 3002 |
| target | 9/9 (100%) | 9/9 (100%) | 3709 |
| rank | 7/7 (100%) | 7/7 (100%) | 4377 |
| compare-models | 7/7 (100%) | 6/7 (86%) | 3151 |
| compare-scenarios | 6/6 (100%) | 6/6 (100%) | 5006 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 2497 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 4091 |
| study-finding | 6/6 (100%) | 5/6 (83%) | 6373 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 5/6 (83%) | 4/6 (67%) | 3451 |
| phd | 8/9 (89%) | 8/9 (89%) | 3838 |
| policy | 11/12 (92%) | 11/12 (92%) | 3401 |
| journalist | 12/12 (100%) | 12/12 (100%) | 3200 |
| first | 2/2 (100%) | 2/2 (100%) | 7418 |
| utility | 8/8 (100%) | 8/8 (100%) | 4091 |
| investor | 6/6 (100%) | 5/6 (83%) | 6373 |
| analyst | 8/8 (100%) | 8/8 (100%) | 3653 |
| teacher | 6/6 (100%) | 6/6 (100%) | 3240 |
| ngo | 9/9 (100%) | 9/9 (100%) | 4150 |
| officer | 5/5 (100%) | 5/5 (100%) | 5079 |
| city | 3/3 (100%) | 3/3 (100%) | 3478 |

## Failures, worst first

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (5728 ms): The PROMETHEUS and TIAM models cover the EU28, while the GCAM model focuses on the EU27 (excluding the UK). ⏎ Source: Tech-constrained EU pathways to net zero: Harmonisation: Model Intercomparison [1].
- **mentions** transport
- **mentions** conservative / supply / efficien / structure / electri

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (16 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (4570 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-compare-models-03: GEMINI-E3 vs NEMESIS EU emissions

- Wanted: Both named
- Got (chart, 3151 ms): GEMINI-E3 7.0 gives higher CO2 emissions in the EU than NEMESIS 5.0 in 2050: 2.3 against 2.2 billion tonnes under current policies. ⏎ The gap is 0.11 billion tonnes [1]. ⏎ In 2020 it was the other way round: 3.5 for NEMESIS 5.0 and 3.2 for GEMINI-E3 7.0. GEMINI-E3 here is the model record “GEMINI-E3 7.0”; gemini_e3 has this too, in other studies. NEMESIS here is the model record “NEMESIS 5.0”; NEMESIS 5.1 has this to
- **raw-code** gemini_e3

### dev-study-finding-03: what does the research say about financing costs and climate targets?

- Wanted: The cost of capital study
- Got (6373 ms): “Cost of capital evolution effects on regional mitigation pathways: Main findings” tests the effect of cheaper finance on clean energy, with scenarios in which borrowing for clean energy gets cheaper, the gap between rich and poor countries grows, or a subsidy of about $1,000 billion goes to countries where capital is expensive. ⏎ Its text does not say how much it helps; the figures are on its Data page. [1] If count
- **too-long** 115 words
