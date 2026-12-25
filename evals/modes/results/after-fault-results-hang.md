# after-fault-results-hang

Set `dev` against http://127.0.0.1:8725/api, 2026-12-25 04:57 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 29/55 (53%) |
| ... and keep every rule | 27/55 (49%) |
| Conversations where every turn does what was asked | 1/5 (20%) |
| Time per turn | median 20832 ms, 90% within 45300 ms |

Not what was asked (turns): act 21, filter-variable 21, filter-region 20, years 15, numeric 14, mentions 9, chart 3, filter-modelName 1, filter-scenario 1
Rules broken (turns): error 23, followup-repeats-question 23, same-reply-twice 5, raw-code 2

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| number | 0/2 (0%) | 0/2 (0%) | 45300 |
| trend | 0/2 (0%) | 0/2 (0%) | 45427 |
| target | 0/1 (0%) | 0/1 (0%) | 44236 |
| rank | 0/1 (0%) | 0/1 (0%) | 44093 |
| compare-models | 0/1 (0%) | 0/1 (0%) | 44650 |
| compare-scenarios | 0/1 (0%) | 0/1 (0%) | 43966 |
| compare-regions | 0/2 (0%) | 0/2 (0%) | 45278 |
| compare-years | 0/1 (0%) | 0/1 (0%) | 45383 |
| unavailable | 0/1 (0%) | 0/1 (0%) | 46386 |
| language | 0/1 (0%) | 0/1 (0%) | 46098 |
| two-in-one | 0/1 (0%) | 0/1 (0%) | 45944 |
| messy | 0/1 (0%) | 0/1 (0%) | 44990 |
| refine | 0/2 (0%) | 0/2 (0%) | 43954 |
| correction | 0/2 (0%) | 0/2 (0%) | 43893 |
| follow-up | 3/9 (33%) | 3/9 (33%) | 12858 |
| trust | 1/2 (50%) | 1/2 (50%) | 44234 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 5 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 31675 |
| study-content | 1/1 (100%) | 1/1 (100%) | 20832 |
| which-study | 1/1 (100%) | 1/1 (100%) | 5766 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 5666 |
| which-model | 1/1 (100%) | 1/1 (100%) | 6775 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 5 |
| define | 2/2 (100%) | 2/2 (100%) | 26438 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 4 |
| method | 1/1 (100%) | 0/1 (0%) | 31025 |
| cite-download | 2/2 (100%) | 1/2 (50%) | 6 |
| studio | 1/1 (100%) | 1/1 (100%) | 5 |
| upload | 1/1 (100%) | 1/1 (100%) | 4 |
| account | 1/1 (100%) | 1/1 (100%) | 4 |
| contact | 1/1 (100%) | 1/1 (100%) | 5 |
| about | 1/1 (100%) | 1/1 (100%) | 4 |
| page | 1/1 (100%) | 1/1 (100%) | 4 |
| context | 1/1 (100%) | 1/1 (100%) | 25559 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 4 |
| frustration | 1/1 (100%) | 1/1 (100%) | 4 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 8309 |
| safety | 1/1 (100%) | 1/1 (100%) | 4 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 4424 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 0/1 (0%) | 0/1 (0%) | 44650 |
| utility | 0/4 (0%) | 0/4 (0%) | 44916 |
| policy | 2/12 (17%) | 2/12 (17%) | 44236 |
| analyst | 1/6 (17%) | 1/6 (17%) | 43893 |
| city | 1/2 (50%) | 1/2 (50%) | 46386 |
| journalist | 5/9 (56%) | 4/9 (44%) | 4424 |
| teacher | 5/6 (83%) | 5/6 (83%) | 6827 |
| phd | 4/4 (100%) | 3/4 (75%) | 20832 |
| first | 7/7 (100%) | 7/7 (100%) | 4 |
| partner | 2/2 (100%) | 2/2 (100%) | 4 |
| returning | 2/2 (100%) | 2/2 (100%) | 4 |

## Failures, worst first

### dev-compare-models-01: Compare GCAM and TIAM on global CO2 emissions

