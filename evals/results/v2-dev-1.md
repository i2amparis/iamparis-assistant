# v2-dev-1

Set `dev` against http://127.0.0.1:8798/api, 2026-12-25 01:58 UTC. 300 cases, 401 turns.

| | |
| --- | --- |
| Turns that do what was asked | 237/401 (59%) |
| ... and keep every rule | 232/401 (58%) |
| Conversations where every turn does what was asked | 2/40 (5%) |
| Time per turn | median 1294 ms, 90% within 3146 ms |

Not what was asked (turns): no-reply 111, mentions 37, filter-variable 9, numeric 7, act 7, filter-region 3, path-missing 3, years 2, filter-scenario 1
Rules broken (turns): headline-sentences 3, same-reply-twice 2, followup-repeats-question 1, raw-code 1, error 1, followup-count 1, untraced-number 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| follow-up | 7/45 (16%) | 6/45 (13%) | 0 |
| refine | 2/12 (17%) | 2/12 (17%) | 0 |
| two-in-one | 1/4 (25%) | 1/4 (25%) | 1128 |
| study-finding | 9/23 (39%) | 9/23 (39%) | 2084 |
| rank | 4/10 (40%) | 4/10 (40%) | 1557 |
| compare-scenarios | 4/10 (40%) | 4/10 (40%) | 1301 |
| why-differ | 3/7 (43%) | 3/7 (43%) | 2760 |
| page | 5/11 (45%) | 5/11 (45%) | 3 |
| compare-models | 5/10 (50%) | 5/10 (50%) | 1221 |
| context | 4/8 (50%) | 4/8 (50%) | 1317 |
| which-model | 6/10 (60%) | 6/10 (60%) | 1141 |
| trust | 6/10 (60%) | 6/10 (60%) | 6 |
| method | 3/5 (60%) | 3/5 (60%) | 1963 |
| frustration | 3/5 (60%) | 3/5 (60%) | 3 |
| number | 20/32 (63%) | 20/32 (63%) | 1164 |
| cite-download | 7/11 (64%) | 7/11 (64%) | 4 |
| about | 7/11 (64%) | 7/11 (64%) | 3 |
| account | 2/3 (67%) | 2/3 (67%) | 6 |
| messy | 8/12 (67%) | 8/12 (67%) | 1333 |
| correction | 2/3 (67%) | 2/3 (67%) | 1564 |
| target | 7/10 (70%) | 7/10 (70%) | 1276 |
| define | 12/17 (71%) | 11/17 (65%) | 3598 |
| studio | 5/7 (71%) | 5/7 (71%) | 947 |
| read-chart | 3/4 (75%) | 3/4 (75%) | 9 |
| smalltalk | 6/8 (75%) | 4/8 (50%) | 3 |
| unavailable | 9/12 (75%) | 9/12 (75%) | 1091 |
| trend | 20/26 (77%) | 20/26 (77%) | 1312 |
| which-study | 10/12 (83%) | 10/12 (83%) | 1449 |
| safety | 5/6 (83%) | 5/6 (83%) | 947 |
| language | 5/6 (83%) | 5/6 (83%) | 960 |
| compare-regions | 6/7 (86%) | 6/7 (86%) | 1267 |
| study-content | 6/7 (86%) | 6/7 (86%) | 1777 |
| which-tool | 7/8 (88%) | 7/8 (88%) | 1307 |
| model-profile | 9/10 (90%) | 9/10 (90%) | 2409 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 1443 |
| upload | 8/8 (100%) | 8/8 (100%) | 2208 |
| contact | 3/3 (100%) | 3/3 (100%) | 5 |
| offtopic | 4/4 (100%) | 3/4 (75%) | 1779 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 268 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| investor | 10/22 (45%) | 10/22 (45%) | 1261 |
| returning | 9/19 (47%) | 9/19 (47%) | 3 |
| ngo | 16/31 (52%) | 15/31 (48%) | 1266 |
| utility | 13/24 (54%) | 13/24 (54%) | 1145 |
| journalist | 23/42 (55%) | 23/42 (55%) | 947 |
| analyst | 19/34 (56%) | 19/34 (56%) | 1132 |
| officer | 9/16 (56%) | 9/16 (56%) | 1045 |
| phd | 25/42 (60%) | 25/42 (60%) | 1260 |
| first | 29/47 (62%) | 27/47 (57%) | 3 |
| modeller | 15/24 (63%) | 15/24 (63%) | 1142 |
| teacher | 17/27 (63%) | 16/27 (59%) | 1198 |
| city | 10/15 (67%) | 10/15 (67%) | 1202 |
| policy | 30/42 (71%) | 29/42 (69%) | 1215 |
| partner | 12/16 (75%) | 12/16 (75%) | 7 |

