# head-model-3

Set `dev` against http://127.0.0.1:8786/api, 2026-12-25 15:13 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 126/141 (89%) |
| ... and keep every rule | 125/141 (89%) |
| Conversations where every turn does what was asked | 29/40 (73%) |
| Time per turn | median 1836 ms, 90% within 7996 ms |

Not what was asked (turns): mentions 9, act 5, numeric 1, path-missing 1
Rules broken (turns): raw-code 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| why-differ | 0/2 (0%) | 0/2 (0%) | 437 |
| which-tool | 0/1 (0%) | 0/1 (0%) | 4 |
| study-finding | 4/6 (67%) | 4/6 (67%) | 6207 |
| cite-download | 3/4 (75%) | 2/4 (50%) | 103 |
| page | 4/5 (80%) | 4/5 (80%) | 6 |
| refine | 10/12 (83%) | 10/12 (83%) | 3346 |
| follow-up | 39/45 (87%) | 39/45 (87%) | 1597 |
| number | 10/10 (100%) | 10/10 (100%) | 2520 |
| trend | 7/7 (100%) | 7/7 (100%) | 2307 |
| define | 4/4 (100%) | 4/4 (100%) | 20 |
| trust | 4/4 (100%) | 4/4 (100%) | 5193 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 234 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 4734 |
| correction | 3/3 (100%) | 3/3 (100%) | 2199 |
| which-study | 3/3 (100%) | 3/3 (100%) | 10882 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 4 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 7 |
| compare-models | 3/3 (100%) | 3/3 (100%) | 198 |
| upload | 1/1 (100%) | 1/1 (100%) | 3 |
| compare-scenarios | 4/4 (100%) | 4/4 (100%) | 3012 |
| rank | 2/2 (100%) | 2/2 (100%) | 6116 |
| messy | 3/3 (100%) | 3/3 (100%) | 360 |
| frustration | 2/2 (100%) | 2/2 (100%) | 4607 |
| context | 1/1 (100%) | 1/1 (100%) | 92 |
| which-model | 1/1 (100%) | 1/1 (100%) | 2419 |
| unavailable | 3/3 (100%) | 3/3 (100%) | 2677 |
| target | 1/1 (100%) | 1/1 (100%) | 11682 |
| language | 1/1 (100%) | 1/1 (100%) | 5981 |
| about | 4/4 (100%) | 4/4 (100%) | 4 |
| method | 1/1 (100%) | 1/1 (100%) | 8719 |
| studio | 1/1 (100%) | 1/1 (100%) | 4 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| ngo | 6/9 (67%) | 6/9 (67%) | 2354 |
| teacher | 8/11 (73%) | 8/11 (73%) | 2112 |
| phd | 7/9 (78%) | 7/9 (78%) | 2044 |
| partner | 4/5 (80%) | 4/5 (80%) | 4 |
| modeller | 6/7 (86%) | 6/7 (86%) | 198 |
| policy | 13/15 (87%) | 13/15 (87%) | 1345 |
| analyst | 13/14 (93%) | 13/14 (93%) | 1916 |
| journalist | 14/15 (93%) | 13/15 (87%) | 286 |
| first | 16/17 (94%) | 16/17 (94%) | 292 |
| utility | 12/12 (100%) | 12/12 (100%) | 1562 |
| returning | 10/10 (100%) | 10/10 (100%) | 2480 |
| investor | 7/7 (100%) | 7/7 (100%) | 1855 |
| city | 4/4 (100%) | 4/4 (100%) | 2700 |
| officer | 6/6 (100%) | 6/6 (100%) | 7842 |

## Failures, worst first

### dev-chat-tools-refine turn 4/4: ok and something about emissions of cities

- Wanted: City emission tools
- Got (10350 ms): The study found that forests could remove or save 738 to 1,394 million tonnes of CO2 a year on average between 2020 and 2050. ⏎ It also found that the low figure needs 86 million hectares more forest, while the high figure needs 146 million hectares [2]. In northern regions, forests could expand faster, but in tropical regions, less deforestation would help [3].
- **act** not tools
- **mentions** cities / city / environmental insights / openghgmap

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (8679 ms): No page answers that directly; the closest is from “Where is the world headed?”. ⏎ Methods: Our global public interface focuses on inter-model differences regarding emissions projections. We carry out projections across numerous Integrated Assessment Models with a specific focus on policy representation and harmonisation methods. [1]
- **mentions** intensity
- **mentions** price

