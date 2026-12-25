# v2-dev-4-3

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 02:08 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 124/141 (88%) |
| ... and keep every rule | 121/141 (86%) |
| Conversations where every turn does what was asked | 28/40 (70%) |
| Time per turn | median 1109 ms, 90% within 2512 ms |

Not what was asked (turns): mentions 11, act 5, filter-region 3, filter-variable 2, path-missing 1
Rules broken (turns): same-reply-twice 2, raw-code 1, followup-duplicate 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| study-finding | 4/6 (67%) | 4/6 (67%) | 2955 |
| unavailable | 2/3 (67%) | 2/3 (67%) | 907 |
| cite-download | 3/4 (75%) | 2/4 (50%) | 877 |
| compare-scenarios | 3/4 (75%) | 3/4 (75%) | 1117 |
| follow-up | 34/45 (76%) | 33/45 (73%) | 1544 |
| page | 4/5 (80%) | 4/5 (80%) | 5 |
| number | 10/10 (100%) | 9/10 (90%) | 1515 |
| trend | 7/7 (100%) | 7/7 (100%) | 1095 |
| refine | 12/12 (100%) | 12/12 (100%) | 1532 |
| define | 4/4 (100%) | 4/4 (100%) | 12 |
| trust | 4/4 (100%) | 4/4 (100%) | 1465 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 94 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 1014 |
| correction | 3/3 (100%) | 3/3 (100%) | 1077 |
| which-study | 3/3 (100%) | 3/3 (100%) | 2461 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 4 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 987 |
| compare-models | 3/3 (100%) | 3/3 (100%) | 1257 |
| upload | 1/1 (100%) | 1/1 (100%) | 905 |
| rank | 2/2 (100%) | 2/2 (100%) | 1101 |
| messy | 3/3 (100%) | 3/3 (100%) | 1041 |
| frustration | 2/2 (100%) | 2/2 (100%) | 1064 |
| context | 1/1 (100%) | 1/1 (100%) | 91 |
| why-differ | 2/2 (100%) | 2/2 (100%) | 2929 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 802 |
| which-model | 1/1 (100%) | 1/1 (100%) | 1109 |
| target | 1/1 (100%) | 1/1 (100%) | 2093 |
| language | 1/1 (100%) | 1/1 (100%) | 1023 |
| about | 4/4 (100%) | 4/4 (100%) | 3 |
| method | 1/1 (100%) | 1/1 (100%) | 3324 |
| studio | 1/1 (100%) | 1/1 (100%) | 4 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| officer | 4/6 (67%) | 4/6 (67%) | 2512 |
| phd | 6/9 (67%) | 6/9 (67%) | 2309 |
| teacher | 8/11 (73%) | 8/11 (73%) | 844 |
| ngo | 7/9 (78%) | 7/9 (78%) | 1544 |
| partner | 4/5 (80%) | 4/5 (80%) | 1760 |
| first | 14/17 (82%) | 13/17 (76%) | 826 |
| modeller | 6/7 (86%) | 6/7 (86%) | 1104 |
| policy | 13/15 (87%) | 13/15 (87%) | 1023 |
| utility | 12/12 (100%) | 12/12 (100%) | 1325 |
| journalist | 15/15 (100%) | 13/15 (87%) | 944 |
| analyst | 14/14 (100%) | 14/14 (100%) | 1360 |
| returning | 10/10 (100%) | 10/10 (100%) | 1117 |
| investor | 7/7 (100%) | 7/7 (100%) | 1471 |
| city | 4/4 (100%) | 4/4 (100%) | 1410 |

## Failures, worst first

### dev-chat-definition-chain turn 4/4: show the difference for the world

