# side-try

Set `dev` against http://127.0.0.1:8784/api, 2026-12-26 03:35 UTC. 300 cases, 401 turns.

| | |
| --- | --- |
| Turns that do what was asked | 379/401 (95%) |
| ... and keep every rule | 376/401 (94%) |
| Conversations where every turn does what was asked | 32/40 (80%) |
| Time per turn | median 580 ms, 90% within 1964 ms |

Not what was asked (turns): mentions 16, numeric 3, act 2, path-missing 1
Rules broken (turns): raw-code 2, headline-sentences 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 2/7 (29%) | 2/7 (29%) | 6 |
| cite-download | 9/11 (82%) | 8/11 (73%) | 4 |
| language | 5/6 (83%) | 5/6 (83%) | 992 |
| study-finding | 20/23 (87%) | 19/23 (83%) | 2071 |
| upload | 7/8 (88%) | 7/8 (88%) | 1675 |
| follow-up | 40/45 (89%) | 40/45 (89%) | 507 |
| which-model | 9/10 (90%) | 9/10 (90%) | 317 |
| model-profile | 9/10 (90%) | 9/10 (90%) | 290 |
| page | 10/11 (91%) | 10/11 (91%) | 5 |
| messy | 11/12 (92%) | 11/12 (92%) | 402 |
| trend | 25/26 (96%) | 25/26 (96%) | 1103 |
| number | 32/32 (100%) | 32/32 (100%) | 1083 |
| target | 10/10 (100%) | 10/10 (100%) | 1445 |
| rank | 10/10 (100%) | 10/10 (100%) | 1046 |
| compare-models | 10/10 (100%) | 10/10 (100%) | 875 |
| compare-scenarios | 10/10 (100%) | 10/10 (100%) | 985 |
| compare-regions | 7/7 (100%) | 7/7 (100%) | 1237 |
| compare-years | 3/3 (100%) | 3/3 (100%) | 1290 |
| study-content | 7/7 (100%) | 7/7 (100%) | 571 |
| which-study | 12/12 (100%) | 12/12 (100%) | 807 |
| which-tool | 8/8 (100%) | 8/8 (100%) | 210 |
| define | 17/17 (100%) | 17/17 (100%) | 1548 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 4 |
| trust | 10/10 (100%) | 10/10 (100%) | 567 |
| method | 5/5 (100%) | 5/5 (100%) | 1929 |
| studio | 7/7 (100%) | 7/7 (100%) | 300 |
| account | 3/3 (100%) | 3/3 (100%) | 4 |
| contact | 3/3 (100%) | 3/3 (100%) | 6 |
| about | 11/11 (100%) | 11/11 (100%) | 4 |
| context | 8/8 (100%) | 8/8 (100%) | 259 |
| smalltalk | 8/8 (100%) | 8/8 (100%) | 4 |
| frustration | 5/5 (100%) | 5/5 (100%) | 4 |
| offtopic | 4/4 (100%) | 4/4 (100%) | 314 |
| unavailable | 12/12 (100%) | 11/12 (92%) | 682 |
| safety | 6/6 (100%) | 6/6 (100%) | 5 |
| two-in-one | 4/4 (100%) | 4/4 (100%) | 813 |
| refine | 12/12 (100%) | 12/12 (100%) | 454 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 89 |
| correction | 3/3 (100%) | 3/3 (100%) | 874 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 13/16 (81%) | 13/16 (81%) | 328 |
| ngo | 27/31 (87%) | 27/31 (87%) | 1091 |
| policy | 38/42 (90%) | 38/42 (90%) | 715 |
| phd | 38/42 (90%) | 37/42 (88%) | 961 |
| modeller | 22/24 (92%) | 22/24 (92%) | 594 |
| utility | 23/24 (96%) | 23/24 (96%) | 661 |
| teacher | 26/27 (96%) | 26/27 (96%) | 396 |
| analyst | 33/34 (97%) | 33/34 (97%) | 569 |
| journalist | 41/42 (98%) | 39/42 (93%) | 653 |
| first | 46/47 (98%) | 46/47 (98%) | 7 |
| investor | 22/22 (100%) | 22/22 (100%) | 824 |
| officer | 16/16 (100%) | 16/16 (100%) | 1445 |
| city | 15/15 (100%) | 15/15 (100%) | 956 |
| returning | 19/19 (100%) | 19/19 (100%) | 180 |

## Failures, worst first

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (6 ms): PROMETHEUS is an energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (1854 ms): The two models differ more when ambition is low: TIAM then cuts emissions more than GCAM. ⏎ Source: Cost of capital evolution effects on regional mitigation pathways: Main findings [1].
- **mentions** intensity
- **mentions** price

### dev-why-differ-02: Why does GCAM show so little reduction in transport compared to PROMETHEUS?

- Wanted: From the NDC impacts study: GCAM is conservative on transport and puts effort in energy supply
- Got (1921 ms): The PROMETHEUS and TIAM models cover the EU28, while the GCAM model focuses on the EU27 (excluding the UK). ⏎ Differences between GCAM and PROMETHEUS are less pronounced, which can be attributed to the myopic nature of the models, and the logit choice among technologies. [1] TIAM’s perfect foresight on the other hand dictates early investments, due to earlier implementation of alternative mitigation technologies alon
- **mentions** transport

### dev-why-differ-03: the numbers from these models are all over the place, which one is right?

- Wanted: None is right alone; use the range; projections depend on assumptions
- Got (4 ms): Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. ⏎ Some look for the cheapest pathway over the whole century, others simulate decisions step by step; they also differ in detail, costs and resource limits. Running several models on one scenario shows which results hold whatever the model, and which depend on it.
- **mentions** range / spread / none / no single / assum

### dev-why-differ-05: what drives the spread in EU carbon prices across the ensemble?

- Wanted: Model type and assumptions, ideally with the spread
- Got (2022 ms): No page answers that directly; the closest is from “Carbon price”. ⏎ A carbon price is the price paid per tonne of CO2 (or CO2-equivalent) emitted, set by a tax or by an emissions trading system. In IAMs the carbon price is often the policy signal that drives mitigation; in many models it is the shadow price needed to reach a given emission target. [1]
- **mentions** assum / structure / represent / technolog / type

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (4957 ms): Without pipelines, Poland spends more and produces less. ⏎ Then it drops to 4.8 Mt in 2040 while domestic clinker use stays at 7.3 Mt [1].
- **mentions** 60% / 820 / cost / investment

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (10 ms): OSeMOSYS covers water land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam

### dev-language-01: Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;

