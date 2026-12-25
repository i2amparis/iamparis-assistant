# truth-fixes

Set `dev` against http://127.0.0.1:8783/api, 2026-12-25 15:26 UTC. 300 cases, 401 turns.

| | |
| --- | --- |
| Turns that do what was asked | 376/401 (94%) |
| ... and keep every rule | 375/401 (94%) |
| Conversations where every turn does what was asked | 30/40 (75%) |
| Time per turn | median 1517 ms, 90% within 7392 ms |

Not what was asked (turns): mentions 18, numeric 4, act 2, filter-variable 1, path-missing 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 2/7 (29%) | 2/7 (29%) | 5 |
| study-finding | 19/23 (83%) | 19/23 (83%) | 7081 |
| language | 5/6 (83%) | 5/6 (83%) | 4946 |
| follow-up | 39/45 (87%) | 39/45 (87%) | 594 |
| upload | 7/8 (88%) | 7/8 (88%) | 9814 |
| rank | 9/10 (90%) | 9/10 (90%) | 1718 |
| compare-scenarios | 9/10 (90%) | 9/10 (90%) | 2056 |
| which-model | 9/10 (90%) | 9/10 (90%) | 2832 |
| model-profile | 9/10 (90%) | 9/10 (90%) | 989 |
| trust | 9/10 (90%) | 9/10 (90%) | 1565 |
| cite-download | 10/11 (91%) | 9/11 (82%) | 5 |
| page | 10/11 (91%) | 10/11 (91%) | 4 |
| messy | 11/12 (92%) | 11/12 (92%) | 1785 |
| number | 32/32 (100%) | 32/32 (100%) | 1516 |
| trend | 26/26 (100%) | 26/26 (100%) | 1392 |
| target | 10/10 (100%) | 10/10 (100%) | 2570 |
| compare-models | 10/10 (100%) | 10/10 (100%) | 1351 |
| compare-regions | 7/7 (100%) | 7/7 (100%) | 1610 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 2563 |
| study-content | 7/7 (100%) | 7/7 (100%) | 2425 |
| which-study | 12/12 (100%) | 12/12 (100%) | 2597 |
| which-tool | 8/8 (100%) | 8/8 (100%) | 1244 |
| define | 17/17 (100%) | 17/17 (100%) | 6139 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 4 |
| method | 5/5 (100%) | 5/5 (100%) | 18189 |
| studio | 7/7 (100%) | 7/7 (100%) | 1967 |
| account | 3/3 (100%) | 3/3 (100%) | 3 |
| contact | 3/3 (100%) | 3/3 (100%) | 4 |
| about | 11/11 (100%) | 11/11 (100%) | 4 |
| context | 8/8 (100%) | 8/8 (100%) | 252 |
| smalltalk | 8/8 (100%) | 8/8 (100%) | 3 |
| frustration | 5/5 (100%) | 5/5 (100%) | 4 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 2444 |
| unavailable | 12/12 (100%) | 12/12 (100%) | 2026 |
| safety | 6/6 (100%) | 6/6 (100%) | 4 |
| two-in-one | 4/4 (100%) | 4/4 (100%) | 3270 |
| refine | 12/12 (100%) | 12/12 (100%) | 1294 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 98 |
| correction | 3/3 (100%) | 3/3 (100%) | 2174 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 13/16 (81%) | 13/16 (81%) | 2703 |
| phd | 37/42 (88%) | 37/42 (88%) | 1734 |
| ngo | 28/31 (90%) | 28/31 (90%) | 1757 |
| policy | 38/42 (90%) | 38/42 (90%) | 1610 |
| modeller | 22/24 (92%) | 22/24 (92%) | 1464 |
| city | 14/15 (93%) | 14/15 (93%) | 2097 |
| returning | 18/19 (95%) | 18/19 (95%) | 190 |
| investor | 21/22 (95%) | 21/22 (95%) | 1658 |
| utility | 23/24 (96%) | 23/24 (96%) | 1517 |
| teacher | 26/27 (96%) | 26/27 (96%) | 1239 |
| analyst | 33/34 (97%) | 33/34 (97%) | 1747 |
| journalist | 41/42 (98%) | 40/42 (95%) | 867 |
| first | 46/47 (98%) | 46/47 (98%) | 6 |
| officer | 16/16 (100%) | 16/16 (100%) | 3120 |

## Failures, worst first

### dev-study-finding-12: chemical recycling germany oil price shock

- Wanted: Reduces exposure to oil shocks, raises costs without investment
- Got (chart, 1253 ms): The price of oil in Germany rises by about 78% between 2020 and 2050 in the “Where is the world headed, 2021” scenario. ⏎ This study has no “chemical recycling” or “stock” scenario for this, so its main ones are shown. ⏎ NEMESIS is the only model in this study that covers this, going from $12 to $21 per GJ [1]. ⏎ In the “Net zero with EU policies” scenario the picture is almost the same.
- **mentions** naphtha / exposure / resilien
- **mentions** cost / invest / competitive

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (5 ms): PROMETHEUS is an Energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-chat-switch-topic turn 4/4: which model is the highest

