# model-3

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 02:40 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 124/141 (88%) |
| ... and keep every rule | 122/141 (87%) |
| Conversations where every turn does what was asked | 29/40 (73%) |
| Time per turn | median 1270 ms, 90% within 5138 ms |

Not what was asked (turns): mentions 12, filter-region 3, act 3, filter-variable 1, path-missing 1
Rules broken (turns): raw-code 1, same-reply-twice 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 1/2 (50%) | 1/2 (50%) | 5 |
| study-finding | 4/6 (67%) | 4/6 (67%) | 8030 |
| unavailable | 2/3 (67%) | 2/3 (67%) | 1213 |
| cite-download | 3/4 (75%) | 2/4 (50%) | 768 |
| compare-scenarios | 3/4 (75%) | 3/4 (75%) | 1148 |
| follow-up | 35/45 (78%) | 34/45 (76%) | 1617 |
| page | 4/5 (80%) | 4/5 (80%) | 4 |
| number | 10/10 (100%) | 10/10 (100%) | 1479 |
| trend | 7/7 (100%) | 7/7 (100%) | 1471 |
| refine | 12/12 (100%) | 12/12 (100%) | 1507 |
| define | 4/4 (100%) | 4/4 (100%) | 12 |
| trust | 4/4 (100%) | 4/4 (100%) | 1859 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 517 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 2400 |
| correction | 3/3 (100%) | 3/3 (100%) | 1257 |
| which-study | 3/3 (100%) | 3/3 (100%) | 4749 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 4 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 4 |
| compare-models | 3/3 (100%) | 3/3 (100%) | 1489 |
| upload | 1/1 (100%) | 1/1 (100%) | 856 |
| rank | 2/2 (100%) | 2/2 (100%) | 1270 |
| messy | 3/3 (100%) | 3/3 (100%) | 1207 |
| frustration | 2/2 (100%) | 2/2 (100%) | 1887 |
| context | 1/1 (100%) | 1/1 (100%) | 269 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 1612 |
| which-model | 1/1 (100%) | 1/1 (100%) | 2272 |
| target | 1/1 (100%) | 1/1 (100%) | 12545 |
| language | 1/1 (100%) | 1/1 (100%) | 1984 |
| about | 4/4 (100%) | 4/4 (100%) | 4 |
| method | 1/1 (100%) | 1/1 (100%) | 6943 |
| studio | 1/1 (100%) | 1/1 (100%) | 5 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| officer | 4/6 (67%) | 4/6 (67%) | 8847 |
| phd | 6/9 (67%) | 6/9 (67%) | 4382 |
| ngo | 6/9 (67%) | 6/9 (67%) | 2349 |
| teacher | 9/11 (82%) | 9/11 (82%) | 984 |
| first | 14/17 (82%) | 14/17 (82%) | 1207 |
| modeller | 6/7 (86%) | 6/7 (86%) | 1103 |
| policy | 13/15 (87%) | 13/15 (87%) | 1208 |
| analyst | 13/14 (93%) | 13/14 (93%) | 1257 |
| utility | 12/12 (100%) | 12/12 (100%) | 1334 |
| journalist | 15/15 (100%) | 13/15 (87%) | 1042 |
| partner | 5/5 (100%) | 5/5 (100%) | 856 |
| returning | 10/10 (100%) | 10/10 (100%) | 1432 |
| investor | 7/7 (100%) | 7/7 (100%) | 1391 |
| city | 4/4 (100%) | 4/4 (100%) | 2294 |

## Failures, worst first

### dev-chat-definition-chain turn 4/4: show the difference for the world