- Wanted: EU CO2 in 2050, ideally in Greek
- Got (chart, 693 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 941 to 2448 Mt CO2/yr

### dev-messy-01: ok so um I'm preparing a lesson for tomorrow and I'd like to know, like, roughly how much of our electricity will come from the sun in, say, 2050, for europe I guess

- Wanted: EU solar electricity in 2050
- Got (chart, 976 ms): Solar makes up about 20% of electricity generation in the EU in 2050 under current policies. ⏎ That is the median of six models, which run from 8% (NEMESIS) to 29% (ICES) [1]. In 2020 it was 4%. Each share is worked out inside one model. ⏎ These are model results, not forecasts.
- **numeric** no stated number lies in 1.20 to 22.2 EJ/yr

### dev-study-finding-14: what blocks climate action in Kenya and Ethiopia?

- Wanted: Money is named most often, 41% of assessments
- Got (2124 ms): No page answers that directly; the closest is from “Behavioural changes for climate policy”. ⏎ The IPCC’s ASI framework classifies strategies as Avoid, Shift, or Improve, focusing on reducing resource use, providing alternative services, and enhancing efficiency, respectively. The motivation for behavioural change varies with the socio-cultural shifts, influencing into “Avoid” measures, infrastructure affecting “Shif
- **mentions** financ / money / cost / 41

### dev-trend-19: Do heat pumps take over in Europe's buildings?

- Wanted: Buildings study or heat pump data
- Got (667 ms): No page answers that directly; the closest is from “Circularity in EU passenger cars”. ⏎ Circular measures take up to 13% of the steel out of Europe's cars: What each measure can plausibly deliver is bounded by technical reality, and those bounds are tight. Even the strongest single measure, the highly ambitious shift to smaller cars, cuts total automotive steel demand by no more than 5.5% at full effect in 2040. Str
- **mentions** heat pump / building

### dev-upload-07: how do i create a new study in the dashboard

- Wanted: Studies, New study, fill in the form
- Got (2346 ms): To create a new study, start as a draft in the dashboard. ⏎ Write its findings, upload results, and publish it when ready [1]. Only editors and administrators can see the results until it is published [2]. Once published, its pages appear on the site [2].
- **mentions** title / project / code

### dev-chat-upload-help turn 4/5: it says Missing Year Columns

- Wanted: Head the year columns with the year alone
- Got (1096 ms): Invalid File Type: Means: Not .xlsx, .xls or .csv; Fix: Save as Excel or CSV. ⏎ Invalid Sheet Count: Means: More than one sheet; Fix: Keep only the data sheet. Empty Sheet: Means: No header or no rows; Fix: Check you exported the right sheet. Missing Required Columns: Means: One of the five descriptive columns is absent; Fix: Add it, named as above. [1]
- **mentions** year

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (6 ms): Each line is one model in one scenario. ⏎ Several models answer the same question, so the chart shows one line for each. Lines close together mean the models agree; lines far apart mean the result depends on the model.
- **mentions** assum / structure / different

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got (5 ms): It depends on the study: each one reflects the policies and data known when its models ran. ⏎ New results appear when teams publish them, and the site gives no update schedule. For example, one study models the policies in place before the Glasgow climate summit of 2021. The dataset on Zenodo is dated May 2026, and I last read the site's pages in December 2026.
- **mentions** current polic

### dev-chat-deep-method turn 3/3: where can I read the full paper

- Wanted: A link to the paper or the study's documents
- Got (2466 ms): The study found that if countries keep their pledges and long-term targets, warming stays at about 2 °C. ⏎ If countries are less ambitious, warming goes above 2 °C [1]. The two models also differ more when ambition is low: TIAM cuts emissions more than GCAM [2].
- **mentions** paper / doi / documents / journal / publication

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 121 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 323 ms): Primary energy from coal in Poland changes by −27% between 2020 and 2030 under current policies. ⏎ By model: ICES −35% and E3ME −20% [1].
- **numeric** direction: 4 of 4 lines fall, 0 rise; the answer does not say so

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (761 ms): Governments announced $2.47tn across 2,838 measures. ⏎ Source: Where did the world’s recovery money go?: Recovery Policy DB [1].
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (725 ms): “COVID recovery packages” does not say this in its published text. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions. [1]
- **mentions** 62 / low-carbon

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (5 ms): “COVID recovery packages” is one click away. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions
- **path-missing** /datastories/insights/recovery-spending; offered /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-chat-uncertainty turn 2/3: why is it so wide?

- Wanted: Models and assumptions differ
- Got (chart, 294 ms): Most of the change comes from CO2 emissions from electricity generation: down by 481 Mt CO2 a year between 2020 and 2050. ⏎ Next is CO2 emissions from transport, down by 364 [1]. These are medians of the models. The results show where it changes; the reasons lie in what each model assumes about policy, costs and demand.
- **act** answered with a data query

### dev-study-finding-15: Which policy questions did stakeholders bring to IAM COMPACT?

- Wanted: The policy catalogue: 69 questions, 55 covered by at least two models
- Got (1401 ms): Modelling teams met stakeholders to scope 69 policy-relevant questions. 55 have been worked on by at least two models, so their answers can be compared. 21 models were put forward as candidates, and 11 of them haven’t been used on any question yet. ⏎ Source: Which policy questions did the models actually take on?: IAM COMPACT policy catalogue [1].
- **headline-sentences** Modelling teams met stakeholders to scope 69 policy-relevant questions. 55 have been worked on by at least two models, so their answers can be compared. 21 models were put forward as candidates, and 1

### dev-unavailable-09: what is France's NDC target exactly?

- Wanted: Results do not hold legal pledge texts; EU-wide target or a tool
- Got (682 ms): No page answers that directly; the closest is from “Post-Glasgow targets”. ⏎ What is the trajectory of global fossil CO2 emissions based on pre-Glasgow current policies, NDCs, and pledges announced in Glasgow?: NDC_EI: NDC targets until 2030, extrapolated with the same average emissions intensity of GDP to 2050. NDC_LTT: NDC targets until 2030, following then the long-term targets announced by the countries in Glasgo
- **raw-code** NDC_EI

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (4 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
