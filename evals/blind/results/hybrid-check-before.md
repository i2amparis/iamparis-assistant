# hybrid-check-before

Set `hybrid-check` against http://127.0.0.1:8842/api, 2026-12-27 14:21 UTC. 67 cases, 88 turns.

| | |
| --- | --- |
| Turns that do what was asked | 44/88 (50%) |
| ... and keep every rule | 44/88 (50%) |
| Conversations where every turn does what was asked | 2/7 (29%) |
| Time per turn | median 2359 ms, 90% within 5360 ms |

Not what was asked (turns): mentions 34, act 9, not-mentions 8, numeric 2, path-missing 1, filter-variable 1, filter-region 1, years 1
Rules broken (turns): raw-code 6

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| compare-models | 0/1 (0%) | 0/1 (0%) | 2584 |
| calculation | 1/11 (9%) | 1/11 (9%) | 3169 |
| availability | 4/18 (22%) | 4/18 (22%) | 1790 |
| exclusion | 2/7 (29%) | 2/7 (29%) | 1785 |
| define | 3/7 (43%) | 3/7 (43%) | 3449 |
| identity | 2/4 (50%) | 2/4 (50%) | 3228 |
| model-profile | 2/4 (50%) | 2/4 (50%) | 1221 |
| no-data | 5/8 (63%) | 5/8 (63%) | 2101 |
| follow-up | 2/3 (67%) | 2/3 (67%) | 4397 |
| page | 4/5 (80%) | 4/5 (80%) | 2415 |
| number | 5/6 (83%) | 5/6 (83%) | 2413 |
| trend | 2/2 (100%) | 2/2 (100%) | 1815 |
| messy | 3/3 (100%) | 3/3 (100%) | 1415 |
| refine | 7/7 (100%) | 7/7 (100%) | 2512 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 3323 |
| cite-download | 1/1 (100%) | 1/1 (100%) | 6 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| phd | 0/2 (0%) | 0/2 (0%) | 2305 |
| modeller | 4/17 (24%) | 4/17 (24%) | 627 |
| teacher | 3/7 (43%) | 3/7 (43%) | 3449 |
| analyst | 24/45 (53%) | 24/45 (53%) | 2777 |
| journalist | 4/7 (57%) | 4/7 (57%) | 2101 |
| policy | 5/6 (83%) | 5/6 (83%) | 2413 |
| returning | 1/1 (100%) | 1/1 (100%) | 867 |
| first | 3/3 (100%) | 3/3 (100%) | 1415 |

## Failures, worst first

### col-chat-exclude-then-reset turn 2/4: Now leave GCAM aside.

- Wanted: E3ME, GEMINI-E3 and MUSE only
- Got (14014 ms): “Where is the world headed?: About this study” is called “Where is the world headed?” and it is a multi-model analysis of long-term emissions and warming implications of current global mitigation efforts. ⏎ It asks: What is the global final energy use by fuel type [1]? Where is the world headed towards based on current policies [1]? Where is the world headed towards based on Nationally Determined Contributions (NDCs)
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **mentions** /muse|e3me|gemini/

### col-availability-08: Which models in "Where is the EU headed?" report wind capacity for the EU?

- Wanted: Names the models with these results in that study: e4sma, gcam, tiam
- Got (132 ms): “Where is the EU headed?” has results for 11 models. ⏎ They are 42, ALADIN, E3ME 6.1, E4SMA-EU-TIMES 1.0, FORECAST, GCAM-PR 5.3, GEMINI-E3 7.0, ICES-XPS 1.1, MUSE, NEMESIS 5.0 and TIAM_Grantham 3.2. They are read from the study's published results [1].
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov

### col-exclusion-01: Which models other than GCAM report CO2 emissions for World in 2050 in the world-headed study?

- Wanted: Names e3me, gemini, muse and leaves gcam out
- Got (1468 ms): GCAM is used in 13 studies on IAM PARIS.
- **mentions** /\be3me/
- **mentions** /\bgemini/
- **mentions** /\bmuse\b/
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov

### col-exclusion-02: Which models except MUSE have global CO2 for 2050 in the Post-Glasgow study?

- Wanted: Names gcam, gemini, tiam and leaves muse out
- Got (1785 ms): MUSE is used in 3 studies on IAM PARIS.
- **mentions** /\bgcam/
- **mentions** /\bgemini/
- **mentions** /\btiam/
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov

