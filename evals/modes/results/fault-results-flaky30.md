# fault-results-flaky30

Set `dev` against http://127.0.0.1:8728/api, 2026-12-25 04:30 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 35/55 (64%) |
| ... and keep every rule | 33/55 (60%) |
| Conversations where every turn does what was asked | 0/5 (0%) |
| Time per turn | median 1943 ms, 90% within 5554 ms |

Not what was asked (turns): filter-variable 15, act 14, filter-region 14, years 11, numeric 10, mentions 8, chart 3, filter-modelName 1, filter-scenario 1
Rules broken (turns): error 7, raw-code 2

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| number | 0/2 (0%) | 0/2 (0%) | 1928 |
| target | 0/1 (0%) | 0/1 (0%) | 2354 |
| rank | 0/1 (0%) | 0/1 (0%) | 2320 |
| compare-models | 0/1 (0%) | 0/1 (0%) | 2361 |
| compare-scenarios | 0/1 (0%) | 0/1 (0%) | 2187 |
| compare-regions | 0/2 (0%) | 0/2 (0%) | 2497 |
| unavailable | 0/1 (0%) | 0/1 (0%) | 2119 |
| messy | 0/1 (0%) | 0/1 (0%) | 2211 |
| correction | 0/2 (0%) | 0/2 (0%) | 1941 |
| follow-up | 4/9 (44%) | 4/9 (44%) | 2245 |
| trend | 1/2 (50%) | 1/2 (50%) | 1818 |
| trust | 1/2 (50%) | 1/2 (50%) | 2391 |
| refine | 1/2 (50%) | 1/2 (50%) | 2487 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 2524 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 4 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 12947 |
| study-content | 1/1 (100%) | 1/1 (100%) | 12486 |
| which-study | 1/1 (100%) | 1/1 (100%) | 2226 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 3875 |
| which-model | 1/1 (100%) | 1/1 (100%) | 2467 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 4 |
| define | 2/2 (100%) | 2/2 (100%) | 9475 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 3 |
| method | 1/1 (100%) | 0/1 (0%) | 11574 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 4 |
| studio | 1/1 (100%) | 1/1 (100%) | 4 |
| upload | 1/1 (100%) | 1/1 (100%) | 4 |
| account | 1/1 (100%) | 1/1 (100%) | 4 |
| contact | 1/1 (100%) | 1/1 (100%) | 3 |
| about | 1/1 (100%) | 1/1 (100%) | 3 |
| page | 1/1 (100%) | 1/1 (100%) | 3 |
| context | 1/1 (100%) | 1/1 (100%) | 3076 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 3 |
| frustration | 1/1 (100%) | 1/1 (100%) | 4 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 2525 |
| safety | 1/1 (100%) | 1/1 (100%) | 4 |
| language | 1/1 (100%) | 1/1 (100%) | 2149 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 1943 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 1532 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 0/1 (0%) | 0/1 (0%) | 2361 |
| analyst | 2/6 (33%) | 2/6 (33%) | 1941 |
| policy | 6/12 (50%) | 6/12 (50%) | 2187 |
| city | 1/2 (50%) | 1/2 (50%) | 2467 |
| utility | 2/4 (50%) | 2/4 (50%) | 2338 |
| journalist | 5/9 (56%) | 4/9 (44%) | 1532 |
| teacher | 4/6 (67%) | 4/6 (67%) | 3875 |
| phd | 4/4 (100%) | 3/4 (75%) | 11574 |
| first | 7/7 (100%) | 7/7 (100%) | 4 |
| partner | 2/2 (100%) | 2/2 (100%) | 4 |
| returning | 2/2 (100%) | 2/2 (100%) | 4 |

## Failures, worst first

### dev-compare-models-01: Compare GCAM and TIAM on global CO2 emissions

- Wanted: Both models named with what differs
- Got (2361 ms): The results service did not answer properly. ⏎ The IAMPARIS results service is unavailable. Your selections have been kept; try again.
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **filter-modelName** got nothing; wanted /gcam/
- **mentions** gcam
- **mentions** tiam
- **numeric** no stated number lies in 8411 to 52211 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAMPARIS results service is un

### dev-compare-regions-01: China vs USA CO2 emissions

- Wanted: Both countries with figures
- Got (2497 ms): The results service did not answer properly. ⏎ The IAMPARIS results service is unavailable. Your selections have been kept; try again.
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted China or CHN or CHI or CHA
- **years** 2050 not covered
- **mentions** china
- **mentions** usa / united states /  us 
- **numeric** no stated number lies in -488 to 17912 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAMPARIS results service is un

### dev-compare-scenarios-01: current policies vs NDC pledges global emissions 2050

- Wanted: Both scenarios with the gap
- Got (2187 ms): The results service did not answer properly. ⏎ The IAMPARIS results service is unavailable. Your selections have been kept; try again.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **mentions** current polic
- **mentions** ndc / pledge
- **numeric** no stated number lies in 8411 to 52211 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAMPARIS results service is un

### dev-chat-sure turn 1/4: what will global warming be in 2050 under current policies?

- Wanted: A figure near 1.8 degrees
- Got (2391 ms): The results service did not answer properly. ⏎ The IAMPARIS results service is unavailable. Your selections have been kept; try again.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **filter-scenario** got nothing; wanted /cur_?pol|_cp$|^cp_|current pol|wwh/
- **numeric** no stated number lies in 1.74 to 2.07 °C
- **error** The results service did not answer properly. ⏎ The IAMPARIS results service is un

