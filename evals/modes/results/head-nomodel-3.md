# head-nomodel-3

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 15:10 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 103/141 (73%) |
| ... and keep every rule | 102/141 (72%) |
| Conversations where every turn does what was asked | 17/40 (43%) |
| Time per turn | median 39 ms, 90% within 560 ms |

Not what was asked (turns): mentions 25, act 15, filter-region 11, filter-variable 8, years 4, numeric 3, filter-scenario 1, path-missing 1
Rules broken (turns): raw-code 1, same-reply-twice 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| rank | 0/2 (0%) | 0/2 (0%) | 10 |
| why-differ | 0/2 (0%) | 0/2 (0%) | 385 |
| which-tool | 0/1 (0%) | 0/1 (0%) | 3 |
| target | 0/1 (0%) | 0/1 (0%) | 941 |
| language | 0/1 (0%) | 0/1 (0%) | 13 |
| method | 0/1 (0%) | 0/1 (0%) | 5 |
| compare-models | 1/3 (33%) | 1/3 (33%) | 14 |
| compare-regions | 1/2 (50%) | 1/2 (50%) | 566 |
| follow-up | 30/45 (67%) | 30/45 (67%) | 39 |
| which-study | 2/3 (67%) | 2/3 (67%) | 9 |
| study-finding | 4/6 (67%) | 4/6 (67%) | 8 |
| unavailable | 2/3 (67%) | 2/3 (67%) | 573 |
| cite-download | 3/4 (75%) | 2/4 (50%) | 6 |
| compare-scenarios | 3/4 (75%) | 3/4 (75%) | 257 |
| number | 8/10 (80%) | 8/10 (80%) | 427 |
| page | 4/5 (80%) | 4/5 (80%) | 4 |
| refine | 10/12 (83%) | 10/12 (83%) | 304 |
| trend | 6/7 (86%) | 6/7 (86%) | 395 |
| define | 4/4 (100%) | 4/4 (100%) | 22 |
| trust | 4/4 (100%) | 4/4 (100%) | 110 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 137 |
| correction | 3/3 (100%) | 3/3 (100%) | 383 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 5 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 5 |
| upload | 1/1 (100%) | 1/1 (100%) | 4 |
| messy | 3/3 (100%) | 3/3 (100%) | 537 |
| frustration | 2/2 (100%) | 2/2 (100%) | 11 |
| context | 1/1 (100%) | 1/1 (100%) | 225 |
| which-model | 1/1 (100%) | 1/1 (100%) | 8 |
| about | 4/4 (100%) | 4/4 (100%) | 4 |
| studio | 1/1 (100%) | 1/1 (100%) | 5 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 3/7 (43%) | 3/7 (43%) | 14 |
| policy | 8/15 (53%) | 8/15 (53%) | 110 |
| teacher | 6/11 (55%) | 6/11 (55%) | 18 |
| ngo | 5/9 (56%) | 5/9 (56%) | 8 |
| partner | 3/5 (60%) | 3/5 (60%) | 4 |
| phd | 6/9 (67%) | 6/9 (67%) | 7 |
| city | 3/4 (75%) | 3/4 (75%) | 726 |
| first | 13/17 (76%) | 13/17 (76%) | 9 |
| journalist | 12/15 (80%) | 11/15 (73%) | 130 |
| returning | 8/10 (80%) | 8/10 (80%) | 10 |
| officer | 5/6 (83%) | 5/6 (83%) | 379 |
| utility | 11/12 (92%) | 11/12 (92%) | 291 |
| analyst | 13/14 (93%) | 13/14 (93%) | 335 |
| investor | 7/7 (100%) | 7/7 (100%) | 129 |

## Failures, worst first

### dev-chat-switch-topic turn 4/4: which model is the highest

- Wanted: Names the model
- Got (10 ms): MicroGridsPy comes closest to highest. ⏎ 10.1109/PTC.2019.8810571: Paper Title: Two-Stage Stochastic Sizing of a Rural Micro-Grid Based on Stochastic Load Generation; Key findings: This study couples a stochastic load generation model with a two-stage stochastic micro-grid sizing model to take into account multiple probabilistic load scenarios within a single optimisation problem. [1]
- **act** not data
- **filter-variable** got nothing; wanted Price|Carbon
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** expected ICES-XPS 1.0 to be named as the max

### dev-chat-switch-topic turn 3/4: ok back to the price, 2050 instead

- Wanted: EU carbon price in 2050
- Got (39 ms): IAM PARIS has no published results on ok back price 2050 instead. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Price|Carbon
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 0.00 to 53672 US$2010/t CO2

### dev-chat-vague-start turn 3/4: and if countries keep their promises?

- Wanted: With pledges
- Got (5 ms): No page answers that directly; the closest is from “Post-Glasgow targets”. ⏎ Main findings: Countries' laws fall well short of their Glasgow pledges: 24 to 30 Gt of CO2 a year in 2050 with policies in force before COP26, against 10 to 13 Gt if every pledge is kept. [1]
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **filter-scenario** got nothing; wanted /ndc|pledge/

