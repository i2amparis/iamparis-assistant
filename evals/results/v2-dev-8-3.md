# v2-dev-8-3

Set `dev` against http://127.0.0.1:8794/api, 2026-12-25 15:36 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 129/141 (91%) |
| ... and keep every rule | 128/141 (91%) |
| Conversations where every turn does what was asked | 30/40 (75%) |
| Time per turn | median 1554 ms, 90% within 6281 ms |

Not what was asked (turns): mentions 7, numeric 2, act 2, filter-variable 1, path-missing 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 0/2 (0%) | 0/2 (0%) | 270 |
| rank | 1/2 (50%) | 1/2 (50%) | 1332 |
| cite-download | 3/4 (75%) | 2/4 (50%) | 88 |
| page | 4/5 (80%) | 4/5 (80%) | 5 |
| study-finding | 5/6 (83%) | 5/6 (83%) | 5971 |
| follow-up | 39/45 (87%) | 39/45 (87%) | 1153 |
| number | 10/10 (100%) | 10/10 (100%) | 2281 |
| trend | 7/7 (100%) | 7/7 (100%) | 2102 |
| refine | 12/12 (100%) | 12/12 (100%) | 1786 |
| define | 4/4 (100%) | 4/4 (100%) | 60 |
| trust | 4/4 (100%) | 4/4 (100%) | 5382 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 97 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 2429 |
| correction | 3/3 (100%) | 3/3 (100%) | 1554 |
| which-study | 3/3 (100%) | 3/3 (100%) | 1737 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 4 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 5 |
| compare-models | 3/3 (100%) | 3/3 (100%) | 203 |
| upload | 1/1 (100%) | 1/1 (100%) | 2930 |
| compare-scenarios | 4/4 (100%) | 4/4 (100%) | 1305 |
| messy | 3/3 (100%) | 3/3 (100%) | 371 |
| frustration | 2/2 (100%) | 2/2 (100%) | 2683 |
| context | 1/1 (100%) | 1/1 (100%) | 97 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 2262 |
| which-model | 1/1 (100%) | 1/1 (100%) | 2459 |
| unavailable | 3/3 (100%) | 3/3 (100%) | 1820 |
| target | 1/1 (100%) | 1/1 (100%) | 11413 |
| language | 1/1 (100%) | 1/1 (100%) | 4334 |
| about | 4/4 (100%) | 4/4 (100%) | 4 |
| method | 1/1 (100%) | 1/1 (100%) | 7963 |
| studio | 1/1 (100%) | 1/1 (100%) | 5 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| ngo | 6/9 (67%) | 6/9 (67%) | 2102 |
| phd | 7/9 (78%) | 7/9 (78%) | 2841 |
| partner | 4/5 (80%) | 4/5 (80%) | 2930 |
| modeller | 6/7 (86%) | 6/7 (86%) | 203 |
| returning | 9/10 (90%) | 9/10 (90%) | 1332 |
| analyst | 13/14 (93%) | 13/14 (93%) | 1349 |
| policy | 14/15 (93%) | 14/15 (93%) | 1255 |
| journalist | 14/15 (93%) | 13/15 (87%) | 275 |
| first | 16/17 (94%) | 16/17 (94%) | 200 |
| utility | 12/12 (100%) | 12/12 (100%) | 1397 |
| teacher | 11/11 (100%) | 11/11 (100%) | 1802 |
| investor | 7/7 (100%) | 7/7 (100%) | 1737 |
| city | 4/4 (100%) | 4/4 (100%) | 2808 |
| officer | 6/6 (100%) | 6/6 (100%) | 9912 |

## Failures, worst first

### dev-chat-switch-topic turn 4/4: which model is the highest

- Wanted: Names the model
- Got (chart, 1332 ms): EU-TIMES and E3ME share the highest CO2 emissions in the EU in 2050: 2.45 billion tonnes under current policies. ⏎ Their results for 2050 are practically the same [1]. The other four are between 0.94 and 2.3 billion tonnes.
- **filter-variable** got Emissions|CO2, Emissions|CO2, CO2 emissions; wanted Price|Carbon
- **numeric** expected ICES-XPS 1.1 to be named as the max

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (7652 ms): The two models show different results for the buildings sector: GCAM projects a 12% reduction in 2030 (relative to Current Policies) and PROMETHEUS projects a 17% reduction. ⏎ The difference comes from how each model handles energy efficiency options like building retrofits and electric heat pumps [1].
- **mentions** intensity
- **mentions** price

### dev-chat-upload-help turn 5/5: ok and then how does it get on the site

- Wanted: Assign the batch to a study
- Got (9527 ms): The previous version is still online at old.i2am-paris.eu. ⏎ The footer of this site links to it [1]. If something you used there is missing here, tell the team [1].
- **mentions** assign / study

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (5 ms): Each line is one model in one scenario. ⏎ Several models answer the same question, so the chart shows one line for each. Lines close together mean the models agree; lines far apart mean the result depends on the model.
- **mentions** assum / structure / different

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got (4 ms): It depends on the study: each one reflects the policies and data known when its models ran. ⏎ New results appear when teams publish them, and the site gives no update schedule. For example, one study models the policies in place before the Glasgow climate summit of 2021. The dataset on Zenodo is dated May 2026, and I last read the site's pages in December 2026.
- **mentions** current polic

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (7 ms): No single model is best: choose by what it covers and the question you have. ⏎ The Models page shows which of 70 models cover a sector, a policy or a Sustainable Development Goal, and puts them side by side. Where several models ran the same scenario, read them together rather than picking one.
- **mentions** itom

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 88 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 275 ms): Primary energy from coal in Poland changes by −27% between 2020 and 2030 under current policies. ⏎ By model: ICES −35% and E3ME −20% [1].
- **numeric** direction: 4 of 4 lines fall, 0 rise; the answer does not say so

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (5826 ms): No page answers that directly; the closest is from “COVID recovery packages”. ⏎ Main findings: Green recovery packages that do most for jobs and emissions put over half of their money into solar power and over a tenth into onshore wind. The rest depends on the country, on whether jobs or emissions come first, and on the model. [1]
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (6986 ms): Green recovery packages put over half of their money into solar power and over a tenth into onshore wind. ⏎ Source: COVID recovery packages [1].
- **mentions** 62 / low-carbon

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (5 ms): “COVID recovery packages” is one click away. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions
- **path-missing** /datastories/insights/recovery-spending; offered /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-chat-uncertainty turn 2/3: why is it so wide?

- Wanted: Models and assumptions differ
- Got (chart, 270 ms): Most of the change comes from CO2 emissions from electricity generation: down by 481 Mt CO2 a year between 2020 and 2050. ⏎ Next is CO2 emissions from transport, down by 364 [1]. These are medians of the models. The results show where it changes; the reasons lie in what each model assumes about policy, costs and demand.
- **act** answered with a data query

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (6 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
