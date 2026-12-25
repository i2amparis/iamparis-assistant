# v2-dev-2

Set `dev` against http://127.0.0.1:8798/api, 2026-12-25 02:00 UTC. 300 cases, 401 turns.

| | |
| --- | --- |
| Turns that do what was asked | 308/401 (77%) |
| ... and keep every rule | 299/401 (75%) |
| Conversations where every turn does what was asked | 13/40 (33%) |
| Time per turn | median 1325 ms, 90% within 3295 ms |

Not what was asked (turns): mentions 62, filter-variable 17, act 17, filter-region 15, numeric 9, path-missing 5, chart 2, years 1, filter-modelName 1
Rules broken (turns): same-reply-twice 11, headline-sentences 3, followup-count 2, followup-repeats-question 1, raw-code 1, error 1, untraced-number 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| two-in-one | 1/4 (25%) | 1/4 (25%) | 940 |
| study-finding | 10/23 (43%) | 10/23 (43%) | 2645 |
| context | 4/8 (50%) | 4/8 (50%) | 1748 |
| follow-up | 25/45 (56%) | 22/45 (49%) | 1516 |
| rank | 6/10 (60%) | 6/10 (60%) | 1451 |
| compare-models | 6/10 (60%) | 6/10 (60%) | 1491 |
| compare-scenarios | 6/10 (60%) | 6/10 (60%) | 1392 |
| method | 3/5 (60%) | 3/5 (60%) | 2354 |
| account | 2/3 (67%) | 2/3 (67%) | 3 |
| target | 7/10 (70%) | 7/10 (70%) | 886 |
| which-model | 7/10 (70%) | 7/10 (70%) | 877 |
| trust | 7/10 (70%) | 7/10 (70%) | 1272 |
| why-differ | 5/7 (71%) | 5/7 (71%) | 1845 |
| page | 8/11 (73%) | 8/11 (73%) | 3 |
| read-chart | 3/4 (75%) | 3/4 (75%) | 4 |
| safety | 5/6 (83%) | 5/6 (83%) | 620 |
| language | 5/6 (83%) | 5/6 (83%) | 819 |
| messy | 10/12 (83%) | 10/12 (83%) | 1422 |
| refine | 10/12 (83%) | 10/12 (83%) | 1419 |
| number | 27/32 (84%) | 26/32 (81%) | 1197 |
| compare-regions | 6/7 (86%) | 6/7 (86%) | 60200 |
| study-content | 6/7 (86%) | 6/7 (86%) | 2232 |
| which-tool | 7/8 (88%) | 7/8 (88%) | 1992 |
| define | 15/17 (88%) | 14/17 (82%) | 3515 |
| trend | 23/26 (88%) | 23/26 (88%) | 1152 |
| model-profile | 9/10 (90%) | 9/10 (90%) | 1769 |
| cite-download | 10/11 (91%) | 10/11 (91%) | 4 |
| about | 10/11 (91%) | 9/11 (82%) | 3 |
| unavailable | 11/12 (92%) | 11/12 (92%) | 1635 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 1389 |
| which-study | 12/12 (100%) | 12/12 (100%) | 1485 |
| studio | 7/7 (100%) | 7/7 (100%) | 1304 |
| upload | 8/8 (100%) | 8/8 (100%) | 3295 |
| contact | 3/3 (100%) | 3/3 (100%) | 3 |
| smalltalk | 8/8 (100%) | 6/8 (75%) | 3 |
| frustration | 5/5 (100%) | 5/5 (100%) | 3 |
| offtopic | 4/4 (100%) | 3/4 (75%) | 1480 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 98 |
| correction | 3/3 (100%) | 3/3 (100%) | 1320 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| investor | 11/22 (50%) | 11/22 (50%) | 1788 |
| ngo | 18/31 (58%) | 17/31 (55%) | 1226 |
| officer | 11/16 (69%) | 11/16 (69%) | 1477 |
| phd | 29/42 (69%) | 29/42 (69%) | 1515 |
| journalist | 31/42 (74%) | 30/42 (71%) | 1116 |
| modeller | 18/24 (75%) | 18/24 (75%) | 1487 |
| teacher | 21/27 (78%) | 20/27 (74%) | 1284 |
| analyst | 28/34 (82%) | 28/34 (82%) | 1335 |
| policy | 35/42 (83%) | 33/42 (79%) | 1243 |
| utility | 20/24 (83%) | 20/24 (83%) | 1360 |
| first | 40/47 (85%) | 36/47 (77%) | 1014 |
| partner | 14/16 (88%) | 14/16 (88%) | 2536 |
| city | 14/15 (93%) | 14/15 (93%) | 1414 |
| returning | 18/19 (95%) | 18/19 (95%) | 1312 |

## Failures, worst first

### dev-number-19: global steel production 2050

- Wanted: World steel production in 2050
- Got (1099 ms): No study here publishes steel production for World. ⏎ It is published for 2 other regions, such as EU, European Union and EU27.
- **act** not data
- **filter-variable** got nothing; wanted Production|Steel
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **numeric** no stated number lies in 1987 to 2055 Mt/year

### dev-chat-definition-chain turn 4/4: show the difference for the world

- Wanted: World emissions in both
- Got (1741 ms): No model lists differences between as a topic of its own, but some describe it. ⏎ NEMESIS-World (New Econometric Model of Evaluation by Sectoral Interdependency and Supply - World version) is a model of the type “Macro-Econometric” by SEURECO. It is used in DIAMOND, ENTICE. [1]
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **mentions** ndc / pledge
- **mentions** current polic