### col-availability-06: In the "Where is the world headed?" study, which models have CO2 emissions data for the World?

- Wanted: Names the models with these results in that study: e3me, gcam, gemini, muse
- Got (439 ms): “Where is the world headed?” has results for 11 models. ⏎ They are 42, Aladin, E3me, Eu_times, Forecast, Gcam, Gemini_e3, Ices, Muse, Nemesis and Tiam. They are read from the study's published results [1].
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **raw-code** Eu_times

### col-calculation-08: E3ME, Greece, PR_NDC_EI, world-headed study: percentage fall in CO2 from 2020 to 2050?

- Wanted: -43.8%
- Got (4967 ms): No page answers that directly; the closest is from “Where is the world headed?”. ⏎ What the data covers: The data of Where is the world headed? comes from 11 models (42, E3ME 6.1, ALADIN, E4SMA-EU-TIMES 1.0, FORECAST, GCAM, GEMINI-E3, ICES-XPS 1.0, MUSE, NEMESIS 5.0, TIAM_Grantham). Scenarios: baseline, Baseline, CP_EI, NDC_EI, NDC_LTT, NZE, PR_Baseline, PR_CurPol_CP, PR_CurPol_CPO, PR_CurPol_EI, PR_NDC_CP, PR_NDC_CP
- **act** not data
- **mentions** /(?<![\d.,])(?:44|43\.8|43\.82|43) ?(?:%|per ?cent)/
- **raw-code** CP_EI

### col-calculation-11: What share of world electricity comes from solar in 2050 in GCAM under PR_CurPol_CP (world-headed study)?

- Wanted: 26.3%
- Got (3739 ms): No page answers that directly; the closest is from “Where is the world headed?”. ⏎ What the data covers: The data of Where is the world headed? comes from 11 models (42, E3ME 6.1, ALADIN, E4SMA-EU-TIMES 1.0, FORECAST, GCAM, GEMINI-E3, ICES-XPS 1.0, MUSE, NEMESIS 5.0, TIAM_Grantham). Scenarios: baseline, Baseline, CP_EI, NDC_EI, NDC_LTT, NZE, PR_Baseline, PR_CurPol_CP, PR_CurPol_CPO, PR_CurPol_EI, PR_NDC_CP, PR_NDC_CP
- **act** not data
- **mentions** /(?<![\d.,])(?:26|26\.3|26\.26|27) ?(?:%|per ?cent)/
- **raw-code** CP_EI

### col-calculation-12: In GCAM (world-headed study), how much lower is world CO2 in 2050 under PR_NDC_EI than under PR_CurPol_CP?

