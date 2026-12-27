# hybrid-tune-before

Set `hybrid-tune` against http://127.0.0.1:8841/api, 2026-12-27 14:21 UTC. 68 cases, 92 turns.

| | |
| --- | --- |
| Turns that do what was asked | 68/92 (74%) |
| ... and keep every rule | 67/92 (73%) |
| Conversations where every turn does what was asked | 6/8 (75%) |
| Time per turn | median 2016 ms, 90% within 4815 ms |

Not what was asked (turns): mentions 13, act 8, not-mentions 7, filter-region 6, filter-variable 5, years 3, numeric 2
Rules broken (turns): raw-code 6

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| calculation | 2/7 (29%) | 2/7 (29%) | 4354 |
| exclusion | 3/10 (30%) | 3/10 (30%) | 2135 |
| define | 1/2 (50%) | 1/2 (50%) | 3884 |
| model-profile | 1/2 (50%) | 1/2 (50%) | 7 |
| availability | 10/17 (59%) | 10/17 (59%) | 1404 |
| no-data | 4/5 (80%) | 4/5 (80%) | 3624 |
| identity | 6/7 (86%) | 5/7 (71%) | 4511 |
| refine | 13/14 (93%) | 13/14 (93%) | 1926 |
| number | 13/13 (100%) | 13/13 (100%) | 1680 |
| trend | 5/5 (100%) | 5/5 (100%) | 1751 |
| page | 3/3 (100%) | 3/3 (100%) | 1229 |
| messy | 1/1 (100%) | 1/1 (100%) | 1978 |
| compare-scenarios | 2/2 (100%) | 2/2 (100%) | 1847 |
| follow-up | 3/3 (100%) | 3/3 (100%) | 5539 |
| why-differ | 1/1 (100%) | 1/1 (100%) | 7190 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 0/1 (0%) | 0/1 (0%) | 3884 |
| phd | 1/2 (50%) | 1/2 (50%) | 7 |
| modeller | 15/22 (68%) | 14/22 (64%) | 2489 |
| analyst | 34/48 (71%) | 34/48 (71%) | 2050 |
| journalist | 4/5 (80%) | 4/5 (80%) | 3624 |
| policy | 10/10 (100%) | 10/10 (100%) | 2016 |
| returning | 3/3 (100%) | 3/3 (100%) | 1229 |
| first | 1/1 (100%) | 1/1 (100%) | 1978 |

## Failures, worst first

### col-exclusion-08: For all models except MUSE, which has the lowest global CO2 in 2050 in the world-headed study?

- Wanted: gcam (3.346e+4, median of its scenarios), without muse, which would otherwise lead
- Got (996 ms): MUSE is used in 3 studies on IAM PARIS.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **numeric** expected gcam to be named as the min

### col-exclusion-04: In the study Where is the world headed, leaving GEMINI-E3 aside, which model has the highest global CO2 emissions in 2050?

- Wanted: e3me (3.965e+4, median of its scenarios), without gemini, which would otherwise lead
- Got (5 ms): “Where is the world headed?” has results for 11 models. ⏎ They are 42, Aladin, E3me, Eu_times, Forecast, Gcam, Gemini_e3, Ices, Muse, Nemesis and Tiam. They are read from the study's published results [1].
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **raw-code** Eu_times

### col-exclusion-06: Without MUSE, which model has the highest global carbon price in 2050 in "Where is the world headed?"

- Wanted: tiam (26.23, median of its scenarios), without muse, which would otherwise lead
- Got (4 ms): “Where is the world headed?” has results for 11 models. ⏎ They are 42, Aladin, E3me, Eu_times, Forecast, Gcam, Gemini_e3, Ices, Muse, Nemesis and Tiam. They are read from the study's published results [1].
- **act** not data
- **filter-variable** got nothing; wanted Price|Carbon
- **filter-region** got nothing; wanted World or WORLD
- **years** 2050 not covered
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **raw-code** Eu_times

### col-availability-05: In the study Where is the world headed, which models have methane emissions for the World?

- Wanted: Names the models with these results in that study: gcam, gemini
- Got (549 ms): “Where is the world headed?” has results for 11 models. ⏎ They are 42, Aladin, E3me, Eu_times, Forecast, Gcam, Gemini_e3, Ices, Muse, Nemesis and Tiam. They are read from the study's published results [1].
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov
- **raw-code** Eu_times

