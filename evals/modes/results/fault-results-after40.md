# fault-results-after40

Set `dev` against http://127.0.0.1:8722/api, 2026-12-25 04:30 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 32/55 (58%) |
| ... and keep every rule | 29/55 (53%) |
| Conversations where every turn does what was asked | 0/5 (0%) |
| Time per turn | median 1866 ms, 90% within 5265 ms |

Not what was asked (turns): act 18, filter-variable 18, filter-region 17, years 12, numeric 12, mentions 9, chart 2, filter-modelName 1, filter-scenario 1
Rules broken (turns): error 10, same-reply-twice 4, raw-code 2

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| rank | 0/1 (0%) | 0/1 (0%) | 2575 |
| compare-models | 0/1 (0%) | 0/1 (0%) | 2601 |
| compare-scenarios | 0/1 (0%) | 0/1 (0%) | 2622 |
| compare-regions | 0/2 (0%) | 0/2 (0%) | 2177 |
| compare-years | 0/1 (0%) | 0/1 (0%) | 2213 |
| unavailable | 0/1 (0%) | 0/1 (0%) | 1841 |
| language | 0/1 (0%) | 0/1 (0%) | 1862 |
| two-in-one | 0/1 (0%) | 0/1 (0%) | 1752 |
| messy | 0/1 (0%) | 0/1 (0%) | 1773 |
| refine | 0/2 (0%) | 0/2 (0%) | 4475 |
| correction | 0/2 (0%) | 0/2 (0%) | 1609 |
| follow-up | 3/9 (33%) | 2/9 (22%) | 1985 |
| number | 1/2 (50%) | 1/2 (50%) | 2069 |
| trend | 1/2 (50%) | 1/2 (50%) | 2195 |
| trust | 1/2 (50%) | 1/2 (50%) | 1862 |
| target | 1/1 (100%) | 1/1 (100%) | 2203 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 4 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 12550 |
| study-content | 1/1 (100%) | 1/1 (100%) | 12837 |
| which-study | 1/1 (100%) | 1/1 (100%) | 3183 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 3332 |
| which-model | 1/1 (100%) | 1/1 (100%) | 2040 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 5 |
| define | 2/2 (100%) | 2/2 (100%) | 9293 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 4 |
| method | 1/1 (100%) | 0/1 (0%) | 11079 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 4 |
| studio | 1/1 (100%) | 1/1 (100%) | 8 |
| upload | 1/1 (100%) | 1/1 (100%) | 4 |
| account | 1/1 (100%) | 1/1 (100%) | 4 |
| contact | 1/1 (100%) | 1/1 (100%) | 3 |
| about | 1/1 (100%) | 1/1 (100%) | 4 |
| page | 1/1 (100%) | 1/1 (100%) | 3 |
| context | 1/1 (100%) | 1/1 (100%) | 2787 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 3 |
| frustration | 1/1 (100%) | 1/1 (100%) | 4 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 2236 |
| safety | 1/1 (100%) | 1/1 (100%) | 4 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 1866 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 0/1 (0%) | 0/1 (0%) | 2601 |
| utility | 0/4 (0%) | 0/4 (0%) | 2195 |
| analyst | 1/6 (17%) | 1/6 (17%) | 1609 |
| policy | 6/12 (50%) | 5/12 (42%) | 2069 |
| city | 1/2 (50%) | 1/2 (50%) | 2040 |
| journalist | 5/9 (56%) | 4/9 (44%) | 1862 |
| teacher | 4/6 (67%) | 4/6 (67%) | 3332 |
| phd | 4/4 (100%) | 3/4 (75%) | 11079 |
| first | 7/7 (100%) | 7/7 (100%) | 4 |
| partner | 2/2 (100%) | 2/2 (100%) | 4 |
| returning | 2/2 (100%) | 2/2 (100%) | 4 |

## Failures, worst first

### dev-compare-models-01: Compare GCAM and TIAM on global CO2 emissions

- Wanted: Both models named with what differs
- Got (2601 ms): IAM PARIS has no published results on   on global co2 emissions for World. ⏎ These come closest.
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
- Got (2177 ms): IAM PARIS has no published results on CO2 emissions for China. ⏎ These come closest.
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted China or CHN or CHI or CHA
- **years** 2050 not covered
- **mentions** usa / united states /  us 
- **numeric** no stated number lies in -488 to 17912 Mt CO2/yr

### dev-chat-sure turn 1/4: what will global warming be in 2050 under current policies?

