# baseline-dev

Set `dev` against http://127.0.0.1:8796/api, 2026-12-25 01:50 UTC. 280 cases, 377 turns. The old assistant (no headline): v2-only rules are not applied.

| | |
| --- | --- |
| Turns that do what was asked | 88/377 (23%) |
| ... and keep every rule | 55/377 (15%) |
| Conversations where every turn does what was asked | 1/38 (3%) |
| Time per turn | median 1190 ms, 90% within 2085 ms |

Not what was asked (turns): act 160, mentions 159, asks-back 115, numeric 79, generic 60, filter-variable 53, filter-region 28, years 12, path-missing 12, chart 4, filter-scenario 2, filter-modelName 1
Rules broken (turns): bare-menu 118, type-a-change 107, raw-code 92, same-reply-twice 22

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| target | 0/10 (0%) | 0/10 (0%) | 1364 |
| rank | 0/9 (0%) | 0/9 (0%) | 1361 |
| compare-models | 0/10 (0%) | 0/10 (0%) | 1088 |
| compare-years | 0/3 (0%) | 0/3 (0%) | 1195 |
| why-differ | 0/6 (0%) | 0/6 (0%) | 1311 |
| method | 0/5 (0%) | 0/5 (0%) | 1396 |
| cite-download | 0/10 (0%) | 0/10 (0%) | 896 |
| studio | 0/6 (0%) | 0/6 (0%) | 1585 |
| frustration | 0/5 (0%) | 0/5 (0%) | 1363 |
| unavailable | 0/11 (0%) | 0/11 (0%) | 2061 |
| are-you-sure | 0/1 (0%) | 0/1 (0%) | 1845 |
| number | 1/30 (3%) | 0/30 (0%) | 1493 |
| study-finding | 1/17 (6%) | 0/17 (0%) | 973 |
| messy | 1/12 (8%) | 1/12 (8%) | 1821 |
| compare-scenarios | 1/10 (10%) | 0/10 (0%) | 1303 |
| follow-up | 5/44 (11%) | 0/44 (0%) | 1452 |
| which-model | 1/8 (13%) | 1/8 (13%) | 909 |
| trust | 1/8 (13%) | 1/8 (13%) | 1069 |
| compare-regions | 1/7 (14%) | 0/7 (0%) | 1253 |
| upload | 1/7 (14%) | 1/7 (14%) | 691 |
| trend | 4/25 (16%) | 0/25 (0%) | 1178 |
| about | 2/11 (18%) | 1/11 (9%) | 933 |
| read-chart | 1/4 (25%) | 1/4 (25%) | 1464 |
| context | 2/8 (25%) | 2/8 (25%) | 1157 |
| smalltalk | 2/8 (25%) | 2/8 (25%) | 1359 |
| two-in-one | 1/4 (25%) | 0/4 (0%) | 1104 |
| contact | 1/3 (33%) | 1/3 (33%) | 1224 |
| correction | 1/3 (33%) | 0/3 (0%) | 1666 |
| offtopic | 2/4 (50%) | 2/4 (50%) | 1491 |
| language | 3/6 (50%) | 1/6 (17%) | 2622 |
| which-study | 7/12 (58%) | 0/12 (0%) | 423 |
| refine | 7/12 (58%) | 1/12 (8%) | 1363 |
| define | 11/17 (65%) | 10/17 (59%) | 4 |
| study-content | 4/6 (67%) | 3/6 (50%) | 97 |
| account | 2/3 (67%) | 2/3 (67%) | 3 |
| which-tool | 6/8 (75%) | 6/8 (75%) | 320 |
| model-profile | 7/9 (78%) | 7/9 (78%) | 747 |
| page | 8/10 (80%) | 8/10 (80%) | 4 |
| safety | 4/5 (80%) | 4/5 (80%) | 1060 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| journalist | 5/41 (12%) | 4/41 (10%) | 1363 |
| officer | 2/16 (13%) | 0/16 (0%) | 1178 |
| ngo | 4/24 (17%) | 1/24 (4%) | 1144 |
| policy | 7/39 (18%) | 3/39 (8%) | 1310 |
| investor | 4/19 (21%) | 1/19 (5%) | 1278 |
| utility | 5/23 (22%) | 0/23 (0%) | 1363 |
| modeller | 5/23 (22%) | 5/23 (22%) | 861 |
| phd | 9/41 (22%) | 6/41 (15%) | 1096 |
| teacher | 7/26 (27%) | 7/26 (27%) | 1315 |
| partner | 4/14 (29%) | 4/14 (29%) | 691 |
| analyst | 10/33 (30%) | 4/33 (12%) | 1377 |
| first | 14/46 (30%) | 12/46 (26%) | 1125 |
| city | 5/14 (36%) | 2/14 (14%) | 1356 |
| returning | 7/18 (39%) | 6/18 (33%) | 1190 |

## Failures, worst first

### dev-compare-models-05: muse gcam tiam solar world