### col-exclusion-05: Setting aside ICES, which model shows the most nuclear electricity worldwide in 2050 in the world-headed study?

- Wanted: gcam (27.62, median of its scenarios), without ices, which would otherwise lead
- Got (2135 ms): No page answers that directly; the closest is from “Where is the world headed?”. ⏎ Where is the world headed towards based on Nationally Determined Contributions (NDCs) policies?: Levels of emissions vary between 30-34 GtCO2 in 2030 and 23-38 GtCO2 in 2050. These ranges are slightly lower than the Current Policy scenarios based on countries’ efforts to align emission policies with NDC targets, planning and implementa
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Nuclear
- **filter-region** got nothing; wanted World or WORLD
- **numeric** expected gcam to be named as the max

### col-exclusion-13: Global CO2 in 2050 in the Post-Glasgow targets study, without the baseline scenario

- Wanted: A range or figure from the policy scenarios only
- Got (9102 ms): The study shows that global CO2 emissions in 2050 would be 10-13 Gt if countries follow their Glasgow pledges post-2030 after reaching their NDC goals. ⏎ Source: Post-Glasgow targets: What is the trajectory of global fossil CO2 emissions based on pre-Glasgow current policies, NDCs, and pledges announced in Glasgow? [1].
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2
- **filter-region** got nothing; wanted World or WORLD

### col-calculation-15: How large is the spread between models for EU CO2 in 2050 in "Where is the EU headed?"