- Wanted: World emissions in both
- Got (819 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **mentions** ndc / pledge
- **mentions** current polic

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (6391 ms): No page answers that directly; the closest is from “Where is the world headed?”. ⏎ Methods: Our global public interface focuses on inter-model differences regarding emissions projections. We carry out projections across numerous Integrated Assessment Models with a specific focus on policy representation and harmonisation methods. [1]
- **mentions** intensity
- **mentions** price

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (2893 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water through ground water recharge or surface run off, and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-greek-plan turn 3/5: and CO2 emissions for the country as a whole?

- Wanted: Greek CO2
- Got (chart, 1208 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **filter-region** got World, World, World; wanted Greece or GRC or GR or GREECE

### dev-chat-greek-plan turn 4/5: how does that compare with the EU

- Wanted: Greece and the EU
- Got (chart, 944 ms): CO2 emissions in the EU in 2050 are about 22% lower under NDC pledges than under current policies. ⏎ Across the four models that cover both, the median is 2.1 billion tonnes (range 1.1 to 2.4) under current policies and 1.6 (1.2 to 2.3) under NDC pledges [1]. Three of the four models give the higher figure under current policies. ⏎ Models differ from each other by more than that, so read the difference with care.
- **mentions** greece

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (4 ms): Each line is one model in one scenario. ⏎ Several models answer the same question, so the chart shows one line for each. Lines close together mean the models agree; lines far apart mean the result depends on the model.
- **mentions** assum / structure / different

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got (1350 ms): HOLISTIC and EPU-NTUA, both in Athens, designed and developed IAM PARIS. ⏎ EPU-NTUA is a research unit of the National Technical University of Athens. The studies and model descriptions come from the teams of 9 research projects that share the platform, funded by the European Union.
- **mentions** current polic

### dev-chat-definition-chain turn 3/4: which one is more ambitious?

- Wanted: NDC with long-term targets
- Got (3588 ms): The ambitious transformation baseline is more ambitious than the delayed regional infrastructure scenario for Poland's cement sector. ⏎ Source: Decarbonising the Polish cement sector: What the data covers [1].
- **mentions** ndc / long-term / pledge

### dev-chat-net-zero-europe turn 3/3: show me coal and gas power in that scenario

- Wanted: Coal and gas power for the EU
- Got (chart, 1768 ms): Coal is 47% above gas in global electricity generation in 2050: 40 against 27 EJ under current policies. ⏎ Across the five models that cover both, the median is 40 EJ (range 20 to 47) for coal and 27 (1.8 to 51) for gas [1]. Four of the five models give the higher figure for coal. ⏎ Models differ from each other by more than that, so read the difference with care. From 2020, coal grows by 22% and gas grows by 26%.
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-cement turn 1/3: Can cement become carbon neutral?

- Wanted: The Polish/EU cement study: net negative by 2050 with capture
- Got (8188 ms): Cement can become carbon neutral if it uses electricity for the calcination reaction, but this requires a large amount of electricity. ⏎ Source: Industrial decarbonisation in the Basque Country: Three routes converge on two energy carriers [1].
- **mentions** captur / net-negative / net negative

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (87 ms): “Industrial decarbonisation in the Basque Country” has results for one model: FORECAST-Sitesv2.0. ⏎ They are read from the study's published results [1].
- **mentions** itom

### dev-chat-ambiguous-region turn 2/3: the country

- Wanted: Not held; offers nearest
- Got (3 ms): Most results are for the world, the EU and large economies; a smaller number of studies look at single countries. ⏎ The studies' region filter lists China, Denmark, France, Germany, Greece, India, the Netherlands, Poland, South Africa, Spain and the United States. Some multi-model studies report more regions, so ask for a country by name to see what exists.
- **act** not unavailable

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 88 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-covid turn 3/3: and in the US?

- Wanted: The same for the US
- Got (6618 ms): “COVID recovery packages” does not say this in its published text. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions. [1]
- **mentions** us / united states

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (5138 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (10811 ms): The recovery packages could help the EU approach the ‘‘Fit for 55’’ CO2 emissions target by 7%–48%. ⏎ In the US and India, the packages contributed less, with 0%–3% [1].
- **mentions** 62 / low-carbon

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (4 ms): “COVID recovery packages” is one click away. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions
- **path-missing** /datastories/insights/recovery-spending; offered /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (4 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 2291 ms): Primary energy from coal in Poland falls by 20 to 35% between 2020 and 2030 under current policies. ⏎ E3ME goes from 1.5 to 1.2 EJ; ICES goes from 2 to 1.3 EJ [1]. ⏎ Under NDC pledges the two give 1.2 to 1.3 EJ.
- **same-reply-twice** 