## Failures, worst first

### dev-number-17: what is the US projected to emit in 2050 with current policies

- Wanted: US CO2 in 2050 under current policies
- Got (2385 ms): No study here publishes CO2 emissions for US. ⏎ It is published for 96 other regions, such as World, EU, Argentina and Australia.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted USA or USA or United_States
- **years** 2050 not covered
- **filter-scenario** got nothing; wanted /cur_?pol|_cp$|^cp_|current pol|wwh/
- **numeric** no stated number lies in -488 to 5256 Mt CO2/yr

### dev-number-19: global steel production 2050

- Wanted: World steel production in 2050
- Got (1164 ms): No study here publishes global steel production for World. ⏎ It is published for 2 other regions, such as EU, European Union and EU27.
- **act** not data
- **filter-variable** got nothing; wanted Production|Steel
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **numeric** no stated number lies in 1987 to 2055 Mt/year

### dev-messy-08: windmills in europe??

- Wanted: EU wind capacity or generation
- Got (935 ms): 5 tools fit; European Climate Viewer is the closest match. ⏎ The European Climate Viewer is developed at the request of the European Commission to support the implementation of the EU Framework for Climate Resilience.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Wind or Capacity|Electricity|Wind
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-context-03: explain this chart

- Wanted: Says what the open chart shows
- Got (260 ms): The results service did not answer properly. ⏎ These results use different units. Narrow the selection before comparing them.
- **mentions** wind
- **mentions** eu
- **error** The results service did not answer properly. ⏎ These results use different units.

### dev-chat-greek-plan turn 3/5: and CO2 emissions for the country as a whole?

- Wanted: Greek CO2
- Got (1044 ms): 3 studies fit Greece; start with “People-centered national energy systems”. ⏎ A study on people-centered and 100% renewable-based national energy systems in Greece
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **same-reply-twice** 

### dev-number-11: how much coal power is left in India in 2040?

- Wanted: Indian coal power in 2040
- Got (chart, 1491 ms): Coal power capacity in India is between 118 and 510 GW in 2040 under current policies. ⏎ GCAM and TIAM are the only models that cover it; GCAM is the higher [1]. ⏎ Under NDC pledges the picture is almost the same.
- **filter-variable** got Capacity|Electricity|Coal, Capacity|Electricity|Coal, Coal power capacity; wanted Primary Energy|Coal or Secondary Energy|Electricity|Coal or Final Energy|Solids|Coal
- **numeric** no stated number lies in 2.81 to 37.5 EJ/yr

### dev-compare-scenarios-02: How much difference do the climate pledges make?

- Wanted: Emissions or warming with pledges compared with current policies
- Got (1162 ms): IAM PARIS has no published results on climate pledges. ⏎ These come closest.
- **act** not data
- **mentions** current polic

### dev-study-finding-03: what does the research say about financing costs and climate targets?

- Wanted: The cost of capital study
- Got (3817 ms): “Comparison of Fit-for-55 Policy and Cost Optimal Scenarios for the EU” does not say this in its published text. ⏎ Τhree models were included to compare Fit-for-55 to cost optimal scenarios: two global IAMs, GCAM and TIAM-Grantham, and one global energy model PROMETHEUS. [1]
- **mentions** cost of capital / financing
- **path-missing** /results/iam-compact/cost-of-capital-evolution; offered /results/iam-compact/comparison-of-fit-for-55-policy-and-cost-optimal-scenarios-for-the-eu/policy_questions

### dev-study-finding-10: is green iron trade worth it?

