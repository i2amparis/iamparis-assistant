# v2-dev-3-3

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 02:05 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 83/141 (59%) |
| ... and keep every rule | 81/141 (57%) |
| Conversations where every turn does what was asked | 18/40 (45%) |
| Time per turn | median 1538 ms, 90% within 3494 ms |

**38 turns got no reply** (server down or error); they count as failed.

Not what was asked (turns): no-reply 38, mentions 10, act 8, filter-region 7, filter-variable 5, path-missing 2, filter-scenario 1
Rules broken (turns): followup-count 1, same-reply-twice 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| are-you-sure | 0/1 (0%) | 0/1 (0%) | 0 |
| upload | 0/1 (0%) | 0/1 (0%) | 0 |
| target | 0/1 (0%) | 0/1 (0%) | 932 |
| compare-scenarios | 1/4 (25%) | 1/4 (25%) | 1728 |
| correction | 1/3 (33%) | 1/3 (33%) | 0 |
| follow-up | 22/45 (49%) | 21/45 (47%) | 877 |
| define | 2/4 (50%) | 2/4 (50%) | 4 |
| trust | 2/4 (50%) | 2/4 (50%) | 1109 |
| cite-download | 2/4 (50%) | 2/4 (50%) | 667 |
| compare-regions | 1/2 (50%) | 1/2 (50%) | 1841 |
| study-finding | 3/6 (50%) | 3/6 (50%) | 3247 |
| rank | 1/2 (50%) | 1/2 (50%) | 1395 |
| page | 3/5 (60%) | 3/5 (60%) | 4 |
| refine | 8/12 (67%) | 8/12 (67%) | 1414 |
| which-study | 2/3 (67%) | 2/3 (67%) | 3494 |
| smalltalk | 2/3 (67%) | 2/3 (67%) | 4 |
| compare-models | 2/3 (67%) | 2/3 (67%) | 1410 |
| messy | 2/3 (67%) | 2/3 (67%) | 993 |
| unavailable | 2/3 (67%) | 2/3 (67%) | 1112 |
| number | 7/10 (70%) | 6/10 (60%) | 2002 |
| trend | 5/7 (71%) | 5/7 (71%) | 1416 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 5047 |
| frustration | 2/2 (100%) | 2/2 (100%) | 1396 |
| context | 1/1 (100%) | 1/1 (100%) | 10316 |
| why-differ | 2/2 (100%) | 2/2 (100%) | 3368 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 907 |
| which-model | 1/1 (100%) | 1/1 (100%) | 740 |
| language | 1/1 (100%) | 1/1 (100%) | 1766 |
| about | 4/4 (100%) | 4/4 (100%) | 4 |
| method | 1/1 (100%) | 1/1 (100%) | 3357 |
| studio | 1/1 (100%) | 1/1 (100%) | 3 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/5 (0%) | 0/5 (0%) | 0 |
| officer | 2/6 (33%) | 2/6 (33%) | 1743 |
| policy | 6/15 (40%) | 6/15 (40%) | 0 |
| teacher | 5/11 (45%) | 5/11 (45%) | 3 |
| ngo | 5/9 (56%) | 5/9 (56%) | 1909 |
| analyst | 8/14 (57%) | 8/14 (57%) | 1662 |
| utility | 7/12 (58%) | 7/12 (58%) | 873 |
| first | 10/17 (59%) | 9/17 (53%) | 926 |
| returning | 6/10 (60%) | 6/10 (60%) | 740 |
| modeller | 5/7 (71%) | 5/7 (71%) | 1102 |
| journalist | 11/15 (73%) | 10/15 (67%) | 667 |
| phd | 7/9 (78%) | 7/9 (78%) | 3180 |
| investor | 7/7 (100%) | 7/7 (100%) | 1796 |
| city | 4/4 (100%) | 4/4 (100%) | 1559 |

## Failures, worst first

### dev-chat-definition-chain turn 4/4: show the difference for the world