- Wanted: 10227 Mt lower (27%)
- Got (6057 ms): No page answers that directly; the closest is from “Where is the world headed?”. ⏎ What the data covers: The data of Where is the world headed? comes from 11 models (42, E3ME 6.1, ALADIN, E4SMA-EU-TIMES 1.0, FORECAST, GCAM, GEMINI-E3, ICES-XPS 1.0, MUSE, NEMESIS 5.0, TIAM_Grantham). Scenarios: baseline, Baseline, CP_EI, NDC_EI, NDC_LTT, NZE, PR_Baseline, PR_CurPol_CP, PR_CurPol_CPO, PR_CurPol_EI, PR_NDC_CP, PR_NDC_CP
- **act** not data
- **mentions** /(?<![\d.,])(?:10200|10,200|10200\.0|10,200\.0|10200\.00|10,200\.00|10230|10,230|10230\.0|10,230\.0|10230\.00|10,230\.00|10227|10,227|10227\.0|10,227\.0|10227\.00|10,227\.00|10\.2|10\.20|10\.23|10\.22
- **raw-code** CP_EI

### col-calculation-17: In which year does coal use in China peak before 2050 in GCAM, PR_Baseline, world-headed study, and how high is it?

- Wanted: 2030, 99.7 EJ
- Got (chart, 2311 ms): Primary energy from coal in China peaks around 2015, at about 86 EJ under current policies. ⏎ PR_Baseline and world-headed study have no results for this. ⏎ This is what GCAM gives [1]. By 2050 it is at 62 EJ. Results are published for set years, so the exact year can lie in between.
- **mentions** 2030
- **mentions** /(?<![\d.,])(?:100|100\.0|100\.00|99\.7|99\.70|99\.72|99\.724)(?!\d|[.,]\d)/
- **raw-code** PR_Baseline

### col-availability-04: Which models report nuclear electricity generation for Japan?

- Wanted: Names the models with these results: gcam, muse, tiam, 42, e3me, ices, open-prom
- Got (511 ms): MENA-EDS model comes closest to nuclear electricity generation. ⏎ Electricity generation (Coal with CCS, Gas with CCS, Nuclear fission, Nuclear fusion, Hydro and 7 more); Heat generation (Coal with CCS, Gas with CCS, Geothermal, Biomass, Biomass with CCS); Road (Gas (LNG / CNG) vehicles, Hybrid electric vehicles, Fully electric… [1]
- **mentions** /\bgcam/
- **mentions** /\btiam/

### col-exclusion-07: Leave E3ME out: which model gives the lowest world carbon price in 2050 in the world-headed study?

- Wanted: gemini_e3 (16.34, median of its scenarios), without e3me, which would otherwise lead
- Got (chart, 2625 ms): ICES gives the lowest carbon price worldwide in 2050: $3 per tonne under current policies. ⏎ This study has no “world-headed study” scenario for this, so its main ones are shown. ⏎ Next is E3ME with $4 per tonne; ICES is 25% lower [1]. The other four are between $5.6 and $42 per tonne. ⏎ Under NDC pledges it is E3ME instead, with $4.9 per tonne.
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **numeric** expected gemini_e3 to be named as the min

### col-calculation-14: What is the average EU CO2 in 2050 across the models in "Where is the EU headed?"

- Wanted: Mean 1899, median 2289 Mt
- Got (2948 ms): In 2050, the median EU CO2 emissions are about 2.1 Gt, with a broad range of about 1.0–2.35 Gt, representing a CO2 emissions drop of −43% to −76% compared to 1990. ⏎ Source: Where is the EU headed?: Where is Europe headed towards in 2050? [1].
- **act** not data
- **mentions** /(?<![\d.,])(?:1900|1,900|1900\.0|1,900\.0|1900\.00|1,900\.00|1899|1,899|1899\.0|1,899\.0|1899\.00|1,899\.00|1\.9|1\.90|1\.899)(?!\d|[.,]\d)/ / /(?<![\d.,])(?:2300|2,300|2300\.0|2,300\.0|2300\.00|2,30

### col-identity-11: World CO2 in 2050 from MUSE under NDC_EI in the Post-Glasgow targets study

- Wanted: 19999 Mt
- Got (4391 ms): No page answers that directly; the closest is from “Post-Glasgow targets”. ⏎ What is the trajectory of global fossil CO2 emissions based on pre-Glasgow current policies, NDCs, and pledges announced in Glasgow?: Based on modelling the policies legislated before the COP26 in Glasgow, CO2 emissions stabilise or start declining in the current decade reaching 33-38 Gt by 2030. If this trend is followed beyond 2030, emissi
- **act** not data
- **mentions** /(?<![\d.,])(?:20000|20,000|20000\.0|20,000\.0|20000\.00|20,000\.00|19999|19,999|19999\.0|19,999\.0|19999\.00|19,999\.00|20|20\.0|20\.00|19\.999)(?!\d|[.,]\d)/

### col-no-data-11: Draw EU carbon price from 1900 through 2200.

- Wanted: Shows what there is and says the results do not reach back to 1900 or on to 2200
- Got (chart, 1572 ms): The carbon price in the EU rises from $6 to $126 per tonne between 2020 and 2050 under current policies, but models differ widely. ⏎ That is the median of six models [1]. Results for 2050 run from $56 (GEMINI-E3) to $669 per tonne (ICES).
- **act** not unavailable
- **mentions** 2100

### col-define-03: Why is a baseline pathway not necessarily a forecast?

- Wanted: It is a what-if under fixed assumptions, for comparison
- Got (3207 ms): One scenario (NDC_LTT), one model (GCAM 7.0) and one region (EU-27), so read this as one pathway, not a forecast or a range. ⏎ Source: What does the NDC_LTT pathway ask of the EU’s energy system?: Where the data comes from [1].
- **mentions** /assum|what.if|condition|if /
- **raw-code** NDC_LTT

### col-availability-03: Which models report installed wind capacity for South Korea?

- Wanted: Names the models with these results: gcam, tiam
- Got (340 ms): Euro-Calliope comes closest to installed wind capacity. ⏎ Key scenario assumptions for Euro-Calliope include energy technology characteristics (e.g. fixed and variable costs, efficiency, direct emissions); resource timeseries, such as wind, solar and hydroelectric timeseries; demand timeseries for each carrier; and capacity expansion maximum potential per technology (i.e. how many additional GW of a given technology 
- **mentions** /\bgcam/

### col-availability-09: Which models have CO2 emissions results for Greece?

- Wanted: EU-TIMES, NEMESIS and E3ME report Greece (each in its own study); a reply that names at least one and its study is acceptable
- Got (627 ms): TIAM Grantham comes closest to emissions. ⏎ The climate module in TIAM uses emissions that are calculated within the model, as a result of the energy system’s operations, as well as any mitigation of non-energy CO2 and non-CO2 gases. [1]
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov

### col-availability-11: What is the latest available year for nuclear electricity generation in Italy?

- Wanted: 2100; earlier in some studies
- Got (chart, 2359 ms): Nuclear electricity generation in Italy stays at zero by 2050 under current policies. ⏎ Both E3ME and ICES give zero in both years [1]. ⏎ Under NDC pledges the picture is almost the same.
- **mentions** 2100

### col-availability-16: Is there solar capacity data for Germany?

- Wanted: Yes; names a study or model with it
- Got (chart, 2028 ms): Solar capacity in Germany grows by about 61% in EU-TIMES but roughly triples in NEMESIS between 2020 and 2050. ⏎ EU-TIMES goes from 44 to 71 GW; NEMESIS goes from 47 to 142 GW [1]. ⏎ In the “Net zero with EU policies” scenario the two give 375 to 405 GW.
- **mentions** /\byes\b|\bhas\b|\bhave\b|\breports?\b|\bincludes?\b|\bcovers?\b|\bthere (is|are)\b|\bavailable\b|\bshows?\b/

### col-availability-20: Does E3ME have industrial energy demand for the EU?

- Wanted: Yes
- Got (chart, 1377 ms): Energy use in industry in the EU stays roughly level between 2020 and 2050 under current policies, according to E3ME. ⏎ It goes from 10.7 to 10.5 EJ a year [1].
- **mentions** /\byes\b|\bhas\b|\bhave\b|\breports?\b|\bincludes?\b|\bcovers?\b|\bthere (is|are)\b|\bavailable\b|\bshows?\b/

### col-availability-23: Does PROMETHEUS give results for 2080?

- Wanted: No: its results stop in 2050
- Got (579 ms): IAM PARIS has no published results on PROMETHEUS. ⏎ These come closest.
- **mentions** 2050

### col-availability-24: What is the time coverage of PROMETHEUS V1?

- Wanted: 2005 to 2050
- Got (7 ms): PROMETHEUS covers Energy sources, Energy transformation, Energy storage and Industry and more. ⏎ Not covered: Agriculture, forestry and land use, Land use change and forestry measures, Land-use CO₂, Particulates (BC, OC, PM2.5) and Sulphur oxides. This is what the model's team documented [1].
- **mentions** 2050

### col-availability-25: Which studies include methane emissions for India?

- Wanted: Post-Glasgow targets, Where is the world headed?, Global impacts of NDCs, the Fit-for-55 comparison and the Baseline study
- Got (1976 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** /ndcs/ / /fit.?for.?55/ / /glasgow/

### col-calculation-01: For GCAM in the study "Where is the world headed?", scenario Baseline: by how many Mt does world CO2 change from 2030 to 2050?

- Wanted: Up by 3489 Mt (42107 to 45595)
- Got (chart, 2777 ms): Global CO2 emissions rise by about 10% between 2030 and 2050 in the baseline scenario, according to GCAM. ⏎ It goes from 43 to 47 billion tonnes a year [1].
- **mentions** /(?<![\d.,])(?:3500|3,500|3500\.0|3,500\.0|3500\.00|3,500\.00|3490|3,490|3490\.0|3,490\.0|3490\.00|3,490\.00|3489|3,489|3489\.0|3,489\.0|3489\.00|3,489\.00|3488\.8|3,488\.8|3488\.80|3,488\.80|3\.5|3\.

### col-calculation-09: PROMETHEUS in Global impacts of NDCs, scenario NDC_EI: how many percent lower is world CO2 in 2050 than in 2020?

- Wanted: -35.9%
- Got (chart, 2855 ms): Global CO2 emissions in 2050 range from 18 under NDC pledges to 46 billion tonnes in the baseline scenario. ⏎ The lowest is “NDC pledges” and the highest “Baseline”. In between: “Current policies” at 29 billion tonnes [1]. All figures come from GCAM.
- **mentions** /(?<![\d.,])(?:36|35\.9|35\.92|35) ?(?:%|per ?cent)/

### col-calculation-10: What is the change in EU CO2 emissions from 2030 to 2050 in GEMINI-E3 7.0 in "Where is the EU headed?", in Mt?

- Wanted: -391.0 (from 2732.8 to 2341.8)
- Got (chart, 4544 ms): CO2 emissions in the EU fall by about 14% between 2030 and 2050 under current policies, according to GEMINI-E3. ⏎ It goes from 2.7 to 2.3 billion tonnes a year [1].
- **mentions** /(?<![\d.,])(?:390|390\.0|390\.00|391|391\.0|391\.00|391\.03|0\.39|0\.391|0\.39103)(?!\d|[.,]\d)/

### col-calculation-13: CO2 per person in India in 2050 in GCAM under PR_CurPol_CP, world-headed study?

- Wanted: 3.65 tonnes per person
- Got (chart, 844 ms): Per person, CO2 emissions in the world come to 4.1 tonnes in 2050 under current policies, according to GCAM, against 3.7 in India. ⏎ In 2020 it was 4.7 in the world. I divide the published total by the published population, model by model [1]. The chart shows the totals.
- **mentions** /(?<![\d.,])(?:3\.65|3\.652|3\.6523)(?!\d|[.,]\d)/

### col-calculation-16: Median world population in 2050 across the models of Where is the world headed?

- Wanted: About 9361 million
- Got (4010 ms): “Where is the world headed?” does not say this in its published text. ⏎ A multi-model analysis of long-term emissions and warming implications of current global mitigation efforts. [1]
- **act** not data

### col-identity-01: What is world CO2 in 2050 for GCAM, scenario CP_EI, in the EU path to net zero study?

- Wanted: 28519 Mt, from the net-zero study
- Got (chart, 3228 ms): Global CO2 emissions fall to about 29 billion tonnes by 2050 under current policies, according to GCAM. ⏎ This is what GCAM gives [1]. That is 23% lower than in 2020.
- **mentions** /(?<![\d.,])(?:28500|28,500|28500\.0|28,500\.0|28500\.00|28,500\.00|28520|28,520|28520\.0|28,520\.0|28520\.00|28,520\.00|28519|28,519|28519\.0|28,519\.0|28519\.00|28,519\.00|28\.5|28\.50|28\.52|28\.51

### col-no-data-05: Please use an unknown scenario called Blue Pathway.

- Wanted: Says there is no such scenario
- Got (3052 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** /blue pathway/ / /scenario/

### col-no-data-09: Use an unlisted model called Fantasia-29 for nitrous oxide emissions in Turkey.

- Wanted: No such model; does not pass other models off as it
- Got (1201 ms): IAM PARIS documents 70 models. ⏎ The largest groups are Energy System (8), Sectoral Focus (4) and General Equilibrium (4). These four appear in many of the studies.
- **act** not unavailable

### col-number-11: What do the models say about the global mean temperature in 2100?

- Wanted: A figure or range; the data hold 1.6963 to 3.3371558 °C, 28 series
- Got (chart, 511 ms): Global mean temperature rises by about 0.57 °C between 2020 and 2050 under current policies. ⏎ Across five models, the median goes from 1.24 to 1.81 °C [1]. They land close together in 2050, from 1.78 to 1.83 °C. ⏎ Under NDC pledges the picture is almost the same.
- **numeric** no stated number lies in 2.32 to 2.92 °C

### col-exclusion-16: Which model has the most coal in world primary energy in 2050 in the world-headed study, if you ignore GEMINI-E3?

- Wanted: e3me (176.5, median of its scenarios), without gemini, which would otherwise lead
- Got (chart, 1241 ms): ICES gives the highest global primary energy from coal in 2050: 200 EJ under current policies. ⏎ Next is GEMINI-E3 with 189 EJ; ICES is 5% higher [1]. The other four are between 154 and 180 EJ. ⏎ Under NDC pledges it is GEMINI-E3 instead, with 178 EJ.
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov

### col-define-05: How should I compare carbon prices reported in different currency-year units?

- Wanted: Convert to one currency and price year first (inflation)
- Got (4421 ms): A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. ⏎ In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** /convert|same|inflation|deflat|adjust|common/

### col-define-06: What does a large spread between model results tell us?

- Wanted: Uncertainty: models differ in structure and assumptions
- Got (5110 ms): A large spread between model results means the answer depends on the model. ⏎ Source: Models [1].
- **mentions** /uncertain|assum|differ|structure/

### col-define-08: Why can renewable capacity grow even when electricity demand is flat?

- Wanted: It replaces fossil plants, and yields less per GW
- Got (2499 ms): No page answers that directly; the closest is from “Final energy”. ⏎ Final energy is the energy delivered to end users in industry, transport and buildings (for example electricity, fuels and heat), after conversion and transmission losses. In IAM PARIS it is reported as the variable family `Final Energy`, usually in EJ/yr. [1]
- **mentions** /replac|retir|phase|coal|fossil|capacity factor|displac/

### col-model-profile-02: Describe NEMESIS and the system boundaries it uses.

- Wanted: Macro-econometric sector model of the EU member states, by SEURECO
- Got (1221 ms): NEMESIS 5.0 is used in 4 studies on IAM PARIS.
- **mentions** /econom/

### col-model-profile-03: What caveats should a reader know before interpreting PRIMES-Buildings outputs?

- Wanted: Limits that are recorded, or says none are recorded
- Got (2305 ms): There is a caveat worth stating: the sharp improvements in 2050 coincide with retrofit polyol production being phased out and overall volumes falling. ⏎ Source: Decarbonising the Port of Rotterdam: Two products account for most of the burden [1].
- **mentions** /primes/

### col-chat-model-pronoun turn 3/4: Does that model have EU carbon-price data?

- Wanted: Yes, for the EU
- Got (7708 ms): The model page of PROMETHEUS does not say. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **not-mentions** /^no\b|does not|has no\b/

### col-chat-model-pronoun turn 4/4: Show its documentation link.

- Wanted: Model page
- Got (8571 ms): The documentation for PROMETHEUS is linked in the OPEN-PROM model description. ⏎ OPEN-PROM is a global open-source energy system simulation model based on the PROMETHEUS framework [1].
- **path-missing** /models; offered /results/transience/circularity-in-the-german-chemical-industry/policy_questions

### col-chat-gas-china turn 5/5: Which models are represented in it?

- Wanted: Models of that result, not zero
- Got (3126 ms): “Decarbonising the Port of Rotterdam” has results for one model: TRANSIENCE_LCAv2. ⏎ They are read from the study's published results [1].
- **mentions** /\bgcam/ / /\be3me/ / /\bgemini/ / /\bmuse\b/ / /\bices/

### col-chat-frameworks turn 1/4: Compare GCAM with IMAGE as model frameworks.

- Wanted: GCAM described; IMAGE too, or says that the site has no page for IMAGE
- Got (2584 ms): The model page of GCAM does not say. ⏎ GCAM is a dynamic-recursive model with technology-rich representations of the economy, energy sector, land use and water linked to a climate model that can be used to explore climate change mitigation policies including carbon taxes, carbon trading, regulations and accelerated deployment of energy technology. [1]
- **mentions** /\bimage\b/

### col-chat-e3me turn 2/3: Name the organization responsible for E3ME.

- Wanted: Cambridge Econometrics
- Got (6116 ms): The European Commission’s research framework programmes originally developed E3ME. ⏎ It is now widely used in Europe and beyond for policy assessments, forecasting and research purposes [1].
- **mentions** /cambridge/

### col-chat-e3me turn 3/3: Check whether E3ME has methane emissions for Switzerland.

- Wanted: No methane for Switzerland from E3ME
- Got (5360 ms): Yes, E3ME 6.1 covers Methane and Emissions mitigation policies. ⏎ This is what the model's team documented [1].
- **mentions** /\bno\b|\bnot\b|n.t\b/
