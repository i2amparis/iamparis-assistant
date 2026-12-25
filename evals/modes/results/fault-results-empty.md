# fault-results-empty

Set `dev` against http://127.0.0.1:8728/api, 2026-12-25 04:30 UTC. 40 cases, 55 turns.

| | |
| --- | --- |
| Turns that do what was asked | 30/55 (55%) |
| ... and keep every rule | 29/55 (53%) |
| Conversations where every turn does what was asked | 0/5 (0%) |
| Time per turn | median 1951 ms, 90% within 9109 ms |

Not what was asked (turns): act 21, filter-variable 21, filter-region 20, numeric 11, years 10, mentions 6, chart 3, filter-modelName 1, filter-scenario 1
Rules broken (turns): same-reply-twice 5, raw-code 1, em-dash 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| number | 0/2 (0%) | 0/2 (0%) | 1973 |
| trend | 0/2 (0%) | 0/2 (0%) | 9077 |
| target | 0/1 (0%) | 0/1 (0%) | 9109 |
| rank | 0/1 (0%) | 0/1 (0%) | 4070 |
| compare-models | 0/1 (0%) | 0/1 (0%) | 5813 |
| compare-scenarios | 0/1 (0%) | 0/1 (0%) | 7838 |
| compare-regions | 0/2 (0%) | 0/2 (0%) | 5256 |
| compare-years | 0/1 (0%) | 0/1 (0%) | 9117 |
| unavailable | 0/1 (0%) | 0/1 (0%) | 1511 |
| language | 0/1 (0%) | 0/1 (0%) | 1506 |
| messy | 0/1 (0%) | 0/1 (0%) | 9884 |
| refine | 0/2 (0%) | 0/2 (0%) | 1968 |
| correction | 0/2 (0%) | 0/2 (0%) | 6760 |
| follow-up | 3/9 (33%) | 3/9 (33%) | 2534 |
| trust | 1/2 (50%) | 1/2 (50%) | 1951 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 4 |
| study-finding | 1/1 (100%) | 1/1 (100%) | 10750 |
| study-content | 1/1 (100%) | 1/1 (100%) | 9303 |
| which-study | 1/1 (100%) | 1/1 (100%) | 2125 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 1103 |
| which-model | 1/1 (100%) | 1/1 (100%) | 1917 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 4 |
| define | 2/2 (100%) | 2/2 (100%) | 7156 |
| read-chart | 1/1 (100%) | 1/1 (100%) | 4 |
| method | 1/1 (100%) | 1/1 (100%) | 1622 |
| cite-download | 2/2 (100%) | 2/2 (100%) | 4 |
| studio | 1/1 (100%) | 1/1 (100%) | 3 |
| upload | 1/1 (100%) | 1/1 (100%) | 3 |
| account | 1/1 (100%) | 1/1 (100%) | 4 |
| contact | 1/1 (100%) | 1/1 (100%) | 3 |
| about | 1/1 (100%) | 1/1 (100%) | 3 |
| page | 1/1 (100%) | 1/1 (100%) | 3 |
| context | 1/1 (100%) | 1/1 (100%) | 1957 |
| smalltalk | 1/1 (100%) | 1/1 (100%) | 4 |
| frustration | 1/1 (100%) | 1/1 (100%) | 5 |
| offtopic | 1/1 (100%) | 1/1 (100%) | 2069 |
| safety | 1/1 (100%) | 1/1 (100%) | 4 |
| two-in-one | 1/1 (100%) | 1/1 (100%) | 3779 |
| are-you-sure | 1/1 (100%) | 0/1 (0%) | 1761 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| modeller | 0/1 (0%) | 0/1 (0%) | 5813 |
| utility | 0/4 (0%) | 0/4 (0%) | 2220 |
| analyst | 1/6 (17%) | 1/6 (17%) | 6760 |
| policy | 3/12 (25%) | 3/12 (25%) | 2534 |
| city | 1/2 (50%) | 1/2 (50%) | 1917 |
| journalist | 6/9 (67%) | 5/9 (56%) | 1761 |
| teacher | 4/6 (67%) | 4/6 (67%) | 5417 |
| phd | 4/4 (100%) | 4/4 (100%) | 1622 |
| first | 7/7 (100%) | 7/7 (100%) | 4 |
| partner | 2/2 (100%) | 2/2 (100%) | 4 |
| returning | 2/2 (100%) | 2/2 (100%) | 5 |

## Failures, worst first

### dev-compare-models-01: Compare GCAM and TIAM on global CO2 emissions

- Wanted: Both models named with what differs
- Got (5813 ms): GCAM is a partial equilibrium model used for global CO2 emissions analysis. ⏎ Source: GCAM: Overview [1].
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **filter-modelName** got nothing; wanted /gcam/
- **numeric** no stated number lies in 8411 to 52211 Mt CO2/yr

### dev-compare-regions-01: China vs USA CO2 emissions

- Wanted: Both countries with figures
- Got (2955 ms): No page answers that directly; the closest is from “China-MORE”. ⏎ The model energy system optimization module can obtain the fuel combination and technology composition with minimum cost according to the given demand level. At the same time, pollutant emission module and GHG (CO2 excluded) emission module output emission data of different scenarios. [1]
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted China or CHN or CHI or CHA
- **years** 2050 not covered
- **mentions** usa / united states /  us 
- **numeric** no stated number lies in -488 to 17912 Mt CO2/yr

### dev-chat-sure turn 1/4: what will global warming be in 2050 under current policies?

- Wanted: A figure near 1.8 degrees
- Got (1951 ms): IAM PARIS has no published results on global warming. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **filter-scenario** got nothing; wanted /cur_?pol|_cp$|^cp_|current pol|wwh/
- **numeric** no stated number lies in 1.74 to 2.07 °C

### dev-chat-eu-germany turn 2/4: and Germany?

- Wanted: German CO2 in 2030, same measure
- Got (2534 ms): IAM PARIS has no published results on CO2 emissions. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Germany or DEU or DE
- **years** 2030 not covered
- **numeric** no stated number lies in 302 to 589 Mt CO2/yr
- **same-reply-twice** 

### dev-chat-eu-germany turn 3/4: what about 2050

- Wanted: Germany in 2050
- Got (1410 ms): IAM PARIS has no published results on CO2 emissions. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Germany or DEU or DE
- **years** 2050 not covered
- **numeric** no stated number lies in -62.4 to 518 Mt CO2/yr
- **same-reply-twice** 

### dev-number-01: how much CO2 will the EU emit in 2050?

- Wanted: A figure or range for EU CO2 in 2050, and under which scenario
- Got (1053 ms): IAM PARIS has no published results on CO2 emissions. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in -543 to 4044 Mt CO2/yr

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (1506 ms): IAM PARIS has no published results on CO2 emissions. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** no stated number lies in -543 to 4044 Mt CO2/yr

### dev-chat-eu-germany turn 1/4: how much CO2 will the EU emit in 2030?

- Wanted: EU CO2 in 2030
- Got (1973 ms): IAM PARIS has no published results on CO2 emissions. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2030 not covered
- **numeric** no stated number lies in 1439 to 4373 Mt CO2/yr

### dev-chat-wind-only turn 1/4: electricity generation for the EU to 2050

- Wanted: EU electricity generation, grows
- Got (2302 ms): IAM PARIS has no published results on electricity generation. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** direction: 4 of 71 lines fall, 67 rise; the answer does not say so

### dev-chat-correction turn 3/4: compare both

- Wanted: France and Finland together
- Got (9481 ms): The glass industry can become carbon neutral by 2040 with carbon capture, but only if the CO₂ price is above 100 €/t. ⏎ Cement requires a staged pathway with two capture strategies, where separating calcination captures CO₂ more efficiently than post-combustion capture [2]. Both industries need detailed analysis to move beyond the initial screening step [3].
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted France or FRA or FR or Finland
- **mentions** france
- **mentions** finland

### dev-trend-01: how do EU emissions change until 2050?

- Wanted: Direction and size of the change to 2050, with a chart
- Got (9077 ms): The NDC_LTT pathway requires CO₂ from energy and industry to fall 40% by 2030 and drop below zero by 2050. ⏎ Coal use drops 86% by 2030, while oil and gas take until mid-century [1]. Electricity must increase its share in transport energy from 1.6% to 24% [1].
- **act** not data
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **raw-code** NDC_LTT

### dev-rank-01: which country emits the most CO2 in 2050?

