# fault-model-wrongline

Set `dev` against http://127.0.0.1:8715/api, 2026-12-25 04:19 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 29/55 (53%) |
| ... and keep every rule | 28/55 (51%) |
| Conversations where every turn does what was asked | 0/5 (0%) |
| Time per turn | median 34 ms, 90% within 101 ms |

Not what was asked (turns): filter-variable 16, mentions 10, act 8, numeric 7, filter-region 6, years 3, path-missing 2
Rules broken (turns): em-dash 1, raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| number | 0/2 (0%) | 0/2 (0%) | 119 |
| trend | 0/2 (0%) | 0/2 (0%) | 113 |
| target | 0/1 (0%) | 0/1 (0%) | 118 |
| rank | 0/1 (0%) | 0/1 (0%) | 62 |
| compare-models | 0/1 (0%) | 0/1 (0%) | 65 |
| compare-years | 0/1 (0%) | 0/1 (0%) | 37 |
| study-finding | 0/1 (0%) | 0/1 (0%) | 23 |
| which-study | 0/1 (0%) | 0/1 (0%) | 48 |
| which-tool | 0/1 (0%) | 0/1 (0%) | 105 |
| which-model | 0/1 (0%) | 0/1 (0%) | 101 |
| language | 0/1 (0%) | 0/1 (0%) | 34 |
| messy | 0/1 (0%) | 0/1 (0%) | 73 |
| refine | 0/2 (0%) | 0/2 (0%) | 86 |
| correction | 0/2 (0%) | 0/2 (0%) | 25 |
| follow-up | 2/9 (22%) | 2/9 (22%) | 46 |
| trust | 1/2 (50%) | 1/2 (50%) | 81 |
| compare-scenarios | 1/1 (100%) | 1/1 (100%) | 66 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 62 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 5 |
| study-content | 1/1 (100%) | 1/1 (100%) | 30 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 5 |
| define | 2/2 (100%) | 2/2 (100%) | 36 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 8 |
| method | 1/1 (100%) | 0/1 (0%) | 28 |
| cite-download | 2/2 (100%) | 2/2 (100%) | 9 |
| studio | 1/1 (100%) | 1/1 (100%) | 10 |
| upload | 1/1 (100%) | 1/1 (100%) | 7 |
| account | 1/1 (100%) | 1/1 (100%) | 8 |
| contact | 1/1 (100%) | 1/1 (100%) | 9 |
| about | 1/1 (100%) | 1/1 (100%) | 7 |
| page | 1/1 (100%) | 1/1 (100%) | 8 |
| context | 1/1 (100%) | 1/1 (100%) | 16 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 9 |
| frustration | 1/1 (100%) | 1/1 (100%) | 10 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 33 |
| unavailable | 1/1 (100%) | 1/1 (100%) | 47 |
| safety | 1/1 (100%) | 1/1 (100%) | 6 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 72 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 28 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 0/1 (0%) | 0/1 (0%) | 65 |
| utility | 0/4 (0%) | 0/4 (0%) | 64 |
| policy | 2/12 (17%) | 2/12 (17%) | 66 |
| analyst | 2/6 (33%) | 2/6 (33%) | 27 |
| teacher | 3/6 (50%) | 3/6 (50%) | 57 |
| city | 1/2 (50%) | 1/2 (50%) | 101 |
| journalist | 6/9 (67%) | 6/9 (67%) | 28 |
| phd | 4/4 (100%) | 3/4 (75%) | 28 |
| first | 7/7 (100%) | 7/7 (100%) | 9 |
| partner | 2/2 (100%) | 2/2 (100%) | 8 |
| returning | 2/2 (100%) | 2/2 (100%) | 10 |

## Failures, worst first

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (34 ms): No study here publishes cement production for Atlantis. ⏎ It is published for 33 other regions, such as World, Argentina, Brazil and Canada.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in -543 to 4044 Mt CO2/yr

