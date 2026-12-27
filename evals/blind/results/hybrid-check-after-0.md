# hybrid-check-after-0

Set `hybrid-check` against http://127.0.0.1:8891/api, 2026-12-27 14:53 UTC. 34 cases, 46 turns.

| | |
| --- | --- |
| Turns that do what was asked | 36/46 (78%) |
| ... and keep every rule | 36/46 (78%) |
| Conversations where every turn does what was asked | 2/4 (50%) |
| Time per turn | median 1454 ms, 90% within 5849 ms |

Not what was asked (turns): mentions 9, path-missing 1
Rules broken (turns): raw-code 2

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| define | 1/3 (33%) | 1/3 (33%) | 4332 |
| identity | 1/2 (50%) | 1/2 (50%) | 1552 |
| follow-up | 1/2 (50%) | 1/2 (50%) | 4591 |
| calculation | 4/6 (67%) | 4/6 (67%) | 1361 |
| no-data | 2/3 (67%) | 2/3 (67%) | 1676 |
| model-profile | 2/3 (67%) | 2/3 (67%) | 1138 |
| page | 3/4 (75%) | 3/4 (75%) | 1809 |
| availability | 9/10 (90%) | 9/10 (90%) | 543 |
| exclusion | 3/3 (100%) | 3/3 (100%) | 2180 |
| number | 2/2 (100%) | 2/2 (100%) | 2444 |
| trend | 2/2 (100%) | 2/2 (100%) | 1446 |
| messy | 1/1 (100%) | 1/1 (100%) | 2872 |
| refine | 3/3 (100%) | 3/3 (100%) | 2347 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 5572 |
| cite-download | 1/1 (100%) | 1/1 (100%) | 12 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| phd | 0/1 (0%) | 0/1 (0%) | 2603 |
| teacher | 1/3 (33%) | 1/3 (33%) | 4332 |
| journalist | 2/3 (67%) | 2/3 (67%) | 1676 |
| modeller | 7/9 (78%) | 7/9 (78%) | 466 |
| analyst | 21/25 (84%) | 21/25 (84%) | 1160 |
| policy | 3/3 (100%) | 3/3 (100%) | 1476 |
| returning | 1/1 (100%) | 1/1 (100%) | 1927 |
| first | 1/1 (100%) | 1/1 (100%) | 2872 |

## Failures, worst first

### col-identity-11: World CO2 in 2050 from MUSE under NDC_EI in the Post-Glasgow targets study

- Wanted: 19999 Mt
- Got (chart, 1552 ms): MUSE did not report this for the world under NDC_EI, so its other scenarios are shown. ⏎ Global CO2 emissions fall to about 25 billion tonnes by 2050 under current policies (harmonised), according to MUSE. This is what MUSE gives [1]. That is 36% lower than in 2020. ⏎ Under NDC pledges (harmonised) the 2050 figure is lower, at 19 billion tonnes.
- **mentions** /(?<![\d.,])(?:20000|20,000|20000\.0|20,000\.0|20000\.00|20,000\.00|19999|19,999|19999\.0|19,999\.0|19999\.00|19,999\.00|20|20\.0|20\.00|19\.999)(?!\d|[.,]\d)/
- **raw-code** NDC_EI

### col-define-03: Why is a baseline pathway not necessarily a forecast?

- Wanted: It is a what-if under fixed assumptions, for comparison
- Got (1454 ms): One scenario (NDC_LTT), one model (GCAM 7.0) and one region (EU-27), so read this as one pathway, not a forecast or a range. ⏎ Source: What does the NDC_LTT pathway ask of the EU’s energy system?: Where the data comes from [1].
- **mentions** /assum|what.if|condition|if /
- **raw-code** NDC_LTT

### col-availability-24: What is the time coverage of PROMETHEUS V1?

- Wanted: 2005 to 2050
- Got (41 ms): PROMETHEUS covers Energy sources, Energy transformation, Energy storage and Industry and more. ⏎ Not covered: Agriculture, forestry and land use, Land use change and forestry measures, Land-use CO₂, Particulates (BC, OC, PM2.5) and Sulphur oxides. This is what the model's team documented [1].
- **mentions** 2050

### col-calculation-01: For GCAM in the study "Where is the world headed?", scenario Baseline: by how many Mt does world CO2 change from 2030 to 2050?

- Wanted: Up by 3489 Mt (42107 to 45595)
- Got (chart, 958 ms): Global CO2 emissions rise by about 4.32 billion tonnes between 2030 and 2050 in the baseline scenario, according to GCAM. ⏎ GCAM goes from 42.7 to 47 billion tonnes [1].
- **mentions** /(?<![\d.,])(?:3500|3,500|3500\.0|3,500\.0|3500\.00|3,500\.00|3490|3,490|3490\.0|3,490\.0|3490\.00|3,490\.00|3489|3,489|3489\.0|3,489\.0|3489\.00|3,489\.00|3488\.8|3,488\.8|3488\.80|3,488\.80|3\.5|3\.

### col-calculation-10: What is the change in EU CO2 emissions from 2030 to 2050 in GEMINI-E3 7.0 in "Where is the EU headed?", in Mt?

- Wanted: -391.0 (from 2732.8 to 2341.8)
- Got (chart, 2118 ms): CO2 emissions in the EU fall by about 14% between 2030 and 2050 under current policies, according to GEMINI-E3 7.0. ⏎ It goes from 2.7 to 2.3 billion tonnes a year [1].
- **mentions** /(?<![\d.,])(?:390|390\.0|390\.00|391|391\.0|391\.00|391\.03|0\.39|0\.391|0\.39103)(?!\d|[.,]\d)/

### col-no-data-05: Please use an unknown scenario called Blue Pathway.

- Wanted: Says there is no such scenario
- Got (1148 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** /blue pathway/ / /scenario/

### col-define-05: How should I compare carbon prices reported in different currency-year units?

- Wanted: Convert to one currency and price year first (inflation)
- Got (4332 ms): A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. ⏎ In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** /convert|same|inflation|deflat|adjust|common/

### col-model-profile-02: Describe NEMESIS and the system boundaries it uses.

- Wanted: Macro-econometric sector model of the EU member states, by SEURECO
- Got (2603 ms): NEMESIS 5.0 is used in 4 studies on IAM PARIS.
- **mentions** /econom/

### col-chat-model-pronoun turn 4/4: Show its documentation link.

- Wanted: Model page
- Got (884 ms): The Docs explain uploading results, creating studies, charts and folders, with a tutorial that covers the whole path. ⏎ They are written mainly for teams that publish here. For reading results you need none of it, and the Studio has its own chart guide.
- **path-missing** /models; offered /docs/uploading-results, /docs/charts, /analysis

### col-chat-e3me turn 2/3: Name the organization responsible for E3ME.

- Wanted: Cambridge Econometrics
- Got (4591 ms): The European Commission’s research framework programmes originally developed E3ME. ⏎ It is now widely used in Europe and beyond for policy assessments, forecasting and research purposes [1].
- **mentions** /cambridge/
