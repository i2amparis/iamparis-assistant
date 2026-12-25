# fixed-nomodel-3

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 15:22 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 107/141 (76%) |
| ... and keep every rule | 106/141 (75%) |
| Conversations where every turn does what was asked | 19/40 (48%) |
| Time per turn | median 66 ms, 90% within 454 ms |

Not what was asked (turns): mentions 26, act 10, filter-region 7, filter-variable 4, numeric 3, years 1, filter-scenario 1, path-missing 1
Rules broken (turns): raw-code 1, same-reply-twice 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| rank | 0/2 (0%) | 0/2 (0%) | 10 |
| why-differ | 0/2 (0%) | 0/2 (0%) | 270 |
| which-tool | 0/1 (0%) | 0/1 (0%) | 4 |
| target | 0/1 (0%) | 0/1 (0%) | 319 |
| method | 0/1 (0%) | 0/1 (0%) | 6 |
| compare-models | 1/3 (33%) | 1/3 (33%) | 24 |
| follow-up | 30/45 (67%) | 30/45 (67%) | 99 |
| which-study | 2/3 (67%) | 2/3 (67%) | 8 |
| study-finding | 4/6 (67%) | 4/6 (67%) | 9 |
| cite-download | 3/4 (75%) | 2/4 (50%) | 8 |
| compare-scenarios | 3/4 (75%) | 3/4 (75%) | 202 |
| number | 8/10 (80%) | 8/10 (80%) | 325 |
| page | 4/5 (80%) | 4/5 (80%) | 7 |
| refine | 10/12 (83%) | 10/12 (83%) | 205 |
| trend | 7/7 (100%) | 7/7 (100%) | 393 |
| define | 4/4 (100%) | 4/4 (100%) | 11 |
| trust | 4/4 (100%) | 4/4 (100%) | 91 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 166 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 416 |
| correction | 3/3 (100%) | 3/3 (100%) | 372 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 8 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 8 |
| upload | 1/1 (100%) | 1/1 (100%) | 5 |
| messy | 3/3 (100%) | 3/3 (100%) | 385 |
| frustration | 2/2 (100%) | 2/2 (100%) | 37 |
| context | 1/1 (100%) | 1/1 (100%) | 142 |
| which-model | 1/1 (100%) | 1/1 (100%) | 9 |
| unavailable | 3/3 (100%) | 3/3 (100%) | 484 |
| language | 1/1 (100%) | 1/1 (100%) | 188 |
| about | 4/4 (100%) | 4/4 (100%) | 4 |
| studio | 1/1 (100%) | 1/1 (100%) | 5 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 3/7 (43%) | 3/7 (43%) | 24 |
| ngo | 4/9 (44%) | 4/9 (44%) | 14 |
| phd | 5/9 (56%) | 5/9 (56%) | 6 |
| partner | 3/5 (60%) | 3/5 (60%) | 6 |
| teacher | 8/11 (73%) | 8/11 (73%) | 17 |
| policy | 11/15 (73%) | 11/15 (73%) | 270 |
| city | 3/4 (75%) | 3/4 (75%) | 485 |
| journalist | 12/15 (80%) | 11/15 (73%) | 142 |
| returning | 8/10 (80%) | 8/10 (80%) | 9 |
| first | 14/17 (82%) | 14/17 (82%) | 11 |
| officer | 5/6 (83%) | 5/6 (83%) | 319 |
| utility | 11/12 (92%) | 11/12 (92%) | 205 |
| analyst | 13/14 (93%) | 13/14 (93%) | 189 |
| investor | 7/7 (100%) | 7/7 (100%) | 145 |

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
- Got (46 ms): IAM PARIS has no published results on ok back price 2050 instead. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Price|Carbon
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 0.00 to 53672 US$2010/t CO2

### dev-chat-vague-start turn 3/4: and if countries keep their promises?

- Wanted: With pledges
- Got (6 ms): No page answers that directly; the closest is from “Post-Glasgow targets”. ⏎ Main findings: Countries' laws fall well short of their Glasgow pledges: 24 to 30 Gt of CO2 a year in 2050 with policies in force before COP26, against 10 to 13 Gt if every pledge is kept. [1]
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **filter-scenario** got nothing; wanted /ndc|pledge/

### dev-chat-model-then-data turn 4/4: compare with GCAM

- Wanted: MUSE and GCAM
- Got (13 ms): The model page of GCAM does not say. ⏎ GCAM is a dynamic-recursive model with technology-rich representations of the economy, energy sector, land use and water linked to a climate model that can be used to explore climate change mitigation policies including carbon taxes, carbon trading, regulations and accelerated deployment of energy technology. [1]
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **mentions** muse