- Wanted: 1507 Mt, from 941 to 2448
- Got (5724 ms): The spread between models for EU CO2 in 2050 is about 1.0–2.35 Gt. ⏎ Source: Where is the EU headed?: Where is Europe headed towards in 2050? [1].
- **act** not data
- **mentions** /(?<![\d.,])(?:1500|1,500|1500\.0|1,500\.0|1500\.00|1,500\.00|1510|1,510|1510\.0|1,510\.0|1510\.00|1,510\.00|1507|1,507|1507\.0|1,507\.0|1507\.00|1,507\.00|1507\.3|1,507\.3|1507\.30|1,507\.30|1\.5|1\.
- **mentions** /(?<![\d.,])(?:1500|1,500|1500\.0|1,500\.0|1500\.00|1,500\.00|1510|1,510|1510\.0|1,510\.0|1510\.00|1,510\.00|1507|1,507|1507\.0|1,507\.0|1507\.00|1,507\.00|1507\.3|1,507\.3|1507\.30|1,507\.30|1\.5|1\.

### col-calculation-03: By what percentage does coal primary energy in China change between 2020 and 2050 in GCAM, scenario PR_CurPol_CP, in the world-headed study?

- Wanted: -24.6%
- Got (4777 ms): No page answers that directly; the closest is from “Where is the world headed?”. ⏎ What the data covers: The data of Where is the world headed? comes from 11 models (42, E3ME 6.1, ALADIN, E4SMA-EU-TIMES 1.0, FORECAST, GCAM, GEMINI-E3, ICES-XPS 1.0, MUSE, NEMESIS 5.0, TIAM_Grantham). Scenarios: baseline, Baseline, CP_EI, NDC_EI, NDC_LTT, NZE, PR_Baseline, PR_CurPol_CP, PR_CurPol_CPO, PR_CurPol_EI, PR_NDC_CP, PR_NDC_CP
- **act** not data
- **mentions** /(?<![\d.,])(?:25|24\.6|24\.63|24) ?(?:%|per ?cent)/
- **raw-code** CP_EI

### col-availability-07: Which models provide coal primary-energy data for China?

- Wanted: Names the models with these results: gcam, prometheus, muse, 42, e3me, gemini, ices, tiam
- Got (1041 ms): TIMES-GEO comes closest to coal primary energy data china. ⏎ The model provides a detailed account of regional energy systems, incorporating existing and future technologies across the entire energy value chain. [1]
- **mentions** /\bgcam/
- **mentions** /\bmuse\b/

### col-calculation-05: By how many percent do methane emissions in India change from 2020 to 2050 in GCAM, PR_Baseline, world-headed study?

- Wanted: 31.9%
- Got (chart, 3196 ms): India makes up about 12% of global methane emissions in 2050 under current policies. ⏎ PR_Baseline has no results for this. This study has no “world-headed study” scenario for this, so its main ones are shown. ⏎ This is what GCAM gives [1]. In 2020 it was 10%. Each share is worked out inside one model.
- **mentions** /(?<![\d.,])(?:32|31\.9|31\.90|31) ?(?:%|per ?cent)/
- **raw-code** PR_Baseline

### col-availability-01: Which models report CO2 emissions for World?

- Wanted: Names the models with these results: gcam, gemini, prometheus, muse, tiam, e3me, open-prom
- Got (673 ms): TIMES-GEO comes closest to emissions. ⏎ The model tracks the main sources of greenhouse gases from both combustion and industrial processing in the energy sector, namely carbon dioxide (CO2), methane (CH4) and nitrous oxide (N2O). [1]
- **mentions** /\bgcam/

### col-availability-10: What is the latest available year for carbon price in EU?

- Wanted: 2100; earlier in some studies
- Got (chart, 2489 ms): The carbon price in the EU rises from $6 to $126 per tonne between 2020 and 2050 under current policies, but models differ widely. ⏎ That is the median of six models [1]. Results for 2050 run from $56 (GEMINI-E3) to $669 per tonne (ICES).
- **mentions** 2100

### col-availability-17: Does GCAM report population for South Africa?

- Wanted: Yes
- Got (chart, 2740 ms): Population in Africa rises by about 63% between 2020 and 2050. ⏎ GCAM has no results for this, so these are the models that do. ⏎ GEMINI-E3 goes from 1.32 to 2.16 billion people; TIAM goes from 1.32 to 2.16 billion people [1].
- **not-mentions** /^no\b|there (is|are) no (?!sign)|does not (report|have|include)|has no\b/

### col-availability-18: Does the catalogue contain final energy in transport for South Africa under more than one scenario?

- Wanted: Yes, several scenarios (baseline, current policies, pledges)
- Got (3043 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** /\byes\b|\bhas\b|\bhave\b|\breports?\b|\bincludes?\b|\bcovers?\b|\bthere (is|are)\b|\bavailable\b|\bshows?\b/

### col-exclusion-03: Which models have EU wind capacity in "Where is the EU headed?", leaving out TIAM?

- Wanted: Names e4sma, gcam and leaves tiam out
- Got (89 ms): “Where is the EU headed?” has results for 11 models. ⏎ They are 42, ALADIN, E3ME 6.1, E4SMA-EU-TIMES 1.0, FORECAST, GCAM-PR 5.3, GEMINI-E3 7.0, ICES-XPS 1.1, MUSE, NEMESIS 5.0 and TIAM_Grantham 3.2. They are read from the study's published results [1].
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov

### col-exclusion-09: Other than GCAM, which model has the most solar electricity in the world in 2050 in the world-headed study?

- Wanted: e3me (38.90, median of its scenarios), without gcam, which would otherwise lead
- Got (chart, 3718 ms): GCAM gives the highest global solar electricity generation in 2050: 52 EJ (14,000 TWh) under current policies. ⏎ Next is E3ME with 39 EJ; GCAM is 32% higher [1]. The other four are between 17 and 32 EJ. ⏎ It is also the highest under NDC pledges.
- **not-mentions** /(?<!(?:except|excluding|excluded|excludes|exclude|without|other than|but not|not|leaving|leave|leaves|left|aside|apart from|besides|omitting|omits|ignoring|ignore|ignored|minus|no|drop|dropping|remov

### col-calculation-04: How many GW of solar capacity does GCAM add worldwide from 2030 to 2050 under PR_NDC_EI in the world-headed study?

- Wanted: 7401 (from 7217.9 to 14619)
- Got (chart, 4354 ms): Global solar capacity roughly doubles between 2030 and 2050 under NDC pledges, energy intensity, according to GCAM. ⏎ It goes from 7,220 to 14,600 GW [1].
- **mentions** /(?<![\d.,])(?:7400|7,400|7400\.0|7,400\.0|7400\.00|7,400\.00|7401|7,401|7401\.0|7,401\.0|7401\.00|7,401\.00|7401\.2|7,401\.2|7401\.20|7,401\.20|7\.4|7\.40|7\.401|7\.4012)(?!\d|[.,]\d)/

### col-calculation-07: How much does the population of India grow between 2020 and 2050 in GCAM, in millions, in the world-headed study (PR_Baseline)?

- Wanted: 276.0 (from 1384.4 to 1660.4)
- Got (chart, 2948 ms): The world has 5.7 times the population of India in 2050: 9.4 against 1.7 billion people. ⏎ Both figures come from GCAM, 1.7 billion people and 9.4 [1]. ⏎ From 2020, the world rises by 21% and India rises by 20%.
- **mentions** /(?<![\d.,])(?:276|276\.0|276\.00|276\.01|0\.276|0\.27601)(?!\d|[.,]\d)/

### col-identity-05: Explain the difference between GCAM and GCAM-PR.

- Wanted: GCAM-PR is the version of GCAM used in PARIS REINFORCE; not the same version, and says so or says what is not recorded
- Got (2493 ms): The model page of GCAM does not say. ⏎ GCAM is a dynamic-recursive model with technology-rich representations of the economy, energy sector, land use and water linked to a climate model that can be used to explore climate change mitigation policies including carbon taxes, carbon trading, regulations and accelerated deployment of energy technology. [1]
- **mentions** /gcam-pr/

### col-no-data-07: How many models cover an imaginary sector called moon mining?

- Wanted: None
- Got (1608 ms): IAM PARIS documents 70 models. ⏎ The largest groups are Energy System (8), Sectoral Focus (4) and General Equilibrium (4). These four appear in many of the studies.
- **act** not unavailable

### col-define-02: What is the difference between installed capacity and electricity generation?

- Wanted: Capacity is what plants could produce at most (GW); generation is what they do produce over a year (TWh, EJ)
- Got (3884 ms): Secondary energy is energy produced by converting primary energy, such as electricity, refined fuels, hydrogen or district heat. ⏎ In IAM PARIS, “electricity generation” is electricity generation, usually in EJ/yr. [1]
- **mentions** /\bgw\b|gigawatt|maximum|could|power/

### col-model-profile-04: is REMIND a general equilibrium model?

- Wanted: REMIND couples a macro-economic growth model (Ramsey type) with an energy system; answers yes or no with that
- Got (5 ms): REMIND is not among the 70 models documented here. ⏎ REMIND-MFA mentions it on its page.
- **mentions** /equilibrium|growth|macro|optimi/

### col-chat-solar-wind turn 4/4: Which models produced those values?

- Wanted: EU-TIMES and NEMESIS, or OPEN-PROM
- Got (4815 ms): 42 comes closest to produced. ⏎ For example, how much natural gas is needed to produce 1 kWh of electricity; how many litres of diesel are needed to drive 100 km by car; how much energy is needed to create 1 million USD of value added in the services. [1]
- **mentions** /eu[-_ ]times|e4sma/ / /\bnemesis/ / /open-prom/

### col-chat-gdp-scenarios turn 3/3: Repeat that comparison for South Africa.

- Wanted: South Africa, both scenarios
- Got (chart, 1354 ms): CO2 emissions in Africa in 2050 are about 12% lower under NDC pledges than in the baseline scenario. ⏎ Both figures come from GEMINI-E3, 2.8 billion tonnes and 2.4 [1]. ⏎ These numbers come from another study than before, “Post-Glasgow targets”, so the two answers do not have to match.
- **filter-region** got AFR, AFR, Africa; wanted ZAF or South Africa

### col-identity-08: Describe PRIMES-Buildings.

- Wanted: PRIMES-Buildings, the building-sector model used in Buildings Transformation (it has no page in the model catalogue)
- Got (7686 ms): PRIMES-Buildings is the model used for the Buildings Transformation data. ⏎ It covers 101 variables, runs from 2010 to 2070, and focuses on the EU27noUK region [1]. It has eight scenarios: Baseline, Baseline_HP, Decarb_HE, DECARB_HELEC, decarb_helec_ets, DECARB_HP_HE, DECARB_HP_HELEC, DECARB_HP_HELEC_ETS [1].
- **raw-code** Baseline_HP
