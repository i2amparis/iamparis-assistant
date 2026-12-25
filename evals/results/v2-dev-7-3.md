# v2-dev-7-3

Set `dev` against http://127.0.0.1:8797/api, 2026-12-25 04:36 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 129/141 (91%) |
| ... and keep every rule | 128/141 (91%) |
| Conversations where every turn does what was asked | 31/40 (78%) |
| Time per turn | median 5121 ms, 90% within 18237 ms |

Not what was asked (turns): mentions 7, act 3, numeric 1, path-missing 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 0/2 (0%) | 0/2 (0%) | 198 |
| cite-download | 3/4 (75%) | 2/4 (50%) | 7781 |
| page | 4/5 (80%) | 4/5 (80%) | 4 |
| study-finding | 5/6 (83%) | 5/6 (83%) | 19787 |
| follow-up | 38/45 (84%) | 38/45 (84%) | 4421 |
| number | 10/10 (100%) | 10/10 (100%) | 7636 |
| trend | 7/7 (100%) | 7/7 (100%) | 5094 |
| refine | 12/12 (100%) | 12/12 (100%) | 6370 |
| define | 4/4 (100%) | 4/4 (100%) | 12 |
| trust | 4/4 (100%) | 4/4 (100%) | 6796 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 97 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 8475 |
| correction | 3/3 (100%) | 3/3 (100%) | 5820 |
| which-study | 3/3 (100%) | 3/3 (100%) | 25424 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 5 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 4 |
| compare-models | 3/3 (100%) | 3/3 (100%) | 99 |
| upload | 1/1 (100%) | 1/1 (100%) | 4985 |
| compare-scenarios | 4/4 (100%) | 4/4 (100%) | 5806 |
| rank | 2/2 (100%) | 2/2 (100%) | 5760 |
| messy | 3/3 (100%) | 3/3 (100%) | 4953 |
| frustration | 2/2 (100%) | 2/2 (100%) | 6038 |
| context | 1/1 (100%) | 1/1 (100%) | 98 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 6592 |
| which-model | 1/1 (100%) | 1/1 (100%) | 8597 |
| unavailable | 3/3 (100%) | 3/3 (100%) | 4765 |
| target | 1/1 (100%) | 1/1 (100%) | 15876 |
| language | 1/1 (100%) | 1/1 (100%) | 6267 |
| about | 4/4 (100%) | 4/4 (100%) | 5 |
| method | 1/1 (100%) | 1/1 (100%) | 27710 |
| studio | 1/1 (100%) | 1/1 (100%) | 4 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| ngo | 4/9 (44%) | 4/9 (44%) | 8822 |
| phd | 7/9 (78%) | 7/9 (78%) | 6677 |
| modeller | 6/7 (86%) | 6/7 (86%) | 93 |
| analyst | 13/14 (93%) | 13/14 (93%) | 4892 |
| policy | 14/15 (93%) | 14/15 (93%) | 3377 |
| journalist | 14/15 (93%) | 13/15 (87%) | 5165 |
| first | 16/17 (94%) | 16/17 (94%) | 4953 |
| utility | 12/12 (100%) | 12/12 (100%) | 3376 |
| teacher | 11/11 (100%) | 11/11 (100%) | 6480 |
| partner | 5/5 (100%) | 5/5 (100%) | 4985 |
| returning | 10/10 (100%) | 10/10 (100%) | 7475 |
| investor | 7/7 (100%) | 7/7 (100%) | 7444 |
| city | 4/4 (100%) | 4/4 (100%) | 8582 |
| officer | 6/6 (100%) | 6/6 (100%) | 15876 |

## Failures, worst first

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (18237 ms): No page answers that directly; the closest is from “Where is the world headed?”. ⏎ Methods: Our global public interface focuses on inter-model differences regarding emissions projections. We carry out projections across numerous Integrated Assessment Models with a specific focus on policy representation and harmonisation methods. [1]
- **mentions** intensity
- **mentions** price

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
- Got (4 ms): No single model is best: choose by what it covers and the question you have. ⏎ The Models page shows which of 70 models cover a sector, a policy or a Sustainable Development Goal, and puts them side by side. Where several models ran the same scenario, read them together rather than picking one.
- **mentions** itom

### dev-chat-jobs turn 2/3: does it go up or down

- Wanted: Direction, models differ
- Got (14962 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **act** not data

### dev-chat-jobs turn 3/3: which model says that

- Wanted: Names models
- Got (4688 ms): MENA-EDS model comes closest to says that. ⏎ It is a recursive dynamic (partial equilibrium energy system) model with annual resolution currently serviced to run up to the year 2050 (the process to extend model horizon to 2100 is ongoing). [1]
- **mentions** e3me / nemesis / gemini

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 90 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 177 ms): Primary energy from coal in Poland changes by −52% between 2020 and 2050 under current policies. ⏎ By model: E3ME −59% and ICES −45% [1].
- **numeric** direction: 4 of 4 lines fall, 0 rise; the answer does not say so

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (19934 ms): I could not find an answer to that on IAM PARIS. ⏎ These pages are the closest. The team can answer the rest through the contact page.
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (32041 ms): The recovery packages could help the EU approach the ‘‘Fit for 55’’ CO2 emissions target by 7%–48%. ⏎ In the US and India, the packages contributed less, with 0%–3% [1].
- **mentions** 62 / low-carbon

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (4 ms): “COVID recovery packages” is one click away. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions
- **path-missing** /datastories/insights/recovery-spending; offered /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-chat-uncertainty turn 2/3: why is it so wide?

- Wanted: Models and assumptions differ
- Got (chart, 198 ms): Most of the change comes from CO2 emissions from electricity generation: down by 481 Mt CO2 a year between 2020 and 2050. ⏎ Next is CO2 emissions from transport, down by 403 [1]. These are medians of the models. The results show where it changes; the reasons lie in what each model assumes about policy, costs and demand.
- **act** answered with a data query

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