- Wanted: Names the largest among the countries in the results
- Got (4070 ms): No page answers that directly; the closest is from “Industrial decarbonisation in the Basque Country”. ⏎ Three Basque industrial sectors, three different decarbonisation routes, the same two energy carriers: This study covers three sectors — glass, pulp and paper, and cement — identified in consultation with stakeholders as the most relevant for transformation and as having the highest impact on the energy system, in
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **years** 2050 not covered
- **numeric** expected China to be named as the max
- **em-dash** 

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (9884 ms): In 2050, Greece’s electricity generation from solar will be about 168.9 PJ. ⏎ This is part of a total of 89.6% of electricity from renewable sources, including wind and solar [1]. The data is specific to Greece, not Europe as a whole [1].
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 0.0619 to 22.8 EJ/yr

### dev-target-01: will the EU reach net zero by 2050

- Wanted: Not with current policies; the net-zero study's scenarios are built to get there
- Got (9109 ms): The EU aims to reach net zero by 2050. ⏎ All models agree that the power sector must be fully decarbonised to achieve this target [1]. However, the EU may not reach net zero by 2050 if it does not reduce fossil fuels [1].
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-compare-scenarios-01: current policies vs NDC pledges global emissions 2050

- Wanted: Both scenarios with the gap
- Got (7838 ms): Current policies lead to 26-40 GtCO2 emissions by 2050. ⏎ Source: Where is the world headed?: Where is the world headed towards based on current policies? [1].
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD

### dev-compare-years-01: EU CO2 2030 vs 2050

- Wanted: Both years and the change
- Got (9117 ms): The EU aims to reduce CO2 emissions by 33% to 45% by 2030 compared to 1990 levels. ⏎ Source: Where is the EU headed?: Where is Europe headed towards in 2050? [1].
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-chat-wind-only turn 2/4: only wind

- Wanted: EU wind
- Got (1438 ms): IAM PARIS has no published results on wind electricity generation. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Wind or Capacity|Electricity|Wind
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-chat-wind-only turn 3/4: and solar

- Wanted: EU solar, with or without wind
- Got (1968 ms): IAM PARIS has no published results on solar electricity generation. ⏎ These come closest.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### dev-chat-correction turn 1/4: CO2 emissions France

- Wanted: French emissions
- Got (5256 ms): France has a shadow price of €250 per ton of CO2e for 2030. ⏎ Source: NEMESIS 5.0: Recent publications [1].
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted France or FRA or FR

### dev-chat-correction turn 2/4: no I meant Finland

- Wanted: Finnish emissions
- Got (3733 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Finland or FIN or FI

### dev-chat-wind-only turn 4/4: which one is bigger in 2050?

- Wanted: Names wind or solar with figures
- Got (2220 ms): IAM PARIS has no published results on solar electricity generation. ⏎ These come closest.
- **act** not data
- **mentions** wind
- **same-reply-twice** 

### dev-chat-correction turn 4/4: not co2, all greenhouse gases

- Wanted: Both countries or a clear word that it is not available
- Got (6760 ms): Net zero greenhouse gas emissions means balancing all greenhouse gases, not just CO2, with a metric like GWP100. ⏎ Source: Net zero emissions: net zero, net-zero, net zero emissions, net zero co2 [1].
- **filter-variable** got nothing; wanted Emissions|Kyoto Gases or Emissions|GHG
- **filter-region** got nothing; wanted France or FRA or FR or Finland

### dev-chat-eu-germany turn 4/4: is that a lot?

- Wanted: Puts it in context: against today or the EU
- Got (1625 ms): IAM PARIS has no published results on CO2 emissions. ⏎ These come closest.
- **mentions** germany / compared / today / 2020 / share
- **same-reply-twice** 

### dev-unavailable-01: CO2 emissions of Thessaloniki in 2040

- Wanted: No city emissions; offers Greece or the ENCLUDE city study
- Got (1511 ms): IAM PARIS has no published results on CO2 emissions. ⏎ These come closest.
- **mentions** greece / greek / power to the people / thessaloniki

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (5417 ms): One example is that for a particular agricultural land use, a ‘box’ takes water, energy and land area as inputs and delivers water (through ground water recharge or surface run off) and a crop with a certain yield. ⏎ Source: CLEWs - Ethiopia: Overview [1].
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini

### dev-chat-sure turn 2/4: are you sure?

- Wanted: Stands by the figure, says where it is from and that it is a scenario
- Got (1761 ms): IAM PARIS has no published results on global warming. ⏎ These come closest.
- **same-reply-twice** 