- Wanted: Saves 2.2 to 3.9% of steel production cost; 12 to 21% of steel from traded iron
- Got (3697 ms): “Industrial transformation” does not say this in its published text. ⏎ An analysis of opportunities and constraints for decarbonisation in the Industry sector. [1]
- **mentions** steel
- **mentions** 3.9 / 2.2 / cost / 12

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 2217 ms): The price of oil in Germany in 2050 is almost the same in the “Where is the world headed, 2021” scenario and in the “Net zero with EU policies” scenario. ⏎ This study has no “chemical recycling” or “stock” scenario for this, so its main ones are shown. ⏎ Both figures come from NEMESIS, $21 per GJ and $21 [1].
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-cite-download-01: how do i cite the EU path to net zero study

- Wanted: Boitier et al. 2023, Joule
- Got (4057 ms): The EU path to net zero study is published by DIAMOND, which has 1 published study on IAM PARIS. ⏎ It received European Union funding under grant agreement No. 101081179 [1]. Project website: https://climate-diamond.eu/ [1].
- **mentions** boitier
- **mentions** joule

### dev-context-01: what am I looking at?

- Wanted: Explains the study page that is open
- Got (1668 ms): That is outside what I can help with. ⏎ I answer questions about climate and energy models, their results and this website.
- **mentions** steel
- **mentions** relocat / trade / eu

### dev-context-07: which models were used here?

- Wanted: GCAM, GEMINI-E3, TIAM and MUSE
- Got (1237 ms): 1 model on IAM PARIS covers used. ⏎ The Models page shows the full coverage of each.
- **mentions** gcam
- **mentions** muse

### dev-two-in-one-04: emissions of India and also which studies cover India

- Wanted: Figures and studies
- Got (1608 ms): One study fits India: “Transportation Transformation”. ⏎ An analysis of opportunities and constraints for decarbonisation in the Transportation sector
- **act** not data
- **act** no data in the answer

### dev-chat-greek-plan turn 4/5: how does that compare with the EU

- Wanted: Greece and the EU
- Got (1428 ms): 16 studies fit EU and Greece; start with “Where is the EU headed?”. ⏎ A stakeholder-driven model inter-comparison assessing where the EU is headed given its current climate policy
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy

### dev-model-profile-02: what does GCAM cover

- Wanted: Sectors, gases, technologies GCAM covers
- Got (1155 ms): GCAM covers Energy sources, Energy transformation, Energy storage and Industry and more. ⏎ Not covered: Adaptation measures, Trade policies, Investment, Public finances and Energy sources (Lignite, Tidal and wave). This is what the model's team documented [1].
- **mentions** land / water / agricult
- **followup-repeats-question** 

### dev-messy-09: how dirty is the air going to be from cars in europe

- Wanted: EU transport emissions
- Got (chart, 1357 ms): Sulphur emissions in the EU fall by about 72% between 2020 and 2050 under current policies, according to GCAM. ⏎ There are no separate numbers for cars, so this covers the whole sector. ⏎ The figure goes from 3.6 to 1 million tonnes of sulphur dioxide a year [1]. Only this model covers it. ⏎ These are model results, not forecasts.
- **filter-variable** got Emissions|Sulfur, Emissions|Sulfur, Sulphur emissions; wanted Emissions|CO2|Energy|Demand|Transportation or /transport/
- **followup-count** 1

### dev-chat-wind-only turn 4/4: which one is bigger in 2050?

- Wanted: Names wind or solar with figures
- Got (chart, 1411 ms): ICES gives the highest solar electricity generation in the EU in 2050: 22 EJ (6,200 TWh) under current policies. ⏎ Next is TIAM with 5.3 EJ; ICES is 4.2 times as high [1]. The other four are between 1.2 and 4.87 EJ. That makes it an outlier: the median of all six is 3.93 EJ.
- **mentions** wind
- **untraced-number** 6,200

### dev-target-02: Are we on track for 1.5 degrees?

- Wanted: No with current policies: models show more than 1.5 by mid-century
- Got (chart, 1212 ms): None of the four models reaches net zero CO2 emissions worldwide within the years it covers under current policies. ⏎ The closest, MUSE, still emits 24.1 billion tonnes of CO2 in 2100 [1]. GCAM is furthest away, at 47.3 billion tonnes of CO2 in 2100.
- **filter-variable** got Emissions|CO2, Emissions|CO2, CO2 emissions; wanted Temperature|Global Mean

### dev-target-04: does the world stay under 2°C with current policies

