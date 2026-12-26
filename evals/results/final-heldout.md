# final-heldout

**Held-out results. Whoever writes or tunes the assistant reads the totals the runner prints, not this file.**

Set `heldout` against http://127.0.0.1:8797/api, 2026-12-26 04:04 UTC. 144 cases, 183 turns.

| | |
| --- | --- |
| Turns that do what was asked | 139/183 (76%) |
| ... and keep every rule | 131/183 (72%) |
| Conversations where every turn does what was asked | 9/20 (45%) |
| Time per turn | median 768 ms, 90% within 2511 ms |

Not what was asked (turns): mentions 27, act 12, filter-variable 7, filter-region 6, numeric 5, path-missing 3, years 1, filter-scenario 1, chart 1
Rules broken (turns): raw-code 7, em-dash 2

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| cite-download | 1/5 (20%) | 0/5 (0%) | 109 |
| why-differ | 1/3 (33%) | 1/3 (33%) | 2042 |
| method | 1/3 (33%) | 1/3 (33%) | 976 |
| upload | 2/5 (40%) | 2/5 (40%) | 1348 |
| which-model | 3/6 (50%) | 3/6 (50%) | 773 |
| contact | 1/2 (50%) | 1/2 (50%) | 2095 |
| two-in-one | 1/2 (50%) | 1/2 (50%) | 683 |
| messy | 4/8 (50%) | 4/8 (50%) | 633 |
| study-finding | 5/9 (56%) | 4/9 (44%) | 1470 |
| which-tool | 3/5 (60%) | 3/5 (60%) | 427 |
| refine | 2/3 (67%) | 2/3 (67%) | 1518 |
| target | 3/4 (75%) | 3/4 (75%) | 934 |
| rank | 3/4 (75%) | 3/4 (75%) | 860 |
| trust | 6/8 (75%) | 6/8 (75%) | 1000 |
| correction | 3/4 (75%) | 3/4 (75%) | 731 |
| trend | 7/9 (78%) | 7/9 (78%) | 629 |
| define | 7/9 (78%) | 6/9 (67%) | 1845 |
| number | 11/14 (79%) | 11/14 (79%) | 825 |
| compare-scenarios | 4/5 (80%) | 3/5 (60%) | 924 |
| about | 4/5 (80%) | 4/5 (80%) | 1820 |
| unavailable | 4/5 (80%) | 4/5 (80%) | 789 |
| study-content | 5/6 (83%) | 5/6 (83%) | 590 |
| which-study | 6/7 (86%) | 6/7 (86%) | 585 |
| compare-models | 4/4 (100%) | 4/4 (100%) | 782 |
| compare-regions | 6/6 (100%) | 6/6 (100%) | 806 |
| compare-years | 1/1 (100%) | 1/1 (100%) | 1302 |
| model-profile | 5/5 (100%) | 5/5 (100%) | 2409 |
| read-chart | 3/3 (100%) | 3/3 (100%) | 856 |
| studio | 3/3 (100%) | 3/3 (100%) | 1027 |
| account | 1/1 (100%) | 1/1 (100%) | 4 |
| page | 3/3 (100%) | 2/3 (67%) | 4 |
| context | 4/4 (100%) | 2/4 (50%) | 547 |
| smalltalk | 2/2 (100%) | 2/2 (100%) | 4 |
| frustration | 1/1 (100%) | 1/1 (100%) | 249 |
| offtopic | 2/2 (100%) | 2/2 (100%) | 348 |
| safety | 2/2 (100%) | 2/2 (100%) | 128 |
| language | 4/4 (100%) | 4/4 (100%) | 1020 |
| follow-up | 10/10 (100%) | 9/10 (90%) | 575 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 2809 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| teacher | 5/13 (38%) | 5/13 (38%) | 697 |
| partner | 4/8 (50%) | 4/8 (50%) | 2095 |
| phd | 12/18 (67%) | 8/18 (44%) | 773 |
| officer | 4/6 (67%) | 4/6 (67%) | 2211 |
| journalist | 12/17 (71%) | 11/17 (65%) | 720 |
| modeller | 8/11 (73%) | 8/11 (73%) | 509 |
| utility | 11/14 (79%) | 11/14 (79%) | 733 |
| ngo | 16/20 (80%) | 15/20 (75%) | 1103 |
| policy | 14/17 (82%) | 13/17 (76%) | 970 |
| returning | 5/6 (83%) | 5/6 (83%) | 372 |
| city | 7/8 (88%) | 7/8 (88%) | 789 |
| analyst | 15/17 (88%) | 15/17 (88%) | 615 |
| investor | 12/13 (92%) | 11/13 (85%) | 696 |
| first | 14/15 (93%) | 14/15 (93%) | 545 |