- Wanted: World emissions in both
- Got (990 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **mentions** ndc / pledge
- **mentions** current polic

### dev-chat-ambiguous-region turn 3/3: ok then Turkey

- Wanted: Turkish emissions
- Got (2204 ms): No study here publishes CO2 emissions for Turkey. ⏎ It is published for 96 other regions, such as World, EU, Argentina and Australia.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Turkey or TUR

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (3420 ms): The two models show different results for the buildings sector: GCAM projects a 12% reduction in 2030 (relative to Current Policies) and PROMETHEUS projects a 17% reduction. ⏎ The difference comes from how each model handles energy efficiency options like building retrofits and heat pumps [1].
- **mentions** intensity
- **mentions** price

### dev-chat-brazil turn 2/3: and farmland

- Wanted: Cropland in Brazil
- Got (chart, 1544 ms): Forest area in Brazil stays roughly level between 2020 and 2050 under current policies, according to GCAM. ⏎ It is the only model that covers this, going from 408 to 416 million hectares [1]. ⏎ Under NDC pledges the picture is almost the same.
- **mentions** cropland / crop / agricult / farm
- **same-reply-twice** 

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (2976 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water through ground water recharge or surface run off, and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-greek-plan turn 2/5: what did the first one find?

- Wanted: The finding of the first study listed
- Got (1018 ms): 3 studies fit Greece; start with “People-centered national energy systems”. ⏎ A study on people-centered and 100% renewable-based national energy systems in Greece
- **act** not finding

### dev-chat-greek-plan turn 4/5: how does that compare with the EU

- Wanted: Greece and the EU
- Got (chart, 1672 ms): CO2 emissions in the EU in 2050 are about 22% lower under NDC pledges than under current policies. ⏎ Across the four models that cover both, the median is 2.1 billion tonnes (range 1.1 to 2.4) under current policies and 1.6 (1.2 to 2.3) under NDC pledges [1]. Three of the four models give the higher figure under current policies. ⏎ Models differ from each other by more than that, so read the difference with care.
- **mentions** greece

### dev-chat-upload-help turn 3/5: max file size?

- Wanted: 50 MB
- Got (2087 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** 50

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got (1019 ms): HOLISTIC and EPU-NTUA, both in Athens, designed and developed IAM PARIS. ⏎ EPU-NTUA is a research unit of the National Technical University of Athens. The studies and model descriptions come from the teams of 9 research projects that share the platform, funded by the European Union.
- **mentions** current polic

### dev-chat-definition-chain turn 3/4: which one is more ambitious?

- Wanted: NDC with long-term targets
- Got (1987 ms): The ambitious transformation baseline is more ambitious than the delayed regional infrastructure scenario for Poland's cement sector. ⏎ Source: Decarbonising the Polish cement sector: What the data covers [1].
- **mentions** ndc / long-term / pledge

### dev-chat-net-zero-europe turn 3/3: show me coal and gas power in that scenario

- Wanted: Coal and gas power for the EU
- Got (chart, 2069 ms): Coal is 47% above gas in global electricity generation in 2050: 40 against 27 EJ under current policies. ⏎ Across the five models that cover both, the median is 40 EJ (range 20 to 47) for coal and 27 (1.8 to 51) for gas [1]. Four of the five models give the higher figure for coal. ⏎ Models differ from each other by more than that, so read the difference with care. From 2020, coal grows by 22% and gas grows by 26%.
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-cement turn 1/3: Can cement become carbon neutral?

- Wanted: The Polish/EU cement study: net negative by 2050 with capture
- Got (3773 ms): Cement can become carbon neutral if it uses electricity for the calcination reaction, but this requires significant infrastructure changes. ⏎ The Polish cement industry, for example, would need to build CO₂ pipelines or license geological storage sites to decarbonise [2].
- **mentions** captur / net-negative / net negative

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (94 ms): “Industrial decarbonisation in the Basque Country” has results for 1 model. ⏎ They are read from the study's published results [1].
- **mentions** itom

### dev-chat-ambiguous-region turn 2/3: the country

- Wanted: Not held; offers nearest
- Got (4 ms): Most results are for the world, the EU and large economies; a smaller number of studies look at single countries. ⏎ The studies' region filter lists China, Denmark, France, Germany, Greece, India, the Netherlands, Poland, South Africa, Spain and the United States. Some multi-model studies report more regions, so ask for a country by name to see what exists.
- **act** not unavailable

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 86 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-covid turn 3/3: and in the US?

- Wanted: The same for the US
- Got (2512 ms): “COVID recovery packages” does not say this in its published text. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions. [1]
- **mentions** us / united states

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (3 ms): “COVID recovery packages” is one click away. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions
- **path-missing** /datastories/insights/recovery-spending; offered /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (4 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions

### dev-chat-price-lay turn 1/3: will electricity get more expensive in europe

- Wanted: EU electricity price, or carbon price, or not held
- Got (chart, 1467 ms): The wholesale price of electricity in the EU rises by about 14% between 2020 and 2050 under current policies, according to GCAM. ⏎ It is the only model that covers this, going from $23 to $26 per GJ [1]. ⏎ These are model results, not forecasts.
- **followup-duplicate** 

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 647 ms): Primary energy from coal in Poland falls by 20 to 35% between 2020 and 2030 under current policies. ⏎ E3ME goes from 1.5 to 1.2 EJ; ICES goes from 2 to 1.3 EJ [1]. ⏎ Under NDC pledges the two give 1.2 to 1.3 EJ.
- **same-reply-twice** 