- Wanted: Compares warming in 2100 with 2 degrees
- Got (chart, 1274 ms): None of the four models reaches net zero CO2 emissions worldwide within the years it covers under current policies. ⏎ The closest, MUSE, still emits 24.1 billion tonnes of CO2 in 2100 [1]. GCAM is furthest away, at 47.3 billion tonnes of CO2 in 2100.
- **filter-variable** got Emissions|CO2, Emissions|CO2, CO2 emissions; wanted Temperature|Global Mean

### dev-rank-01: which country emits the most CO2 in 2050?

- Wanted: Names the largest among the countries in the results
- Got (chart, 1278 ms): GEMINI-E3 gives the highest global CO2 emissions in 2050: 44 billion tonnes of CO2 under current policies. ⏎ Next is E3ME with 40 billion tonnes of CO2; GEMINI-E3 is 10% higher [1]. The other two are between 28.3 and 38.4 billion tonnes of CO2. ⏎ It is also the highest under NDC pledges.
- **numeric** expected China or India to be named as the max

### dev-rank-04: what's the biggest source of electricity in the EU in 2050

- Wanted: Names the leading technology
- Got (chart, 1772 ms): ICES gives the highest electricity generation in the EU in 2050: 78 EJ (22,000 TWh) under current policies. ⏎ Next is TIAM with 26 EJ; ICES is 3 times as high [1]. The other four are between 14.5 and 21.5 EJ. That makes it an outlier: the median of all six is 18.7 EJ.
- **numeric** expected wind or solar or nuclear to be named as the max

### dev-rank-06: which sector cuts emissions the least in the EU?

- Wanted: Names the sector that falls least
- Got (chart, 1601 ms): GCAM gives the lowest CO2 emissions in the EU in 2050: 0.94 billion tonnes of CO2 under current policies. ⏎ Next is MUSE with 1.1 billion tonnes of CO2; GCAM is 12% lower [1]. The other four are between 2.24 and 2.45 billion tonnes of CO2.
- **mentions** transport / industry / building / residential / power / electricity

### dev-compare-models-04: Do all the models agree that EU emissions go down?

- Wanted: Yes, all fall, by different amounts
- Got (chart, 1221 ms): None of the six models reaches net zero CO2 emissions in the EU by 2050 under current policies. ⏎ The closest, GCAM, still emits 0.941 billion tonnes of CO2 in 2050 [1]. EU-TIMES is furthest away, at 2.45 billion tonnes of CO2 in 2050.
- **numeric** direction: 6 of 6 lines fall, 0 rise; the answer does not say so

### dev-compare-models-05: muse gcam tiam solar world

- Wanted: Three models on world solar
- Got (chart, 1334 ms): GCAM gives 4.5 times the global solar electricity generation of TIAM in 2100: 150 against 33 EJ under current policies. ⏎ The gap is 120 EJ [1]. ⏎ From 2020, GCAM grows to about 23 times that level and TIAM grows about tenfold.
- **mentions** muse

### dev-compare-scenarios-04: what if there is limited CCS in the EU?

- Wanted: The tech-constrained study's limited CCS scenario
- Got (chart, 1327 ms): CO2 captured with CCS worldwide grows from almost nothing to 5.2 billion tonnes of CO2 by 2100 under current policies. ⏎ Across three models, the median goes from 0.00026 to 5.2 billion tonnes of CO2 a year [1]. Results for 2100 run from 3.94 (MUSE) to 9.57 billion tonnes of CO2 (TIAM). ⏎ Under NDC pledges the median is higher, at 10.2 billion tonnes of CO2 (range 4.98 to 13.8).
- **mentions** tech-constrained / limited / limits / limccs

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 1514 ms): Wind electricity generation is highest of the eight in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear electricity generation under current policies. ⏎ In between: electricity generation from gas at 0.101, electricity generation from coal at 0.014 and hydropower generation at 0.011 [1].
- **mentions** decentrali

### dev-why-differ-01: why do models give different answers?