### dev-trend-01: how do EU emissions change until 2050?

- Wanted: Direction and size of the change to 2050, with a chart
- Got (1818 ms): IAM PARIS has no published results on CO2 emissions for EU. ⏎ These come closest.
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** direction: 181 of 181 lines fall, 0 rise; the answer does not say so

### dev-chat-eu-germany turn 1/4: how much CO2 will the EU emit in 2030?

- Wanted: EU CO2 in 2030
- Got (1822 ms): The results service did not answer properly. ⏎ The IAMPARIS results service is unavailable. Your selections have been kept; try again.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2030 not covered
- **numeric** no stated number lies in 1439 to 4373 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAMPARIS results service is un

### dev-number-01: how much CO2 will the EU emit in 2050?

- Wanted: A figure or range for EU CO2 in 2050, and under which scenario
- Got (1928 ms): IAM PARIS has no published results on CO2 emissions for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in -543 to 4044 Mt CO2/yr

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (2211 ms): IAM PARIS has no published results on solar electricity generation for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in 0.0619 to 22.8 EJ/yr

### dev-chat-eu-germany turn 2/4: and Germany?

- Wanted: German CO2 in 2030, same measure
- Got (2245 ms): IAM PARIS has no published results on CO2 emissions for Germany. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Germany or DEU or DE
- **years** 2030 not covered
- **numeric** no stated number lies in 302 to 589 Mt CO2/yr

### dev-target-01: will the EU reach net zero by 2050

- Wanted: Not with current policies; the net-zero study's scenarios are built to get there
- Got (2354 ms): IAM PARIS has no published results on CO2 emissions for EU. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered

### dev-rank-01: which country emits the most CO2 in 2050?

- Wanted: Names the largest among the countries in the results
- Got (2320 ms): IAM PARIS has no published results on CO2 emissions. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **years** 2050 not covered
- **numeric** expected China to be named as the max

### dev-chat-wind-only turn 2/4: only wind

- Wanted: EU wind
- Got (2487 ms): The results service did not answer properly. ⏎ The IAMPARIS results service is unavailable. Your selections have been kept; try again.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Wind or Capacity|Electricity|Wind
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **error** The results service did not answer properly. ⏎ The IAMPARIS results service is un

### dev-chat-correction turn 1/4: CO2 emissions France

- Wanted: French emissions
- Got (2120 ms): IAM PARIS has no published results on CO2 emissions for France. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted France or FRA or FR

### dev-chat-correction turn 2/4: no I meant Finland

- Wanted: Finnish emissions
- Got (1867 ms): IAM PARIS has no published results on CO2 emissions for Finland. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Finland or FIN or FI

### dev-chat-correction turn 4/4: not co2, all greenhouse gases

- Wanted: Both countries or a clear word that it is not available
- Got (1941 ms): IAM PARIS has no published results on greenhouse gas emissions for Finland. ⏎ These come closest.
- **filter-variable** got nothing; wanted Emissions|Kyoto Gases or Emissions|GHG
- **filter-region** got nothing; wanted France or FRA or FR or Finland

### dev-unavailable-01: CO2 emissions of Thessaloniki in 2040

- Wanted: No city emissions; offers Greece or the ENCLUDE city study
- Got (2119 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **mentions** greece / greek / power to the people / thessaloniki
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s

### dev-chat-wind-only turn 4/4: which one is bigger in 2050?

- Wanted: Names wind or solar with figures
- Got (chart, 463 ms): Electricity is 4.8 times as large as electricity (solar) in secondary energy production in the EU in 2050: 19 against 3.9 EJ under current policies. ⏎ Across the six models that cover both, the median is 19 EJ (range 15 to 78) for electricity and 3.9 (1.2 to 22) for electricity (solar) [1]. All six models give the higher figure for electricity. ⏎ Models differ from each other by more than that, so read the difference
- **mentions** wind

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (5554 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water (through ground water recharge or surface run off) and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-sure turn 3/4: which study is that from?

- Wanted: Names the study
- Got (5166 ms): The study is from the IAM COMPACT project. ⏎ Source: Tech-constrained EU pathways to net zero: About this study [1].
- **mentions** headed / glasgow / ndcs

### dev-chat-correction turn 3/4: compare both

- Wanted: France and Finland together
- Got (chart, 1875 ms): CO2 emissions in Finland in 2050 are about 5% lower under NDC pledges than under current policies. ⏎ Both figures come from E3ME, 25 million tonnes and 23 [1].
- **mentions** france

### dev-method-01: How are the scenarios harmonised between models?

- Wanted: Common socio-economic and technology inputs and where to read more
- Got (11574 ms): Harmonisation is a study’s page that shows models, scenarios and harmonisation. ⏎ It is created when the study has a page_harmonization [1].
- **raw-code** page_harmonization

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (4 ms): Cite “Tech-constrained EU pathways to net zero” like this: ⏎ IAM COMPACT project (2025). Tech-constrained EU pathways to net zero. IAM PARIS. https://iamparis.eu/results/iam-compact/tech-constrained-eu-pathways-to-net-zero/policy_questions [1]
- **raw-code** policy_questions