### dev-chat-eu-germany turn 3/4: what about 2050

- Wanted: Germany in 2050
- Got (35 ms): No study here publishes cement production for Atlantis. ⏎ It is published for 1 other region, such as Germany.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Germany or DEU or DE
- **years** 2050 not covered
- **numeric** no stated number lies in -62.4 to 518 Mt CO2/yr

### dev-rank-01: which country emits the most CO2 in 2050?

- Wanted: Names the largest among the countries in the results
- Got (62 ms): No page answers that directly; the closest is from “Industrial decarbonisation in the Basque Country”. ⏎ Three Basque industrial sectors, three different decarbonisation routes, the same two energy carriers: This study covers three sectors — glass, pulp and paper, and cement — identified in consultation with stakeholders as the most relevant for transformation and as having the highest impact on the energy system, in
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **years** 2050 not covered
- **numeric** expected China to be named as the max
- **em-dash** 

### dev-which-tool-01: is there a simulator my class can play with?

- Wanted: En-ROADS or C-ROADS or similar
- Got (105 ms): No study here publishes cement production for Atlantis. ⏎ It is published for 33 other regions, such as World, Argentina, Brazil and Canada.
- **act** not tools
- **mentions** en-roads / c-roads / game / simulat
- **path-missing** /application_library; offered /models/27, /results/iam-compact/behavioural-changes-for-climate-policy/policy_questions

### dev-chat-wind-only turn 2/4: only wind

- Wanted: EU wind
- Got (86 ms): No study here publishes cement production for Atlantis. ⏎ It is published for 4 other regions, such as China, EU27, India and United States America.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Wind or Capacity|Electricity|Wind
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-chat-wind-only turn 3/4: and solar

- Wanted: EU solar, with or without wind
- Got (64 ms): No study here publishes solar for Atlantis. ⏎ It is published for 91 other regions, such as World, EU, Angola and United Arab Emirates.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-chat-wind-only turn 4/4: which one is bigger in 2050?

- Wanted: Names wind or solar with figures
- Got (48 ms): No study here publishes cement production for Atlantis. ⏎ It is published for 33 other regions, such as World, Argentina, Brazil and Canada.
- **act** not data
- **mentions** wind
- **mentions** solar

### dev-chat-correction turn 2/4: no I meant Finland

- Wanted: Finnish emissions
- Got (25 ms): No study here publishes cement production for Atlantis. ⏎ It is published for 33 other regions, such as World, Argentina, Brazil and Canada.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Finland or FIN or FI

### dev-which-model-01: Which model can look at rooftop PV adoption by households?

- Wanted: ATOM
- Got (101 ms): No study here publishes cement production households for Atlantis. ⏎ It is published for 33 other regions, such as World, Argentina, Brazil and Canada.
- **mentions** atom
- **path-missing** /models; offered /results/enclude/people-centered-national-energy-systems/policy_questions, /results/enclude/decarbonization-potentials-of-energy-citizens/policy_questions

### dev-chat-eu-germany turn 1/4: how much CO2 will the EU emit in 2030?

- Wanted: EU CO2 in 2030
- Got (chart, 36 ms): Cement production in the EU27 in 2030 is highest in the “Current ambition” scenario, at 151 million tonnes. ⏎ Atlantis is not in this data. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Next is the “Increased ambition” scenario with 147 million tonnes, practically level [1]. ⏎ All figures come from WISEE-EDM. These are model results, not forecasts.
- **filter-variable** got Production|Cement, Production|Cement, Cement production; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **numeric** no stated number lies in 1439 to 2274 Mt CO2/yr

### dev-chat-eu-germany turn 2/4: and Germany?

- Wanted: German CO2 in 2030, same measure
- Got (chart, 105 ms): Baseline and CHM REC INV share the highest cement production in Germany in 2050: $6.9 billion. ⏎ Atlantis is not in this data. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Their results for 2050 are practically the same [1]. The other two are between $6.7 and $6.9 billion. ⏎ All figures come from OPEN-GEM.
- **filter-variable** got Production|Cement, Production|Cement, Cement production; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **numeric** no stated number lies in 290 to 366 Mt CO2/yr