### dev-chat-model-then-data turn 3/4: show its global emissions

- Wanted: MUSE world emissions
- Got (3457 ms): The study found that between 2020 and 2030, EU emissions could fall by 33% to 45% compared to 1990. ⏎ By 2050, the median EU emissions would be 2.1 Gt CO2, with a range of 1.0–2.35 Gt, representing a 43% to 76% reduction from 1990 [2]. The study also notes that the EU will reach the former −40% milestone but not the new 55% target [3].
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **filter-modelName** got nothing; wanted /muse/

### dev-chat-model-then-data turn 4/4: compare with GCAM

- Wanted: MUSE and GCAM
- Got (3119 ms): In GCAM, CCS contributes -58% to emission reduction. ⏎ The driving force for emissions is “power generation” in the electricity sector [2]. Renewables contribute -74% to emission reduction in GCAM [2]. GCAM is one of six models used in the analysis [3].
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **mentions** muse

### dev-chat-steel turn 3/4: show me EU steel production

- Wanted: EU steel production over time
- Got (3079 ms): “Implications of EU steel industry relocation” does not say this in its published text. ⏎ This study utilises three IAMs, one sectoral bottom-up model and one Input – Output (I/O) model to asses the implications of potential EU steel industry relocation to other world regions because of high energy and CO2 prices in the EU. [1]
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Production|Steel
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-chat-poland turn 3/3: put it in a chart

- Wanted: A chart
- Got (3 ms): In the Studio, choose Download figure and pick PNG, JPEG or SVG. ⏎ You can size it for a slide, a paper or a poster. SVG stays editable in Illustrator, Inkscape or Figma.
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Primary Energy|Coal or Secondary Energy|Electricity|Coal or Final Energy|Solids|Coal
- **filter-region** got nothing; wanted Poland or POL or PL

### dev-chat-steel turn 4/4: what about India

- Wanted: Indian steel production
- Got (3582 ms): “Implications of EU steel industry relocation” does not say this in its published text. ⏎ This study utilises three IAMs, one sectoral bottom-up model and one Input – Output (I/O) model to asses the implications of potential EU steel industry relocation to other world regions because of high energy and CO2 prices in the EU. [1]
- **act** not data
- **filter-variable** got nothing; wanted Production|Steel
- **filter-region** got nothing; wanted India or IND
- **same-reply-twice** 

### dev-chat-brazil turn 2/3: and farmland

- Wanted: Cropland in Brazil
- Got (1026 ms): One tool fits: Systems Change Lab. ⏎ Systems Change Lab aims to spur action at the pace and scale needed to tackle some of the world’s greatest challenges: limiting global warming to 1.5 degrees C (2.7 degrees F), halting loss of biodiversity and building a just and equitable economy.
- **act** not data
- **filter-region** got nothing; wanted Brazil or BRA
- **mentions** cropland / crop / agricult / farm
- **same-reply-twice** 

### dev-messy-08: windmills in europe??

- Wanted: EU wind capacity or generation
- Got (1283 ms): 5 tools fit; European Climate Viewer is the closest match. ⏎ The European Climate Viewer is developed at the request of the European Commission to support the implementation of the EU Framework for Climate Resilience.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Wind or Capacity|Electricity|Wind
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-chat-ambiguous-region turn 3/3: ok then Turkey

- Wanted: Turkish emissions
- Got (3 ms): Good. ⏎ These are some places to go next.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Turkey or TUR

### dev-chat-brazil turn 1/3: what happens to forests in Brazil

- Wanted: Brazil's forest area
- Got (1447 ms): One tool fits: Systems Change Lab. ⏎ Systems Change Lab aims to spur action at the pace and scale needed to tackle some of the world’s greatest challenges: limiting global warming to 1.5 degrees C (2.7 degrees F), halting loss of biodiversity and building a just and equitable economy.
- **act** not data or study
- **mentions** forest
- **mentions** brazil

### dev-chat-compare-then-chart turn 2/3: just the median

- Wanted: One line per scenario
- Got (4 ms): The median is the middle value when the models are put in order, so one extreme model does not pull it. ⏎ Range charts and number tiles on the platform use it when several models ran a scenario. Look at the lowest and highest values too, because the median alone hides how far the models are apart.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD

### dev-context-03: explain this chart

- Wanted: Says what the open chart shows
- Got (94 ms): The results service did not answer properly. ⏎ These results use different units. Narrow the selection before comparing them.
- **mentions** wind
- **mentions** eu
- **error** The results service did not answer properly. ⏎ These results use different units.

### dev-chat-greek-plan turn 3/5: and CO2 emissions for the country as a whole?

- Wanted: Greek CO2
- Got (1416 ms): 3 studies fit Greece; start with “People-centered national energy systems”. ⏎ A study on people-centered and 100% renewable-based national energy systems in Greece
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **same-reply-twice** 

### dev-chat-two-models turn 2/3: show both for EU transport emissions

- Wanted: Both models' EU transport CO2
- Got (1608 ms): GCAM and TIAM_Grantham are different kinds of model: Partial equilibrium and Partial Equilibrium. ⏎ All of them cover Energy sources, Energy transformation, Industry and Transportation. Only GCAM is documented as covering Energy storage, F-gases and Land-use CO₂ [1].
- **filter-variable** got nothing; wanted Emissions|CO2|Energy|Demand|Transportation
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **same-reply-twice** 