### dev-chat-tools-refine turn 4/4: ok and something about emissions of cities

- Wanted: City emission tools
- Got (chart, 238 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3). ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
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
- Got (8 ms): No page answers that directly; the closest is from “AFOLU transformation”. ⏎ Main findings: Forests can do only part of the work: they could remove or save about 0.7 to 1.4 billion tonnes of CO2 a year between 2020 and 2050. Limits on land decide how much. [1]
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
- Got (8 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **mentions** baseline / current polic / ndc

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (7 ms): No page answers that directly; the closest is from “Cost of capital evolution effects on regional mitigation pathways”. ⏎ Main findings: If countries keep their pledges and long-term targets, the results match scenarios that keep warming to about 2 °C; with less ambition they match scenarios above 2 °C. The two models differ more when ambition is low: TIAM then cuts emissions more than GCAM. [1]
- **mentions** intensity
- **mentions** price

### dev-chat-two-models turn 2/3: show both for EU transport emissions

- Wanted: Both models' EU transport CO2
- Got (chart, 278 ms): CO2 emissions from transport in the EU28 fall by about 86% between 2020 and 2050 under current policies, according to PROMETHEUS. ⏎ It is the only model in this study that covers this, going from 1 to 0.14 billion tonnes a year [1]. ⏎ Under NDC pledges the picture is almost the same.
- **mentions** gcam
- **mentions** tiam

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (5 ms): Green recovery packages that do most for jobs and emissions put over half of their money into solar power and over a tenth into onshore wind. ⏎ The rest depends on the country, on whether jobs or emissions come first, and on the model. [1]
- **mentions** 62 / low-carbon
- **same-reply-twice** 

### dev-chat-greek-plan turn 2/5: what did the first one find?

- Wanted: The finding of the first study listed
- Got (10 ms): In glass making, furnaces that run partly on electricity are the cheapest way to cut CO2, at under €50 per tonne avoided; fully electric ones need a carbon price of about €100 per tonne. ⏎ Paper mills use no natural gas from 2035: heat pumps and biomass replace it. In cement no single technology is enough: plants first change fuel, then add carbon capture in steps from about 2035. [1]
- **mentions** solar / capacity / citizen / decentrali / pv / invest

### dev-chat-greek-plan turn 3/5: and CO2 emissions for the country as a whole?

- Wanted: Greek CO2
- Got (chart, 411 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3). ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **filter-region** got World, World, World; wanted Greece or GRC or GR or GREECE

### dev-chat-greek-plan turn 4/5: how does that compare with the EU

- Wanted: Greece and the EU
- Got (chart, 449 ms): CO2 emissions in the EU fall by about 33% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 3.2 to 2.1 billion tonnes a year [1]. GCAM falls most, by 64%, and GEMINI-E3 least, by 27%. ⏎ Under NDC pledges the median is lower, at 1.6 billion tonnes (range 1.2 to 2.3).
- **mentions** greece

### dev-chat-model-then-data turn 2/4: which studies used it?

- Wanted: Studies with MUSE
- Got (7 ms): IAM PARIS has no published results on studies used it. ⏎ These come closest.
- **mentions** headed / glasgow

### dev-chat-upload-help turn 4/5: it says Missing Year Columns

- Wanted: Head the year columns with the year alone
- Got (9 ms): No page answers that directly; the closest is from “File format”. ⏎ What each error means: Invalid File Type: Means: Not .xlsx, .xls or .csv; Fix: Save as Excel or CSV. Invalid Sheet Count: Means: More than one sheet; Fix: Keep only the data sheet. Empty Sheet: Means: No header or no rows; Fix: Check you exported the right sheet. [1]
- **mentions** year

### dev-chat-upload-help turn 5/5: ok and then how does it get on the site

- Wanted: Assign the batch to a study
- Got (10 ms): No page answers that directly; the closest is from “Contact”. ⏎ The team publishes code on GitHub under i2amparis, each repository with its own licence. Repositories there include tools for checking and displaying model results. The site does not say that every part of the platform is open source, so ask the team about a part you do not find. [1]
- **mentions** assign / study

### dev-chat-frustrated turn 4/4: just tell me wind and solar in TWh

- Wanted: EU wind and solar figures
- Got (chart, 400 ms): Global wind electricity generation roughly triples between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 5.8 to 17 EJ a year [1]. MUSE shows a fall instead, and results for 2050 run from 3 (MUSE) to 38 EJ (TIAM). ⏎ Under NDC pledges the median is higher, at 18 EJ (range 4.1 to 44).
- **mentions** solar

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (5 ms): Each line is one model in one scenario. ⏎ Several models answer the same question, so the chart shows one line for each. Lines close together mean the models agree; lines far apart mean the result depends on the model.
- **mentions** assum / structure / different

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got (11 ms): It depends on the study: each one reflects the policies and data known when its models ran. ⏎ New results appear when teams publish them, and the site gives no update schedule. For example, one study models the policies in place before the Glasgow climate summit of 2021. The dataset on Zenodo is dated May 2026, and I last read the site's pages in December 2026.
- **mentions** current polic

### dev-chat-tools-refine turn 1/4: I need interactive maps for my pupils

- Wanted: Map tools
- Got (4 ms): Start with the big picture, then let people change one thing at a time. ⏎ A chart of world emissions, the difference between two scenarios and one of the interactive tools make a good first lesson.
- **mentions** map

### dev-chat-transport turn 4/4: ok any study on it?

- Wanted: Transportation Transformation
- Got (8 ms): “Where is the world headed?” does not say this in its published text. ⏎ A multi-model analysis of long-term emissions and warming implications of current global mitigation efforts. [1]
- **mentions** transport

### dev-chat-net-zero-europe turn 1/3: Which scenarios get the EU to net zero?

- Wanted: The net-zero scenarios of EU path to net zero, and others
- Got (chart, 319 ms): CO2 emissions in the EU fall by about 33% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 3.2 to 2.1 billion tonnes a year [1]. GCAM falls most, by 64%, and GEMINI-E3 least, by 27%. ⏎ Under NDC pledges the median is lower, at 1.6 billion tonnes (range 1.2 to 2.3).
- **mentions** net zero / net-zero

### dev-chat-cement turn 2/3: how expensive is that

- Wanted: Costs from the study or that they are not stated
- Got (5 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** cost / invest / € / million

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (4 ms): No single model is best: choose by what it covers and the question you have. ⏎ The Models page shows which of 70 models cover a sector, a policy or a Sustainable Development Goal, and puts them side by side. Where several models ran the same scenario, read them together rather than picking one.
- **mentions** itom

### dev-chat-deep-method turn 1/3: How do the current policies scenarios extend after 2030?

- Wanted: Constant emission intensity or carbon price
- Got (6 ms): Our global public interface focuses on inter-model differences regarding emissions projections. ⏎ We carry out projections across numerous Integrated Assessment Models with a specific focus on policy representation and harmonisation methods. We used four different scenarios for representing policies: Two scenarios for up to 2030, corresponding to Current Policies and Nationally Determined Contributions, and two diffe
- **mentions** intensity / carbon price

### dev-chat-price-lay turn 1/3: will electricity get more expensive in europe

- Wanted: EU electricity price, or carbon price, or not held
- Got (chart, 166 ms): Electricity generation in the EU grows by about 40% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 13.4 to 18.7 EJ a year [1]. Results for 2050 run from 15 (NEMESIS) to 78 EJ (ICES). ⏎ These are model results, not forecasts.
- **mentions** price / cost

### dev-chat-brazil turn 3/3: is that good or bad for the climate

- Wanted: Links forest and land use to emissions, without preaching
- Got (14 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** emission / carbon / co2

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 98 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 364 ms): Primary energy from coal in Poland changes by −27% between 2020 and 2030 under current policies. ⏎ By model: ICES −35% and E3ME −20% [1].
- **numeric** direction: 4 of 4 lines fall, 0 rise; the answer does not say so

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (5 ms): Green recovery packages that do most for jobs and emissions put over half of their money into solar power and over a tenth into onshore wind. ⏎ The rest depends on the country, on whether jobs or emissions come first, and on the model. [1]
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (3 ms): “COVID recovery packages: Main findings” is one click away. ⏎ This is where the last answer comes from.
- **path-missing** /datastories/insights/recovery-spending; offered /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-chat-uncertainty turn 2/3: why is it so wide?

- Wanted: Models and assumptions differ
- Got (chart, 270 ms): Most of the change comes from CO2 emissions from electricity generation: down by 481 Mt CO2 a year between 2020 and 2050. ⏎ Next is CO2 emissions from transport, down by 364 [1]. These are medians of the models. The results show where it changes; the reasons lie in what each model assumes about policy, costs and demand.
- **act** answered with a data query

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