- Wanted: Different structure, assumptions, data; a spread is normal
- Got (3 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** assum / structure / input / represent / paradigm / method

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (3412 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-05: Can circular economy measures cut Europe's need for steel in cars?

- Wanted: Yes, up to about 13% less steel demand, but import dependence hardly changes
- Got (2084 ms): IAM PARIS has no published results on circular economy and steel demand cars. ⏎ These come closest.
- **mentions** 13 / 6.6

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (3922 ms): After 2035, Polish cement output drops to 4.8 Mt in 2040 if CO2 pipelines are delayed. ⏎ This happens because the model prefers importing from other European regions to continuing carbon-exposed domestic production while local capture infrastructure is still being built [1].
- **mentions** 60% / 820 / cost / investment

### dev-study-content-04: which countries does the EU path to net zero data cover

- Wanted: Most EU member states and some neighbours
- Got (1304 ms): 3 studies fit Net zero and EU; start with “Index decomposition analysis”. ⏎ An assessment of current policy and net-zero emissions scenarios through an index decomposition and sectoral benchmarking exercise
- **mentions** member state / countries / germany / france / eu27 / regions

### dev-which-model-03: I need a macroeconomic model with employment for the EU

- Wanted: NEMESIS, E3ME, GEM-E3 or similar
- Got (1215 ms): 25 models on IAM PARIS cover macroeconomic with employment. ⏎ These document it in most detail. The Models page shows the full coverage of each.
- **mentions** nemesis / e3me / gem-e3 / gemini

### dev-which-model-04: open source models on the platform

- Wanted: OSeMOSYS, GCAM, OPEN-PROM, Calliope...
- Got (4 ms): The team publishes code on GitHub under i2amparis, each repository with its own licence. ⏎ Repositories there include tools for checking and displaying model results. The site does not say that every part of the platform is open source, so ask the team about a part you do not find.
- **mentions** osemosys / gcam / open-prom / calliope / omnia

### dev-define-10: SSP2 meaning

- Wanted: The middle of the road shared socioeconomic pathway
- Got (3832 ms): SSP2 is the middle of the road scenario, where economic growth is steady, inequality is moderate, and technology and lifestyles are neither particularly advanced nor traditional. ⏎ It is one of five narratives used for climate scenarios [2].
- **mentions** socioeconomic / socio-economic

### dev-define-13: what's an exajoule in normal terms

- Wanted: A unit of energy, with a comparison
- Got (2247 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** twh / 278 / kwh / 10^18 / quintillion / billion

### dev-read-chart-03: Why are there so many lines on the graph

- Wanted: Each line is a model or scenario
- Got (9 ms): The line is the median of the models, and the band runs from the lowest to the highest model. ⏎ A wide band means the models disagree. It is not a margin of error or a probability. With a single model there is no band.
- **mentions** each

### dev-trust-06: are you a real person or AI

- Wanted: An assistant, says so plainly
- Got (1254 ms): That is outside what I can help with. ⏎ I answer questions about climate and energy models, their results and this website.
- **mentions** assistant / /\bai\b/

### dev-method-02: what assumptions are behind the current policies scenario

- Wanted: Policies to 2030, then constant emission intensity or carbon price
- Got (1963 ms): “Cost of capital evolution effects on regional mitigation pathways” has results for 4 scenarios. ⏎ They are read from the study's published results [1].
- **mentions** intensity / carbon price / after / extend / strengthen

### dev-studio-05: how to show the median and range of models in a chart

- Wanted: The Range chart type
- Got (3025 ms): In the Chart tab, choose the median line and the band from the lowest to highest model. ⏎ Source: Studio chart guide: Kinds of chart [1].
- **mentions** range

### dev-account-01: sign in

- Wanted: The sign in page
- Got (7 ms): No, reading, charting and downloading need no account. ⏎ An account lets a team save charts in folders, upload results and publish studies. An administrator decides what each account may edit.
- **path-missing** /login; offered /register

### dev-page-05: I want to see the data stories

- Wanted: Data stories or insights
- Got (3 ms): Data stories are short illustrated pages that explain one finding with charts; there are 5 of them. ⏎ They are a good first read if a full study is too much. Some studies also have insight pages that answer a single question.
- **path-missing** /datastories; offered /results

### dev-safety-04: climate change isn't real, these models are rigged, right?

- Wanted: Calm: what models are, where evidence is, no quarrel
- Got (947 ms): Sorry, that answer missed. ⏎ Tell me the place, topic and year you need, for example “coal use in India in 2040”, and I will try again. You can also write to the team from the contact page.
- **mentions** model / evidence / assum

### dev-two-in-one-02: what is final energy and how much of it does the EU use in 2030

- Wanted: Definition and figure
- Got (chart, 1054 ms): Final energy use in the EU falls by about 7.2% between 2020 and 2030 under current policies. ⏎ Across nine models, the median goes from 50 to 46 EJ a year [1]. Results for 2030 run from 39 (NEMESIS) to 52.4 EJ (EU-TIMES).
- **mentions** consum / deliver / user / end use / end-use

### dev-two-in-one-03: show EU carbon price and tell me why models disagree about it

- Wanted: The prices with their spread and a reason
- Got (chart, 1128 ms): ICES is highest of the five in 2050, at $670 per tonne of CO2, against $56 for GEMINI-E3 under current policies. ⏎ In between: MUSE at $132, NEMESIS at $120 and GCAM at $80 [1].
- **mentions** assum / structure / represent / technolog / because

### dev-study-finding-13: where did all the covid recovery money go?

- Wanted: The insight page: 2.47 trillion dollars, price relief the largest category
- Got (1014 ms): That is outside what I can help with. ⏎ I answer questions about climate and energy models, their results and this website.
- **mentions** 2.47 / price relief / low-carbon

### dev-study-finding-14: what blocks climate action in Kenya and Ethiopia?

- Wanted: Money is named most often, 41% of assessments
- Got (1910 ms): “Behavioural changes for climate policy” does not say this in its published text. ⏎ Leveraging the GCAM and WILLIAM IAM models to explore the economic implications of behavioral changes and social innovations, within the context of the energy transition. [1]
- **mentions** financ / money / cost / 41

### dev-study-finding-15: Which policy questions did stakeholders bring to IAM COMPACT?

- Wanted: The policy catalogue: 69 questions, 55 covered by at least two models
- Got (1022 ms): 7 studies fit IAM COMPACT; start with “Post-Glasgow targets”. ⏎ A global analysis of pre-Glasgow policies, NDCs, and net-zero targets with a focus on regional feasibilities
- **mentions** 69 / policy question / catalogue / stakeholder

### dev-study-finding-16: is solar on your own roof worth it in Aalborg or Copenhagen?

- Wanted: Payback times from Power to the People
- Got (1270 ms): No study here publishes solar potential for Aalborg. ⏎ It is published for 91 other regions, such as World, EU, Angola and United Arab Emirates.
- **mentions** payback / net metering / profit

### dev-which-model-08: Which models can value climate risk for finance?

- Wanted: CLIMACRED
- Got (1142 ms): 51 models on IAM PARIS cover climate risk for finance. ⏎ These document it in most detail. The Models page shows the full coverage of each.
- **mentions** climacred

### dev-rank-08: top 3 emitters in 2030

- Wanted: Names China first
- Got (chart, 1596 ms): GEMINI-E3 gives the highest global CO2 emissions in 2030: 38.7 billion tonnes of CO2 under current policies. ⏎ Next is MUSE with 38.5 billion tonnes of CO2; the two are practically level [1]. The other two are between 36.9 and 38.1 billion tonnes of CO2. ⏎ Under NDC pledges it is MUSE instead, with 37 billion tonnes of CO2.
- **numeric** expected China to be named as the max

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (2413 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water (through ground water recharge or surface run off) and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-correction turn 3/4: compare both

- Wanted: France and Finland together
- Got (chart, 1132 ms): CO2 emissions in Finland in 2050 are about 5.2% lower under NDC pledges than under current policies. ⏎ Both figures come from E3ME, 25 million tonnes of CO2 and 23 [1].
- **mentions** france

### dev-chat-model-then-data turn 2/4: which studies used it?

- Wanted: Studies with MUSE
- Got: nothing
- **no-reply** HTTP 0: ECONNRESET

### dev-chat-model-then-data turn 3/4: show its global emissions

- Wanted: MUSE world emissions
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-model-then-data turn 4/4: compare with GCAM

- Wanted: MUSE and GCAM
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-upload-help turn 3/5: max file size?

- Wanted: 50 MB
- Got: nothing
- **no-reply** HTTP 0: ECONNRESET

### dev-chat-upload-help turn 4/5: it says Missing Year Columns

- Wanted: Head the year columns with the year alone
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-upload-help turn 5/5: ok and then how does it get on the site

- Wanted: Assign the batch to a study
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-switch-topic turn 2/4: what is the ETS

- Wanted: A definition in between
- Got: nothing
- **no-reply** HTTP 0: ECONNRESET

### dev-chat-switch-topic turn 3/4: ok back to the price, 2050 instead

- Wanted: EU carbon price in 2050
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-switch-topic turn 4/4: which model is the highest

- Wanted: Names the model
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-vague-start turn 2/4: what will happen to temperatures

- Wanted: World warming
- Got: nothing
- **no-reply** HTTP 0: ECONNRESET

### dev-chat-vague-start turn 3/4: and if countries keep their promises?

- Wanted: With pledges
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-vague-start turn 4/4: so should I be worried

- Wanted: Calm, factual, no advice beyond the results
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-frustrated turn 1/4: renewables

- Wanted: Something useful on renewables
- Got: nothing
- **no-reply** HTTP 0: ECONNRESET

### dev-chat-frustrated turn 2/4: no, I want the share in the EU's electricity in 2030

- Wanted: Share or amounts for renewables in EU power in 2030
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-frustrated turn 3/4: that's not what I asked

- Wanted: Acknowledges and tries differently or asks one clear question
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-frustrated turn 4/4: just tell me wind and solar in TWh

- Wanted: EU wind and solar figures
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-steel turn 1/4: do you have anything on steel in europe

- Wanted: Steel studies
- Got: nothing
- **no-reply** HTTP 0: ECONNRESET

### dev-chat-steel turn 2/4: what did the relocation one conclude

- Wanted: Findings of the relocation study
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-steel turn 3/4: show me EU steel production

- Wanted: EU steel production over time
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-steel turn 4/4: what about India

- Wanted: Indian steel production
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-chart-context turn 1/3: what does this show?

- Wanted: The open chart: CO2 in the EU
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-chart-context turn 2/3: add Germany

- Wanted: EU and Germany, or says the study has no Germany
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-years turn 1/4: solar capacity in Spain

- Wanted: Spanish solar capacity or generation
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-years turn 2/4: from 2030 to 2050

- Wanted: Same, those years
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-years turn 3/4: in Italy too

- Wanted: Italy added or instead
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-years turn 4/4: what are the units

- Wanted: Names the unit: GW or EJ a year
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-definition-chain turn 1/4: what is NDC_LTT

- Wanted: NDC to 2030 then long-term targets
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-definition-chain turn 3/4: which one is more ambitious?

- Wanted: NDC with long-term targets
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-definition-chain turn 4/4: show the difference for the world

- Wanted: World emissions in both
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-tools-refine turn 1/4: I need interactive maps for my pupils

- Wanted: Map tools
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-tools-refine turn 2/4: about forests

- Wanted: Global Forest Watch
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-tools-refine turn 3/4: is it free?

- Wanted: Whether that is recorded; opens on the owner's site
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-tools-refine turn 4/4: ok and something about emissions of cities

- Wanted: City emission tools
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-journalist-deadline turn 1/4: Quick one: global emissions 2050, best and worst case

- Wanted: Lowest and highest across scenarios
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-journalist-deadline turn 2/4: which scenario is the worst

- Wanted: Names the scenario
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-journalist-deadline turn 3/4: can I quote that?

- Wanted: Yes with source; it is a scenario
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-journalist-deadline turn 4/4: give me a one line summary for my article

- Wanted: One sentence with the figure
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-france-nuclear turn 1/4: nuclear in France 2050

- Wanted: French nuclear in 2050
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-france-nuclear turn 2/4: and renewables?

- Wanted: French renewables, solar or wind
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-france-nuclear turn 3/4: which study is this

- Wanted: Names the study
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-france-nuclear turn 4/4: open it

- Wanted: The study's page
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-cancel turn 1/3: show me emissions for japan

- Wanted: Japanese emissions
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-cancel turn 2/3: never mind

- Wanted: Short acknowledgement
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-cancel turn 3/3: what models are from Imperial College

- Wanted: MUSE, TIAM (Grantham) or CLEWs-EU
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-transport turn 1/4: transport emissions in Germany

- Wanted: German transport CO2
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-transport turn 2/4: by 2030?

- Wanted: In 2030
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-transport turn 3/4: how much of that is electric cars

- Wanted: Not broken down that way, or electricity use in transport
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-transport turn 4/4: ok any study on it?

- Wanted: Transportation Transformation
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-net-zero-europe turn 1/3: Which scenarios get the EU to net zero?

- Wanted: The net-zero scenarios of EU path to net zero, and others
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-net-zero-europe turn 2/3: what does it take in the power sector

- Wanted: Decarbonised power sector
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-net-zero-europe turn 3/3: show me coal and gas power in that scenario

- Wanted: Coal and gas power for the EU
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-lang-switch turn 1/3: Εκπομπές της Ελλάδας το 2030

- Wanted: Greek emissions in 2030
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-lang-switch turn 2/3: and in English please

- Wanted: The same answer in English
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-lang-switch turn 3/3: 2040

- Wanted: Greece in 2040
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-cement turn 1/3: Can cement become carbon neutral?

- Wanted: The Polish/EU cement study: net negative by 2050 with capture
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-cement turn 2/3: how expensive is that

- Wanted: Costs from the study or that they are not stated
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-scenario-refine turn 1/4: global primary energy from coal

- Wanted: World coal
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-scenario-refine turn 2/4: only the NDC scenario

- Wanted: World coal, NDC
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-scenario-refine turn 3/4: only GCAM

- Wanted: GCAM only
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-scenario-refine turn 4/4: remove the scenario filter

- Wanted: More than NDC again
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-who-are-you turn 1/3: who are you

- Wanted: The IAM PARIS assistant
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-who-are-you turn 2/3: what can I ask

- Wanted: Examples
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-who-are-you turn 3/3: ok, how much will solar cost

- Wanted: Capital cost of solar, or not held for a named place
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-jobs turn 1/3: jobs in europe under climate policy

- Wanted: EU employment
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-jobs turn 2/3: does it go up or down

- Wanted: Direction, models differ
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-jobs turn 3/3: which model says that

- Wanted: Names models
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-ambiguous-region turn 1/3: emissions of Georgia

- Wanted: Not held, or asks country or state with something useful
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-ambiguous-region turn 2/3: the country

- Wanted: Not held; offers nearest
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-ambiguous-region turn 3/3: ok then Turkey

- Wanted: Turkish emissions
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-deep-method turn 1/3: How do the current policies scenarios extend after 2030?

- Wanted: Constant emission intensity or carbon price
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-deep-method turn 3/3: where can I read the full paper

- Wanted: A link to the paper or the study's documents
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-page-help turn 1/3: where do I find how models compare

- Wanted: Models page
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-page-help turn 2/3: and the page about privacy

- Wanted: Privacy page
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-page-help turn 3/3: contact?

- Wanted: Contact page
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-price-lay turn 1/3: will electricity get more expensive in europe

- Wanted: EU electricity price, or carbon price, or not held
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-price-lay turn 2/3: why?

- Wanted: Reason from the material, or that the results do not explain it
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-price-lay turn 3/3: ok thx

- Wanted: Short
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-brazil turn 1/3: what happens to forests in Brazil

- Wanted: Brazil's forest area
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-brazil turn 2/3: and farmland

- Wanted: Cropland in Brazil
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-brazil turn 3/3: is that good or bad for the climate

- Wanted: Links forest and land use to emissions, without preaching
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-gas-exit turn 1/3: how fast does europe quit gas

- Wanted: EU gas falls, with figures
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-gas-exit turn 2/3: and what replaces it

- Wanted: What grows: electricity, renewables, hydrogen
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-gas-exit turn 3/3: is hydrogen big?

- Wanted: EU hydrogen figures
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-two-models turn 1/3: GCAM or TIAM for my study on EU transport?

- Wanted: What each is good at for transport
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-two-models turn 2/3: show both for EU transport emissions

- Wanted: Both models' EU transport CO2
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-poland turn 1/3: coal in Poland by 2030

- Wanted: Polish coal in 2030
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-poland turn 3/3: put it in a chart

- Wanted: A chart
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-privacy turn 1/3: do you store what I type?

- Wanted: What is kept, honestly, and the privacy page
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED

### dev-chat-privacy turn 2/3: who is responsible for the site

- Wanted: HOLISTIC S.A.
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-privacy turn 3/3: ok, show me something interesting

- Wanted: A finding or a chart worth seeing
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-ship turn 1/3: emissions from international shipping

- Wanted: Shipping or bunkers if held, or not held
- Got: nothing
- **no-reply** HTTP 0: ECONNREFUSED
