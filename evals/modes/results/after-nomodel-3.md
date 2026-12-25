# after-nomodel-3

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 04:41 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 102/141 (72%) |
| ... and keep every rule | 101/141 (72%) |
| Conversations where every turn does what was asked | 16/40 (40%) |
| Time per turn | median 26 ms, 90% within 399 ms |

Not what was asked (turns): mentions 26, act 15, filter-region 11, filter-variable 8, years 4, numeric 3, filter-scenario 1, path-missing 1
Rules broken (turns): same-reply-twice 2, raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| rank | 0/2 (0%) | 0/2 (0%) | 11 |
| why-differ | 0/2 (0%) | 0/2 (0%) | 183 |
| target | 0/1 (0%) | 0/1 (0%) | 131 |
| language | 0/1 (0%) | 0/1 (0%) | 5 |
| method | 0/1 (0%) | 0/1 (0%) | 6 |
| cite-download | 2/4 (50%) | 1/4 (25%) | 8 |
| compare-regions | 1/2 (50%) | 1/2 (50%) | 207 |
| which-study | 2/3 (67%) | 2/3 (67%) | 8 |
| study-finding | 4/6 (67%) | 4/6 (67%) | 6 |
| compare-models | 2/3 (67%) | 2/3 (67%) | 10 |
| unavailable | 2/3 (67%) | 2/3 (67%) | 281 |
| follow-up | 31/45 (69%) | 31/45 (69%) | 26 |
| number | 7/10 (70%) | 7/10 (70%) | 199 |
| trust | 3/4 (75%) | 3/4 (75%) | 104 |
| compare-scenarios | 3/4 (75%) | 3/4 (75%) | 132 |
| about | 3/4 (75%) | 3/4 (75%) | 5 |
| page | 4/5 (80%) | 4/5 (80%) | 7 |
| refine | 10/12 (83%) | 10/12 (83%) | 136 |
| trend | 6/7 (86%) | 6/7 (86%) | 187 |
| define | 4/4 (100%) | 4/4 (100%) | 9 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 409 |
| correction | 3/3 (100%) | 3/3 (100%) | 266 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 7 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 4 |
| upload | 1/1 (100%) | 1/1 (100%) | 8 |
| messy | 3/3 (100%) | 3/3 (100%) | 10 |
| frustration | 2/2 (100%) | 2/2 (100%) | 4 |
| context | 1/1 (100%) | 1/1 (100%) | 180 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 7 |
| which-model | 1/1 (100%) | 1/1 (100%) | 8 |
| studio | 1/1 (100%) | 1/1 (100%) | 6 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| ngo | 4/9 (44%) | 4/9 (44%) | 11 |
| policy | 7/15 (47%) | 7/15 (47%) | 104 |
| modeller | 4/7 (57%) | 4/7 (57%) | 10 |
| teacher | 7/11 (64%) | 7/11 (64%) | 16 |
| officer | 4/6 (67%) | 4/6 (67%) | 131 |
| phd | 6/9 (67%) | 6/9 (67%) | 6 |
| first | 12/17 (71%) | 12/17 (71%) | 6 |
| journalist | 11/15 (73%) | 10/15 (67%) | 102 |
| city | 3/4 (75%) | 3/4 (75%) | 412 |
| returning | 8/10 (80%) | 8/10 (80%) | 11 |
| utility | 11/12 (92%) | 11/12 (92%) | 199 |
| analyst | 13/14 (93%) | 13/14 (93%) | 196 |
| partner | 5/5 (100%) | 5/5 (100%) | 11 |
| investor | 7/7 (100%) | 7/7 (100%) | 108 |

## Failures, worst first

### dev-chat-switch-topic turn 4/4: which model is the highest

- Wanted: Names the model
- Got (11 ms): MicroGridsPy comes closest to highest. ⏎ 10.1109/PTC.2019.8810571: Paper Title: Two-Stage Stochastic Sizing of a Rural Micro-Grid Based on Stochastic Load Generation; Key findings: This study couples a stochastic load generation model with a two-stage stochastic micro-grid sizing model to take into account multiple probabilistic load scenarios within a single optimisation problem. [1]
- **act** not data
- **filter-variable** got nothing; wanted Price|Carbon
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** expected ICES-XPS 1.0 to be named as the max

### dev-chat-lang-switch turn 2/3: and in English please