### dev-chat-greek-plan turn 2/5: what did the first one find?

- Wanted: The finding of the first study listed
- Got (1769 ms): 3 studies fit Greece; start with “People-centered national energy systems”. ⏎ A study on people-centered and 100% renewable-based national energy systems in Greece
- **act** not finding

### dev-chat-upload-help turn 5/5: ok and then how does it get on the site

- Wanted: Assign the batch to a study
- Got (18343 ms): The previous version is still online at old.i2am-paris.eu. ⏎ The footer of this site links to it [1]. If something you used there is missing here, tell the team [1].
- **mentions** assign / study

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (9 ms): Each line is one model in one scenario. ⏎ Several models answer the same question, so the chart shows one line for each. Lines close together mean the models agree; lines far apart mean the result depends on the model.
- **mentions** assum / structure / different

### dev-chat-definition-chain turn 2/4: and CP?

- Wanted: Current policies
- Got (4 ms): It depends on the study: each one reflects the policies and data known when its models ran. ⏎ New results appear when teams publish them, and the site gives no update schedule. For example, one study models the policies in place before the Glasgow climate summit of 2021. The dataset on Zenodo is dated May 2026, and I last read the site's pages in December 2026.
- **mentions** current polic

### dev-chat-tools-refine turn 1/4: I need interactive maps for my pupils

- Wanted: Map tools
- Got (4 ms): Start with the big picture, then let people change one thing at a time. ⏎ A chart of world emissions, the difference between two scenarios and one of the interactive tools make a good first lesson.
- **mentions** map

### dev-chat-tools-refine turn 2/4: about forests

- Wanted: Global Forest Watch
- Got (11612 ms): Forests could remove or save 0.7 to 1.4 billion tonnes of CO2 a year between 2020 and 2050. ⏎ This range depends on land use limits, with the low figure needing 86 million hectares more forest and the high one 146 million hectares [1]. The study warns that models often overlook these limits [1].
- **act** not tools

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (5 ms): No single model is best: choose by what it covers and the question you have. ⏎ The Models page shows which of 70 models cover a sector, a policy or a Sustainable Development Goal, and puts them side by side. Where several models ran the same scenario, read them together rather than picking one.
- **mentions** itom

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 103 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-poland turn 2/3: percentage change since 2020

- Wanted: The change as a percentage
- Got (chart, 286 ms): Primary energy from coal in Poland changes by −27% between 2020 and 2030 under current policies. ⏎ By model: ICES −35% and E3ME −20% [1].
- **numeric** direction: 4 of 4 lines fall, 0 rise; the answer does not say so

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (6021 ms): No page answers that directly; the closest is from “COVID recovery packages”. ⏎ Main findings: Green recovery packages that do most for jobs and emissions put over half of their money into solar power and over a tenth into onshore wind. The rest depends on the country, on whether jobs or emissions come first, and on the model. [1]
- **mentions** united states /  us  / germany

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (7996 ms): Green recovery packages put over half of their money into solar power and over a tenth into onshore wind. ⏎ Source: COVID recovery packages: the answer to “who spent the most on recovery measures?” [1].
- **mentions** 62 / low-carbon

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (5 ms): “COVID recovery packages” is one click away. ⏎ An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions
- **path-missing** /datastories/insights/recovery-spending; offered /results/paris-reinforce/covid-recovery-packages/policy_questions

### dev-chat-uncertainty turn 2/3: why is it so wide?

- Wanted: Models and assumptions differ
- Got (chart, 437 ms): Most of the change comes from CO2 emissions from electricity generation: down by 481 Mt CO2 a year between 2020 and 2050. ⏎ Next is CO2 emissions from transport, down by 364 [1]. These are medians of the models. The results show where it changes; the reasons lie in what each model assumes about policy, costs and demand.
- **act** answered with a data query

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (5 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions
