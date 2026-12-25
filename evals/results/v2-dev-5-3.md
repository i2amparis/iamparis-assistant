# v2-dev-5-3

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 02:14 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 126/141 (89%) |
| ... and keep every rule | 124/141 (88%) |
| Conversations where every turn does what was asked | 30/40 (75%) |
| Time per turn | median 1171 ms, 90% within 4013 ms |

Not what was asked (turns): mentions 11, act 3, filter-region 2, filter-variable 1, path-missing 1
Rules broken (turns): raw-code 1, same-reply-twice 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| study-finding | 4/6 (67%) | 4/6 (67%) | 4629 |
| unavailable | 2/3 (67%) | 2/3 (67%) | 964 |
| cite-download | 3/4 (75%) | 2/4 (50%) | 684 |
| compare-scenarios | 3/4 (75%) | 3/4 (75%) | 1004 |
| follow-up | 36/45 (80%) | 35/45 (78%) | 1344 |
| page | 4/5 (80%) | 4/5 (80%) | 4 |
| number | 10/10 (100%) | 10/10 (100%) | 1446 |
| trend | 7/7 (100%) | 7/7 (100%) | 1319 |
| refine | 12/12 (100%) | 12/12 (100%) | 1267 |
| define | 4/4 (100%) | 4/4 (100%) | 9 |
| trust | 4/4 (100%) | 4/4 (100%) | 1024 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 92 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 920 |
| correction | 3/3 (100%) | 3/3 (100%) | 1333 |
| which-study | 3/3 (100%) | 3/3 (100%) | 4676 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 4 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 899 |
| compare-models | 3/3 (100%) | 3/3 (100%) | 1082 |
| upload | 1/1 (100%) | 1/1 (100%) | 1258 |
| rank | 2/2 (100%) | 2/2 (100%) | 1226 |
| messy | 3/3 (100%) | 3/3 (100%) | 685 |
| frustration | 2/2 (100%) | 2/2 (100%) | 1403 |
| context | 1/1 (100%) | 1/1 (100%) | 126 |
| why-differ | 2/2 (100%) | 2/2 (100%) | 3911 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 870 |
| which-model | 1/1 (100%) | 1/1 (100%) | 1894 |
| target | 1/1 (100%) | 1/1 (100%) | 7373 |
| language | 1/1 (100%) | 1/1 (100%) | 1434 |
| about | 4/4 (100%) | 4/4 (100%) | 11 |
| method | 1/1 (100%) | 1/1 (100%) | 4729 |
| studio | 1/1 (100%) | 1/1 (100%) | 4 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| officer | 4/6 (67%) | 4/6 (67%) | 4629 |
| phd | 6/9 (67%) | 6/9 (67%) | 2094 |
| ngo | 6/9 (67%) | 6/9 (67%) | 1414 |
| partner | 4/5 (80%) | 4/5 (80%) | 2099 |
| teacher | 9/11 (82%) | 9/11 (82%) | 773 |
| first | 14/17 (82%) | 14/17 (82%) | 917 |
| modeller | 6/7 (86%) | 6/7 (86%) | 1081 |
| policy | 15/15 (100%) | 15/15 (100%) | 1052 |
| utility | 12/12 (100%) | 12/12 (100%) | 1310 |
| journalist | 15/15 (100%) | 13/15 (87%) | 849 |
| analyst | 14/14 (100%) | 14/14 (100%) | 1204 |
| returning | 10/10 (100%) | 10/10 (100%) | 1507 |
| investor | 7/7 (100%) | 7/7 (100%) | 1068 |
| city | 4/4 (100%) | 4/4 (100%) | 1952 |

## Failures, worst first

### dev-chat-definition-chain turn 4/4: show the difference for the world

- Wanted: World emissions in both
- Got (917 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **mentions** ndc / pledge
- **mentions** current polic

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (5215 ms): The two models show different results for the buildings sector: GCAM projects a 12% reduction in 2030 (relative to Current Policies) and PROMETHEUS projects a 17% reduction. ⏎ The difference comes from how each model handles energy efficiency options like building retrofits and electric heat pumps [1].
- **mentions** intensity
- **mentions** price

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (2981 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water through ground water recharge or surface run off, and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-upload-help turn 3/5: max file size?

- Wanted: 50 MB
- Got (2099 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** 50

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got (1065 ms): HOLISTIC and EPU-NTUA, both in Athens, designed and developed IAM PARIS. ⏎ EPU-NTUA is a research unit of the National Technical University of Athens. The studies and model descriptions come from the teams of 9 research projects that share the platform, funded by the European Union.
- **mentions** current polic

### dev-chat-definition-chain turn 3/4: which one is more ambitious?

- Wanted: NDC with long-term targets
- Got (3428 ms): The ambitious transformation baseline is more ambitious than the delayed regional infrastructure scenario for Poland's cement sector. ⏎ Source: Decarbonising the Polish cement sector: What the data covers [1].
- **mentions** ndc / long-term / pledge

### dev-chat-net-zero-europe turn 3/3: show me coal and gas power in that scenario

- Wanted: Coal and gas power for the EU
- Got (chart, 1603 ms): Coal is 47% above gas in global electricity generation in 2050: 40 against 27 EJ under current policies. ⏎ Across the five models that cover both, the median is 40 EJ (range 20 to 47) for coal and 27 (1.8 to 51) for gas [1]. Four of the five models give the higher figure for coal. ⏎ Models differ from each other by more than that, so read the difference with care. From 2020, coal grows by 22% and gas grows by 26%.
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-cement turn 1/3: Can cement become carbon neutral?

- Wanted: The Polish/EU cement study: net negative by 2050 with capture
- Got (4548 ms): Cement can become carbon neutral if it uses electricity for the calcination reaction, but this requires a large amount of electricity. ⏎ Source: Industrial decarbonisation in the Basque Country: Three routes converge on two energy carriers [1].
- **mentions** captur / net-negative / net negative

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (131 ms): “Industrial decarbonisation in the Basque Country” has results for one model: FORECAST-Sitesv2.0. ⏎ They are read from the study's published results [1].
- **mentions** itom

### dev-chat-ambiguous-region turn 2/3: the country

- Wanted: Not held; offers nearest
- Got (3 ms): Most results are for the world, the EU and large economies; a smaller number of studies look at single countries. ⏎ The studies' region filter lists China, Denmark, France, Germany, Greece, India, the Netherlands, Poland, South Africa, Spain and the United States. Some multi-model studies report more regions, so ask for a country by name to see what exists.
- **act** not unavailable

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 93 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-covid turn 3/3: and in the US?

- Wanted: The same for the US
- Got (1607 ms): “COVID recovery packages” does not say this in its published text. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions. [1]
- **mentions** us / united states

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (3070 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (3806 ms): The recovery packages could help the EU approach the ‘‘Fit for 55’’ CO2 emissions target by 7%–48%. ⏎ In the US and India, the packages contributed less, with 0%–3% [1].
- **mentions** 62 / low-carbon

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (4 ms): “COVID recovery packages” is one click away. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions
- **path-missing** /datastories/insights/recovery-spending; offered /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 696 ms): Primary energy from coal in Poland falls by 20 to 35% between 2020 and 2030 under current policies. ⏎ E3ME goes from 1.5 to 1.2 EJ; ICES goes from 2 to 1.3 EJ [1]. ⏎ Under NDC pledges the two give 1.2 to 1.3 EJ.
- **same-reply-twice** 