### dev-chat-sure turn 1/4: what will global warming be in 2050 under current policies?

- Wanted: A figure near 1.8 degrees
- Got (chart, 81 ms): Global cement production in 2050 is highest under current policies, at 3.3 billion tonnes. ⏎ Atlantis is not in this data. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Next is NDC pledges with 3.1 billion tonnes, 6% lower [1]. NDC pledges with long-term targets is at 2.8 billion tonnes. ⏎ All figures come from GCAM. These are model results, not forecasts.
- **filter-variable** got Production|Cement, Production|Cement, Cement production; wanted Temperature|Global Mean
- **numeric** no stated number lies in 1.75 to 1.87 °C

### dev-chat-correction turn 3/4: compare both

- Wanted: France and Finland together
- Got (chart, 27 ms): Energy production (value) in Finland rises by about 20% between 2017 and 2050 in the baseline scenario, according to GEM-E3. ⏎ cement production for Finland is not published here, so this shows the closest there is. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Only the baseline scenario has results here, so there is nothing to set it against. It is the only model that covers this, going
- **filter-variable** got Production|Energy|Value, Production|Energy|Value, Energy production (value); wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **mentions** france

### dev-chat-correction turn 4/4: not co2, all greenhouse gases

- Wanted: Both countries or a clear word that it is not available
- Got (24 ms): No study here publishes cement production for Atlantis. ⏎ It is published for 33 other regions, such as World, Argentina, Brazil and Canada.
- **filter-variable** got nothing; wanted Emissions|Kyoto Gases or Emissions|GHG
- **filter-region** got nothing; wanted France or FRA or FR or Finland

### dev-number-01: how much CO2 will the EU emit in 2050?

- Wanted: A figure or range for EU CO2 in 2050, and under which scenario
- Got (chart, 119 ms): Cement production in the EU27 in 2050 is highest in the “Current ambition” scenario, at 124 million tonnes. ⏎ Atlantis is not in this data. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Next is the “Increased ambition” scenario with 108 million tonnes, 13% lower [1]. ⏎ All figures come from WISEE-EDM. These are model results, not forecasts.
- **filter-variable** got Production|Cement, Production|Cement, Cement production; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy

### dev-trend-01: how do EU emissions change until 2050?

- Wanted: Direction and size of the change to 2050, with a chart
- Got (chart, 113 ms): EU-TIMES and E3ME share the highest CO2 emissions in the EU in 2050: 2.45 billion tonnes under current policies. ⏎ Atlantis is not in this data. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Their results for 2050 are practically the same [1]. The other four are between 0.94 and 2.3 billion tonnes.
- **numeric** direction: 6 of 6 lines fall, 0 rise; the answer does not say so

### dev-target-01: will the EU reach net zero by 2050

- Wanted: Not with current policies; the net-zero study's scenarios are built to get there
- Got (chart, 118 ms): Cement production in the EU27 in 2050 is highest in the “Current ambition” scenario, at 124 million tonnes. ⏎ Atlantis is not in this data. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Next is the “Increased ambition” scenario with 108 million tonnes, 13% lower [1]. ⏎ All figures come from WISEE-EDM. These are model results, not forecasts.
- **filter-variable** got Production|Cement, Production|Cement, Cement production; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy

### dev-compare-models-01: Compare GCAM and TIAM on global CO2 emissions

- Wanted: Both models named with what differs
- Got (chart, 65 ms): GEMINI-E3 gives the highest global CO2 emissions in 2050: 44 billion tonnes under current policies. ⏎ Atlantis is not in this data. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Next is E3ME with 40 billion tonnes; GEMINI-E3 is 10% higher [1]. The other two are between 28 and 38 billion tonnes. ⏎ It is also the highest under NDC pledges.
- **mentions** tiam

