# v2-dev-3-1

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 02:05 UTC. 165 cases, 165 turns.

| | |
| --- | --- |
| Turns that do what was asked | 140/165 (85%) |
| ... and keep every rule | 139/165 (84%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 1420 ms, 90% within 3135 ms |

**2 turns got no reply** (server down or error); they count as failed.

Not what was asked (turns): mentions 16, act 5, numeric 3, path-missing 2, no-reply 2, filter-variable 1, filter-region 1, years 1, not-mentions 1, filter-scenario 1
Rules broken (turns): followup-repeats-question 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| compare-scenarios | 3/6 (50%) | 3/6 (50%) | 1032 |
| study-finding | 9/17 (53%) | 9/17 (53%) | 2957 |
| why-differ | 3/5 (60%) | 3/5 (60%) | 2516 |
| which-tool | 5/7 (71%) | 5/7 (71%) | 1709 |
| read-chart | 3/4 (75%) | 3/4 (75%) | 3266 |
| target | 7/9 (78%) | 7/9 (78%) | 863 |
| which-model | 7/9 (78%) | 7/9 (78%) | 1358 |
| model-profile | 7/9 (78%) | 6/9 (67%) | 1323 |
| compare-models | 6/7 (86%) | 6/7 (86%) | 971 |
| define | 12/13 (92%) | 12/13 (92%) | 3321 |
| number | 21/22 (95%) | 21/22 (95%) | 1504 |
| trend | 19/19 (100%) | 19/19 (100%) | 1335 |
| rank | 8/8 (100%) | 8/8 (100%) | 1143 |
| compare-regions | 5/5 (100%) | 5/5 (100%) | 1091 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 1403 |
| study-content | 7/7 (100%) | 7/7 (100%) | 1790 |
| which-study | 9/9 (100%) | 9/9 (100%) | 1479 |
| trust | 6/6 (100%) | 6/6 (100%) | 3 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| phd | 15/22 (68%) | 15/22 (68%) | 1504 |
| modeller | 9/13 (69%) | 8/13 (62%) | 1143 |
| utility | 9/11 (82%) | 9/11 (82%) | 1358 |
| ngo | 15/18 (83%) | 15/18 (83%) | 1407 |
| investor | 11/13 (85%) | 11/13 (85%) | 1637 |
| officer | 6/7 (86%) | 6/7 (86%) | 1435 |
| city | 7/8 (88%) | 7/8 (88%) | 1552 |
| journalist | 16/18 (89%) | 16/18 (89%) | 1300 |
| first | 10/11 (91%) | 10/11 (91%) | 2041 |
| teacher | 10/11 (91%) | 10/11 (91%) | 1387 |
| policy | 20/21 (95%) | 20/21 (95%) | 1420 |
| analyst | 11/11 (100%) | 11/11 (100%) | 1541 |
| partner | 1/1 (100%) | 1/1 (100%) | 3040 |

## Failures, worst first

### dev-number-19: global steel production 2050

- Wanted: World steel production in 2050
- Got (1504 ms): No study here publishes global steel production for World global. ⏎ It is published for 2 other regions, such as EU, European Union and EU27.
- **act** not data
- **filter-variable** got nothing; wanted Production|Steel
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **numeric** no stated number lies in 1987 to 2055 Mt/year

### dev-which-tool-04: python package for scenario data

- Wanted: pyam
- Got (2650 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not tools
- **mentions** pyam
- **path-missing** /application_library; offered /contact, /results/transience/circularity-in-eu-plastic-packaging/policy_questions, /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-study-finding-03: what does the research say about financing costs and climate targets?

- Wanted: The cost of capital study
- Got (3471 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** cost of capital / financing
- **path-missing** /results/iam-compact/cost-of-capital-evolution; offered /contact, /results/ndc-aspects/afolu-transformation/policy_questions, /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-study-finding-10: is green iron trade worth it?

- Wanted: Saves 2.2 to 3.9% of steel production cost; 12 to 21% of steel from traded iron
- Got (2826 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** steel
- **mentions** 3.9 / 2.2 / cost / 12

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 1756 ms): The two scenarios put the price of oil in Germany in 2050 at $21 and $21 per GJ. ⏎ Both figures come from NEMESIS, $21 per GJ and $21 [1].
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-study-finding-15: Which policy questions did stakeholders bring to IAM COMPACT?

- Wanted: The policy catalogue: 69 questions, 55 covered by at least two models
- Got (1190 ms): 7 studies fit IAM COMPACT; start with “Post-Glasgow targets”. ⏎ A global analysis of pre-Glasgow policies, NDCs, and net-zero targets with a focus on regional feasibilities
- **act** not finding
- **mentions** 69 / policy question / catalogue / stakeholder

### dev-target-02: Are we on track for 1.5 degrees?

- Wanted: No with current policies: models show more than 1.5 by mid-century
- Got (chart, 650 ms): Global mean temperature rises by about 0.57 °C between 2020 and 2050 under current policies. ⏎ Across five models, the median goes from 1.2 to 1.8 °C [1]. They land close together in 2050, from 1.78 to 1.83 °C.
- **numeric** should say no (0 of 5 lines get there)

### dev-target-04: does the world stay under 2°C with current policies

- Wanted: Compares warming in 2100 with 2 degrees
- Got (chart, 894 ms): Global mean temperature rises by about 0.57 °C between 2020 and 2050 under current policies. ⏎ Across five models, the median goes from 1.2 to 1.8 °C [1]. They land close together in 2050, from 1.78 to 1.83 °C.
- **numeric** should say no (0 of 3 lines get there)

### dev-compare-models-01: Compare GCAM and TIAM on global CO2 emissions

- Wanted: Both models named with what differs
- Got (chart, 971 ms): Global CO2 emissions in 2050 are about 14% lower under NDC pledges than under current policies. ⏎ TIAM has no results for this. ⏎ Both figures come from GCAM, 38 billion tonnes and 33 [1].
- **not-mentions** no results for this

### dev-compare-scenarios-03: What changes for the EU if it goes for net zero instead of current policies?

- Wanted: Net zero against current policies for the EU
- Got (chart, 1081 ms): None of the six models reaches net zero CO2 emissions in the EU by 2050 under current policies. ⏎ This study has no “net zero” scenario for this. ⏎ The closest, GCAM, still emits 0.94 billion tonnes in 2050 [1]. EU-TIMES is furthest away, at 2.4 billion tonnes.
- **filter-scenario** got PR_WWH_CP, PR_WWH_CP, Current policies; wanted /nze|net.?zero|ltt|lts/

### dev-compare-scenarios-04: what if there is limited CCS in the EU?

- Wanted: The tech-constrained study's limited CCS scenario
- Got (chart, 1054 ms): CO2 captured with CCS worldwide grows from almost nothing to 1.6 billion tonnes by 2050 under current policies, but models differ widely. ⏎ That is the median of four models [1]. Results for 2050 run from 0 (GEMINI-E3) to 2.6 billion tonnes (GCAM). ⏎ Under NDC pledges the median is higher, at 2.6 billion tonnes (range 0.39 to 5.1).
- **mentions** tech-constrained / limited / limits / limccs

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 1005 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1].
- **mentions** decentrali

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (2191 ms): Global CO2 emissions from buildings sector will experience a 12% reduction in the GCAM model in 2030 (in the NDC constrained scenarios relative to CP) and a more substantial 17% in PROMETHEUS due to the more holistic representation of several energy efficiency options such as building retrofits to improve thermal insulation and uptake of electric heat pumps. ⏎ More on this in the source [1].
- **mentions** transport

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (2609 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-05: Can circular economy measures cut Europe's need for steel in cars?

- Wanted: Yes, up to about 13% less steel demand, but import dependence hardly changes
- Got (1911 ms): IAM PARIS has no published results on circular economy and steel demand cars. ⏎ These come closest.
- **mentions** 13 / 6.6

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (3135 ms): After 2035, Polish cement output drops to 4.8 Mt in 2040 if CO2 pipelines are delayed. ⏎ This happens because the model prefers importing from other European regions to continuing carbon-exposed domestic production while local capture infrastructure is still being built [1].
- **mentions** 60% / 820 / cost / investment

### dev-study-finding-08: Does more citizen participation change Greece's power system?

- Wanted: Decentralised case needs more capacity, more solar and storage
- Got (1418 ms): 3 studies fit Energy supply, Citizens & prosumers and Greece; start with “People-centered national energy systems”. ⏎ A study on people-centered and 100% renewable-based national energy systems in Greece
- **act** not finding

### dev-which-tool-03: where can i compare countries' climate pledges

- Wanted: NDC explorer tools or Climate Watch
- Got (1709 ms): 5 studies fit country climate pledges; start with “Post-Glasgow targets”. ⏎ Picked by what they write about. A global analysis of pre-Glasgow policies, NDCs, and net-zero targets with a focus on regional feasibilities
- **act** not tools

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (965 ms): 1 model on IAM PARIS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-which-model-04: open source models on the platform

- Wanted: OSeMOSYS, GCAM, OPEN-PROM, Calliope...
- Got (1534 ms): The team publishes code on GitHub under i2amparis, each repository with its own licence. ⏎ Repositories there include tools for checking and displaying model results. The site does not say that every part of the platform is open source, so ask the team about a part you do not find.
- **mentions** osemosys / gcam / open-prom / calliope / omnia

### dev-model-profile-03: Who developed E3ME?

- Wanted: Cambridge Econometrics
- Got: nothing
- **no-reply** HTTP 429: The assistant is busy. Try again shortly.

### dev-model-profile-07: does PROMETHEUS include hydrogen?

- Wanted: Whether hydrogen is covered
- Got: nothing
- **no-reply** HTTP 429: The assistant is busy. Try again shortly.

### dev-define-13: what's an exajoule in normal terms

- Wanted: A unit of energy, with a comparison
- Got (2946 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** twh / 278 / kwh / 10^18 / quintillion / billion

### dev-read-chart-03: Why are there so many lines on the graph

- Wanted: Each line is a model or scenario
- Got (3 ms): The line is the median of the models, and the band runs from the lowest to the highest model. ⏎ A wide band means the models disagree. It is not a margin of error or a probability. With a single model there is no band.
- **mentions** each

### dev-study-finding-16: is solar on your own roof worth it in Aalborg or Copenhagen?

- Wanted: Payback times from Power to the People
- Got (2140 ms): No study here publishes solar potential for Aalborg. ⏎ It is published for 91 other regions, such as World, EU, Angola and United Arab Emirates.
- **mentions** payback / net metering / profit

### dev-model-profile-02: what does GCAM cover

- Wanted: Sectors, gases, technologies GCAM covers
- Got (726 ms): GCAM covers Energy sources, Energy transformation, Energy storage and Industry and more. ⏎ Not covered: Adaptation measures, Trade policies, Investment, Public finances and Energy sources (Lignite, Tidal and wave). This is what the model's team documented [1].
- **followup-repeats-question** 