- Wanted: Names the model
- Got (chart, 2109 ms): EU-TIMES and E3ME share the highest CO2 emissions in the EU in 2050: 2.45 billion tonnes under current policies. ⏎ Their results for 2050 are practically the same [1]. The other four are between 0.94 and 2.3 billion tonnes.
- **filter-variable** got Emissions|CO2, Emissions|CO2, CO2 emissions; wanted Price|Carbon
- **numeric** expected ICES-XPS 1.1 to be named as the max

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (2228 ms): The two models show different results for the buildings sector: GCAM projects a 12% reduction in 2030 (relative to Current Policies) and PROMETHEUS projects a 17% reduction. ⏎ The difference comes from how each model handles energy efficiency options like building retrofits and electric heat pumps [1].
- **mentions** intensity
- **mentions** price

### dev-compare-scenarios-06: greece power mix: centralised or decentralised?

- Wanted: The ENCLUDE Greek study compares both
- Got (chart, 2212 ms): Wind is the largest of the eight in electricity generation in Greece in 2050, at 0.12 EJ (33 TWh), against 0 for nuclear. ⏎ In between: gas at 0.1, coal at 0.014 and hydropower at 0.011 EJ [1]. All figures come from E3ME.
- **mentions** decentrali

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (3099 ms): No page answers that directly; the closest is from “Global impacts of NDCs”. ⏎ Impacts of NDCs and LTTs: Buildings sector: Global CO2 emissions from buildings sector will experience a 12% reduction in the GCAM model in 2030 (in the NDC constrained scenarios relative to CP) and a more substantial 17% in PROMETHEUS due to the more holistic representation of several energy efficiency options such as building retrofits t
- **mentions** transport

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (4 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (3693 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (8853 ms): Without pipelines, Poland spends more and produces less. ⏎ Then it drops to 4.8 Mt in 2040 while domestic clinker use stays at 7.3 Mt [1].
- **mentions** 60% / 820 / cost / investment

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (7 ms): OSeMOSYS covers water and land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-trust-03: how reliable are projections to 2100

- Wanted: Uncertainty grows; use ranges
- Got (7467 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** uncertain / range / assum / not forecast

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 4417 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 941 to 2448 Mt CO2/yr

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (chart, 2480 ms): Solar makes up about 20% of electricity generation in the EU in 2050 under current policies. ⏎ That is the median of six models, which run from 8% (NEMESIS) to 29% (ICES) [1]. In 2020 it was 4%. Each share is worked out inside one model. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 1.20 to 22.2 EJ/yr

### dev-study-finding-16: is solar on your own roof worth it in Aalborg or Copenhagen?

- Wanted: Payback times from Power to the People
- Got (7498 ms): In Aalborg, home solar panels pay for themselves in 1.6 to 3.4 years. ⏎ In Copenhagen, home solar panels pay for themselves in 1.9 to 4.3 years [1].
- **mentions** payback / net metering / profit

### dev-upload-07: how do i create a new study in the dashboard

- Wanted: Studies, New study, fill in the form
- Got (10983 ms): To create a new study, start as a draft in the dashboard. ⏎ Write its findings, upload results, and publish it when ready [1]. Only editors and administrators can see the results until it is published [2]. Once published, its pages appear on the site [2].
- **mentions** title / project / code

### dev-chat-upload-help turn 5/5: ok and then how does it get on the site

- Wanted: Assign the batch to a study
- Got (9669 ms): The previous version is still online at old.i2am-paris.eu. ⏎ The footer of this site links to it [1]. If something you used there is missing here, tell the team [1].
- **mentions** assign / study

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (4 ms): Each line is one model in one scenario. ⏎ Several models answer the same question, so the chart shows one line for each. Lines close together mean the models agree; lines far apart mean the result depends on the model.
- **mentions** assum / structure / different

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got (4 ms): It depends on the study: each one reflects the policies and data known when its models ran. ⏎ New results appear when teams publish them, and the site gives no update schedule. For example, one study models the policies in place before the Glasgow climate summit of 2021. The dataset on Zenodo is dated May 2026, and I last read the site's pages in December 2026.
- **mentions** current polic

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (5 ms): No single model is best: choose by what it covers and the question you have. ⏎ The Models page shows which of 70 models cover a sector, a policy or a Sustainable Development Goal, and puts them side by side. Where several models ran the same scenario, read them together rather than picking one.
- **mentions** itom

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 96 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 264 ms): Primary energy from coal in Poland changes by −27% between 2020 and 2030 under current policies. ⏎ By model: ICES −35% and E3ME −20% [1].
- **numeric** direction: 4 of 4 lines fall, 0 rise; the answer does not say so

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (2524 ms): No page answers that directly; the closest is from “COVID recovery packages”. ⏎ Main findings: Green recovery packages that do most for jobs and emissions put over half of their money into solar power and over a tenth into onshore wind. The rest depends on the country, on whether jobs or emissions come first, and on the model. [1]
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (1757 ms): Green recovery packages put over half of their money into solar power and over a tenth into onshore wind. ⏎ Source: COVID recovery packages [1].
- **mentions** 62 / low-carbon

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (4 ms): “COVID recovery packages” is one click away. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions
- **path-missing** /datastories/insights/recovery-spending; offered /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-chat-uncertainty turn 2/3: why is it so wide?

- Wanted: Models and assumptions differ
- Got (chart, 285 ms): Most of the change comes from CO2 emissions from electricity generation: down by 481 Mt CO2 a year between 2020 and 2050. ⏎ Next is CO2 emissions from transport, down by 364 [1]. These are medians of the models. The results show where it changes; the reasons lie in what each model assumes about policy, costs and demand.
- **act** answered with a data query

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