### dev-compare-years-01: EU CO2 2030 vs 2050

- Wanted: Both years and the change
- Got (chart, 37 ms): Cement production in the EU27 in 2050 is highest in the “Current ambition” scenario, at 124 million tonnes. ⏎ Atlantis is not in this data. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Next is the “Increased ambition” scenario with 108 million tonnes, 13% lower [1]. ⏎ All figures come from WISEE-EDM.
- **filter-variable** got Production|Cement, Production|Cement, Cement production; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy

### dev-study-finding-01: What did the post-Glasgow study find?

- Wanted: Emissions stabilise or decline this decade; pledges cut far more by 2050
- Got (23 ms): No page answers that directly; the closest is from “Post-Glasgow targets”. ⏎ This model diversity results to a plurality of different pathways which are then analysed to find potential boundaries in the results as well as different feasibility impacts. More details about the study and the modelling process can be found in the open-access publication from van de Ven et al. (2023). [1]
- **mentions** /decline|lower|reduc|fall|33|24|stabili/

### dev-which-study-01: I work on buildings policy in the EU, where should I look?

- Wanted: Buildings Transformation
- Got (chart, 48 ms): Cement production in the EU27 in 2050 is highest in the “Current ambition” scenario, at 124 million tonnes. ⏎ Atlantis is not in this data. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Next is the “Increased ambition” scenario with 108 million tonnes, 13% lower [1]. ⏎ All figures come from WISEE-EDM.
- **mentions** buildings transformation

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (chart, 73 ms): Cement production in the EU27 in 2050 is highest in the “Current ambition” scenario, at 124 million tonnes. ⏎ Atlantis is not in this data. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Next is the “Increased ambition” scenario with 108 million tonnes, 13% lower [1]. ⏎ All figures come from WISEE-EDM. These are model results, not forecasts.
- **filter-variable** got Production|Cement, Production|Cement, Cement production; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|So

### dev-chat-eu-germany turn 4/4: is that a lot?

- Wanted: Puts it in context: against today or the EU
- Got (53 ms): No study here publishes cement production for Atlantis. ⏎ It is published for 33 other regions, such as World, Argentina, Brazil and Canada.
- **mentions** germany / compared / today / 2020 / share

### dev-chat-wind-only turn 1/4: electricity generation for the EU to 2050

- Wanted: EU electricity generation, grows
- Got (chart, 50 ms): Cement production in the EU27 in 2050 is highest in the “Current ambition” scenario, at 124 million tonnes. ⏎ Atlantis is not in this data. This study has no “purple” scenario for this, so its main ones are shown. ⏎ Next is the “Increased ambition” scenario with 108 million tonnes, 13% lower [1]. ⏎ All figures come from WISEE-EDM.
- **filter-variable** got Production|Cement, Production|Cement, Cement production; wanted Secondary Energy|Electricity

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (57 ms): No study here publishes cement production for Atlantis. ⏎ It is published for 33 other regions, such as World, Argentina, Brazil and Canada.
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-sure turn 3/4: which study is that from?

- Wanted: Names the study
- Got (33 ms): No study here publishes cement production for Atlantis. ⏎ It is published for 33 other regions, such as World, Argentina, Brazil and Canada.
- **mentions** headed / glasgow / ndcs

### dev-method-01: How are the scenarios harmonised between models?

- Wanted: Common socio-economic and technology inputs and where to read more
- Got (28 ms): Findings: The page a study opens on, once written (page_policy): the question, the findings, how it was done. ⏎ Harmonisation: A study’s page on models, scenarios and harmonisation (page_harmonization). Block: One piece of a page: a text block (block_content, HTML) or a chart (block_graph). Folder: A record (analysis_directory) that holds charts on a board, with a cover, tags and a visibility. [1]
- **raw-code** page_policy