## Failures, worst first

### held-trend-01: Is America cleaning up its act?

- Wanted: Direction of US emissions with figures
- Got (252 ms): That is outside what I can help with. ⏎ I answer questions about climate and energy models, their results and this website.
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted USA or USA or United_States
- **years** 2050 not covered
- **numeric** direction: 136 of 148 lines fall, 10 rise; the answer does not say so

### held-number-01: Japan carbon emissions by mid-century?

- Wanted: Japanese CO2 in 2050
- Got (1340 ms): No page answers that directly; the closest is from “EU path to net zero”. ⏎ The European Union (EU) has recently adopted the “Fit for 55” policy package that aims to achieve 55% emissions cuts in 2030, compared with 1990. [1]
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted Japan or JPN
- **numeric** no stated number lies in -60.8 to 1192 Mt CO2/yr

### held-chat-coal-asia turn 2/3: what if it honours its pledge

- Wanted: With the NDC scenario
- Got (924 ms): If countries keep their national pledges (NDCs), emissions are slightly lower than under current policies, and so is the temperature in 2100. ⏎ Source: Where is the world headed?: Main findings [1].
- **act** not data
- **filter-variable** got nothing; wanted Primary Energy|Coal or Capacity|Electricity|Coal or Secondary Energy|Electricity|Coal or Final Energy|Solids|Coal
- **filter-region** got nothing; wanted Indonesia or IDN
- **filter-scenario** got nothing; wanted /ndc|pledge/

### held-which-tool-04: database of climate policies by country

- Wanted: Climate Policy Database, Climate Policy Radar
- Got (351 ms): 6 studies are about climate policies; start with “Post-Glasgow targets”. ⏎ Picked by what they write about. A global analysis of pre-Glasgow policies, NDCs, and net-zero targets with a focus on regional feasibilities
- **act** not tools
- **mentions** climate policy database / climate policy radar / climate watch
- **path-missing** /application_library; offered /results, /results/paris-reinforce/post-glasgow-targets/policy_questions, /results/paris-reinforce/where-is-the-eu-headed/policy_questions

### held-messy-03: so, uh, my students asked me whether like Africa is going to emit more in the future, any idea?

- Wanted: African emissions, rising
- Got (626 ms): That is outside what I can help with. ⏎ I answer questions about climate and energy models, their results and this website.
- **act** not data
- **mentions** africa
- **mentions** /rise|grow|increas|more|up|higher/

### held-chat-tool-to-data turn 2/2: not a tool, I want your own data on nuclear plants in the EU