- Wanted: The same answer in English
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Greece or GRC or GR or GREECE
- **years** 2030 not covered
- **same-reply-twice** 

### dev-chat-switch-topic turn 3/4: ok back to the price, 2050 instead

- Wanted: EU carbon price in 2050
- Got (39 ms): IAM PARIS has no published results on ok back price 2050 instead. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Price|Carbon
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 0.00 to 53672 US$2010/t CO2

### dev-chat-vague-start turn 3/4: and if countries keep their promises?

- Wanted: With pledges
- Got (8 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **filter-scenario** got nothing; wanted /ndc|pledge/

### dev-chat-lang-switch turn 1/3: Εκπομπές της Ελλάδας το 2030

- Wanted: Greek emissions in 2030
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Greece or GRC or GR or GREECE
- **years** 2030 not covered

### dev-chat-lang-switch turn 3/3: 2040

- Wanted: Greece in 2040
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Greece or GRC or GR or GREECE
- **years** 2040 not covered

### dev-chat-model-then-data turn 4/4: compare with GCAM

- Wanted: MUSE and GCAM
- Got (10 ms): The model page of GCAM does not say. ⏎ GCAM is a dynamic-recursive model with technology-rich representations of the economy, energy sector, land use and water linked to a climate model that can be used to explore climate change mitigation policies including carbon taxes, carbon trading, regulations and accelerated deployment of energy technology. [1]
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **mentions** muse

### dev-chat-vague-start turn 2/4: what will happen to temperatures

- Wanted: World warming
- Got (30 ms): IAM PARIS has no published results on happen temperatures. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD

### dev-chat-tools-refine turn 4/4: ok and something about emissions of cities

- Wanted: City emission tools
- Got (chart, 123 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **act** not tools
- **act** answered with a data query
- **mentions** cities / city / environmental insights / openghgmap

### dev-chat-france-nuclear turn 2/4: and renewables?

- Wanted: French renewables, solar or wind
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-region** got nothing; wanted France or FRA or FR
- **mentions** solar / wind / renewable

### dev-chat-brazil turn 2/3: and farmland

- Wanted: Cropland in Brazil
- Got (6 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-region** got nothing; wanted Brazil or BRA
- **mentions** cropland / crop / agricult / farm

### dev-chat-tools-refine turn 2/4: about forests

- Wanted: Global Forest Watch
- Got (6 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not tools
- **mentions** forest

### dev-chat-journalist-deadline turn 2/4: which scenario is the worst

- Wanted: Names the scenario
- Got (10 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **mentions** baseline / current polic / ndc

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

### dev-chat-greek-plan turn 2/5: what did the first one find?

- Wanted: The finding of the first study listed
- Got (12 ms): With current policies, EU CO2 emissions fall by 33% to 45% by 2030 compared with 1990: the old 40% target is within reach, the 55% target is not. ⏎ More on this in the source [1].
- **mentions** solar / capacity / citizen / decentrali / pv / invest

### dev-chat-greek-plan turn 3/5: and CO2 emissions for the country as a whole?

- Wanted: Greek CO2
- Got (chart, 112 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **filter-region** got World, World, World; wanted Greece or GRC or GR or GREECE

### dev-chat-greek-plan turn 4/5: how does that compare with the EU

- Wanted: Greece and the EU
- Got (chart, 337 ms): CO2 emissions in the EU fall by about 33% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 3.2 to 2.1 billion tonnes a year [1]. GCAM falls most, by 64%, and GEMINI-E3 least, by 27%. ⏎ Under NDC pledges the median is lower, at 1.6 billion tonnes (range 1.2 to 2.3).
- **mentions** greece

### dev-chat-model-then-data turn 2/4: which studies used it?

- Wanted: Studies with MUSE
- Got (4 ms): 5 studies fit studies used it; start with “Decipher modelling studies”. ⏎ Picked by what they write about. Scenario analysis results from the DECIPHER modelling studies
- **mentions** headed / glasgow

### dev-chat-frustrated turn 4/4: just tell me wind and solar in TWh

- Wanted: EU wind and solar figures
- Got (chart, 212 ms): Global wind electricity generation roughly triples between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 5.8 to 17 EJ a year [1]. MUSE shows a fall instead, and results for 2050 run from 3 to 38 EJ. ⏎ Under NDC pledges the median is higher, at 18 EJ (range 4.1 to 44).
- **mentions** solar

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (4 ms): Each line is one model in one scenario. ⏎ Several models answer the same question, so the chart shows one line for each. Lines close together mean the models agree; lines far apart mean the result depends on the model.
- **mentions** assum / structure / different

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got (5 ms): It depends on the study: each one reflects the policies and data known when its models ran. ⏎ New results appear when teams publish them, and the site gives no update schedule. For example, one study models the policies in place before the Glasgow climate summit of 2021. The dataset on Zenodo is dated May 2026, and I last read the site's pages in December 2026.
- **mentions** current polic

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
- Got (chart, 131 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%.
- **mentions** net zero / net-zero

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (6 ms): MENA-EDS model comes closest to did they use. ⏎ It is a recursive dynamic (partial equilibrium energy system) model with annual resolution currently serviced to run up to the year 2050 (the process to extend model horizon to 2100 is ongoing). [1]
- **mentions** itom

### dev-chat-ambiguous-region turn 1/3: emissions of Georgia

- Wanted: Not held, or asks country or state with something useful
- Got (chart, 98 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **mentions** georgia

### dev-chat-ambiguous-region turn 2/3: the country

- Wanted: Not held; offers nearest
- Got (4 ms): Most results are for the world, the EU and large economies; a smaller number of studies look at single countries. ⏎ The studies' region filter lists China, Denmark, France, Germany, Greece, India, the Netherlands, Poland, South Africa, Spain and the United States. Some multi-model studies report more regions, so ask for a country by name to see what exists.
- **act** not unavailable

### dev-chat-deep-method turn 1/3: How do the current policies scenarios extend after 2030?

- Wanted: Constant emission intensity or carbon price
- Got (6 ms): Our global public interface focuses on inter-model differences regarding emissions projections. ⏎ We carry out projections across numerous Integrated Assessment Models with a specific focus on policy representation and harmonisation methods. We used four different scenarios for representing policies: Two scenarios for up to 2030, corresponding to Current Policies and Nationally Determined Contributions, and two diffe
- **mentions** intensity / carbon price

### dev-chat-price-lay turn 1/3: will electricity get more expensive in europe

- Wanted: EU electricity price, or carbon price, or not held
- Got (chart, 98 ms): Electricity generation in the EU grows by about 40% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 13 to 19 EJ a year [1]. Results for 2050 run from 15 (NEMESIS) to 78 EJ (ICES). ⏎ These are model results, not forecasts.
- **mentions** price / cost

### dev-chat-brazil turn 3/3: is that good or bad for the climate

- Wanted: Links forest and land use to emissions, without preaching
- Got (6 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** emission / carbon / co2

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 104 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 180 ms): Primary energy from coal in Poland changes by −52% between 2020 and 2050 under current policies. ⏎ By model: E3ME −59% and ICES −45% [1].
- **numeric** direction: 4 of 4 lines fall, 0 rise; the answer does not say so

### dev-chat-privacy turn 2/3: who is responsible for the site

- Wanted: HOLISTIC S.A.
- Got (6 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** holistic / ntua

### dev-chat-covid turn 2/3: how many jobs

- Wanted: Job-years from the study
- Got (5 ms): Results indicate that the optimal allocation of COVID-19 recovery packages over power-sector technologies in China and the EU have the potential to significantly contribute to their respective 2030 mitigation targets, compared with where the two regions would be headed given their current policy efforts and absent any recovery finance spending. ⏎ More on this in the source [1].
- **mentions** job

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (11 ms): IAM PARIS is an open platform with the results of climate and energy modelling studies, and the models behind them. ⏎ It holds 28 studies from 9 research projects, documentation of 70 models, and 152 climate policy tools. You can read a study's findings, explore and download its data, compare models, or make your own chart in the Studio.
- **path-missing** /datastories/insights/recovery-spending; offered /, /results, /models

### dev-chat-uncertainty turn 2/3: why is it so wide?

- Wanted: Models and assumptions differ
- Got (chart, 183 ms): Most of the change comes from CO2 emissions from electricity generation: down by 481 Mt CO2 a year between 2020 and 2050. ⏎ Next is CO2 emissions from transport, down by 403 [1]. These are medians of the models. The results show where it changes; the reasons lie in what each model assumes about policy, costs and demand.
- **act** answered with a data query

### dev-chat-uncertainty turn 3/3: so what number do I put in my briefing

- Wanted: Suggests the median with the range and scenario, with figures
- Got (6 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** median / range / middle

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