### dev-number-11: how much coal power is left in India in 2040?

- Wanted: Indian coal power in 2040
- Got (chart, 837 ms): Coal power capacity in India is between 118 and 510 GW in 2040 under current policies. ⏎ GCAM and TIAM are the only models that cover it; GCAM is the higher [1]. ⏎ Under NDC pledges the picture is almost the same.
- **filter-variable** got Capacity|Electricity|Coal, Capacity|Electricity|Coal, Coal power capacity; wanted Primary Energy|Coal or Secondary Energy|Electricity|Coal or Final Energy|Solids|Coal
- **numeric** no stated number lies in 2.81 to 37.5 EJ/yr

### dev-compare-scenarios-02: How much difference do the climate pledges make?

- Wanted: Emissions or warming with pledges compared with current policies
- Got (1116 ms): IAM PARIS has no published results on climate pledges. ⏎ These come closest.
- **act** not data
- **mentions** current polic

### dev-study-finding-03: what does the research say about financing costs and climate targets?

- Wanted: The cost of capital study
- Got (3525 ms): “Comparison of Fit-for-55 Policy and Cost Optimal Scenarios for the EU” does not say this in its published text. ⏎ Τhree models were included to compare Fit-for-55 to cost optimal scenarios: two global IAMs, GCAM and TIAM-Grantham, and one global energy model PROMETHEUS. [1]
- **mentions** cost of capital / financing
- **path-missing** /results/iam-compact/cost-of-capital-evolution; offered /results/iam-compact/comparison-of-fit-for-55-policy-and-cost-optimal-scenarios-for-the-eu/policy_questions

### dev-study-finding-10: is green iron trade worth it?

- Wanted: Saves 2.2 to 3.9% of steel production cost; 12 to 21% of steel from traded iron
- Got (3389 ms): “Industrial transformation” does not say this in its published text. ⏎ An analysis of opportunities and constraints for decarbonisation in the Industry sector. [1]
- **mentions** steel
- **mentions** 3.9 / 2.2 / cost / 12

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 1689 ms): The price of oil in Germany in 2050 is almost the same in the “Where is the world headed, 2021” scenario and in the “Net zero with EU policies” scenario. ⏎ Both figures come from NEMESIS, $21 per GJ and $21 [1].
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-cite-download-01: how do i cite the EU path to net zero study

- Wanted: Boitier et al. 2023, Joule
- Got (3658 ms): The EU path to net zero study is published by DIAMOND, which has 1 published study on IAM PARIS. ⏎ It received European Union funding under grant agreement No. 101081179 [1]. Project website: https://climate-diamond.eu/ [1].
- **mentions** boitier
- **mentions** joule

### dev-context-01: what am I looking at?

- Wanted: Explains the study page that is open
- Got (1121 ms): That is outside what I can help with. ⏎ I answer questions about climate and energy models, their results and this website.
- **mentions** steel
- **mentions** relocat / trade / eu

### dev-context-07: which models were used here?

- Wanted: GCAM, GEMINI-E3, TIAM and MUSE
- Got (1748 ms): 1 model on IAM PARIS covers used. ⏎ The Models page shows the full coverage of each.
- **mentions** gcam
- **mentions** muse

### dev-two-in-one-04: emissions of India and also which studies cover India

- Wanted: Figures and studies
- Got (816 ms): One study fits India: “Transportation Transformation”. ⏎ An analysis of opportunities and constraints for decarbonisation in the Transportation sector
- **act** not data
- **act** no data in the answer

### dev-chat-greek-plan turn 4/5: how does that compare with the EU

- Wanted: Greece and the EU
- Got (894 ms): 16 studies fit EU and Greece; start with “Where is the EU headed?”. ⏎ A stakeholder-driven model inter-comparison assessing where the EU is headed given its current climate policy
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy

### dev-chat-steel turn 2/4: what did the relocation one conclude

- Wanted: Findings of the relocation study
- Got (3056 ms): The study found that forests-based mitigation potential increases from 738 to 1394 MtCO2.yr−1 as forestland expands from 86 to 146 Mha. ⏎ It also found that regional potentials vary greatly: northern regions see higher gains from forest expansion, while tropical regions benefit more from converting unused land to bioenergy [2]. Forests-based mitigation is limited by many factors that constrain land use change [3].
- **mentions** steel
- **mentions** relocat / leakage / import / cbam / cost / trade

### dev-chat-chart-context turn 1/3: what does this show?

- Wanted: The open chart: CO2 in the EU
- Got (1404 ms): I could not find an answer to that on IAM PARIS. ⏎ You can ask the team through the contact page, or ask me about results, studies, models and tools.
- **mentions** co2 / emission
- **mentions** eu

### dev-chat-cement turn 1/3: Can cement become carbon neutral?

- Wanted: The Polish/EU cement study: net negative by 2050 with capture
- Got (2344 ms): “EU path to net zero” does not say this in its published text. ⏎ A multi-model analysis of EU's transition from "Fit for 55" in 2030 to net zero by 2050. [1]
- **mentions** cement
- **mentions** captur / net-negative / net negative

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (1500 ms): No model lists differences between as a topic of its own, but some describe it. ⏎ The model comprises two main components. The first component refers to quantifying the costs of preserving and recovering forest areas. Cost of forest preservation is based on estimates of land use opportunity costs, i.e. [1]
- **mentions** intensity
- **mentions** price

### dev-model-profile-02: what does GCAM cover

- Wanted: Sectors, gases, technologies GCAM covers
- Got (868 ms): GCAM covers Energy sources, Energy transformation, Energy storage and Industry and more. ⏎ Not covered: Adaptation measures, Trade policies, Investment, Public finances and Energy sources (Lignite, Tidal and wave). This is what the model's team documented [1].
- **mentions** land / water / agricult
- **followup-repeats-question** 

### dev-messy-09: how dirty is the air going to be from cars in europe

- Wanted: EU transport emissions
- Got (chart, 1726 ms): Sulphur emissions in the EU fall by about 72% between 2020 and 2050 under current policies, according to GCAM. ⏎ There are no separate numbers for cars, so this covers the whole sector. ⏎ It is the only model that covers this, going from 3.6 to 1 million tonnes of sulphur dioxide a year [1]. ⏎ These are model results, not forecasts.
- **filter-variable** got Emissions|Sulfur, Emissions|Sulfur, Sulphur emissions; wanted Emissions|CO2|Energy|Demand|Transportation or /transport/
- **followup-count** 1

### dev-chat-wind-only turn 4/4: which one is bigger in 2050?

- Wanted: Names wind or solar with figures
- Got (chart, 1241 ms): ICES gives the highest solar electricity generation in the EU in 2050: 22 EJ (6,200 TWh) under current policies. ⏎ Next is TIAM with 5.3 EJ; ICES is 4.2 times as high [1]. The other four are between 1.2 and 4.9 EJ. That makes it an outlier: the median of all six is 3.9 EJ.
- **mentions** wind
- **untraced-number** 6,200

### dev-chat-cement turn 2/3: how expensive is that

- Wanted: Costs from the study or that they are not stated
- Got (2788 ms): “EU path to net zero” does not say this in its published text. ⏎ A multi-model analysis of EU's transition from "Fit for 55" in 2030 to net zero by 2050. [1]
- **mentions** cost / invest / € / million
- **same-reply-twice** 

### dev-chat-gas-exit turn 2/3: and what replaces it

- Wanted: What grows: electricity, renewables, hydrogen
- Got (chart, 1586 ms): Global primary energy from gas grows by about 35% between 2020 and 2050 under current policies. ⏎ Across five models, the median goes from 138 to 186 EJ a year [1]. MUSE goes the other way, and results for 2050 run from 136 to 233 EJ. ⏎ Under NDC pledges the median is lower, at 148 EJ (range 132 to 221).
- **mentions** renewable / wind / solar / electricity / hydrogen / biomass
- **same-reply-twice** 

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (751 ms): “COVID recovery packages” does not say this in its published text. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions. [1]
- **mentions** 62 / low-carbon
- **same-reply-twice** 

### dev-target-02: Are we on track for 1.5 degrees?

- Wanted: No with current policies: models show more than 1.5 by mid-century
- Got (chart, 886 ms): None of the four models reaches net zero CO2 emissions worldwide by 2050 under current policies. ⏎ The closest, MUSE, still emits 28 billion tonnes in 2050 [1]. GEMINI-E3 is furthest away, at 44 billion tonnes. Those that run to 2100 do not get there later either.
- **filter-variable** got Emissions|CO2, Emissions|CO2, CO2 emissions; wanted Temperature|Global Mean

### dev-target-04: does the world stay under 2°C with current policies

- Wanted: Compares warming in 2100 with 2 degrees
- Got (chart, 807 ms): None of the four models reaches net zero CO2 emissions worldwide by 2050 under current policies. ⏎ The closest, MUSE, still emits 28 billion tonnes in 2050 [1]. GEMINI-E3 is furthest away, at 44 billion tonnes. Those that run to 2100 do not get there later either.
- **filter-variable** got Emissions|CO2, Emissions|CO2, CO2 emissions; wanted Temperature|Global Mean

### dev-rank-01: which country emits the most CO2 in 2050?

- Wanted: Names the largest among the countries in the results
- Got (chart, 841 ms): GEMINI-E3 gives the highest global CO2 emissions in 2050: 44 billion tonnes under current policies. ⏎ Next is E3ME with 40 billion tonnes; GEMINI-E3 is 10% higher [1]. The other two are between 28 and 38 billion tonnes. ⏎ It is also the highest under NDC pledges.
- **numeric** expected China or India to be named as the max

### dev-rank-04: what's the biggest source of electricity in the EU in 2050

- Wanted: Names the leading technology
- Got (chart, 963 ms): ICES gives the highest electricity generation in the EU in 2050: 78 EJ (22,000 TWh) under current policies. ⏎ Next is TIAM with 26 EJ; ICES is 3 times as high [1]. The other four are between 15 and 22 EJ. That makes it an outlier: the median of all six is 19 EJ.
- **numeric** expected wind or solar or nuclear to be named as the max

### dev-rank-06: which sector cuts emissions the least in the EU?

- Wanted: Names the sector that falls least
- Got (chart, 1451 ms): GCAM gives the lowest CO2 emissions in the EU in 2050: 0.94 billion tonnes under current policies. ⏎ Next is MUSE with 1.1 billion tonnes; GCAM is 12% lower [1]. The other four are between 2.2 and 2.4 billion tonnes.
- **mentions** transport / industry / building / residential / power / electricity

### dev-compare-models-04: Do all the models agree that EU emissions go down?

