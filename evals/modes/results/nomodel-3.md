# nomodel-3

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 02:38 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 94/141 (67%) |
| ... and keep every rule | 93/141 (66%) |
| Conversations where every turn does what was asked | 11/40 (28%) |
| Time per turn | median 15 ms, 90% within 354 ms |

Not what was asked (turns): mentions 29, filter-region 19, act 17, filter-variable 11, years 4, numeric 3, filter-scenario 2, generic 1, filter-modelName 1, path-missing 1
Rules broken (turns): same-reply-twice 2, raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| rank | 0/2 (0%) | 0/2 (0%) | 9 |
| target | 0/1 (0%) | 0/1 (0%) | 352 |
| language | 0/1 (0%) | 0/1 (0%) | 9 |
| method | 0/1 (0%) | 0/1 (0%) | 5 |
| which-study | 1/3 (33%) | 1/3 (33%) | 8 |
| refine | 6/12 (50%) | 6/12 (50%) | 161 |
| cite-download | 2/4 (50%) | 1/4 (25%) | 8 |
| compare-regions | 1/2 (50%) | 1/2 (50%) | 359 |
| compare-scenarios | 2/4 (50%) | 2/4 (50%) | 141 |
| why-differ | 1/2 (50%) | 1/2 (50%) | 9 |
| number | 6/10 (60%) | 6/10 (60%) | 223 |
| follow-up | 30/45 (67%) | 30/45 (67%) | 13 |
| correction | 2/3 (67%) | 2/3 (67%) | 231 |
| study-finding | 4/6 (67%) | 4/6 (67%) | 8 |
| compare-models | 2/3 (67%) | 2/3 (67%) | 9 |
| unavailable | 2/3 (67%) | 2/3 (67%) | 295 |
| trust | 3/4 (75%) | 3/4 (75%) | 92 |
| about | 3/4 (75%) | 3/4 (75%) | 4 |
| page | 4/5 (80%) | 4/5 (80%) | 4 |
| trend | 6/7 (86%) | 6/7 (86%) | 301 |
| define | 4/4 (100%) | 4/4 (100%) | 9 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 98 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 11 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 14 |
| upload | 1/1 (100%) | 1/1 (100%) | 5 |
| messy | 3/3 (100%) | 3/3 (100%) | 4 |
| frustration | 2/2 (100%) | 2/2 (100%) | 42 |
| context | 1/1 (100%) | 1/1 (100%) | 175 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 16 |
| which-model | 1/1 (100%) | 1/1 (100%) | 13 |
| studio | 1/1 (100%) | 1/1 (100%) | 6 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| ngo | 4/9 (44%) | 4/9 (44%) | 6 |
| officer | 3/6 (50%) | 3/6 (50%) | 94 |
| policy | 8/15 (53%) | 8/15 (53%) | 13 |
| teacher | 6/11 (55%) | 6/11 (55%) | 15 |
| phd | 5/9 (56%) | 5/9 (56%) | 6 |
| modeller | 4/7 (57%) | 4/7 (57%) | 14 |
| first | 12/17 (71%) | 12/17 (71%) | 7 |
| analyst | 10/14 (71%) | 10/14 (71%) | 206 |
| journalist | 11/15 (73%) | 10/15 (67%) | 97 |
| utility | 9/12 (75%) | 9/12 (75%) | 239 |
| city | 3/4 (75%) | 3/4 (75%) | 461 |
| returning | 8/10 (80%) | 8/10 (80%) | 11 |
| investor | 6/7 (86%) | 6/7 (86%) | 203 |
| partner | 5/5 (100%) | 5/5 (100%) | 11 |

## Failures, worst first

### dev-chat-switch-topic turn 4/4: which model is the highest

- Wanted: Names the model
- Got (9 ms): MicroGridsPy comes closest to highest. ⏎ 10.1109/PTC.2019.8810571: Paper Title: Two-Stage Stochastic Sizing of a Rural Micro-Grid Based on Stochastic Load Generation; Key findings: This study couples a stochastic load generation model with a two-stage stochastic micro-grid sizing model to take into account multiple probabilistic load scenarios within a single optimisation problem. [1]
- **act** not data
- **filter-variable** got nothing; wanted Price|Carbon
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** expected ICES-XPS 1.0 to be named as the max

### dev-chat-definition-chain turn 4/4: show the difference for the world

- Wanted: World emissions in both
- Got (38 ms): IAM PARIS has no published results on difference world. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **mentions** ndc / pledge
- **mentions** current polic

