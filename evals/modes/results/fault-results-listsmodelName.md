# fault-results-listsmodelName

Set `dev` against http://127.0.0.1:8728/api, 2026-12-25 04:31 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 32/55 (58%) |
| ... and keep every rule | 30/55 (55%) |
| Conversations where every turn does what was asked | 0/5 (0%) |
| Time per turn | median 800 ms, 90% within 4307 ms |

Not what was asked (turns): act 21, filter-variable 21, filter-region 20, years 15, numeric 14, mentions 6, chart 3, filter-modelName 1, filter-scenario 1
Rules broken (turns): same-reply-twice 5

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| number | 0/2 (0%) | 0/2 (0%) | 2146 |
| trend | 0/2 (0%) | 0/2 (0%) | 1637 |
| target | 0/1 (0%) | 0/1 (0%) | 764 |
| rank | 0/1 (0%) | 0/1 (0%) | 752 |
| compare-models | 0/1 (0%) | 0/1 (0%) | 757 |
| compare-scenarios | 0/1 (0%) | 0/1 (0%) | 800 |
| compare-regions | 0/2 (0%) | 0/2 (0%) | 3243 |
| compare-years | 0/1 (0%) | 0/1 (0%) | 824 |
| language | 0/1 (0%) | 0/1 (0%) | 1711 |
| messy | 0/1 (0%) | 0/1 (0%) | 2322 |
| refine | 0/2 (0%) | 0/2 (0%) | 2768 |
| correction | 0/2 (0%) | 0/2 (0%) | 4602 |
| follow-up | 4/9 (44%) | 3/9 (33%) | 2812 |
| trust | 1/2 (50%) | 1/2 (50%) | 2044 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 4 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 3516 |
| study-content | 1/1 (100%) | 1/1 (100%) | 3098 |
| which-study | 1/1 (100%) | 1/1 (100%) | 432 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 1253 |
| which-model | 1/1 (100%) | 1/1 (100%) | 316 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 4 |
| define | 2/2 (100%) | 2/2 (100%) | 2981 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 6 |
| method | 1/1 (100%) | 1/1 (100%) | 678 |
| cite-download | 2/2 (100%) | 2/2 (100%) | 6 |
| studio | 1/1 (100%) | 1/1 (100%) | 3 |
| upload | 1/1 (100%) | 1/1 (100%) | 4 |
| account | 1/1 (100%) | 1/1 (100%) | 4 |
| contact | 1/1 (100%) | 1/1 (100%) | 4 |
| about | 1/1 (100%) | 1/1 (100%) | 3 |
| page | 1/1 (100%) | 1/1 (100%) | 4 |
| context | 1/1 (100%) | 1/1 (100%) | 731 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 3 |
| frustration | 1/1 (100%) | 1/1 (100%) | 4 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 733 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 1026 |
| safety | 1/1 (100%) | 1/1 (100%) | 5 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 2092 |
| are-you-sure | 1/1 (100%) | 0/1 (0%) | 5627 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 0/1 (0%) | 0/1 (0%) | 757 |
| utility | 0/4 (0%) | 0/4 (0%) | 2768 |
| analyst | 1/6 (17%) | 1/6 (17%) | 3867 |
| policy | 4/12 (33%) | 3/12 (25%) | 1711 |
| journalist | 6/9 (67%) | 5/9 (56%) | 752 |
| teacher | 4/6 (67%) | 4/6 (67%) | 2322 |
| phd | 4/4 (100%) | 4/4 (100%) | 678 |
| city | 2/2 (100%) | 2/2 (100%) | 1026 |
| first | 7/7 (100%) | 7/7 (100%) | 6 |
| partner | 2/2 (100%) | 2/2 (100%) | 4 |
| returning | 2/2 (100%) | 2/2 (100%) | 4 |

## Failures, worst first

### dev-compare-models-01: Compare GCAM and TIAM on global CO2 emissions

- Wanted: Both models named with what differs
- Got (757 ms): IAM PARIS has no published results on   on global co2 emissions for World. ⏎ These come closest.
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **filter-modelName** got nothing; wanted /gcam/
- **mentions** gcam
- **mentions** tiam
- **numeric** no stated number lies in 8411 to 52211 Mt CO2/yr

### dev-compare-regions-01: China vs USA CO2 emissions

- Wanted: Both countries with figures
- Got (788 ms): IAM PARIS has no published results on CO2 emissions for China. ⏎ These come closest.
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted China or CHN or CHI or CHA
- **years** 2050 not covered
- **mentions** usa / united states /  us 
- **numeric** no stated number lies in -488 to 17912 Mt CO2/yr

### dev-trend-01: how do EU emissions change until 2050?

- Wanted: Direction and size of the change to 2050, with a chart
- Got (639 ms): IAM PARIS has no published results on CO2 emissions for EU. ⏎ These come closest.
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** direction: 181 of 181 lines fall, 0 rise; the answer does not say so

### dev-compare-scenarios-01: current policies vs NDC pledges global emissions 2050

- Wanted: Both scenarios with the gap
- Got (800 ms): IAM PARIS has no published results on CO2 emissions for World. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **mentions** current polic
- **numeric** no stated number lies in 8411 to 52211 Mt CO2/yr