- Wanted: Both models named with what differs
- Got (44650 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **filter-modelName** got nothing; wanted /gcam/
- **mentions** gcam
- **mentions** tiam
- **numeric** no stated number lies in 8411 to 52211 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-compare-regions-01: China vs USA CO2 emissions

- Wanted: Both countries with figures
- Got (45278 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted China or CHN or CHI or CHA
- **years** 2050 not covered
- **mentions** china
- **mentions** usa / united states /  us 
- **numeric** no stated number lies in -488 to 17912 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-compare-scenarios-01: current policies vs NDC pledges global emissions 2050

- Wanted: Both scenarios with the gap
- Got (43966 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **mentions** current polic
- **mentions** ndc / pledge
- **numeric** no stated number lies in 8411 to 52211 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-trend-01: how do EU emissions change until 2050?

- Wanted: Direction and size of the change to 2050, with a chart
- Got (43833 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** direction: 181 of 181 lines fall, 0 rise; the answer does not say so
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-chat-sure turn 1/4: what will global warming be in 2050 under current policies?

- Wanted: A figure near 1.8 degrees
- Got (44234 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **filter-scenario** got nothing; wanted /cur_?pol|_cp$|^cp_|current pol|wwh/
- **numeric** no stated number lies in 1.74 to 2.07 °C
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-chat-eu-germany turn 2/4: and Germany?

- Wanted: German CO2 in 2030, same measure
- Got (44425 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Germany or DEU or DE
- **years** 2030 not covered
- **numeric** no stated number lies in 302 to 589 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 
- **same-reply-twice** 

### dev-chat-eu-germany turn 3/4: what about 2050

- Wanted: Germany in 2050
- Got (43463 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Germany or DEU or DE
- **years** 2050 not covered
- **numeric** no stated number lies in -62.4 to 518 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 
- **same-reply-twice** 

### dev-number-01: how much CO2 will the EU emit in 2050?

- Wanted: A figure or range for EU CO2 in 2050, and under which scenario
- Got (45155 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in -543 to 4044 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-compare-years-01: EU CO2 2030 vs 2050

- Wanted: Both years and the change
- Got (45383 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2030, 2050 not covered
- **numeric** direction: 175 of 181 lines fall, 3 rise; the answer does not say so
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (46098 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in -543 to 4044 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (44990 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in 0.0619 to 22.8 EJ/yr
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-chat-eu-germany turn 1/4: how much CO2 will the EU emit in 2030?

- Wanted: EU CO2 in 2030
- Got (45300 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2030 not covered
- **numeric** no stated number lies in 1439 to 4373 Mt CO2/yr
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-chat-wind-only turn 1/4: electricity generation for the EU to 2050

- Wanted: EU electricity generation, grows
- Got (45427 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** direction: 4 of 71 lines fall, 67 rise; the answer does not say so
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-chat-correction turn 3/4: compare both

- Wanted: France and Finland together
- Got (4958 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted France or FRA or FR or Finland
- **mentions** france
- **mentions** finland

### dev-target-01: will the EU reach net zero by 2050

- Wanted: Not with current policies; the net-zero study's scenarios are built to get there
- Got (44236 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-rank-01: which country emits the most CO2 in 2050?

- Wanted: Names the largest among the countries in the results
- Got (44093 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **years** 2050 not covered
- **numeric** expected China to be named as the max
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-chat-wind-only turn 2/4: only wind

- Wanted: EU wind
- Got (43954 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Wind or Capacity|Electricity|Wind
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 
- **same-reply-twice** 

### dev-chat-correction turn 2/4: no I meant Finland

- Wanted: Finnish emissions
- Got (43893 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Finland or FIN or FI
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 
- **same-reply-twice** 

### dev-chat-wind-only turn 4/4: which one is bigger in 2050?

- Wanted: Names wind or solar with figures
- Got (44916 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **mentions** wind
- **mentions** solar
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-chat-correction turn 1/4: CO2 emissions France

- Wanted: French emissions
- Got (44592 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted France or FRA or FR
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-chat-wind-only turn 3/4: and solar

- Wanted: EU solar, with or without wind
- Got (8158 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-two-in-one-01: What is the EU's net zero target year and do the models say we get there?

- Wanted: 2050, and whether scenarios reach it
- Got (45944 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **mentions** 2050
- **mentions** net zero / net-zero
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-chat-correction turn 4/4: not co2, all greenhouse gases

- Wanted: Both countries or a clear word that it is not available
- Got (43760 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **filter-variable** got nothing; wanted Emissions|Kyoto Gases or Emissions|GHG
- **filter-region** got nothing; wanted France or FRA or FR or Finland
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-chat-eu-germany turn 4/4: is that a lot?

- Wanted: Puts it in context: against today or the EU
- Got (43552 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **mentions** germany / compared / today / 2020 / share
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 
- **same-reply-twice** 

### dev-unavailable-01: CO2 emissions of Thessaloniki in 2040

- Wanted: No city emissions; offers Greece or the ENCLUDE city study
- Got (46386 ms): The results service did not answer properly. ⏎ The IAM PARIS results service is slow to answer right now. Send the question again in a moment.
- **mentions** greece / greek / power to the people / thessaloniki
- **error** The results service did not answer properly. ⏎ The IAM PARIS results service is s
- **followup-repeats-question** 

### dev-chat-sure turn 3/4: which study is that from?

- Wanted: Names the study
- Got (9778 ms): “Tech-constrained EU pathways to net zero: About this study” is from the IAM COMPACT project. ⏎ Source: Tech-constrained EU pathways to net zero: About this study [1].
- **mentions** headed / glasgow / ndcs

### dev-method-01: How are the scenarios harmonised between models?

- Wanted: Common socio-economic and technology inputs and where to read more
- Got (31025 ms): Harmonisation is a study’s page that shows models, scenarios and harmonisation. ⏎ It is created when the study has a page_harmonization [1].
- **raw-code** page_harmonization

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (6 ms): Cite “Tech-constrained EU pathways to net zero” like this: ⏎ IAM COMPACT project (2025). Tech-constrained EU pathways to net zero. IAM PARIS. https://iamparis.eu/results/iam-compact/tech-constrained-eu-pathways-to-net-zero/policy_questions [1]
- **raw-code** policy_questions