### dev-chat-lang-switch turn 2/3: and in English please

- Wanted: The same answer in English
- Got (6 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Greece or GRC or GR or GREECE
- **years** 2030 not covered
- **same-reply-twice** 

### dev-chat-switch-topic turn 3/4: ok back to the price, 2050 instead

- Wanted: EU carbon price in 2050
- Got (42 ms): IAM PARIS has no published results on ok back price 2050 instead. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Price|Carbon
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 0.00 to 53672 US$2010/t CO2

### dev-chat-vague-start turn 3/4: and if countries keep their promises?

- Wanted: With pledges
- Got (6 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **filter-scenario** got nothing; wanted /ndc|pledge/

### dev-chat-lang-switch turn 1/3: Εκπομπές της Ελλάδας το 2030

- Wanted: Greek emissions in 2030
- Got (9 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Greece or GRC or GR or GREECE
- **years** 2030 not covered

### dev-chat-lang-switch turn 3/3: 2040

- Wanted: Greece in 2040
- Got (6 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Greece or GRC or GR or GREECE
- **years** 2040 not covered

### dev-chat-scenario-refine turn 4/4: remove the scenario filter

- Wanted: More than NDC again
- Got (5 ms): No page answers that directly; the closest is from “GCAM”. ⏎ Policy questions and SDGs: Key policies that can be addressed: One of GCAM’s uses is to explore the implications of different future policies. Emissions-related policies: There are three main policy approaches that can be applied in GCAM to reduce emissions of CO2 or other GHGs: carbon/GHG prices, emissions constraints, or climate constraints. [1]
- **act** not data
- **filter-variable** got nothing; wanted Primary Energy|Coal
- **filter-region** got nothing; wanted World or WORLD
- **filter-scenario** got nothing; wanted /cur_?pol|_cp$|^cp_|current pol|wwh/

### dev-chat-greek-plan turn 1/5: Hi, I'm a policy analyst at the Greek environment ministry. What do you have for me?

- Wanted: Greek studies and data
- Got (4 ms): Hello, ask me about climate and energy model results. ⏎ I can look up numbers, explain what a study found, compare models or find a tool.
- **act** not studies or data
- **generic** says what it can do instead of answering
- **mentions** greece / greek

### dev-chat-model-then-data turn 4/4: compare with GCAM

- Wanted: MUSE and GCAM
- Got (6 ms): The model page of GCAM does not say. ⏎ GCAM is a dynamic-recursive model with technology-rich representations of the economy, energy sector, land use and water linked to a climate model that can be used to explore climate change mitigation policies including carbon taxes, carbon trading, regulations and accelerated deployment of energy technology. [1]
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **mentions** muse

### dev-chat-vague-start turn 2/4: what will happen to temperatures

- Wanted: World warming
- Got (29 ms): IAM PARIS has no published results on happen temperatures. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD

### dev-chat-tools-refine turn 4/4: ok and something about emissions of cities

- Wanted: City emission tools
- Got (chart, 97 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **act** not tools
- **act** answered with a data query
- **mentions** cities / city / environmental insights / openghgmap

### dev-chat-france-nuclear turn 2/4: and renewables?

- Wanted: French renewables, solar or wind
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-region** got nothing; wanted France or FRA or FR
- **mentions** solar / wind / renewable

### dev-chat-scenario-refine turn 3/4: only GCAM

- Wanted: GCAM only
- Got (4 ms): GCAM is a Partial equilibrium model developed by Joint Global Change Research Institute. ⏎ GCAM is a dynamic-recursive model with technology-rich representations of the economy, energy sector, land use and water linked to a climate model that can be used to explore climate change mitigation policies including carbon taxes, carbon trading, regulations and accelerated deployment of energy technology. [1]
- **filter-variable** got nothing; wanted Primary Energy|Coal
- **filter-region** got nothing; wanted World or WORLD
- **filter-modelName** got nothing; wanted /gcam/

### dev-chat-brazil turn 2/3: and farmland

- Wanted: Cropland in Brazil
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-region** got nothing; wanted Brazil or BRA
- **mentions** cropland / crop / agricult / farm

### dev-chat-tools-refine turn 2/4: about forests

- Wanted: Global Forest Watch
- Got (10 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not tools
- **mentions** forest

### dev-chat-journalist-deadline turn 2/4: which scenario is the worst

- Wanted: Names the scenario
- Got (9 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **mentions** baseline / current polic / ndc

### dev-chat-net-zero-europe turn 3/3: show me coal and gas power in that scenario

- Wanted: Coal and gas power for the EU
- Got (chart, 354 ms): Global electricity generation from coal grows by about 22% between 2020 and 2050 under current policies. ⏎ Across five models, the median goes from 33 to 40 EJ a year [1]. TIAM shows a fall instead, and results for 2050 run from 20 to 47 EJ. ⏎ Under NDC pledges the median is lower, at 30 EJ (range 18 to 40).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27
- **mentions** gas

### dev-chat-deep-method turn 1/3: How do the current policies scenarios extend after 2030?

- Wanted: Constant emission intensity or carbon price
- Got (5 ms): A current policies scenario assumes that only climate policies already implemented are in place and that no further policies are added. ⏎ It differs from an NDC scenario, which also includes pledged but not yet implemented targets, and from a baseline, which assumes no (or no new) climate policy. [1]
- **mentions** 2030
- **mentions** intensity / carbon price

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (5 ms): No page answers that directly; the closest is from “COVID recovery packages”. ⏎ What are the impacts of the optimal allocation of COVID-19 recovery packages over power-sector technologies?: Results indicate that the optimal allocation of COVID-19 recovery packages over power-sector technologies in China and the EU have the potential to significantly contribute to their respective 2030 mitigation targets, compared wit
- **mentions** intensity
- **mentions** price

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (4 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** 62 / low-carbon
- **same-reply-twice** 

### dev-chat-wind-only turn 2/4: only wind

- Wanted: EU wind
- Got (chart, 597 ms): Global wind electricity generation roughly triples between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 5.8 to 17 EJ a year [1]. MUSE shows a fall instead, and results for 2050 run from 3 to 38 EJ. ⏎ Under NDC pledges the median is higher, at 18 EJ (range 4.1 to 44).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-wind-only turn 3/4: and solar

- Wanted: EU solar, with or without wind
- Got (chart, 250 ms): Global solar electricity generation grows about ninefold between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3 to 27 EJ a year [1]. Results for 2050 run from 17 (MUSE) to 52 EJ (GCAM). ⏎ Under NDC pledges the median is higher, at 28 EJ (range 16 to 55).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (15 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-correction turn 4/4: not co2, all greenhouse gases

- Wanted: Both countries or a clear word that it is not available
- Got (chart, 388 ms): Global greenhouse gas emissions rise by about 10% between 2020 and 2050 under current policies, according to GCAM. ⏎ It is the only model that covers this, going from 51 to 57 billion tonnes of CO2 equivalent a year [1]. ⏎ Under NDC pledges the 2050 figure is lower, at 49 billion tonnes of CO2 equivalent.
- **filter-region** got World, World, World; wanted France or FRA or FR or Finland

### dev-chat-greek-plan turn 3/5: and CO2 emissions for the country as a whole?

- Wanted: Greek CO2
- Got (chart, 106 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **filter-region** got World, World, World; wanted Greece or GRC or GR or GREECE

### dev-chat-greek-plan turn 4/5: how does that compare with the EU

- Wanted: Greece and the EU
- Got (chart, 222 ms): CO2 emissions in the EU fall by about 33% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 3.2 to 2.1 billion tonnes a year [1]. GCAM falls most, by 64%, and GEMINI-E3 least, by 27%. ⏎ Under NDC pledges the median is lower, at 1.6 billion tonnes (range 1.2 to 2.3).
- **mentions** greece

### dev-chat-model-then-data turn 2/4: which studies used it?

- Wanted: Studies with MUSE
- Got (9 ms): 5 studies fit studies used it; start with “Decipher modelling studies”. ⏎ Picked by what they write about. Scenario analysis results from the DECIPHER modelling studies
- **mentions** headed / glasgow

### dev-chat-frustrated turn 4/4: just tell me wind and solar in TWh

- Wanted: EU wind and solar figures
- Got (chart, 175 ms): Global wind electricity generation roughly triples between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 5.8 to 17 EJ a year [1]. MUSE shows a fall instead, and results for 2050 run from 3 to 38 EJ. ⏎ Under NDC pledges the median is higher, at 18 EJ (range 4.1 to 44).
- **mentions** solar

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (9 ms): Each line is one model in one scenario. ⏎ Several models answer the same question, so the chart shows one line for each. Lines close together mean the models agree; lines far apart mean the result depends on the model.
- **mentions** assum / structure / different

### dev-chat-journalist-deadline turn 3/4: can I quote that?

- Wanted: Yes with source; it is a scenario
- Got (8 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** cite / source / stud / credit

### dev-chat-transport turn 4/4: ok any study on it?

- Wanted: Transportation Transformation
- Got (8 ms): “Where is the world headed?” does not say this in its published text. ⏎ A multi-model analysis of long-term emissions and warming implications of current global mitigation efforts. [1]
- **mentions** transport

### dev-chat-net-zero-europe turn 1/3: Which scenarios get the EU to net zero?

- Wanted: The net-zero scenarios of EU path to net zero, and others
- Got (chart, 352 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%.
- **mentions** net zero / net-zero

### dev-chat-cement turn 1/3: Can cement become carbon neutral?

- Wanted: The Polish/EU cement study: net negative by 2050 with capture
- Got (chart, 118 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ There are no separate numbers for cement, so this covers the whole sector. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **mentions** captur / net-negative / net negative

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (6 ms): No single model is best: choose by what it covers and the question you have. ⏎ The Models page shows which of 70 models cover a sector, a policy or a Sustainable Development Goal, and puts them side by side. Where several models ran the same scenario, read them together rather than picking one.
- **mentions** itom

### dev-chat-ambiguous-region turn 1/3: emissions of Georgia

- Wanted: Not held, or asks country or state with something useful
- Got (chart, 102 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **mentions** georgia

### dev-chat-ambiguous-region turn 2/3: the country

- Wanted: Not held; offers nearest
- Got (5 ms): Most results are for the world, the EU and large economies; a smaller number of studies look at single countries. ⏎ The studies' region filter lists China, Denmark, France, Germany, Greece, India, the Netherlands, Poland, South Africa, Spain and the United States. Some multi-model studies report more regions, so ask for a country by name to see what exists.
- **act** not unavailable

### dev-chat-price-lay turn 1/3: will electricity get more expensive in europe

- Wanted: EU electricity price, or carbon price, or not held
- Got (chart, 121 ms): Electricity generation in the EU grows by about 40% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 13 to 19 EJ a year [1]. Results for 2050 run from 15 (NEMESIS) to 78 EJ (ICES). ⏎ These are model results, not forecasts.
- **mentions** price / cost

### dev-chat-brazil turn 3/3: is that good or bad for the climate

- Wanted: Links forest and land use to emissions, without preaching
- Got (6 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** emission / carbon / co2

### dev-chat-gas-exit turn 3/3: is hydrogen big?

- Wanted: EU hydrogen figures
- Got (chart, 254 ms): Global hydrogen production grows about fourfold between 2020 and 2050 under current policies, but models differ widely. ⏎ Across three models, the median goes from 0.22 to 0.93 EJ a year [1]. Results for 2050 run from 0.68 (MUSE) to 3.3 EJ (GCAM). ⏎ Under NDC pledges the median is higher, at 1.2 EJ (range 0.36 to 3.4).
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 122 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 98 ms): Primary energy from coal in Poland is between 1.5 and 2 EJ in 2020 under current policies. ⏎ ICES gives the higher figure and E3ME the lower [1]. ⏎ Under NDC pledges the picture is almost the same.
- **numeric** no stated number lies in 1.15 to 1.30 EJ/yr

### dev-chat-privacy turn 2/3: who is responsible for the site

- Wanted: HOLISTIC S.A.
- Got (4 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** holistic / ntua

### dev-chat-covid turn 2/3: how many jobs

- Wanted: Job-years from the study
- Got (5 ms): Results indicate that the optimal allocation of COVID-19 recovery packages over power-sector technologies in China and the EU have the potential to significantly contribute to their respective 2030 mitigation targets, compared with where the two regions would be headed given their current policy efforts and absent any recovery finance spending. ⏎ More on this in the source [1].
- **mentions** job

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (4 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (4 ms): IAM PARIS is an open platform with the results of climate and energy modelling studies, and the models behind them. ⏎ It holds 28 studies from 9 research projects, documentation of 70 models, and 152 climate policy tools. You can read a study's findings, explore and download its data, compare models, or make your own chart in the Studio.
- **path-missing** /datastories/insights/recovery-spending; offered /, /results, /models

### dev-chat-uncertainty turn 3/3: so what number do I put in my briefing

- Wanted: Suggests the median with the range and scenario, with figures
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** median / range / middle

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (4 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