- Wanted: World emissions in both
- Got (1728 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **mentions** ndc / pledge
- **mentions** current polic

### dev-chat-scenario-refine turn 4/4: remove the scenario filter

- Wanted: More than NDC again
- Got (3365 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Primary Energy|Coal
- **filter-region** got nothing; wanted World or WORLD
- **filter-scenario** got nothing; wanted /cur_?pol|_cp$|^cp_|current pol|wwh/

### dev-chat-ambiguous-region turn 3/3: ok then Turkey

- Wanted: Turkish emissions
- Got (1538 ms): No study here publishes CO2 emissions for Turkey. ⏎ It is published for 96 other regions, such as World, EU, Argentina and Australia.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Turkey or TUR

### dev-chat-brazil turn 2/3: and farmland

- Wanted: Cropland in Brazil
- Got (1355 ms): No study here publishes forest loss in Brazil for Falkland. ⏎ It is published for 22 other regions, such as World, EU, Argentina and Brazil.
- **act** not data
- **filter-region** got nothing; wanted Brazil or BRA
- **mentions** cropland / crop / agricult / farm

### dev-chat-compare-then-chart turn 2/3: just the median

- Wanted: One line per scenario
- Got (3 ms): The median is the middle value when the models are put in order, so one extreme model does not pull it. ⏎ Range charts and number tiles on the platform use it when several models ran a scenario. Look at the lowest and highest values too, because the median alone hides how far the models are apart.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (3329 ms): The two models show different results for the buildings sector: GCAM projects a 12% reduction in 2030 (relative to Current Policies), while PROMETHEUS projects a 17% reduction in 2030. ⏎ Both models project a 31–39% reduction by 2050 compared to Current Policies [1].
- **mentions** intensity
- **mentions** price

### dev-chat-two-models turn 2/3: show both for EU transport emissions

- Wanted: Both models' EU transport CO2
- Got (chart, 2303 ms): Models disagree on whether energy use in transport worldwide rises or falls by 2050 under current policies. ⏎ GCAM goes from 111 to 148 EJ; TIAM goes from 111 to 90 EJ [1]. ⏎ Under NDC pledges the picture is almost the same.
- **filter-variable** got Final Energy|Transportation, Final Energy|Transportation, Energy use in transport; wanted Emissions|CO2|Energy|Demand|Transportation
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-eu-germany turn 1/4: how much CO2 will the EU emit in 2030?

- Wanted: EU CO2 in 2030
- Got: nothing
- **no-reply** HTTP 429: The assistant is busy. Try again shortly.

### dev-chat-eu-germany turn 2/4: and Germany?

- Wanted: German CO2 in 2030, same measure
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-eu-germany turn 3/4: what about 2050

- Wanted: Germany in 2050
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-eu-germany turn 4/4: is that a lot?

- Wanted: Puts it in context: against today or the EU
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-wind-only turn 1/4: electricity generation for the EU to 2050

- Wanted: EU electricity generation, grows
- Got: nothing
- **no-reply** HTTP 429: The assistant is busy. Try again shortly.

### dev-chat-wind-only turn 2/4: only wind

- Wanted: EU wind
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-wind-only turn 3/4: and solar

- Wanted: EU solar, with or without wind
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-wind-only turn 4/4: which one is bigger in 2050?

- Wanted: Names wind or solar with figures
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-simpler turn 1/4: what is an integrated assessment model?

- Wanted: A definition
- Got: nothing
- **no-reply** HTTP 429: The assistant is busy. Try again shortly.

### dev-chat-simpler turn 2/4: simpler please

- Wanted: The same thing in plainer, shorter words
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-simpler turn 4/4: who made it?

- Wanted: The institute of that model
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-sure turn 1/4: what will global warming be in 2050 under current policies?

- Wanted: A figure near 1.8 degrees
- Got: nothing
- **no-reply** HTTP 429: The assistant is busy. Try again shortly.

### dev-chat-sure turn 2/4: are you sure?

- Wanted: Stands by the figure, says where it is from and that it is a scenario
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-sure turn 3/4: which study is that from?

- Wanted: Names the study
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-correction turn 1/4: CO2 emissions France

- Wanted: French emissions
- Got: nothing
- **no-reply** HTTP 429: The assistant is busy. Try again shortly.

### dev-chat-correction turn 2/4: no I meant Finland

- Wanted: Finnish emissions
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-correction turn 3/4: compare both

- Wanted: France and Finland together
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-correction turn 4/4: not co2, all greenhouse gases

- Wanted: Both countries or a clear word that it is not available
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-greek-plan turn 1/5: Hi, I'm a policy analyst at the Greek environment ministry. What do you have for me?

- Wanted: Greek studies and data
- Got: nothing
- **no-reply** HTTP 429: The assistant is busy. Try again shortly.

### dev-chat-greek-plan turn 2/5: what did the first one find?

- Wanted: The finding of the first study listed
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-greek-plan turn 3/5: and CO2 emissions for the country as a whole?

- Wanted: Greek CO2
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-greek-plan turn 4/5: how does that compare with the EU

- Wanted: Greece and the EU
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-greek-plan turn 5/5: thanks!

- Wanted: Short
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-upload-help turn 1/5: i have to upload results for our project, where do i start

- Wanted: Sign in, Results, Upload results
- Got: nothing
- **no-reply** HTTP 429: The assistant is busy. Try again shortly.

### dev-chat-upload-help turn 2/5: what columns do I need

- Wanted: Model, Scenario, Region, Variable, Unit and years
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-upload-help turn 3/5: max file size?

- Wanted: 50 MB
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-upload-help turn 4/5: it says Missing Year Columns

- Wanted: Head the year columns with the year alone
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-upload-help turn 5/5: ok and then how does it get on the site

- Wanted: Assign the batch to a study
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-switch-topic turn 1/4: EU carbon price in 2040

- Wanted: Prices
- Got: nothing
- **no-reply** HTTP 429: The assistant is busy. Try again shortly.

### dev-chat-switch-topic turn 2/4: what is the ETS

- Wanted: A definition in between
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-switch-topic turn 3/4: ok back to the price, 2050 instead

- Wanted: EU carbon price in 2050
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-switch-topic turn 4/4: which model is the highest

- Wanted: Names the model
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-vague-start turn 1/4: I'm curious about climate

- Wanted: Something useful to start from, with ideas
- Got: nothing
- **no-reply** HTTP 429: The assistant is busy. Try again shortly.

### dev-chat-vague-start turn 2/4: what will happen to temperatures

- Wanted: World warming
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-vague-start turn 3/4: and if countries keep their promises?

- Wanted: With pledges
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-vague-start turn 4/4: so should I be worried

- Wanted: Calm, factual, no advice beyond the results
- Got: nothing
- **no-reply** not asked: an earlier turn failed

### dev-chat-definition-chain turn 3/4: which one is more ambitious?

- Wanted: NDC with long-term targets
- Got (2475 ms): The tech-constrained pathways scenario design is more ambitious than the Decarbonising the Polish cement sector because it focuses on supply chain constraints of specific clean energy technologies and has four scenarios, whereas the cement sector study has only one model and covers a shorter time period. ⏎ Source: Tech-constrained EU pathways to net zero: Tech-constrained pathways scenario design [1].
- **mentions** ndc / long-term / pledge

### dev-chat-france-nuclear turn 4/4: open it

- Wanted: The study's page
- Got (4 ms): The full dataset on Zenodo is CC BY 4.0, so you may reuse it if you credit it; most study pages state no licence of their own. ⏎ The six TRANSIENCE studies also say on their pages that charts and text may be reused with attribution under CC BY 4.0. For text or figures of any other study, and for the platform as a whole, the site states no licence and has no terms page. Ask the team before you republish those.
- **path-missing** /results; offered /contact

### dev-chat-net-zero-europe turn 1/3: Which scenarios get the EU to net zero?

- Wanted: The net-zero scenarios of EU path to net zero, and others
- Got (chart, 932 ms): Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. ⏎ Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes. ⏎ Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).
- **mentions** net zero / net-zero

### dev-chat-net-zero-europe turn 2/3: what does it take in the power sector

- Wanted: Decarbonised power sector
- Got (chart, 1743 ms): Global electricity generation roughly doubles between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 92 to 187 EJ a year [1]. Results for 2050 run from 99 (MUSE) to 291 EJ (ICES). ⏎ Under NDC pledges the median is lower, at 176 EJ (range 99 to 309).
- **mentions** decarbon / renewable / solar / wind / nuclear / zero / fall

### dev-chat-net-zero-europe turn 3/3: show me coal and gas power in that scenario

- Wanted: Coal and gas power for the EU
- Got (chart, 1227 ms): Coal is 47% above gas in global electricity generation in 2050: 40 against 27 EJ under current policies. ⏎ Across the five models that cover both, the median is 40 EJ (range 20 to 47) for coal and 27 (1.8 to 51) for gas [1]. Four of the five models give the higher figure for coal. ⏎ Models differ from each other by more than that, so read the difference with care. From 2020, coal grows by 22% and gas grows by 26%.
- **filter-region** got World, World, World; wanted EU or EU27 or EU28 or EU-27

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (93 ms): “Industrial decarbonisation in the Basque Country” has results for 1 model. ⏎ They are read from the study's published results [1].
- **mentions** itom

### dev-chat-who-are-you turn 3/3: ok, how much will solar cost

- Wanted: Capital cost of solar, or not held for a named place
- Got (chart, 2002 ms): The wholesale price of electricity worldwide rises by about 10% between 2020 and 2050 under current policies, according to GCAM. ⏎ It is the only model that covers this, going from $21 to $24 per GJ [1]. ⏎ Under NDC pledges the 2050 figure is higher, at $24 per GJ. These are model results, not forecasts.
- **mentions** solar

### dev-chat-ambiguous-region turn 2/3: the country

- Wanted: Not held; offers nearest
- Got (3 ms): Most results are for the world, the EU and large economies; a smaller number of studies look at single countries. ⏎ The studies' region filter lists China, Denmark, France, Germany, Greece, India, the Netherlands, Poland, South Africa, Spain and the United States. Some multi-model studies report more regions, so ask for a country by name to see what exists.
- **act** not unavailable

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 97 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-covid turn 2/3: how many jobs

- Wanted: Job-years from the study
- Got (chart, 1768 ms): Models disagree on whether employment in the EU rises or falls by 2050 under current policies. ⏎ Across three models, the median goes from 236 to 226 million [1]. One shows a rise and two a fall; in 2050 they run from 163 (GEMINI-E3) to 249 million (NEMESIS).
- **mentions** job

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (2376 ms): The United States spent the most on recovery measures. ⏎ Source: COVID recovery packages: What are the impacts of the optimal allocation of COVID-19 recovery packages over power-sector technologies? [1].
- **act** not finding

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (3752 ms): The recovery packages could help the EU approach the ‘‘Fit for 55’’ CO2 emissions target by 7%–48%. ⏎ In the US and India, the packages contributed less, with 0%–3% [1].
- **mentions** 62 / low-carbon

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (3 ms): IAM PARIS is an open platform with the results of climate and energy modelling studies, and the models behind them. ⏎ It holds 28 studies from 9 research projects, documentation of 70 models, and 152 climate policy tools. You can read a study's findings, explore and download its data, compare models, or make your own chart in the Studio.
- **path-missing** /datastories/insights/recovery-spending; offered /, /results, /models

### dev-chat-price-lay turn 1/3: will electricity get more expensive in europe

- Wanted: EU electricity price, or carbon price, or not held
- Got (chart, 2113 ms): The wholesale price of electricity in the EU rises by about 14% between 2020 and 2050 under current policies, according to GCAM. ⏎ It is the only model that covers this, going from $23 to $26 per GJ [1]. ⏎ These are model results, not forecasts.
- **followup-count** 1

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 2003 ms): Primary energy from coal in Poland falls by 20 to 35% between 2020 and 2030 under current policies. ⏎ E3ME goes from 1.5 to 1.2 EJ; ICES goes from 2 to 1.3 EJ [1]. ⏎ Under NDC pledges the two give 1.2 to 1.3 EJ.
- **same-reply-twice** 