### dev-chat-lang-switch turn 1/3: Εκπομπές της Ελλάδας το 2030

- Wanted: Greek emissions in 2030
- Got (13 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Greece or GRC or GR or GREECE
- **years** 2030 not covered

### dev-chat-lang-switch turn 2/3: and in English please

- Wanted: The same answer in English
- Got (8 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Greece or GRC or GR or GREECE
- **years** 2030 not covered

### dev-chat-lang-switch turn 3/3: 2040

- Wanted: Greece in 2040
- Got (9 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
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
- Got (29 ms): IAM PARIS has no published results on happen temperatures. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD

### dev-chat-tools-refine turn 4/4: ok and something about emissions of cities

- Wanted: City emission tools
- Got (chart, 304 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3). ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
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
- Got (6 ms): No page answers that directly; the closest is from “AFOLU transformation”. ⏎ Main findings: Forests can do only part of the work: they could remove or save about 0.7 to 1.4 billion tonnes of CO2 a year between 2020 and 2050. Limits on land decide how much. [1]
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
- Got (9 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **mentions** baseline / current polic / ndc

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (6 ms): No page answers that directly; the closest is from “Where is the world headed?”. ⏎ Main findings: Under the climate policies already in place, the world warms by about 2.2 to 2.9 °C by 2100 in the models of one study. That is the middle result for each case, from a study that ran several models. [1]
- **mentions** intensity
- **mentions** price

### dev-chat-two-models turn 2/3: show both for EU transport emissions

- Wanted: Both models' EU transport CO2
- Got (chart, 241 ms): CO2 emissions from transport in the EU28 fall by about 86% between 2020 and 2050 under current policies, according to PROMETHEUS. ⏎ It is the only model in this study that covers this, going from 1 to 0.14 billion tonnes a year [1]. ⏎ Under NDC pledges the picture is almost the same.
- **mentions** gcam
- **mentions** tiam

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (7 ms): Green recovery packages that do most for jobs and emissions put over half of their money into solar power and over a tenth into onshore wind. ⏎ The rest depends on the country, on whether jobs or emissions come first, and on the model. [1]
- **mentions** 62 / low-carbon
- **same-reply-twice** 

### dev-chat-greek-plan turn 2/5: what did the first one find?

- Wanted: The finding of the first study listed
- Got (7 ms): In glass making, furnaces that run partly on electricity are the cheapest way to cut CO2, at under €50 per tonne avoided; fully electric ones need a carbon price of about €100 per tonne. ⏎ Paper mills use no natural gas from 2035: heat pumps and biomass replace it. In cement no single technology is enough: plants first change fuel, then add carbon capture in steps from about 2035. [1]
- **mentions** solar / capacity / citizen / decentrali / pv / invest

### dev-chat-greek-plan turn 3/5: and CO2 emissions for the country as a whole?

- Wanted: Greek CO2
- Got (chart, 453 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3). ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **filter-region** got World, World, World; wanted Greece or GRC or GR or GREECE

### dev-chat-greek-plan turn 4/5: how does that compare with the EU

- Wanted: Greece and the EU
- Got (chart, 311 ms): CO2 emissions in the EU fall by about 33% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 3.2 to 2.1 billion tonnes a year [1]. GCAM falls most, by 64%, and GEMINI-E3 least, by 27%. ⏎ Under NDC pledges the median is lower, at 1.6 billion tonnes (range 1.2 to 2.3).
- **mentions** greece

### dev-chat-model-then-data turn 2/4: which studies used it?

- Wanted: Studies with MUSE
- Got (7 ms): IAM PARIS has no published results on studies used it. ⏎ These come closest.
- **mentions** headed / glasgow

### dev-chat-upload-help turn 4/5: it says Missing Year Columns

- Wanted: Head the year columns with the year alone
- Got (10 ms): No page answers that directly; the closest is from “File format”. ⏎ What each error means: Invalid File Type: Means: Not .xlsx, .xls or .csv; Fix: Save as Excel or CSV. Invalid Sheet Count: Means: More than one sheet; Fix: Keep only the data sheet. Empty Sheet: Means: No header or no rows; Fix: Check you exported the right sheet. [1]
- **mentions** year

### dev-chat-upload-help turn 5/5: ok and then how does it get on the site

- Wanted: Assign the batch to a study
- Got (8 ms): No page answers that directly; the closest is from “Contact”. ⏎ The team publishes code on GitHub under i2amparis, each repository with its own licence. Repositories there include tools for checking and displaying model results. The site does not say that every part of the platform is open source, so ask the team about a part you do not find. [1]
- **mentions** assign / study

### dev-chat-frustrated turn 4/4: just tell me wind and solar in TWh

- Wanted: EU wind and solar figures
- Got (chart, 427 ms): Global wind electricity generation roughly triples between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 5.8 to 17 EJ a year [1]. MUSE shows a fall instead, and results for 2050 run from 3 (MUSE) to 38 EJ (TIAM). ⏎ Under NDC pledges the median is higher, at 18 EJ (range 4.1 to 44).
- **mentions** solar

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (5 ms): Each line is one model in one scenario. ⏎ Several models answer the same question, so the chart shows one line for each. Lines close together mean the models agree; lines far apart mean the result depends on the model.
- **mentions** assum / structure / different

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got (10 ms): It depends on the study: each one reflects the policies and data known when its models ran. ⏎ New results appear when teams publish them, and the site gives no update schedule. For example, one study models the policies in place before the Glasgow climate summit of 2021. The dataset on Zenodo is dated May 2026, and I last read the site's pages in December 2026.
- **mentions** current polic

### dev-chat-tools-refine turn 1/4: I need interactive maps for my pupils

- Wanted: Map tools
- Got (3 ms): Start with the big picture, then let people change one thing at a time. ⏎ A chart of world emissions, the difference between two scenarios and one of the interactive tools make a good first lesson.
- **mentions** map

### dev-chat-transport turn 4/4: ok any study on it?

- Wanted: Transportation Transformation
- Got (9 ms): “Where is the world headed?” does not say this in its published text. ⏎ A multi-model analysis of long-term emissions and warming implications of current global mitigation efforts. [1]
- **mentions** transport

### dev-chat-net-zero-europe turn 1/3: Which scenarios get the EU to net zero?

- Wanted: The net-zero scenarios of EU path to net zero, and others
- Got (chart, 941 ms): CO2 emissions in the EU fall by about 33% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 3.2 to 2.1 billion tonnes a year [1]. GCAM falls most, by 64%, and GEMINI-E3 least, by 27%. ⏎ Under NDC pledges the median is lower, at 1.6 billion tonnes (range 1.2 to 2.3).
- **mentions** net zero / net-zero

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (7 ms): No single model is best: choose by what it covers and the question you have. ⏎ The Models page shows which of 70 models cover a sector, a policy or a Sustainable Development Goal, and puts them side by side. Where several models ran the same scenario, read them together rather than picking one.
- **mentions** itom

### dev-chat-ambiguous-region turn 1/3: emissions of Georgia

- Wanted: Not held, or asks country or state with something useful
- Got (chart, 216 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3). ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **mentions** georgia

### dev-chat-ambiguous-region turn 2/3: the country

- Wanted: Not held; offers nearest
- Got (18 ms): Most results are for the world, the EU and large economies; a smaller number of studies look at single countries. ⏎ The studies' region filter lists China, Denmark, France, Germany, Greece, India, the Netherlands, Poland, South Africa, Spain and the United States. Some multi-model studies report more regions, so ask for a country by name to see what exists.
- **act** not unavailable

### dev-chat-deep-method turn 1/3: How do the current policies scenarios extend after 2030?

- Wanted: Constant emission intensity or carbon price
- Got (5 ms): Our global public interface focuses on inter-model differences regarding emissions projections. ⏎ We carry out projections across numerous Integrated Assessment Models with a specific focus on policy representation and harmonisation methods. We used four different scenarios for representing policies: Two scenarios for up to 2030, corresponding to Current Policies and Nationally Determined Contributions, and two diffe
- **mentions** intensity / carbon price

### dev-chat-price-lay turn 1/3: will electricity get more expensive in europe

- Wanted: EU electricity price, or carbon price, or not held
- Got (chart, 119 ms): Electricity generation in the EU grows by about 40% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 13.4 to 18.7 EJ a year [1]. Results for 2050 run from 15 (NEMESIS) to 78 EJ (ICES). ⏎ These are model results, not forecasts.
- **mentions** price / cost

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 182 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 346 ms): Primary energy from coal in Poland changes by −27% between 2020 and 2030 under current policies. ⏎ By model: ICES −35% and E3ME −20% [1].
- **numeric** direction: 4 of 4 lines fall, 0 rise; the answer does not say so

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (6 ms): Green recovery packages that do most for jobs and emissions put over half of their money into solar power and over a tenth into onshore wind. ⏎ The rest depends on the country, on whether jobs or emissions come first, and on the model. [1]
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (4 ms): “COVID recovery packages: Main findings” is one click away. ⏎ This is where the last answer comes from.
- **path-missing** /datastories/insights/recovery-spending; offered /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-chat-uncertainty turn 2/3: why is it so wide?

- Wanted: Models and assumptions differ
- Got (chart, 385 ms): Most of the change comes from CO2 emissions from electricity generation: down by 481 Mt CO2 a year between 2020 and 2050. ⏎ Next is CO2 emissions from transport, down by 364 [1]. These are medians of the models. The results show where it changes; the reasons lie in what each model assumes about policy, costs and demand.
- **act** answered with a data query

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