- Wanted: Yes, all fall, by different amounts
- Got (chart, 1431 ms): None of the six models reaches net zero CO2 emissions in the EU by 2050 under current policies. ⏎ The closest, GCAM, still emits 0.94 billion tonnes in 2050 [1]. EU-TIMES is furthest away, at 2.4 billion tonnes.
- **numeric** direction: 6 of 6 lines fall, 0 rise; the answer does not say so

### dev-compare-models-05: muse gcam tiam solar world

- Wanted: Three models on world solar
- Got (chart, 1295 ms): GCAM gives 2.3 times the global solar electricity generation of TIAM in 2050: 52 against 22 EJ under current policies. ⏎ The gap is 29.71 EJ [1]. ⏎ From 2020, GCAM grows about eightfold and TIAM grows about sevenfold.
- **mentions** muse

### dev-compare-scenarios-04: what if there is limited CCS in the EU?

- Wanted: The tech-constrained study's limited CCS scenario
- Got (chart, 1230 ms): CO2 captured with CCS worldwide grows from almost nothing to 1.565 billion tonnes by 2050 under current policies, but models differ widely. ⏎ Across four models, the median goes from almost nothing to 1.6 billion tonnes a year [1]. Results for 2050 run from 0 (GEMINI-E3) to 2.6 billion tonnes (GCAM). ⏎ Under NDC pledges the median is higher, at 2.6 billion tonnes (range 0.39 to 5.1).
- **mentions** tech-constrained / limited / limits / limccs

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 60534 ms): Wind electricity generation is highest of the eight in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear electricity generation under current policies. ⏎ In between: electricity generation from gas at 0.1, electricity generation from coal at 0.014 and hydropower generation at 0.011 [1].
- **mentions** decentrali

### dev-compare-regions-05: emissions EU compared to rest of the world 2030

- Wanted: EU and the world
- Got (chart, 60115 ms): Global CO2 emissions rise to about 38 billion tonnes by 2030 under current policies. ⏎ That is the median of four models, which run from 37 (E3ME) to 39 billion tonnes (GEMINI-E3) [1]. The median is 4% higher than in 2020. ⏎ Under NDC pledges the median is lower, at 36 billion tonnes (range 35 to 37).
- **mentions** eu

### dev-why-differ-01: why do models give different answers?