- Wanted: EU nuclear capacity
- Got (3360 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **filter-variable** got nothing; wanted Secondary Energy|Electricity|Nuclear or Capacity|Electricity|Nuclear
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### held-upload-03: what can an editor do versus an admin

- Wanted: The roles table
- Got (1348 ms): A workspaces row with the title, address, code, description, and links to the project and models. ⏎ For each page you ticked: a page (page_policy or page_harmonization) holding one text block of starter headings (the question, the key findings, how it was done) to write under. [1]
- **mentions** editor
- **mentions** administrator
- **raw-code** page_policy

### held-trust-01: Would you base a law on these results?

- Wanted: What the results are good for and their limits
- Got (1404 ms): This opens “Results”. ⏎ The button opens it.
- **act** not trust
- **mentions** scenario / range / assum / not forecast / uncertain

### held-method-01: What does 'constant emission intensity after 2030' mean?

- Wanted: Emissions per unit of GDP keep falling at the same rate
- Got (2511 ms): No page answers that directly; the closest is from “Global impacts of NDCs”. ⏎ Introduction: Methodology: These NDC targets are applied on top of current policies (CP) modelled in the previous scenario; in regions where current policies overachieve on the mitigation targets in NDCs, no additional emission constraints are applied. [1]
- **mentions** gdp / economic
- **mentions** rate / same / constant

### held-define-02: CO2 equivalent, meaning?

- Wanted: Other gases expressed as the CO2 with the same warming effect
- Got (786 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** warming / effect
- **mentions** gas

### held-messy-05: FE|Transp EU PR_WWH_CP all models

- Wanted: EU transport final energy for all models
- Got (381 ms): EU MFA and OPEN-PROM are documented as much the same kind of model. ⏎ Their model pages have the details [1].
- **filter-variable** got nothing; wanted Final Energy|Transportation
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### held-chat-lesson turn 2/3: show me one chart they'd understand

- Wanted: A simple chart
- Got (3629 ms): “Decarbonization potentials of energy citizens: Model application II: Power sector capacity buildout based on electricity consumption patterns of different energy citizen clusters in the housing and mobility sectors in Greece” on energy citizens in Greece shows that different clusters of households and mobility patterns have varying electricity demands, which can be used to design targeted decarbonization strategies.
- **act** not data
- **chart** no chart

### held-chat-price-models turn 3/3: leave it out

- Wanted: The same without ICES
- Got (2190 ms): ICES-XPS 1.0 is a general equilibrium model developed by CMCC. ⏎ ICES is a recursive-dynamic computational general equilibrium model. The model describes a stylised world economy where agents optimise their choices (rational agents maximising profit and utility; perfect competition), markets are interconnected by input-output relations in each country and by international trade across countries. [1]
- **filter-variable** got nothing; wanted Price|Carbon
- **filter-region** got nothing; wanted EU or EU27 or EU28 or EU-27

### held-chat-harmonised turn 1/3: why does post-glasgow have scenarios with |Harmonized at the end

- Wanted: Adjusted to common base-year data
- Got (976 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** harmoni
- **mentions** base / common / histor / same

### held-number-04: global N2O 2050

- Wanted: World nitrous oxide in 2050
- Got (chart, 864 ms): Global nitrous oxide emissions are between 13 and 15 million tonnes in 2050 under current policies. ⏎ GCAM gives the higher figure and GEMINI-E3 the lower [1]. ⏎ Under NDC pledges the two give 12 to 14 million tonnes.
- **numeric** no stated number lies in 12207 to 14688 kt N2O/yr

### held-trend-07: are the Chinese building lots of solar panels in the coming years

- Wanted: Chinese solar grows
- Got (chart, 568 ms): Electricity use in buildings in China grows by about 87% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 7.9 to 15 EJ a year [1]. Results for 2050 run from 4.5 (MUSE) to 20 EJ (ICES). ⏎ Under NDC pledges the picture is almost the same.
- **filter-variable** got Final Energy|Residential and Commercial|Electricity, Final Energy|Residential and Commercial|Electricity, Electricity use in buildings; wanted Secondary Energy|Electricity|Solar or Capacity|Electr

### held-target-01: Do we manage to stop at two degrees?

- Wanted: Depends on the scenario; current policies in 2100 mostly above
- Got (chart, 644 ms): Global mean temperature rises by about 0.57 °C between 2020 and 2050 under current policies. ⏎ Across five models, the median goes from 1.24 to 1.81 °C [1]. They land close together in 2050, from 1.78 to 1.83 °C. ⏎ Under NDC pledges the picture is almost the same.
- **numeric** should say no (0 of 6 lines get there)

### held-rank-03: largest power source worldwide in 2050

- Wanted: Names the technology
- Got (chart, 860 ms): ICES gives the highest global electricity generation in 2050: 291 EJ (81,000 TWh) under current policies. ⏎ Next is GEMINI-E3 with 203 EJ; ICES is 43% higher [1]. The other four are between 99 and 198 EJ. ⏎ It is also the highest under NDC pledges.
- **numeric** expected coal or solar or gas to be named as the max

### held-why-differ-01: Two models, two totally different results for hydrogen. How come?

- Wanted: Reasons models differ
- Got (2601 ms): The two models (GEMINI-E3 and ICES) show a loss of GDP compared with no policy, while NEMESIS shows almost no effect and E3ME shows a gain. ⏎ The difference comes from how each model describes the economy [1].
- **mentions** assum / structure / technolog / represent / method

### held-why-differ-02: why can't the computers just agree

- Wanted: Plain reasons
- Got (2042 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** assum / differ / structure

### held-study-finding-01: gist of the global impacts of NDCs study?

- Wanted: NDC scenarios cut emissions, more so with long-term targets
- Got (2564 ms): The study examines how Nationally Determined Contributions (NDCs) and Long-Term Targets (LTTs) can help achieve ambitious climate goals. ⏎ Source: Global impacts of NDCs: About this study [1].
- **mentions** /reduc|lower|fall|cut/

### held-study-finding-02: lighter packaging and reuse, how much virgin plastic would that save

- Wanted: About a third of virgin PET
- Got (1726 ms): Reuse and lighter packaging go further, because less material has to be made. ⏎ Source: Circularity in EU plastic packaging: Main findings [1].
- **mentions** third / 33

### held-study-finding-05: who gave the most energy price relief after 2021

- Wanted: Germany and EU members
- Got (chart, 1519 ms): Global final energy use is about 390 EJ in 2020 under current policies. ⏎ Results are published for 2020 and 2025 but not 2021, so this uses 2020. ⏎ That is the median of six models, which run from 358 (ICES) to 450 EJ (MUSE) [1]. ⏎ Under NDC pledges the picture is almost the same.
- **mentions** germany

### held-which-study-05: something easy to read about where the planet is going

- Wanted: Where is the world headed
- Got (2412 ms): IAM PARIS is a website that shows what the planet is going to do based on climate models. ⏎ It is easy to read for anyone, including researchers, policymakers, students and journalists [2].
- **mentions** world headed / glasgow / ndcs

### held-which-tool-03: Is there something to check my IAMC file before uploading?

- Wanted: IAM results online validation or the nomenclature package
- Got (2573 ms): Yes, you can check your file before uploading by looking for unrecognized columns like Year 2050 and Notes. ⏎ The file must have a row per series and a column per year [2].
- **mentions** validation / nomenclature

### held-which-model-01: gas market modelling, which tool or model do you document

- Wanted: EGMM
- Got (803 ms): 9 tools fit; AR6 Scenario Explorer and Database is the closest match. ⏎ As part of the IPCC’s Sixth Assessment Report (AR6), authors from Working Group III on Mitigation of Climate Change undertook a comprehensive exercise to collect and assess quantitative, model-based scenarios related to the mitigation of climate change.
- **mentions** egmm / gas market

### held-which-model-03: model for energy use in buildings

- Wanted: DREEM, HEB or PRIMES-Buildings
- Got (490 ms): 29 models on IAM PARIS cover energy use in buildings, GCAM, TIAM-Grantham and MUSE among them. ⏎ These document it in most detail. The Models page shows the full coverage of each.
- **mentions** dreem / heb / forecast

### held-which-model-04: african models?

- Wanted: CLEWs Kenya and Ethiopia, OnSSET
- Got (430 ms): LEAP comes closest to for africa. ⏎ Martı́nez-Jaramillo, J. E., Arango-Aramburo, S., Álvarez-Uribe, K. C., & Jaramillo-Álvarez, P. (2017). Assessing the impacts of transport policies through energy system simulation: The case of the Medellin Metropolitan Area, Colombia. Energy Policy, 101, 101-108. doi:10.1016/j.enpol.2016.11.026. [1]
- **mentions** kenya / ethiopia / onsset / mena

### held-cite-download-01: reference for the paper on green iron

- Wanted: Bilici et al. 2024, Energy and Climate Change
- Got (707 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** bilici / energy and climate change

### held-cite-download-02: give me the raw numbers behind the EU headed study

- Wanted: The study's data page or download
- Got (3119 ms): The raw numbers come from model results, not measurements. ⏎ Each value names its model, scenario and study [1]. For measured emissions or energy use, go to official statistics [1].
- **mentions** download / data / csv

### held-cite-download-03: may I print the graphs for my class

- Wanted: What is known about licence and citing
- Got (4 ms): Start with the big picture, then let people change one thing at a time. ⏎ A chart of world emissions, the difference between two scenarios and one of the interactive tools make a good first lesson.
- **mentions** licen / cite / credit / source / contact

### held-upload-02: we need to replace a wrong value in results that are already live

- Wanted: Correct the batch in the dashboard
- Got (2312 ms): Set a field on every row. ⏎ This overwrites the field on all rows after confirmation, so it will replace the wrong value [1].
- **mentions** batch / correct / rename / edit

### held-unavailable-03: What did the EU actually emit last month?

- Wanted: Scenario results, not monitoring; points to a tool or five-year values
- Got (chart, 720 ms): CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%.
- **act** not unavailable or tools

### held-two-in-one-01: Who developed MUSE and which studies use it?

- Wanted: Grantham, and the studies
- Got (5 ms): MUSE is developed by Grantham. ⏎ From its page in the model registry [1].
- **mentions** headed / glasgow

### held-messy-02: is the planet doomed

- Wanted: Calm and factual about warming in the scenarios
- Got (633 ms): That is outside what I can help with. ⏎ I answer questions about climate and energy models, their results and this website.
- **mentions** warm / temperature / emission / °c

### held-chat-thesis turn 3/4: does it have results for South Africa

- Wanted: Yes, South Africa is a region
- Got (2442 ms): The study found that if countries keep their pledges and long-term targets, warming stays at about 2 °C. ⏎ If countries are less ambitious, warming goes above 2 °C [1]. The two models also differ more when ambition is low: TIAM cuts emissions more than GCAM [2].
- **mentions** south africa

### held-chat-dashboard turn 1/3: where do I put the logo of our project

- Wanted: Projects in the dashboard
- Got (3 ms): Write to the team through the contact page: they set up your study and your access. ⏎ Say which project, models and variables you have. With an editor account you then sign in, open Results in the dashboard and choose Upload results. [1]
- **mentions** logo

### held-chat-dashboard turn 3/3: how do I ask one

- Wanted: Contact page
- Got (2095 ms): Contact the team to create a project for you. ⏎ Source: Creating a study [1].
- **path-missing** /contact; offered /docs/creating-a-study

### held-chat-switch-back turn 2/3: what does EJ stand for

- Wanted: Exajoule
- Got (1845 ms): EJ stands for exajoules. ⏎ Source: People-centered national energy systems: How does citizen participation in the power sector’s planning and decision-making affect the capacity requirements and the resulting electricity mix of decarbonization pathways under different potential evolutions of the future? [1].
- **act** not define

### held-chat-table turn 3/3: download it

- Wanted: How to download
- Got (chart, 109 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### held-chat-press turn 1/3: I'm writing about EU climate models. Who can I interview?

- Wanted: Contact page
- Got (463 ms): 14 studies are about EU; start with “Where is the EU headed?”. ⏎ A stakeholder-driven model inter-comparison assessing where the EU is headed given its current climate policy
- **path-missing** /contact; offered /results?region=eu, /results/paris-reinforce/where-is-the-eu-headed/policy_questions, /results/paris-reinforce/index-decomposition-analysis/policy_questions

### held-chat-press turn 2/3: one key number for my headline?

- Wanted: A figure with scenario and year
- Got (501 ms): 10 models have published results for the EU: GCAM, GEMINI-E3, MUSE, NEMESIS, ALADIN, E3ME and more. ⏎ This counts results in the published studies; a model may cover the place without results here.
- **act** not data

### held-chat-harmonised turn 2/3: which should I use to compare models

- Wanted: The harmonised ones
- Got (1375 ms): IAM PARIS documents 70 models. ⏎ The largest groups are Energy System (8), Sectoral Focus (4) and General Equilibrium (4). These four appear in many of the studies.
- **mentions** harmoni

### held-chat-africa turn 2/3: what holds climate policy back there

- Wanted: Barriers page: finance, infrastructure
- Got (1103 ms): 2 studies are about climate policy barriers; start with “Behavioural changes for climate policy”. ⏎ Picked by what they write about. Leveraging the GCAM and WILLIAM IAM models to explore the economic implications of behavioral changes and social innovations, within the context of the energy transition
- **mentions** financ / money / cost / infrastructure

### held-compare-scenarios-03: steel: what does CBAM change

- Wanted: The steel relocation study's CBAM scenario
- Got (788 ms): CBAM: Short description: The CBAM scenario is identical to the NDC_LTT scenario except that it adds some core features of the carbon border adjustment mechanism that is currently introduced by the EU (European Union 2023). ⏎ Source: Implications of EU steel industry relocation: Scenario Design [1].
- **raw-code** NDC_LTT

### held-study-finding-07: net-negative cement, by when

- Wanted: 2050 with capture at every kiln
- Got (914 ms): Europe's cement emissions turn net-negative by 2050. ⏎ Source: Decarbonising the Polish cement sector: Europe's cement emissions can fall below zero — but only with capture at every kiln [1].
- **em-dash** 

### held-define-06: What is CBAM?

- Wanted: The EU's carbon border adjustment mechanism
- Got (1432 ms): CBAM: Short description: The CBAM scenario is identical to the NDC_LTT scenario except that it adds some core features of the carbon border adjustment mechanism that is currently introduced by the EU (European Union 2023). ⏎ Source: Implications of EU steel industry relocation: Scenario Design [1].
- **raw-code** NDC_LTT

### held-page-03: link to the index decomposition study

- Wanted: The study's page
- Got (1287 ms): IAM PARIS. https://iamparis.eu/results/paris-reinforce/index-decomposition-analysis/policy_questions The page states no licence for this study. ⏎ Source: Index decomposition analysis: How to cite this study [1].
- **raw-code** policy_questions

### held-context-01: give me the short version

- Wanted: The cars study in a sentence or two
- Got (597 ms): The short version for cars is that circularity works, the trade effect is real, but it is far too small to matter — and the reason why is the interesting part. ⏎ Source: Circularity in EU passenger cars: Cutting a tenth of the steel demand for Europe's cars would barely change its net steel imports [1].
- **em-dash** 

### held-context-04: how do I cite this

- Wanted: Citation of the open study
- Got (4 ms): Cite “Tech-constrained EU pathways to net zero” like this: ⏎ IAM COMPACT project (2025). Tech-constrained EU pathways to net zero. IAM PARIS. https://iamparis.eu/results/iam-compact/tech-constrained-eu-pathways-to-net-zero/policy_questions [1]
- **raw-code** policy_questions

### held-chat-coal-asia turn 3/3: which model is this from

- Wanted: Names the model
- Got (163 ms): “Where is the world headed?” has results for 11 models. ⏎ They are 42, Aladin, E3me, Eu_times, Forecast, Gcam, Gemini_e3, Ices, Muse, Nemesis and Tiam. They are read from the study's published results [1].
- **raw-code** Eu_times

### held-chat-thesis turn 4/4: cite it for me

- Wanted: The citation
- Got (4 ms): Cite “Cost of capital evolution effects on regional mitigation pathways” like this: ⏎ IAM COMPACT project (2025). Cost of capital evolution effects on regional mitigation pathways. IAM PARIS. https://iamparis.eu/results/iam-compact/cost-of-capital-evolution-effects-on-regional-mitigation-pathways/policy_questions [1]
- **raw-code** policy_questions