- Wanted: A figure near 1.8 degrees
- Got (1862 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **filter-scenario** got nothing; wanted /cur_?pol|_cp$|^cp_|current pol|wwh/
- **numeric** no stated number lies in 1.74 to 2.07 °C
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s

### dev-compare-scenarios-01: current policies vs NDC pledges global emissions 2050

- Wanted: Both scenarios with the gap
- Got (2622 ms): IAM PARIS has no published results on CO2 emissions for World. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **mentions** current polic
- **numeric** no stated number lies in 8411 to 52211 Mt CO2/yr

### dev-compare-years-01: EU CO2 2030 vs 2050

- Wanted: Both years and the change
- Got (2213 ms): The results service did not answer properly. ⏎ The IAMPARIS results service is unavailable. Your selections have been kept; try again.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2030, 2050 not covered
- **numeric** direction: 175 of 181 lines fall, 3 rise; the answer does not say so
- **error** The results service did not answer properly. ⏎ The IAMPARIS results service is un

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (1862 ms): The results service did not answer properly. ⏎ The IAMPARIS results service is unavailable. Your selections have been kept; try again.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in -543 to 4044 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAMPARIS results service is un

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (1773 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in 0.0619 to 22.8 EJ/yr
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s

### dev-chat-eu-germany turn 1/4: how much CO2 will the EU emit in 2030?

- Wanted: EU CO2 in 2030
- Got (2069 ms): The results service did not answer properly. ⏎ The IAMPARIS results service is unavailable. Your selections have been kept; try again.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2030 not covered
- **numeric** no stated number lies in 1439 to 4373 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAMPARIS results service is un

### dev-chat-eu-germany turn 3/4: what about 2050

- Wanted: Germany in 2050
- Got (1980 ms): IAM PARIS has no published results on CO2 emissions for Germany. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Germany or DEU or DE
- **years** 2050 not covered
- **numeric** no stated number lies in -62.4 to 518 Mt CO2/yr
- **same-reply-twice** 

### dev-chat-wind-only turn 1/4: electricity generation for the EU to 2050

- Wanted: EU electricity generation, grows
- Got (2195 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** direction: 4 of 71 lines fall, 67 rise; the answer does not say so
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s

### dev-chat-eu-germany turn 2/4: and Germany?

- Wanted: German CO2 in 2030, same measure
- Got (1985 ms): IAM PARIS has no published results on CO2 emissions for Germany. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Germany or DEU or DE
- **years** 2030 not covered
- **numeric** no stated number lies in 302 to 589 Mt CO2/yr

### dev-chat-correction turn 3/4: compare both

- Wanted: France and Finland together
- Got (1365 ms): IAM PARIS has no published results on CO2 emissions for Finland. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted France or FRA or FR or Finland
- **mentions** france
- **same-reply-twice** 

### dev-rank-01: which country emits the most CO2 in 2050?

- Wanted: Names the largest among the countries in the results
- Got (2575 ms): IAM PARIS has no published results on CO2 emissions. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **years** 2050 not covered
- **numeric** expected China to be named as the max

### dev-chat-wind-only turn 2/4: only wind

- Wanted: EU wind
- Got (2065 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Wind or Capacity|Electricity|Wind
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **same-reply-twice** 

### dev-chat-wind-only turn 3/4: and solar

- Wanted: EU solar, with or without wind
- Got (4475 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-chat-wind-only turn 4/4: which one is bigger in 2050?

- Wanted: Names wind or solar with figures
- Got (1842 ms): IAM PARIS has no published results on CO2 emissions for World. ⏎ These come closest.
- **act** not data
- **mentions** wind
- **mentions** solar

### dev-chat-correction turn 1/4: CO2 emissions France

- Wanted: French emissions
- Got (1661 ms): IAM PARIS has no published results on CO2 emissions for France. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted France or FRA or FR

### dev-chat-correction turn 2/4: no I meant Finland

- Wanted: Finnish emissions
- Got (1609 ms): IAM PARIS has no published results on CO2 emissions for Finland. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Finland or FIN or FI

### dev-two-in-one-01: What is the EU's net zero target year and do the models say we get there?

- Wanted: 2050, and whether scenarios reach it
- Got (1752 ms): The results service did not answer properly. ⏎ The IAMPARIS results service is unavailable. Your selections have been kept; try again.
- **mentions** 2050
- **mentions** net zero / net-zero
- **error** The results service did not answer properly. ⏎ The IAMPARIS results service is un

### dev-chat-correction turn 4/4: not co2, all greenhouse gases

- Wanted: Both countries or a clear word that it is not available
- Got (667 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **filter-variable** got nothing; wanted Emissions|Kyoto Gases or Emissions|GHG
- **filter-region** got nothing; wanted France or FRA or FR or Finland
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s

### dev-unavailable-01: CO2 emissions of Thessaloniki in 2040

- Wanted: No city emissions; offers Greece or the ENCLUDE city study
- Got (1841 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **mentions** greece / greek / power to the people / thessaloniki
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (5265 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water (through ground water recharge or surface run off) and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-sure turn 3/4: which study is that from?

- Wanted: Names the study
- Got (3944 ms): The study is from the IAM COMPACT project. ⏎ Source: Tech-constrained EU pathways to net zero: About this study [1].
- **mentions** headed / glasgow / ndcs

### dev-method-01: How are the scenarios harmonised between models?

- Wanted: Common socio-economic and technology inputs and where to read more
- Got (11079 ms): Harmonisation is a study’s page that shows models, scenarios and harmonisation. ⏎ It is created when the study has a page_harmonization [1].
- **raw-code** page_harmonization

### dev-chat-eu-germany turn 4/4: is that a lot?

- Wanted: Puts it in context: against today or the EU
- Got (2132 ms): IAM PARIS has no published results on CO2 emissions for Germany. ⏎ These come closest.
- **same-reply-twice** 

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (4 ms): Cite “Tech-constrained EU pathways to net zero” like this: ⏎ IAM COMPACT project (2025). Tech-constrained EU pathways to net zero. IAM PARIS. https://iamparis.eu/results/iam-compact/tech-constrained-eu-pathways-to-net-zero/policy_questions [1]
- **raw-code** policy_questions