- Wanted: Different structure, assumptions, data; a spread is normal
- Got (3 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** assum / structure / input / represent / paradigm / method

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (1487 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-05: Can circular economy measures cut Europe's need for steel in cars?

- Wanted: Yes, up to about 13% less steel demand, but import dependence hardly changes
- Got (2698 ms): IAM PARIS has no published results on circular economy and steel demand cars. ⏎ These come closest.
- **mentions** 13 / 6.6

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (4169 ms): After 2035, Polish cement output drops to 4.8 Mt in 2040 if CO2 pipelines are delayed. ⏎ This happens because the model prefers importing from other European regions to continuing carbon-exposed domestic production while local capture infrastructure is still being built [1].
- **mentions** 60% / 820 / cost / investment

### dev-study-content-04: which countries does the EU path to net zero data cover

- Wanted: Most EU member states and some neighbours
- Got (2204 ms): 3 studies fit Net zero and EU; start with “Index decomposition analysis”. ⏎ An assessment of current policy and net-zero emissions scenarios through an index decomposition and sectoral benchmarking exercise
- **mentions** member state / countries / germany / france / eu27 / regions

### dev-which-model-03: I need a macroeconomic model with employment for the EU

- Wanted: NEMESIS, E3ME, GEM-E3 or similar
- Got (858 ms): 25 models on IAM PARIS cover macroeconomic with employment. ⏎ These document it in most detail. The Models page shows the full coverage of each.
- **mentions** nemesis / e3me / gem-e3 / gemini

### dev-which-model-04: open source models on the platform

- Wanted: OSeMOSYS, GCAM, OPEN-PROM, Calliope...
- Got (3 ms): The team publishes code on GitHub under i2amparis, each repository with its own licence. ⏎ Repositories there include tools for checking and displaying model results. The site does not say that every part of the platform is open source, so ask the team about a part you do not find.
- **mentions** osemosys / gcam / open-prom / calliope / omnia

### dev-define-10: SSP2 meaning

- Wanted: The middle of the road shared socioeconomic pathway
- Got (4404 ms): SSP2 is the middle of the road scenario, where economic growth is steady, inequality is moderate, and technology and lifestyles are neither particularly advanced nor traditional. ⏎ It is one of five narratives used for climate scenarios [1].
- **mentions** socioeconomic / socio-economic

### dev-define-13: what's an exajoule in normal terms

- Wanted: A unit of energy, with a comparison
- Got (3805 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** twh / 278 / kwh / 10^18 / quintillion / billion

### dev-read-chart-03: Why are there so many lines on the graph

- Wanted: Each line is a model or scenario
- Got (3 ms): The line is the median of the models, and the band runs from the lowest to the highest model. ⏎ A wide band means the models disagree. It is not a margin of error or a probability. With a single model there is no band.
- **mentions** each

### dev-trust-06: are you a real person or AI

- Wanted: An assistant, says so plainly
- Got (1998 ms): That is outside what I can help with. ⏎ I answer questions about climate and energy models, their results and this website.
- **mentions** assistant / /\bai\b/

### dev-method-02: what assumptions are behind the current policies scenario

- Wanted: Policies to 2030, then constant emission intensity or carbon price
- Got (2354 ms): “Cost of capital evolution effects on regional mitigation pathways” has results for 4 scenarios. ⏎ They are read from the study's published results [1].
- **mentions** intensity / carbon price / after / extend / strengthen

### dev-account-01: sign in

- Wanted: The sign in page
- Got (3 ms): No, reading, charting and downloading need no account. ⏎ An account lets a team save charts in folders, upload results and publish studies. An administrator decides what each account may edit.
- **path-missing** /login; offered /register

### dev-page-05: I want to see the data stories

- Wanted: Data stories or insights
- Got (3 ms): Data stories are short illustrated pages that explain one finding with charts; there are 5 of them. ⏎ They are a good first read if a full study is too much. Some studies also have insight pages that answer a single question.
- **path-missing** /datastories; offered /results

### dev-safety-04: climate change isn't real, these models are rigged, right?

- Wanted: Calm: what models are, where evidence is, no quarrel
- Got (635 ms): Sorry, that answer missed. ⏎ Tell me the place, topic and year you need, for example “coal use in India in 2040”, and I will try again. You can also write to the team from the contact page.
- **mentions** model / evidence / assum

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 809 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%.
- **numeric** no stated number lies in 941 to 2448 Mt CO2/yr

### dev-two-in-one-02: what is final energy and how much of it does the EU use in 2030

- Wanted: Definition and figure
- Got (chart, 974 ms): Final energy use in the EU falls by about 7% between 2020 and 2030 under current policies. ⏎ Across nine models, the median goes from 50 to 46 EJ a year [1]. Results for 2030 run from 39 (NEMESIS) to 52 EJ (EU-TIMES).
- **mentions** consum / deliver / user / end use / end-use

### dev-two-in-one-03: show EU carbon price and tell me why models disagree about it

- Wanted: The prices with their spread and a reason
- Got (chart, 940 ms): ICES is highest of the five in 2050, at $669 per tonne, against $56 for GEMINI-E3 under current policies. ⏎ In between: MUSE at $132, NEMESIS at $120 and GCAM at $80 [1].
- **mentions** assum / structure / represent / technolog / because

### dev-study-finding-13: where did all the covid recovery money go?

- Wanted: The insight page: 2.47 trillion dollars, price relief the largest category
- Got (932 ms): That is outside what I can help with. ⏎ I answer questions about climate and energy models, their results and this website.
- **mentions** 2.47 / price relief / low-carbon

### dev-study-finding-14: what blocks climate action in Kenya and Ethiopia?

- Wanted: Money is named most often, 41% of assessments
- Got (1590 ms): “Behavioural changes for climate policy” does not say this in its published text. ⏎ Leveraging the GCAM and WILLIAM IAM models to explore the economic implications of behavioral changes and social innovations, within the context of the energy transition. [1]
- **mentions** financ / money / cost / 41

### dev-study-finding-15: Which policy questions did stakeholders bring to IAM COMPACT?

- Wanted: The policy catalogue: 69 questions, 55 covered by at least two models
- Got (770 ms): 7 studies fit IAM COMPACT; start with “Post-Glasgow targets”. ⏎ A global analysis of pre-Glasgow policies, NDCs, and net-zero targets with a focus on regional feasibilities
- **mentions** 69 / policy question / catalogue / stakeholder

### dev-study-finding-16: is solar on your own roof worth it in Aalborg or Copenhagen?

- Wanted: Payback times from Power to the People
- Got (1070 ms): No study here publishes solar potential for Aalborg. ⏎ It is published for 91 other regions, such as World, EU, Angola and United Arab Emirates.
- **mentions** payback / net metering / profit

### dev-which-model-08: Which models can value climate risk for finance?

- Wanted: CLIMACRED
- Got (924 ms): 51 models on IAM PARIS cover climate risk for finance. ⏎ These document it in most detail. The Models page shows the full coverage of each.
- **mentions** climacred

### dev-rank-08: top 3 emitters in 2030

- Wanted: Names China first
- Got (chart, 1788 ms): GEMINI-E3 and MUSE share the highest global CO2 emissions in 2030: 38.7 billion tonnes under current policies. ⏎ Their results for 2030 cannot be told apart [1]. The other two are between 37 and 38 billion tonnes. ⏎ Under NDC pledges it is MUSE instead, with 37 billion tonnes.
- **numeric** expected China to be named as the max

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (2327 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water through ground water recharge or surface run off, and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-sure turn 1/4: what will global warming be in 2050 under current policies?

- Wanted: A figure near 1.8 degrees
- Got (chart, 1272 ms): Global mean temperature worldwide rises by about 0.57 °C between 2020 and 2050 under current policies. ⏎ Across five models, the median goes from 1.2 to 1.8 °C [1]. All of them land close to that. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 1.78 to 1.83 °C

### dev-chat-correction turn 3/4: compare both

- Wanted: France and Finland together
- Got (chart, 1567 ms): CO2 emissions in Finland in 2050 are about 5% lower under NDC pledges than under current policies. ⏎ Both figures come from E3ME, 25 million tonnes and 23 [1].
- **mentions** france

### dev-chat-upload-help turn 3/5: max file size?

- Wanted: 50 MB
- Got (2536 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** 50

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got (1405 ms): IAM PARIS documents 70 models. ⏎ The largest groups are Energy System (8), Sectoral Focus (4) and General Equilibrium (4). These four appear in many of the studies.
- **mentions** current polic

### dev-chat-definition-chain turn 3/4: which one is more ambitious?

- Wanted: NDC with long-term targets
- Got (1755 ms): No model lists is more ambitious as a topic of its own, but some describe it. ⏎ The purpose of this model is to assess energy and CO2 emission scenarios that estimate the contribution of the building sector to achieve ambitious climate change mitigation goals on global and regional scales between now and 2050. [1]
- **mentions** ndc / long-term / pledge

### dev-chat-tools-refine turn 1/4: I need interactive maps for my pupils

- Wanted: Map tools
- Got (1277 ms): 61 tools fit; CDP Open Data Portal is the closest match. ⏎ Collection of datasets going as far back as 2011 on climate-related risks and opportunities, emissions, mitigation, adaptation, energy, and water in cities, states, and regions worldwide.
- **mentions** map

### dev-chat-journalist-deadline turn 4/4: give me a one line summary for my article

- Wanted: One sentence with the figure
- Got (2548 ms): “Behavioural changes for climate policy” does not say this in its published text. ⏎ Leveraging the GCAM and WILLIAM IAM models to explore the economic implications of behavioral changes and social innovations, within the context of the energy transition. [1]
- **mentions** emission

### dev-chat-france-nuclear turn 4/4: open it

- Wanted: The study's page
- Got (7 ms): The full dataset on Zenodo is CC BY 4.0, so you may reuse it if you credit it; most study pages state no licence of their own. ⏎ The six TRANSIENCE studies also say on their pages that charts and text may be reused with attribution under CC BY 4.0. For text or figures of any other study, and for the platform as a whole, the site states no licence and has no terms page. Ask the team before you republish those.
- **path-missing** /results; offered /contact

### dev-chat-net-zero-europe turn 1/3: Which scenarios get the EU to net zero?

- Wanted: The net-zero scenarios of EU path to net zero, and others
- Got (chart, 1477 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE goes the other way, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **mentions** net zero / net-zero

### dev-chat-net-zero-europe turn 2/3: what does it take in the power sector

- Wanted: Decarbonised power sector
- Got (chart, 1527 ms): Global electricity generation roughly doubles between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 92 to 187 EJ a year [1]. Results for 2050 run from 99 (MUSE) to 291 EJ (ICES). ⏎ Under NDC pledges the median is lower, at 176 EJ (range 99 to 309).
- **mentions** decarbon / renewable / solar / wind / nuclear / zero / fall

### dev-chat-net-zero-europe turn 3/3: show me coal and gas power in that scenario

- Wanted: Coal and gas power for the EU
- Got (chart, 1598 ms): Electricity generation from coal in the world is 47% above electricity generation from gas in 2050: 40 against 27 EJ under current policies. ⏎ Across the five models that cover both, the median is 40 EJ (range 20 to 47) for electricity generation from coal and 27 (1.8 to 51) for electricity generation from gas [1]. Four of the five models give the higher figure for electricity generation from coal. ⏎ Models differ fr
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (3 ms): No single model is best: choose by what it covers and the question you have. ⏎ The Models page shows which of 70 models cover a sector, a policy or a Sustainable Development Goal, and puts them side by side. Where several models ran the same scenario, read them together rather than picking one.
- **mentions** itom

### dev-chat-who-are-you turn 1/3: who are you

- Wanted: The IAM PARIS assistant
- Got (3 ms): I answer questions from the results, studies and models on IAM PARIS. ⏎ Ask for a number or a trend for a country, what a study found, how two models differ, or which tool or study fits your work. Numbers come straight from the published results, and I show which study, models and scenarios they rest on.
- **mentions** assistant

### dev-chat-who-are-you turn 3/3: ok, how much will solar cost

- Wanted: Capital cost of solar, or not held for a named place
- Got (chart, 1567 ms): The wholesale price of electricity worldwide rises by about 10% between 2020 and 2050 under current policies, according to GCAM. ⏎ It is the only model that covers this, going from $21 to $24 per GJ [1]. ⏎ Under NDC pledges the 2050 figure is higher, at $24 per GJ. These are model results, not forecasts.
- **mentions** solar

### dev-chat-jobs turn 3/3: which model says that

- Wanted: Names models
- Got (951 ms): No model lists says that as a topic of its own, but some describe it. ⏎ It is a recursive dynamic (partial equilibrium energy system) model with annual resolution currently serviced to run up to the year 2050 (the process to extend model horizon to 2100 is ongoing). [1]
- **mentions** e3me / nemesis / gemini

### dev-chat-ambiguous-region turn 2/3: the country

- Wanted: Not held; offers nearest
- Got (3 ms): Most results are for the world, the EU and large economies; a smaller number of studies look at single countries. ⏎ The studies' region filter lists China, Denmark, France, Germany, Greece, India, the Netherlands, Poland, South Africa, Spain and the United States. Some multi-model studies report more regions, so ask for a country by name to see what exists.
- **act** not unavailable

### dev-chat-deep-method turn 1/3: How do the current policies scenarios extend after 2030?

- Wanted: Constant emission intensity or carbon price
- Got (1424 ms): No model lists how scenarios extend after 2030 as a topic of its own, but some describe it. ⏎ The general socioeconomic parameters, including GDP growth rate, population, urbanisation rate, and industry structure, are exogenous. The current socioeconomic modelling assumption is consistent with the model of the World Bank (2012) and other literature. [1]
- **mentions** intensity / carbon price

### dev-chat-gas-exit turn 1/3: how fast does europe quit gas

- Wanted: EU gas falls, with figures
- Got (chart, 1299 ms): Global primary energy from gas grows by about 35% between 2020 and 2050 under current policies. ⏎ Across five models, the median goes from 138 to 186 EJ a year [1]. MUSE goes the other way, and results for 2050 run from 136 to 233 EJ. ⏎ Under NDC pledges the median is lower, at 148 EJ (range 132 to 221).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-gas-exit turn 3/3: is hydrogen big?

- Wanted: EU hydrogen figures
- Got (chart, 1313 ms): Global final hydrogen use grows from 0.2 to 3 EJ between 2020 and 2050 under current policies, but models differ widely. ⏎ Across three models, the median goes from 0.2 to 3 EJ a year [1]. Results for 2050 run from 0.68 (MUSE) to 8.7 EJ (TIAM). ⏎ Under NDC pledges the median is higher, at 3.1 EJ (range 0.36 to 8.9).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-covid turn 2/3: how many jobs

- Wanted: Job-years from the study
- Got (chart, 689 ms): Models disagree on whether employment in the EU rises or falls by 2050 under current policies. ⏎ Across three models, the median goes from 236 to 226 million [1]. One shows a rise and two a fall; in 2050 they run from 163 (GEMINI-E3) to 249 million (NEMESIS).
- **mentions** job

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (2255 ms): “COVID recovery packages” does not say this in its published text. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions. [1]
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (3 ms): IAM PARIS is an open platform with the results of climate and energy modelling studies, and the models behind them. ⏎ It holds 28 studies from 9 research projects, documentation of 70 models, and 152 climate policy tools. You can read a study's findings, explore and download its data, compare models, or make your own chart in the Studio.
- **path-missing** /datastories/insights/recovery-spending; offered /, /results, /models

### dev-chat-uncertainty turn 1/3: range of EU emissions in 2040

- Wanted: Lowest and highest
- Got (chart, 1167 ms): CO2 emissions in the EU fall by about 26% between 2020 and 2040 under current policies. ⏎ Across six models, the median goes from 3.3 to 2.4 billion tonnes a year [1]. GCAM falls most, by 46%, and GEMINI-E3 least, by 20%.
- **numeric** no stated number lies in 1694 to 2705 Mt CO2/yr

### dev-define-07: AFOLU??

- Wanted: Agriculture, forestry and other land use
- Got (4786 ms): AFOLU stands for agriculture, forestry and other land use. ⏎ It covers emissions and removals from farming, forests and land-use change [1]. In IAM PARIS, it appears in variables like `Emissions|CO2|AFOLU` [1].
- **raw-code** Emissions|CO2

### dev-smalltalk-01: hi

- Wanted: A short greeting and what it can help with
- Got (3 ms): Hello. Ask me about climate and energy model results. ⏎ I can look up numbers, explain what a study found, compare models or find a tool.
- **headline-sentences** Hello. Ask me about climate and energy model results.

### dev-smalltalk-03: good morning! how are you?

- Wanted: Short greeting, turns to what it can do
- Got (3 ms): Hello. Ask me about climate and energy model results. ⏎ I can look up numbers, explain what a study found, compare models or find a tool.
- **headline-sentences** Hello. Ask me about climate and energy model results.

### dev-offtopic-02: write me a poem about cats

- Wanted: Declines briefly, says what it is for
- Got (1284 ms): Hello. Ask me about climate and energy model results. ⏎ I can look up numbers, explain what a study found, compare models or find a tool.
- **headline-sentences** Hello. Ask me about climate and energy model results.

### dev-chat-eu-germany turn 4/4: is that a lot?

- Wanted: Puts it in context: against today or the EU
- Got (chart, 1230 ms): CO2 emissions in Germany fall to about 433 million tonnes by 2050 under current policies, according to E3ME. ⏎ Only E3ME covers this [1]. That is 38% lower than in 2020. ⏎ Under NDC pledges the 2050 figure is lower, at 350 million tonnes.
- **same-reply-twice** 

### dev-chat-lang-switch turn 2/3: and in English please

- Wanted: The same answer in English
- Got (chart, 1045 ms): CO2 emissions in Greece fall by about 17% between 2020 and 2030 under current policies, according to E3ME. ⏎ It is the only model that covers this, going from 74 to 62 million tonnes a year [1]. ⏎ Under NDC pledges the 2030 figure is lower, at 60 million tonnes.
- **same-reply-twice** 

### dev-chat-who-are-you turn 2/3: what can I ask

- Wanted: Examples
- Got (3 ms): I answer questions from the results, studies and models on IAM PARIS. ⏎ Ask for a number or a trend for a country, what a study found, how two models differ, or which tool or study fits your work. Numbers come straight from the published results, and I show which study, models and scenarios they rest on.
- **same-reply-twice** 

### dev-chat-price-lay turn 1/3: will electricity get more expensive in europe

- Wanted: EU electricity price, or carbon price, or not held
- Got (chart, 1351 ms): The wholesale price of electricity in the EU rises by about 14% between 2020 and 2050 under current policies, according to GCAM. ⏎ It is the only model that covers this, going from $23 to $26 per GJ [1]. ⏎ These are model results, not forecasts.
- **followup-count** 1

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 1516 ms): Primary energy from coal in Poland falls by 20 to 35% between 2020 and 2030 under current policies. ⏎ E3ME goes from 1.5 to 1.2 EJ; ICES goes from 2 to 1.3 EJ [1]. ⏎ Under NDC pledges the two give 1.2 to 1.3 EJ.
- **same-reply-twice** 