### dev-chat-sure turn 1/4: what will global warming be in 2050 under current policies?

- Wanted: A figure near 1.8 degrees
- Got (2044 ms): IAM PARIS has no published results on global warming for World. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **filter-scenario** got nothing; wanted /cur_?pol|_cp$|^cp_|current pol|wwh/
- **numeric** no stated number lies in 1.74 to 2.07 °C

### dev-chat-eu-germany turn 3/4: what about 2050

- Wanted: Germany in 2050
- Got (2253 ms): IAM PARIS has no published results on CO2 emissions for Germany. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Germany or DEU or DE
- **years** 2050 not covered
- **numeric** no stated number lies in -62.4 to 518 Mt CO2/yr
- **same-reply-twice** 

### dev-number-01: how much CO2 will the EU emit in 2050?

- Wanted: A figure or range for EU CO2 in 2050, and under which scenario
- Got (890 ms): IAM PARIS has no published results on CO2 emissions for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in -543 to 4044 Mt CO2/yr

### dev-compare-years-01: EU CO2 2030 vs 2050

- Wanted: Both years and the change
- Got (824 ms): IAM PARIS has no published results on CO2 emissions for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2030, 2050 not covered
- **numeric** direction: 175 of 181 lines fall, 3 rise; the answer does not say so

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (1711 ms): IAM PARIS has no published results on CO2 emissions for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in -543 to 4044 Mt CO2/yr

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (2322 ms): IAM PARIS has no published results on solar electricity generation for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in 0.0619 to 22.8 EJ/yr

### dev-chat-eu-germany turn 1/4: how much CO2 will the EU emit in 2030?

- Wanted: EU CO2 in 2030
- Got (2146 ms): IAM PARIS has no published results on CO2 emissions for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2030 not covered
- **numeric** no stated number lies in 1439 to 4373 Mt CO2/yr

### dev-chat-eu-germany turn 2/4: and Germany?

- Wanted: German CO2 in 2030, same measure
- Got (1171 ms): IAM PARIS has no published results on CO2 emissions for Germany. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Germany or DEU or DE
- **years** 2030 not covered
- **numeric** no stated number lies in 302 to 589 Mt CO2/yr

### dev-chat-wind-only turn 1/4: electricity generation for the EU to 2050

- Wanted: EU electricity generation, grows
- Got (1637 ms): IAM PARIS has no published results on electricity generation for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** direction: 4 of 71 lines fall, 67 rise; the answer does not say so

### dev-chat-correction turn 3/4: compare both

- Wanted: France and Finland together
- Got (3867 ms): IAM PARIS has no published results on CO2 emissions for Finland. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted France or FRA or FR or Finland
- **mentions** france
- **same-reply-twice** 

### dev-target-01: will the EU reach net zero by 2050

- Wanted: Not with current policies; the net-zero study's scenarios are built to get there
- Got (764 ms): IAM PARIS has no published results on CO2 emissions for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered

### dev-rank-01: which country emits the most CO2 in 2050?

- Wanted: Names the largest among the countries in the results
- Got (752 ms): IAM PARIS has no published results on CO2 emissions. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **years** 2050 not covered
- **numeric** expected China to be named as the max

### dev-chat-wind-only turn 2/4: only wind

- Wanted: EU wind
- Got (1204 ms): IAM PARIS has no published results on wind electricity generation for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Wind or Capacity|Electricity|Wind
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-chat-wind-only turn 3/4: and solar

- Wanted: EU solar, with or without wind
- Got (2768 ms): IAM PARIS has no published results on solar electricity generation for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-chat-correction turn 1/4: CO2 emissions France

- Wanted: French emissions
- Got (3243 ms): IAM PARIS has no published results on CO2 emissions for France. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted France or FRA or FR

### dev-chat-correction turn 2/4: no I meant Finland

- Wanted: Finnish emissions
- Got (4602 ms): IAM PARIS has no published results on CO2 emissions for Finland. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Finland or FIN or FI

### dev-chat-wind-only turn 4/4: which one is bigger in 2050?

- Wanted: Names wind or solar with figures
- Got (2812 ms): IAM PARIS has no published results on solar electricity generation for EU. ⏎ These come closest.
- **act** not data
- **mentions** wind
- **same-reply-twice** 

### dev-chat-correction turn 4/4: not co2, all greenhouse gases

- Wanted: Both countries or a clear word that it is not available
- Got (4307 ms): IAM PARIS has no published results on greenhouse gas emissions for Finland. ⏎ These come closest.
- **filter-variable** got nothing; wanted Emissions|Kyoto Gases or Emissions|GHG
- **filter-region** got nothing; wanted France or FRA or FR or Finland

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (14125 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water through ground water recharge or surface run off, and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-eu-germany turn 4/4: is that a lot?

- Wanted: Puts it in context: against today or the EU
- Got (2550 ms): IAM PARIS has no published results on CO2 emissions for Germany. ⏎ These come closest.
- **same-reply-twice** 

### dev-chat-sure turn 2/4: are you sure?

- Wanted: Stands by the figure, says where it is from and that it is a scenario
- Got (5627 ms): IAM PARIS has no published results on global warming for World. ⏎ These come closest.
- **same-reply-twice** 
