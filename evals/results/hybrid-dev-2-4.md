# hybrid-dev-2-4

Set `dev` against http://127.0.0.1:8934/api, 2026-12-27 15:08 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 128/141 (91%) |
| ... and keep every rule | 127/141 (90%) |
| Conversations where every turn does what was asked | 31/40 (78%) |
| Time per turn | median 1555 ms, 90% within 7026 ms |

Not what was asked (turns): mentions 9, act 3, numeric 1, path-missing 1
Rules broken (turns): raw-code 2

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 0/2 (0%) | 0/2 (0%) | 719 |
| cite-download | 2/4 (50%) | 1/4 (25%) | 154 |
| page | 4/5 (80%) | 4/5 (80%) | 7 |
| study-finding | 5/6 (83%) | 5/6 (83%) | 3520 |
| follow-up | 38/45 (84%) | 38/45 (84%) | 1204 |
| number | 10/10 (100%) | 10/10 (100%) | 3185 |
| trend | 7/7 (100%) | 7/7 (100%) | 1555 |
| refine | 12/12 (100%) | 12/12 (100%) | 2325 |
| define | 4/4 (100%) | 4/4 (100%) | 2751 |
| trust | 4/4 (100%) | 4/4 (100%) | 6701 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 95 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 4398 |
| correction | 3/3 (100%) | 3/3 (100%) | 3188 |
| which-study | 3/3 (100%) | 3/3 (100%) | 2200 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 6 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 7 |
| compare-models | 3/3 (100%) | 3/3 (100%) | 309 |
| upload | 1/1 (100%) | 1/1 (100%) | 4176 |
| compare-scenarios | 4/4 (100%) | 4/4 (100%) | 1736 |
| rank | 2/2 (100%) | 2/2 (100%) | 1853 |
| messy | 3/3 (100%) | 3/3 (100%) | 894 |
| frustration | 2/2 (100%) | 2/2 (100%) | 2409 |
| context | 1/1 (100%) | 1/1 (100%) | 157 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 2170 |
| which-model | 1/1 (100%) | 1/1 (100%) | 4800 |
| unavailable | 3/3 (100%) | 3/3 (100%) | 1336 |
| target | 1/1 (100%) | 1/1 (100%) | 15092 |
| language | 1/1 (100%) | 1/1 (100%) | 6085 |
| about | 4/4 (100%) | 4/4 (100%) | 6 |
| method | 1/1 (100%) | 1/1 (100%) | 8708 |
| studio | 1/1 (100%) | 1/1 (100%) | 9 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| phd | 5/9 (56%) | 5/9 (56%) | 1336 |
| ngo | 5/9 (56%) | 5/9 (56%) | 1413 |
| partner | 4/5 (80%) | 4/5 (80%) | 4176 |
| modeller | 6/7 (86%) | 6/7 (86%) | 309 |
| analyst | 13/14 (93%) | 13/14 (93%) | 1899 |
| policy | 14/15 (93%) | 14/15 (93%) | 1434 |
| journalist | 14/15 (93%) | 13/15 (87%) | 392 |
| utility | 12/12 (100%) | 12/12 (100%) | 2473 |
| teacher | 11/11 (100%) | 11/11 (100%) | 2751 |
| returning | 10/10 (100%) | 10/10 (100%) | 3764 |
| first | 17/17 (100%) | 17/17 (100%) | 441 |
| investor | 7/7 (100%) | 7/7 (100%) | 1555 |
| city | 4/4 (100%) | 4/4 (100%) | 6736 |
| officer | 6/6 (100%) | 6/6 (100%) | 3081 |

## Failures, worst first

### dev-chat-jobs turn 2/3: does it go up or down

- Wanted: Direction, models differ
- Got (10135 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data
- **mentions** /fall|lower|declin|drop|rise|higher|increase|grow|up|down|stable|differ/

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (3087 ms): The two models differ more when ambition is low: TIAM then cuts emissions more than GCAM. ⏎ Source: Cost of capital evolution effects on regional mitigation pathways: Main findings [1].
- **mentions** intensity
- **mentions** price

### dev-chat-deep-method turn 3/3: where can I read the full paper

- Wanted: A link to the paper or the study's documents
- Got (1503 ms): IAM PARIS. https://iamparis.eu/results/iam-compact/cost-of-capital-evolution-effects-on-regional-mitigation-pathways/policy_questions The page states no licence for this study. ⏎ Source: Cost of capital evolution effects on regional mitigation pathways: How to cite this study [1].
- **mentions** paper / doi / documents / journal / publication
- **raw-code** policy_questions

### dev-chat-upload-help turn 4/5: it says Missing Year Columns

- Wanted: Head the year columns with the year alone
- Got (10255 ms): Invalid File Type: Means: Not .xlsx, .xls or .csv; Fix: Save as Excel or CSV. ⏎ Invalid Sheet Count: Means: More than one sheet; Fix: Keep only the data sheet. Empty Sheet: Means: No header or no rows; Fix: Check you exported the right sheet. Missing Required Columns: Means: One of the five descriptive columns is absent; Fix: Add it, named as above. [1]
- **mentions** year

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (6 ms): Each line is one model in one scenario. ⏎ Several models answer the same question, so the chart shows one line for each. Lines close together mean the models agree; lines far apart mean the result depends on the model.
- **mentions** assum / structure / different

### dev-chat-cement turn 2/3: how expensive is that

- Wanted: Costs from the study or that they are not stated
- Got (13383 ms): In cement no single technology is enough: plants first change fuel, then add carbon capture in steps from about 2035. ⏎ Source: Industrial decarbonisation in the Basque Country: Main findings [1].
- **mentions** cost / invest / € / million

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (184 ms): “Industrial decarbonisation in the Basque Country” has results for one model: FORECAST-Sitesv2.0. ⏎ They are read from the study's published results [1].
- **mentions** itom

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 154 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 392 ms): Primary energy from coal in Poland changes by −27% between 2020 and 2030 under current policies. ⏎ By model: ICES −35% and E3ME −20% [1].
- **numeric** direction: 4 of 4 lines fall, 0 rise; the answer does not say so

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (1413 ms): Governments announced $2.47tn across 2,838 measures. ⏎ Source: Where did the world’s recovery money go?: Recovery Policy DB [1].
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (1617 ms): “COVID recovery packages” does not say this in its published text. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions. [1]
- **mentions** 62 / low-carbon

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (7 ms): “COVID recovery packages” is one click away. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions
- **path-missing** /datastories/insights/recovery-spending; offered /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-chat-uncertainty turn 2/3: why is it so wide?

- Wanted: Models and assumptions differ
- Got (chart, 719 ms): Most of the change comes from CO2 emissions from electricity generation: down by 481 Mt CO2 a year between 2020 and 2050. ⏎ Next is CO2 emissions from transport, down by 364 [1]. These are medians of the models. The results show where it changes; the reasons lie in what each model assumes about policy, costs and demand.
- **act** answered with a data query

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (9 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
