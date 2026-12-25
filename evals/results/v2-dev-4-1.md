# v2-dev-4-1

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 02:08 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 152/165 (92%) |
| ... and keep every rule | 151/165 (92%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 1134 ms, 90% within 2376 ms |

Not what was asked (turns): mentions 11, act 1, filter-variable 1, filter-region 1, years 1, numeric 1, not-mentions 1
Rules broken (turns): followup-repeats-question 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 3/5 (60%) | 3/5 (60%) | 3088 |
| read-chart | 3/4 (75%) | 3/4 (75%) | 3 |
| study-finding | 13/17 (76%) | 13/17 (76%) | 2957 |
| which-model | 7/9 (78%) | 7/9 (78%) | 695 |
| compare-scenarios | 5/6 (83%) | 5/6 (83%) | 1031 |
| compare-models | 6/7 (86%) | 6/7 (86%) | 1026 |
| define | 12/13 (92%) | 12/13 (92%) | 1384 |
| number | 21/22 (95%) | 21/22 (95%) | 1293 |
| trend | 19/19 (100%) | 19/19 (100%) | 1174 |
| target | 9/9 (100%) | 9/9 (100%) | 1202 |
| rank | 8/8 (100%) | 8/8 (100%) | 1457 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 1140 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 1147 |
| study-content | 7/7 (100%) | 7/7 (100%) | 997 |
| which-study | 9/9 (100%) | 9/9 (100%) | 1450 |
| which-tool | 7/7 (100%) | 7/7 (100%) | 922 |
| model-profile | 9/9 (100%) | 8/9 (89%) | 936 |
| trust | 6/6 (100%) | 6/6 (100%) | 5 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 10/13 (77%) | 9/13 (69%) | 897 |
| phd | 17/22 (77%) | 17/22 (77%) | 1384 |
| journalist | 16/18 (89%) | 16/18 (89%) | 1002 |
| utility | 10/11 (91%) | 10/11 (91%) | 1106 |
| teacher | 10/11 (91%) | 10/11 (91%) | 1333 |
| investor | 12/13 (92%) | 12/13 (92%) | 1421 |
| policy | 21/21 (100%) | 21/21 (100%) | 1150 |
| first | 11/11 (100%) | 11/11 (100%) | 765 |
| analyst | 11/11 (100%) | 11/11 (100%) | 1147 |
| ngo | 18/18 (100%) | 18/18 (100%) | 1306 |
| officer | 7/7 (100%) | 7/7 (100%) | 2074 |
| city | 8/8 (100%) | 8/8 (100%) | 1202 |
| partner | 1/1 (100%) | 1/1 (100%) | 1052 |

## Failures, worst first

### dev-number-19: global steel production 2050

- Wanted: World steel production in 2050
- Got (1660 ms): No study here publishes global steel production for World. ⏎ It is published for 2 other regions, such as EU, European Union and EU27.
- **act** not data
- **filter-variable** got nothing; wanted Production|Steel
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **numeric** no stated number lies in 1987 to 2055 Mt/year

### dev-study-finding-10: is green iron trade worth it?

- Wanted: Saves 2.2 to 3.9% of steel production cost; 12 to 21% of steel from traded iron
- Got (2980 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** steel
- **mentions** 3.9 / 2.2 / cost / 12

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 1713 ms): The two scenarios put the price of oil in Germany in 2050 at $21 and $21 per GJ. ⏎ This study has no “chemical recycling” or “stock” scenario for this, so its main ones are shown. ⏎ Both figures come from NEMESIS, $21 per GJ and $21 [1].
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-compare-models-01: Compare GCAM and TIAM on global CO2 emissions

- Wanted: Both models named with what differs
- Got (chart, 897 ms): Global CO2 emissions in 2050 are about 14% lower under NDC pledges than under current policies. ⏎ TIAM has no results for this. ⏎ Both figures come from GCAM, 38 billion tonnes and 33 [1].
- **not-mentions** no results for this

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 923 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1].
- **mentions** decentrali

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (3088 ms): No page answers that directly; the closest is from “Global impacts of NDCs”. ⏎ Impacts of NDCs and LTTs: Buildings sector: Global CO2 emissions from buildings sector will experience a 12% reduction in the GCAM model in 2030 (in the NDC constrained scenarios relative to CP) and a more substantial 17% in PROMETHEUS due to the more holistic representation of several energy efficiency options such as building retrofits t
- **mentions** transport

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (3027 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-05: Can circular economy measures cut Europe's need for steel in cars?

- Wanted: Yes, up to about 13% less steel demand, but import dependence hardly changes
- Got (2957 ms): “Implications of EU steel industry relocation” does not say this in its published text. ⏎ This study utilises three IAMs, one sectoral bottom-up model and one Input – Output (I/O) model to asses the implications of potential EU steel industry relocation to other world regions because of high energy and CO2 prices in the EU. [1]
- **mentions** 13 / 6.6

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (702 ms): 1 model on IAM PARIS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-which-model-04: open source models on the platform

- Wanted: OSeMOSYS, GCAM, OPEN-PROM, Calliope...
- Got (6 ms): The team publishes code on GitHub under i2amparis, each repository with its own licence. ⏎ Repositories there include tools for checking and displaying model results. The site does not say that every part of the platform is open source, so ask the team about a part you do not find.
- **mentions** osemosys / gcam / open-prom / calliope / omnia

### dev-define-03: What does 'current policies' mean here?

- Wanted: Scenario with the policies in place, not strengthened
- Got (1076 ms): It depends on the study: each one reflects the policies and data known when its models ran. ⏎ New results appear when teams publish them, and the site gives no update schedule. For example, one study models the policies in place before the Glasgow climate summit of 2021. The dataset on Zenodo is dated May 2026, and I last read the site's pages in December 2026.
- **mentions** scenario

### dev-read-chart-03: Why are there so many lines on the graph

- Wanted: Each line is a model or scenario
- Got (3 ms): The line is the median of the models, and the band runs from the lowest to the highest model. ⏎ A wide band means the models disagree. It is not a margin of error or a probability. With a single model there is no band.
- **mentions** each

### dev-study-finding-15: Which policy questions did stakeholders bring to IAM COMPACT?

- Wanted: The policy catalogue: 69 questions, 55 covered by at least two models
- Got (1691 ms): An integrated assessment model combines knowledge from several domains, typically the economy, energy system, land use, emissions and climate, in one consistent framework. ⏎ IAMs produce scenarios that are conditional on their assumptions, not predictions. [1]
- **mentions** 69 / policy question / catalogue / stakeholder

### dev-model-profile-02: what does GCAM cover

- Wanted: Sectors, gases, technologies GCAM covers
- Got (454 ms): GCAM covers Energy sources, Energy transformation, Energy storage and Industry and more. ⏎ Not covered: Adaptation measures, Trade policies, Investment, Public finances and Energy sources (Lignite, Tidal and wave). This is what the model's team documented [1].
- **followup-repeats-question** 