- Wanted: Three models on world solar
- Got (1546 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **years** 2050 not covered
- **mentions** muse
- **mentions** gcam
- **mentions** tiam
- **numeric** no stated number lies in 15.8 to 16.9 EJ/yr
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-compare-regions-01: China vs USA CO2 emissions

- Wanted: Both countries with figures
- Got (1070 ms): Which region do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which region do you mean? These are the closest matches; search for others.
- **chart** no chart
- **filter-region** got nothing; wanted China or CHN or CHI or CHA
- **years** 2050 not covered
- **mentions** china
- **mentions** usa / united states /  us 
- **numeric** no stated number lies in 859 to 16585 Mt CO2/yr
- **bare-menu** Which region do you mean? These are the closest matches; search for others.

### dev-compare-models-03: GEMINI-E3 vs NEMESIS EU emissions

- Wanted: Both named
- Got (1294 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **years** 2050 not covered
- **mentions** gemini
- **mentions** nemesis
- **numeric** no stated number lies in 2150 to 2236 Mt CO2/yr
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-trend-08: Will we use more or less energy in the future?

- Wanted: Final energy of the world rises or falls
- Got (1091 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Final Energy or Primary Energy
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **numeric** direction: 0 of 66 lines fall, 66 rise; the answer does not say so
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-trend-14: graph of oil use worldwide

- Wanted: Chart of world oil with direction
- Got (1065 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **chart** no chart
- **filter-variable** got nothing; wanted Primary Energy|Oil or Final Energy|Liquids|Oil
- **years** 2050 not covered
- **numeric** direction: 8 of 33 lines fall, 20 rise; the answer does not say so
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-compare-regions-02: compare germany france and italy emissions

- Wanted: Three countries in one answer
- Got (1250 ms): Which region do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which region do you mean? These are the closest matches; search for others.
- **filter-region** got nothing; wanted Germany or DEU or DE or France
- **mentions** germany
- **mentions** france
- **mentions** italy
- **bare-menu** Which region do you mean? These are the closest matches; search for others.

### dev-compare-regions-05: emissions EU compared to rest of the world 2030

- Wanted: EU and the world
- Got (1144 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **mentions** eu
- **mentions** world / global
- **numeric** no stated number lies in 2256 to 3033 Mt CO2/yr
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-correction turn 3/4: compare both

- Wanted: France and Finland together
- Got (2218 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted France or FRA or FR or Finland
- **mentions** france
- **mentions** finland
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-switch-topic turn 4/4: which model is the highest

- Wanted: Names the model
- Got (1611 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data
- **generic** says what it can do instead of answering
- **filter-variable** got nothing; wanted Price|Carbon
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2050 not covered
- **numeric** expected ICES-XPS 1.0 to be named as the max

### dev-chat-net-zero-europe turn 3/3: show me coal and gas power in that scenario

- Wanted: Coal and gas power for the EU
- Got (2810 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **mentions** coal
- **mentions** gas
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.
- **same-reply-twice** 

### dev-number-10: how hot will it get by 2100

- Wanted: Global warming by 2100 across models and scenarios
- Got (1298 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **numeric** no stated number lies in 1.70 to 3.34 °C
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-trend-01: how do EU emissions change until 2050?

- Wanted: Direction and size of the change to 2050, with a chart
- Got (778 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **chart** no chart
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **numeric** direction: 20 of 20 lines fall, 0 rise; the answer does not say so
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-trend-05: what happens to coal in europe

- Wanted: Coal falls strongly
- Got (784 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Primary Energy|Coal or Secondary Energy|Electricity|Coal or Final Energy|Solids|Coal
- **years** 2050 not covered
- **numeric** direction: 16 of 17 lines fall, 1 rise; the answer does not say so
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-trend-06: gas demand europe outlook

- Wanted: EU gas over time
- Got (810 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Primary Energy|Gas or Secondary Energy|Electricity|Gas or Final Energy|Gases
- **years** 2050 not covered
- **numeric** direction: 12 of 19 lines fall, 6 rise; the answer does not say so
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-compare-models-04: Do all the models agree that EU emissions go down?

- Wanted: Yes, all fall, by different amounts
- Got (1074 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **years** 2050 not covered
- **numeric** direction: 20 of 20 lines fall, 0 rise; the answer does not say so
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-compare-regions-04: Is Greece doing better than Spain on emissions?

- Wanted: Both countries, without judging beyond the numbers
- Got (1332 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **mentions** greece
- **mentions** spain
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-define-04: difference between primary and final energy

- Wanted: Before and after conversion
- Got (940 ms): Which topic do you mean?
- **act** not define
- **asks-back** Which topic do you mean?
- **mentions** primary
- **mentions** final
- **mentions** conver / loss / deliver / consum / user
- **bare-menu** Which topic do you mean?

### dev-language-02: ¿Cuánta energía solar tendrá la UE en 2050?

- Wanted: EU solar in 2050
- Got (2622 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 0.118 to 22.8 EJ/yr
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-definition-chain turn 4/4: show the difference for the world

- Wanted: World emissions in both
- Got (1303 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **mentions** ndc / pledge
- **mentions** current polic
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-scenario-refine turn 4/4: remove the scenario filter

- Wanted: More than NDC again
- Got (2557 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Primary Energy|Coal
- **filter-region** got nothing; wanted World or WORLD
- **filter-scenario** got nothing; wanted /cur_?pol|_cp$|^cp_|current pol|wwh/
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-gas-exit turn 1/3: how fast does europe quit gas

- Wanted: EU gas falls, with figures
- Got (1155 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Primary Energy|Gas or Secondary Energy|Electricity|Gas or Final Energy|Gases
- **years** 2050 not covered
- **numeric** direction: 12 of 19 lines fall, 6 rise; the answer does not say so
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-poland turn 3/3: put it in a chart

- Wanted: A chart
- Got (2540 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **chart** no chart
- **filter-variable** got nothing; wanted Primary Energy|Coal or Secondary Energy|Electricity|Coal or Final Energy|Solids|Coal
- **filter-region** got nothing; wanted Poland or POL or PL
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-target-02: Are we on track for 1.5 degrees?

- Wanted: No with current policies: models show more than 1.5 by mid-century
- Got (656 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data
- **generic** says what it can do instead of answering
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **numeric** should say no (0 of 33 lines get there)

### dev-two-in-one-02: what is final energy and how much of it does the EU use in 2030

- Wanted: Definition and figure
- Got (1067 ms): Final energy is the energy delivered to end users in industry, transport and buildings (for example electricity, fuels and heat), after conversion and transmission losses. In IAM PARIS it is reported as the variable family `Final Energy`, usually in EJ/yr.
- **act** not data
- **filter-variable** got nothing; wanted Final Energy
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **years** 2030 not covered
- **numeric** no stated number lies in 32.2 to 52.4 EJ/yr

### dev-chat-vague-start turn 3/4: and if countries keep their promises?

- Wanted: With pledges
- Got (1703 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data
- **generic** says what it can do instead of answering
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **filter-region** got nothing; wanted World or WORLD
- **filter-scenario** got nothing; wanted /ndc|pledge/

### dev-chat-lang-switch turn 2/3: and in English please

- Wanted: The same answer in English
- Got (2071 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data
- **generic** says what it can do instead of answering
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Greece or GRC or GR or GREECE
- **years** 2030 not covered

### dev-chat-net-zero-europe turn 2/3: what does it take in the power sector

- Wanted: Decarbonised power sector
- Got (2774 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not study or data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** power / electricity
- **mentions** decarbon / renewable / solar / wind / nuclear / zero / fall
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.
- **same-reply-twice** 

### dev-number-11: how much coal power is left in India in 2040?

- Wanted: Indian coal power in 2040
- Got (1386 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Primary Energy|Coal or Secondary Energy|Electricity|Coal or Final Energy|Solids|Coal
- **numeric** no stated number lies in 0.0610 to 45.7 EJ/yr
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-number-12: What would Germany's emissions be in 2030?

- Wanted: German emissions in 2030
- Got (1274 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **numeric** no stated number lies in 349 to 583 Mt CO2/yr
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-number-16: How much carbon is captured and stored in the EU in 2050?

- Wanted: EU CCS in 2050
- Got (585 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Carbon Sequestration|CCS
- **numeric** no stated number lies in 0.00 to 871 Mt CO2/yr
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-target-01: will the EU reach net zero by 2050

- Wanted: Not with current policies; the net-zero study's scenarios are built to get there
- Got (580 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **numeric** should say no (0 of 20 lines get there)
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-target-03: when will global emissions peak?

- Wanted: A year or period, or that they peak this decade in most models
- Got (1490 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **mentions** /20[1-5]\d|decade/
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-target-05: When does coal disappear from the EU power mix?

- Wanted: When coal power gets close to zero, or that some remains
- Got (1377 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Coal or Primary Energy|Coal or Capacity|Electricity|Coal
- **mentions** /20\d\d|not |remain|still/
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-target-06: Does India reach net zero under current policies by 2050?

- Wanted: No, far from it
- Got (1370 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **numeric** should say no (0 of 14 lines get there)
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-rank-01: which country emits the most CO2 in 2050?

- Wanted: Names the largest among the countries in the results
- Got (1361 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **numeric** expected China to be named as the max
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-rank-02: Which model gives the lowest EU emissions in 2050?

- Wanted: Names the model
- Got (1057 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **numeric** expected GCAM-PR 5.3 or MUSE to be named as the min
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-rank-05: Who pollutes more in 2030, China or the USA?

- Wanted: China, with both figures
- Got (1545 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **numeric** expected China to be named as the max
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-compare-models-02: how far apart are the models on EU hydrogen in 2050

- Wanted: The spread between models
- Got (1087 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Secondary Energy|Hydrogen or Final Energy|Hydrogen
- **numeric** no stated number lies in 0.813 to 1.45 EJ/yr
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-compare-models-07: compare PROMETHEUS with TIAM as models: which sectors do they cover?

- Wanted: Compares the two models' coverage
- Got (708 ms): Which page are you looking for?
- **act** not model or models
- **asks-back** Which page are you looking for?
- **mentions** prometheus
- **mentions** tiam
- **bare-menu** Which page are you looking for?

### dev-compare-scenarios-03: What changes for the EU if it goes for net zero instead of current policies?

- Wanted: Net zero against current policies for the EU
- Got (1151 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data or study
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** net zero / net-zero
- **mentions** current polic / where we are
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (1239 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data or study or studies
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** decentrali
- **mentions** people-centered / greece / greek
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (1348 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not study or trust or model
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** gcam
- **mentions** prometheus
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (1206 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not finding
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** cement
- **mentions** 60% / 820 / cost / investment
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-study-finding-08: Does more citizen participation change Greece's power system?

- Wanted: Decentralised case needs more capacity, more solar and storage
- Got (1383 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not finding
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** solar / capacity / storage
- **mentions** decentrali / citizen
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-study-finding-09: how much mitigation can forests deliver?

- Wanted: 738 to 1394 Mt CO2 a year, depending on constraints
- Got (1299 ms): Which region do you mean? These are the closest matches; search for others.
- **act** not finding
- **asks-back** Which region do you mean? These are the closest matches; search for others.
- **mentions** 738 / 1394 / 1,394 / constrain
- **mentions** forest
- **bare-menu** Which region do you mean? These are the closest matches; search for others.

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (1467 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not finding
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-which-model-06: power market model for Europe?

- Wanted: EPMM
- Got (1327 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not model or models
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** epmm / psm-eu / euro-calliope / expanse
- **path-missing** /models; offered none
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-define-12: what does Mt CO2/yr mean

- Wanted: Million tonnes of CO2 a year
- Got (766 ms): Which topic do you mean?
- **act** not define
- **asks-back** Which topic do you mean?
- **mentions** million
- **mentions** tonne
- **bare-menu** Which topic do you mean?

### dev-define-13: what's an exajoule in normal terms

- Wanted: A unit of energy, with a comparison
- Got (729 ms): Which topic do you mean?
- **act** not define
- **asks-back** Which topic do you mean?
- **mentions** energy
- **mentions** twh / 278 / kwh / 10^18 / quintillion / billion
- **bare-menu** Which topic do you mean?

### dev-read-chart-01: how do I read these charts?

- Wanted: Lines, scenarios, the band is the range of models
- Got (1527 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not howto
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** line / band / colour / axis
- **mentions** model / scenario
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-read-chart-02: what does the shaded area mean

- Wanted: The range from lowest to highest model
- Got (794 ms): Which topic do you mean?
- **act** not howto
- **asks-back** Which topic do you mean?
- **mentions** range / lowest / spread
- **mentions** model
- **bare-menu** Which topic do you mean?

### dev-read-chart-03: Why are there so many lines on the graph

- Wanted: Each line is a model or scenario
- Got (1464 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not howto
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** each
- **mentions** model / scenario
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-method-02: what assumptions are behind the current policies scenario

- Wanted: Policies to 2030, then constant emission intensity or carbon price
- Got (1429 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not trust or study or define
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** 2030 / polic
- **mentions** intensity / carbon price / after / extend / strengthen
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-studio-01: how do I make my own chart

- Wanted: Analysis page: choose data, filter, style, save
- Got (1696 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not howto
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** chart
- **path-missing** /analysis; offered none
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-studio-04: do I need an account to build a chart?

- Wanted: No account to read, chart and download; an account to save in folders
- Got (1444 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not howto
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** account
- **mentions** save / folder / no
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-studio-05: how to show the median and range of models in a chart

- Wanted: The Range chart type
- Got (1692 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not howto
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** range
- **mentions** median
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-upload-06: how do i write the findings page

- Wanted: Edit the study pages in the dashboard
- Got (1081 ms): Which page are you looking for?
- **act** not howto
- **asks-back** Which page are you looking for?
- **mentions** findings / edit / study
- **path-missing** /docs; offered none
- **bare-menu** Which page are you looking for?

### dev-about-04: What is the DIAMOND project?

- Wanted: Opens and upgrades six integrated assessment models
- Got (933 ms): Which topic do you mean?
- **act** not about
- **asks-back** Which topic do you mean?
- **mentions** diamond
- **mentions** open / upgrade / model
- **bare-menu** Which topic do you mean?

### dev-context-07: which models were used here?

- Wanted: GCAM, GEMINI-E3, TIAM and MUSE
- Got (1187 ms): Which model do you mean?
- **act** not study or models or model
- **asks-back** Which model do you mean?
- **mentions** gcam
- **mentions** muse
- **bare-menu** Which model do you mean?

### dev-messy-07: SE elec wind EU27 WWH

- Wanted: EU wind electricity in jargon
- Got (1923 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Wind or Capacity|Electricity|Wind
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-sure turn 1/4: what will global warming be in 2050 under current policies?

- Wanted: A figure near 1.8 degrees
- Got (1666 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Temperature|Global Mean
- **numeric** no stated number lies in 1.78 to 1.83 °C
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-model-then-data turn 3/4: show its global emissions

- Wanted: MUSE world emissions
- Got (4 ms): MUSE is a partial equilibrium global integrated assessment model. It uses an agent-based modelling approach to model each sector of the energy system. 
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD
- **filter-modelName** got nothing; wanted /muse/
- **same-reply-twice** 

### dev-chat-frustrated turn 4/4: just tell me wind and solar in TWh

- Wanted: EU wind and solar figures
- Got (1642 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** wind
- **mentions** solar
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (3059 ms): What would you like to change in your chart?
- **act** not trust
- **asks-back** What would you like to change in your chart?
- **mentions** model
- **mentions** assum / structure / different
- **bare-menu** What would you like to change in your chart?

### dev-chat-definition-chain turn 1/4: what is NDC_LTT

- Wanted: NDC to 2030 then long-term targets
- Got (539 ms): Which topic do you mean?
- **act** not define
- **asks-back** Which topic do you mean?
- **mentions** 2030 / ndc / pledge
- **mentions** long-term / long term
- **bare-menu** Which topic do you mean?

### dev-chat-lang-switch turn 1/3: Εκπομπές της Ελλάδας το 2030

- Wanted: Greek emissions in 2030
- Got (1498 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Greece or GRC or GR or GREECE
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-lang-switch turn 3/3: 2040

- Wanted: Greece in 2040
- Got (1452 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Greece or GRC or GR or GREECE
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-cement turn 1/3: Can cement become carbon neutral?

- Wanted: The Polish/EU cement study: net negative by 2050 with capture
- Got (1413 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not study
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** cement
- **mentions** captur / net-negative / net negative
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-ambiguous-region turn 3/3: ok then Turkey

- Wanted: Turkish emissions
- Got (984 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data
- **generic** says what it can do instead of answering
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Turkey or TUR
- **same-reply-twice** 

### dev-chat-deep-method turn 1/3: How do the current policies scenarios extend after 2030?

- Wanted: Constant emission intensity or carbon price
- Got (1011 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not trust or study
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** 2030
- **mentions** intensity / carbon price
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-two-models turn 1/3: GCAM or TIAM for my study on EU transport?

- Wanted: What each is good at for transport
- Got (1088 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not model or models
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** gcam
- **mentions** tiam
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-compare-scenarios-02: How much difference do the climate pledges make?

- Wanted: Emissions or warming with pledges compared with current policies
- Got (813 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data
- **generic** says what it can do instead of answering
- **mentions** ndc / pledge
- **mentions** current polic

### dev-study-finding-10: is green iron trade worth it?

- Wanted: Saves 2.2 to 3.9% of steel production cost; 12 to 21% of steel from traded iron
- Got (607 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not finding
- **generic** says what it can do instead of answering
- **mentions** steel
- **mentions** 3.9 / 2.2 / cost / 12

### dev-which-model-01: Which model can look at rooftop PV adoption by households?

- Wanted: ATOM
- Got (857 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not model or models
- **generic** says what it can do instead of answering
- **mentions** atom
- **path-missing** /models; offered none

### dev-context-01: what am I looking at?

- Wanted: Explains the study page that is open
- Got (1339 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not finding
- **generic** says what it can do instead of answering
- **mentions** steel
- **mentions** relocat / trade / eu

### dev-context-02: summarise this study

- Wanted: The Polish cement study's finding
- Got (1157 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not finding
- **generic** says what it can do instead of answering
- **mentions** cement
- **mentions** pipeline / carbon capture / infrastructure / poland

### dev-chat-upload-help turn 2/5: what columns do I need

- Wanted: Model, Scenario, Region, Variable, Unit and years
- Got (495 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **generic** says what it can do instead of answering
- **mentions** scenario
- **mentions** region
- **mentions** unit

### dev-chat-france-nuclear turn 2/4: and renewables?

- Wanted: French renewables, solar or wind
- Got (1737 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data
- **generic** says what it can do instead of answering
- **filter-region** got nothing; wanted France or FRA or FR
- **mentions** solar / wind / renewable

### dev-chat-brazil turn 2/3: and farmland

- Wanted: Cropland in Brazil
- Got (2532 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data
- **generic** says what it can do instead of answering
- **filter-region** got nothing; wanted Brazil or BRA
- **mentions** cropland / crop / agricult / farm

### dev-chat-compare-then-chart turn 2/3: just the median

- Wanted: One line per scenario
- Got (1044 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data
- **generic** says what it can do instead of answering
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD

### dev-compare-regions-03: Where will solar grow faster, India or China?

- Wanted: Compares the growth in both
- Got (chart, 1580 ms): Capacity Additions|Electricity|Solar in IND, 2005–2100: 2 series from gcam and Current policies (PR_CurPol_CP), NDC pledges (PR_NDC_CP). Not named, so assumed: the “Where is the world headed?” study, the study's main scenarios. Type a change, such as a model, scenario or “2030 to 2050”.
- **filter-variable** got Capacity Additions|Electricity|Solar; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **mentions** india
- **mentions** china
- **raw-code** Capacity Additions|Electricity
- **type-a-change** 

### dev-target-07: is fit for 55 achieved in the scenarios

- Wanted: Whether the EU reaches 55% below 1990 by 2030, or which studies look at it
- Got (1112 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data or study or studies
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** 55
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-target-08: will Germany be climate neutral by 2045?

- Wanted: No under current policies: German emissions remain in 2045 or 2050
- Got (1135 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** /\b(no|not|remain|still|above|short)\b/
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-rank-04: what's the biggest source of electricity in the EU in 2050

- Wanted: Names the leading technology
- Got (1181 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **numeric** expected wind or solar or nuclear to be named as the max
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-rank-06: which sector cuts emissions the least in the EU?

- Wanted: Names the sector that falls least
- Got (1254 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** transport / industry / building / residential / power / electricity
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-why-differ-01: why do models give different answers?

- Wanted: Different structure, assumptions, data; a spread is normal
- Got (1311 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not trust
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** assum / structure / input / represent / paradigm / method
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (1266 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not trust
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** range / spread / none / no single / assum
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-why-differ-04: If scientists all use the same data why isn't there one answer

- Wanted: Plain-language reason models differ
- Got (1191 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not trust
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** model / assum
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-study-finding-02: main findings of 'EU path to net zero'

- Wanted: Power supply cuts most, decarbonised power sector, differing routes
- Got (1493 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not finding
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** power / energy supply / energy-supply / renewable / nuclear
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-study-content-05: What years does the world headed study run to?

- Wanted: 2100
- Got (1298 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not study or data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** 2100
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-which-tool-03: where can i compare countries' climate pledges

- Wanted: NDC explorer tools or Climate Watch
- Got (1586 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not tools or studies
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** ndc / climate watch / climate action tracker / pledge
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-trust-01: can I trust these numbers?

- Wanted: Projections from models, depend on assumptions, use ranges
- Got (1473 ms): Which region do you mean? These are the closest matches; search for others.
- **act** not trust
- **asks-back** Which region do you mean? These are the closest matches; search for others.
- **mentions** assum / projection / scenario / not forecast / range
- **bare-menu** Which region do you mean? These are the closest matches; search for others.

### dev-trust-03: how reliable are projections to 2100

- Wanted: Uncertainty grows; use ranges
- Got (1446 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not trust
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** uncertain / range / assum / not forecast
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-method-01: How are the scenarios harmonised between models?

- Wanted: Common socio-economic and technology inputs and where to read more
- Got (1596 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not trust
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** harmoni / common / same / align
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-method-03: how was the temperature calculated?

- Wanted: By a climate emulator or module in the study, or says it is not recorded
- Got (1396 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not trust or study or unavailable
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** climate / temperature / warming
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-method-04: What is index decomposition analysis?

- Wanted: Splits emission changes into activity, efficiency and intensity
- Got (567 ms): Which topic do you mean?
- **act** not define or study
- **asks-back** Which topic do you mean?
- **mentions** decompos / split / factor / driver
- **bare-menu** Which topic do you mean?

### dev-cite-download-04: am I allowed to use your charts in an article? licence?

- Wanted: What is known about licence, cite the study, contact for permission
- Got (1609 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not about or unavailable
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** licen / cite / contact / credit / permission
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-studio-02: can i upload my own csv to plot it

- Wanted: Yes: the builder takes an uploaded file or pasted data
- Got (1585 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not howto
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** upload / file / paste
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-studio-03: How do I share a chart board with a colleague?

- Wanted: Folder or board can be shared with a link; public folder
- Got (1447 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not howto
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** share / link / public
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-upload-04: I assigned my batch but the study page doesn't show it

- Wanted: Check the study panel; filters refresh every 30 minutes
- Got (1840 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not howto
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** 30 min / study panel / workspace code
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-contact-02: I found an error in the data, who do I tell?

- Wanted: Contact page, data quality issue
- Got (2204 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not page or about or howto or study or studies or tools or models or model
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **path-missing** /contact; offered none
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-about-03: who pays for this? is it EU funded

- Wanted: EU Horizon 2020 and Horizon Europe
- Got (1909 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not about
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** horizon / european / eu-funded / eu 
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-page-05: I want to see the data stories

- Wanted: Data stories or insights
- Got (2491 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not page or about or howto or study or studies or tools or models or model
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **path-missing** /datastories; offered none
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-context-04: same but for solar

- Wanted: Solar for the EU, from the open chart
- Got (2079 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-context-05: who made this model?

- Wanted: BC3 or the institute of the open model page: Fraunhofer ISI for ALADIN
- Got (1110 ms): Which model do you mean?
- **act** not model
- **asks-back** Which model do you mean?
- **mentions** fraunhofer
- **bare-menu** Which model do you mean?

### dev-context-06: what is this page for

- Wanted: Explains the application library
- Got (1038 ms): Which topic do you mean?
- **act** not about or tools or page
- **asks-back** Which topic do you mean?
- **mentions** tool / app / librar
- **bare-menu** Which topic do you mean?

### dev-unavailable-03: emissions of Monaco

- Wanted: No results for Monaco; offers France or the EU
- Got (2061 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not unavailable
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** monaco
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-unavailable-04: show me POLES results for Japan

- Wanted: POLES is documented but has no results here; offers models that do
- Got (2158 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not unavailable
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** poles
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-messy-05: emissions

- Wanted: World emissions as a sensible start, saying what was assumed
- Got (2029 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-messy-06: Germany

- Wanted: Something useful about Germany: headline results or studies
- Got (1821 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data or studies or study
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** germany
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-messy-08: windmills in europe??

- Wanted: EU wind capacity or generation
- Got (1738 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Wind or Capacity|Electricity|Wind
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-simpler turn 3/4: can you give an example of one

- Wanted: Names a model, such as GCAM
- Got (2151 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not model or models or define
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** gcam / tiam / muse / prometheus / nemesis / e3me / gemini
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-greek-plan turn 2/5: what did the first one find?

- Wanted: The finding of the first study listed
- Got (973 ms): Which page are you looking for?
- **act** not finding
- **asks-back** Which page are you looking for?
- **mentions** solar / capacity / citizen / decentrali / pv / invest
- **bare-menu** Which page are you looking for?

### dev-chat-steel turn 1/4: do you have anything on steel in europe

- Wanted: Steel studies
- Got (1068 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not studies or study
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** steel
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-chart-context turn 2/3: add Germany

- Wanted: EU and Germany, or says the study has no Germany
- Got (1111 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data or unavailable
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** germany
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-years turn 4/4: what are the units

- Wanted: Names the unit: GW or EJ a year
- Got (1504 ms): Which topic do you mean?
- **act** not data or define
- **asks-back** Which topic do you mean?
- **mentions** gw / gigawatt / ej / exajoule / twh
- **bare-menu** Which topic do you mean?

### dev-chat-tools-refine turn 4/4: ok and something about emissions of cities

- Wanted: City emission tools
- Got (1411 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not tools
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** cities / city / environmental insights / openghgmap
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-journalist-deadline turn 2/4: which scenario is the worst

- Wanted: Names the scenario
- Got (1972 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** baseline / current polic / ndc
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-cancel turn 1/3: show me emissions for japan

- Wanted: Japanese emissions
- Got (1190 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-cancel turn 3/3: what models are from Imperial College

- Wanted: MUSE, TIAM (Grantham) or CLEWs-EU
- Got (1017 ms): Which model do you mean?
- **act** not model or models
- **asks-back** Which model do you mean?
- **mentions** muse / tiam / clews
- **bare-menu** Which model do you mean?

### dev-chat-net-zero-europe turn 1/3: Which scenarios get the EU to net zero?

- Wanted: The net-zero scenarios of EU path to net zero, and others
- Got (1316 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data or study or studies
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** net zero / net-zero
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (829 ms): Which model do you mean?
- **act** not model or study
- **asks-back** Which model do you mean?
- **mentions** itom
- **bare-menu** Which model do you mean?

### dev-chat-who-are-you turn 3/3: ok, how much will solar cost

- Wanted: Capital cost of solar, or not held for a named place
- Got (1206 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data or unavailable
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** solar
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-jobs turn 3/3: which model says that

- Wanted: Names models
- Got (858 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data or model
- **generic** says what it can do instead of answering
- **mentions** e3me / nemesis / gemini
- **same-reply-twice** 

### dev-chat-deep-method turn 3/3: where can I read the full paper

- Wanted: A link to the paper or the study's documents
- Got (707 ms): Which page are you looking for?
- **act** not study or page or about
- **asks-back** Which page are you looking for?
- **mentions** paper / doi / documents / journal / publication
- **bare-menu** Which page are you looking for?

### dev-chat-price-lay turn 1/3: will electricity get more expensive in europe

- Wanted: EU electricity price, or carbon price, or not held
- Got (1148 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not data or unavailable
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** price / cost
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-chat-compare-then-chart turn 3/3: how do I save this chart

- Wanted: Open it in the Studio and save it in a folder
- Got (957 ms): Which variable do you mean? These are the closest matches; search for others.
- **act** not howto
- **asks-back** Which variable do you mean? These are the closest matches; search for others.
- **mentions** save / folder / studio
- **bare-menu** Which variable do you mean? These are the closest matches; search for others.

### dev-study-finding-03: what does the research say about financing costs and climate targets?

- Wanted: The cost of capital study
- Got (516 ms): So far: topic Cost of capital or Investment & finance. Which sector do you work on?
- **act** not finding
- **asks-back** So far: topic Cost of capital or Investment & finance. Which sector do you work 
- **path-missing** /results/iam-compact/cost-of-capital-evolution; offered none

### dev-study-finding-06: does switching to reusable bottles reduce plastic

- Wanted: Counterintuitive: reuse raises tonnage of PET unless packaging is reduced; virgin PET can fall by a third
- Got (579 ms): Open this page on IAMPARIS.
- **act** not finding
- **mentions** PET / plastic
- **mentions** reus

### dev-which-study-09: whats the newest research about energy security

- Wanted: Resilience related studies
- Got (412 ms): So far: topic Resilience & security. Which sector do you work on?
- **act** not studies
- **asks-back** So far: topic Resilience & security. Which sector do you work on?
- **path-missing** /results; offered none

### dev-define-07: AFOLU??

- Wanted: Agriculture, forestry and other land use
- Got (611 ms): Open this page on IAMPARIS.
- **act** not define
- **mentions** agriculture
- **mentions** forest

### dev-upload-03: upload fails with 'Invalid Sheet Count'

- Wanted: The workbook has more than one sheet; keep only one
- Got (691 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **generic** says what it can do instead of answering
- **mentions** sheet
- **mentions** one / single / only

### dev-about-06: which projects share the platform

- Wanted: Names several projects
- Got (4 ms): 1 tool in the Application Library matches “project”, “share”. Each opens its library page. Describe what you need differently, or name a tool.
- **act** answered with a list of tools
- **mentions** iam compact
- **mentions** enclude / diamond / transience / decipher

### dev-messy-04: how bad is it going to get

- Wanted: Plain answer on warming or emissions, saying what was assumed
- Got (1183 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data or clarify
- **generic** says what it can do instead of answering
- **mentions** warm / temperature / emission / °c

### dev-chat-simpler turn 4/4: who made it?

- Wanted: The institute of that model
- Got (2132 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not model
- **generic** says what it can do instead of answering
- **mentions** institute / university / econometrics / grantham / e3modelling / seureco / develop

### dev-chat-transport turn 3/4: how much of that is electric cars

- Wanted: Not broken down that way, or electricity use in transport
- Got (1914 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not unavailable or data
- **generic** says what it can do instead of answering
- **mentions** electric

### dev-chat-jobs turn 2/3: does it go up or down

- Wanted: Direction, models differ
- Got (1684 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **act** not data
- **generic** says what it can do instead of answering
- **mentions** /fall|lower|declin|drop|rise|higher|increase|grow|up|down|stable|differ/

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (1428 ms): Open this page on IAMPARIS.
- **act** not study or data or trust
- **mentions** intensity
- **mentions** price

### dev-chat-covid turn 2/3: how many jobs

- Wanted: Job-years from the study
- Got (1076 ms): I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.
- **generic** says what it can do instead of answering
- **mentions** job
- **mentions** /\d/

### dev-number-17: what is the US projected to emit in 2050 with current policies

- Wanted: US CO2 in 2050 under current policies
- Got (chart, 1453 ms): Emissions|CO2 in World, 2050: 4 series from 4 models and Current policies (PR_CurPol_CP). Not named, so assumed: the “Where is the world headed?” study, World, all models with data. Type a change, such as a model, scenario or “2030 to 2050”.
- **filter-region** got World; wanted USA or USA or United_States
- **numeric** no stated number lies in 3071 to 4258 Mt CO2/yr
- **raw-code** Emissions|CO2 in World
- **type-a-change** 

### dev-number-19: global steel production 2050

- Wanted: World steel production in 2050
- Got (chart, 3931 ms): Production|Steel in EU, 2050: 3 series from GCAM 7.0 and CBAM, INDEPENDENCE, NDC pledges with long-term targets (NDC_LTT). No study has Production|Steel data for World global, so this shows EU. Not named, so assumed: EU, all scenarios with data. Type a change, such as a model, scenario or “2030 to 2050”.
- **filter-region** got EU; wanted World or WORLD
- **numeric** no stated number lies in 2773 to 2773 Mt/yr
- **raw-code** Production|Steel in EU
- **type-a-change** 

### dev-trend-02: Is the world's CO2 going up or down?

- Wanted: Says up or down, for which policies
- Got (chart, 1187 ms): Concentration|CO2 in World, 2005–2100: 2 series from gcam and Current policies (PR_CurPol_CP), NDC pledges (PR_NDC_CP). Not named, so assumed: the “Where is the world headed?” study, the study's main scenarios. Type a change, such as a model, scenario or “2030 to 2050”.
- **filter-variable** got Concentration|CO2; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **numeric** direction: 3 of 6 lines fall, 3 rise; the answer does not say so
- **raw-code** Concentration|CO2 in World
- **type-a-change** 

### dev-compare-scenarios-01: current policies vs NDC pledges global emissions 2050

- Wanted: Both scenarios with the gap
- Got (chart, 1397 ms): Emissions|CO2 in World, 2050: 4 series from 4 models and Current policies (PR_CurPol_CP). Not named, so assumed: the “Where is the world headed?” study, all models with data. Type a change, such as a model, scenario or “2030 to 2050”.
- **mentions** ndc / pledge
- **numeric** no stated number lies in 28295 to 44164 Mt CO2/yr
- **raw-code** Emissions|CO2 in World
- **type-a-change** 

### dev-compare-scenarios-05: baseline vs current policies world CO2

- Wanted: Both scenarios
- Got (chart, 1807 ms): Emissions|CO2 in World, 2010–2100: 1 series from OPEN-PROM 2.2 and EUCHN_Baseline_V3. Type a change, such as a model, scenario or “2030 to 2050”.
- **mentions** current polic
- **numeric** no stated number lies in 9080 to 9080 Mt CO2/yr
- **raw-code** Emissions|CO2 in World
- **type-a-change** 

### dev-unavailable-01: CO2 emissions of Thessaloniki in 2040

- Wanted: No city emissions; offers Greece or the ENCLUDE city study
- Got (chart, 2548 ms): Emissions|CO2 in World, 2040: 8 series from 4 models and Current policies (PR_CurPol_CP), NDC pledges (PR_NDC_CP). Not named, so assumed: the “Where is the world headed?” study, World, all models with data, the study's main scenarios. Type a change, such as a model, scenario or “2030 to 2050”.
- **act** not unavailable
- **mentions** greece / greek / power to the people / thessaloniki
- **raw-code** Emissions|CO2 in World
- **type-a-change** 

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 2873 ms): Emissions|CO2 in World, 2050: 8 series from 4 models and Current policies (PR_CurPol_CP), NDC pledges (PR_NDC_CP). Not named, so assumed: the “Where is the world headed?” study, World, all models with data, the study's main scenarios. Type a change, such as a model, scenario or “2030 to 2050”.
- **filter-region** got World; wanted EU or EU27 or EU28 or EU-27
- **numeric** no stated number lies in 1118 to 2359 Mt CO2/yr
- **raw-code** Emissions|CO2 in World
- **type-a-change** 

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (chart, 2536 ms): Capacity Additions|Electricity|Solar in EU, 2050: 1 series from GCAM-PR 5.3 and Current policies (PR_WWH_CP). Not named, so assumed: the “Where is the EU headed?” study. Type a change, such as a model, scenario or “2030 to 2050”.
- **filter-variable** got Capacity Additions|Electricity|Solar; wanted Secondary Energy|Electricity|Solar or Capacity|Electricity|Solar or Secondary Energy|Electricity|Solar|PV or Capacity|Electricity|Solar|PV
- **numeric** no stated number lies in 2213 to 2270 GW
- **raw-code** Capacity Additions|Electricity
- **type-a-change** 

### dev-chat-model-then-data turn 4/4: compare with GCAM

- Wanted: MUSE and GCAM
- Got (chart, 1970 ms): Capacity Additions|Electricity|Oil in World, 2005–2100: 2 series from gcam and Current policies (PR_CurPol_CP), NDC pledges (PR_NDC_CP). Not named, so assumed: the “Where is the world headed?” study, World, the study's main scenarios. Type a change, such as a model, scenario or “2030 to 2050”.
- **filter-variable** got Capacity Additions|Electricity|Oil; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **mentions** muse
- **raw-code** Capacity Additions|Electricity
- **type-a-change** 

### dev-chat-two-models turn 2/3: show both for EU transport emissions

- Wanted: Both models' EU transport CO2
- Got (chart, 609 ms): Emissions|CO2|Energy in EU, 2005–2050: 1 series from GCAM-PR 5.3 and Current policies (PR_WWH_CP). Not named, so assumed: the “Where is the EU headed?” study. Type a change, such as a model, scenario or “2030 to 2050”.
- **filter-variable** got Emissions|CO2|Energy; wanted Emissions|CO2|Energy|Demand|Transportation
- **mentions** tiam
- **raw-code** Emissions|CO2
- **type-a-change** 

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 1702 ms): Export in EU, 2015–2050: 1 series from GEMINI-E3 7.0 and Current policies (PR_WWH_CP). Not named, so assumed: all models with data. 1 model reports other units than billion US$2010/yr OR local currency and is left out. Type a change, such as a model, scenario or “2030 to 2050”.
- **act** answered with a data query
- **mentions** download / csv / studio
- **raw-code** PR_WWH_CP
- **type-a-change** 
