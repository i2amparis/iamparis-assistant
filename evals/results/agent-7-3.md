# agent-7-3

Set `dev` against http://127.0.0.1:8805/api, 2026-12-27 00:49 UTC. 40 cases, 141 turns.

| | |
| --- | --- |
| Turns that do what was asked | 122/141 (87%) |
| ... and keep every rule | 116/141 (82%) |
| Conversations where every turn does what was asked | 26/40 (65%) |
| Time per turn | median 6114 ms, 90% within 18308 ms |

Not what was asked (turns): mentions 14, act 4, filter-region 2, filter-variable 1, path-missing 1
Rules broken (turns): raw-code 4, headline-sentences 4, same-reply-twice 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| method | 0/1 (0%) | 0/1 (0%) | 31599 |
| unavailable | 1/3 (33%) | 1/3 (33%) | 10644 |
| cite-download | 2/4 (50%) | 0/4 (0%) | 3163 |
| why-differ | 1/2 (50%) | 1/2 (50%) | 14927 |
| compare-scenarios | 3/4 (75%) | 3/4 (75%) | 7500 |
| follow-up | 35/45 (78%) | 34/45 (76%) | 7777 |
| page | 4/5 (80%) | 4/5 (80%) | 4271 |
| study-finding | 5/6 (83%) | 4/6 (67%) | 19099 |
| number | 10/10 (100%) | 9/10 (90%) | 6733 |
| trend | 7/7 (100%) | 7/7 (100%) | 4460 |
| refine | 12/12 (100%) | 11/12 (92%) | 3774 |
| define | 4/4 (100%) | 4/4 (100%) | 4026 |
| trust | 4/4 (100%) | 4/4 (100%) | 6516 |
| are-you-sure | 1/1 (100%) | 1/1 (100%) | 15550 |
| compare-regions | 2/2 (100%) | 2/2 (100%) | 2643 |
| correction | 3/3 (100%) | 3/3 (100%) | 11307 |
| which-study | 3/3 (100%) | 3/3 (100%) | 6622 |
| smalltalk | 3/3 (100%) | 3/3 (100%) | 7 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 8 |
| compare-models | 3/3 (100%) | 3/3 (100%) | 13008 |
| upload | 1/1 (100%) | 1/1 (100%) | 21976 |
| rank | 2/2 (100%) | 2/2 (100%) | 15090 |
| messy | 3/3 (100%) | 3/3 (100%) | 13681 |
| frustration | 2/2 (100%) | 2/2 (100%) | 3809 |
| context | 1/1 (100%) | 1/1 (100%) | 91 |
| which-tool | 1/1 (100%) | 1/1 (100%) | 7513 |
| which-model | 1/1 (100%) | 1/1 (100%) | 3118 |
| target | 1/1 (100%) | 1/1 (100%) | 16696 |
| language | 1/1 (100%) | 1/1 (100%) | 8102 |
| about | 4/4 (100%) | 4/4 (100%) | 5 |
| studio | 1/1 (100%) | 1/1 (100%) | 6492 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| ngo | 4/9 (44%) | 4/9 (44%) | 12727 |
| phd | 5/9 (56%) | 5/9 (56%) | 8222 |
| city | 3/4 (75%) | 3/4 (75%) | 4540 |
| partner | 4/5 (80%) | 4/5 (80%) | 8080 |
| modeller | 6/7 (86%) | 6/7 (86%) | 6867 |
| investor | 6/7 (86%) | 6/7 (86%) | 4760 |
| policy | 13/15 (87%) | 13/15 (87%) | 7777 |
| teacher | 10/11 (91%) | 10/11 (91%) | 4813 |
| analyst | 13/14 (93%) | 13/14 (93%) | 3774 |
| journalist | 14/15 (93%) | 11/15 (73%) | 6733 |
| first | 16/17 (94%) | 15/17 (88%) | 10471 |
| utility | 12/12 (100%) | 12/12 (100%) | 3628 |
| returning | 10/10 (100%) | 10/10 (100%) | 6228 |
| officer | 6/6 (100%) | 4/6 (67%) | 19676 |

## Failures, worst first

### dev-chat-definition-chain turn 4/4: show the difference for the world

- Wanted: World emissions in both
- Got (33575 ms): Under the climate policies already in place, the world warms by about 2.2 to 2.9 °C by 2100 in the models of one study. ⏎ This is the closest scenario to doing nothing. [2] Keeping national pledges gives lower temperatures than current policies. [1]
- **act** not data
- **filter-variable** got nothing; wanted Emissions|CO2 or Emissions|Kyoto Gases or Emissions|CO2|Energy and Industrial Processes or Emissions|CO2|Energy
- **filter-region** got nothing; wanted World or WORLD

### dev-chat-jobs turn 2/3: does it go up or down

- Wanted: Direction, models differ
- Got (16540 ms): No published result measures this for the EU. The nearest are the share of investment going to CSP, the share of investment going to solar PV and the share of investment going to onshore wind.
- **act** not data
- **mentions** /fall|lower|declin|drop|rise|higher|increase|grow|up|down|stable|differ/
- **headline-sentences** No published result measures this for the EU. The nearest are the share of investment going to CSP, the share of investment going to solar PV and the share of investment going to onshore wind.

### dev-chat-deep-method turn 2/3: what's the difference between the two in the results

- Wanted: CP_EI against CP_Price
- Got (4268 ms): Two studies can differ and both be sound, so compare like with like: the same variable, region, unit and year. ⏎ Check first that the scenarios mean the same: differences between studies often come from how a scenario was designed rather than from the models. Then check which model versions ran and whether the results were harmonised to common historical data.
- **mentions** intensity
- **mentions** price

### dev-chat-deep-method turn 3/3: where can I read the full paper

- Wanted: A link to the paper or the study's documents
- Got (2237 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **mentions** paper / doi / documents / journal / publication
- **raw-code** policy_questions

### dev-chat-insight-page turn 1/3: who spent the most on recovery measures?

- Wanted: The recovery money page: the US and Germany among the largest
- Got (19099 ms): The twelve largest spenders. Add any other country to compare it with them. ⏎ Source: Where did the world’s recovery money go? [1].
- **mentions** united states /  us  / germany
- **headline-sentences** The twelve largest spenders. Add any other country to compare it with them.

### dev-chat-greek-plan turn 3/5: and CO2 emissions for the country as a whole?

- Wanted: Greek CO2
- Got (chart, 8224 ms): China is the highest of the six on CO2 emissions in 2050, at 8.1 billion tonnes, against 0.82 for Japan under current policies. ⏎ In between: India at 6.4, the United States at 3.9 and Russia at 1.8 billion tonnes [1]. ⏎ Each figure is the median of the two to four models that report the place; the table gives their range.
- **filter-region** got CHN, IND, USA; wanted Greece or GRC or GR or GREECE

### dev-chat-greek-plan turn 4/5: how does that compare with the EU

- Wanted: Greece and the EU
- Got (chart, 14514 ms): China is the highest of the five on CO2 emissions in 2050, at 8.1 billion tonnes, against 1.8 for Russia under current policies. ⏎ In between: India at 6.4, the United States at 3.9 and the EU at 2.1 billion tonnes [1]. Each figure is the median of the same four models; the table gives their range.
- **mentions** greece

### dev-chat-upload-help turn 5/5: ok and then how does it get on the site

- Wanted: Assign the batch to a study
- Got (8080 ms): One row for each model, scenario, region and variable with its unit, and one column for each year. ⏎ The file needs the columns Model, Scenario, Region, Variable and Unit, plus years headed by the year alone. It must be a single sheet, and columns the platform does not know are rejected. The upload page says what is wrong and how to fix it.
- **mentions** assign / study

### dev-chat-chart-context turn 3/3: why do the lines differ so much

- Wanted: Models differ in structure and assumptions
- Got (11 ms): Each line is one model in one scenario. ⏎ Several models answer the same question, so the chart shows one line for each. Lines close together mean the models agree; lines far apart mean the result depends on the model.
- **mentions** assum / structure / different

### dev-chat-journalist-deadline turn 4/4: give me a one line summary for my article

- Wanted: One sentence with the figure
- Got (3696 ms): In short: Yes, you can quote the study as: PARIS REINFORCE project (2025). ⏎ Source: Where is the world headed?: How to cite this study [1].
- **mentions** emission

### dev-chat-transport turn 3/4: how much of that is electric cars

- Wanted: Not broken down that way, or electricity use in transport
- Got (chart, 10644 ms): CO2 emissions from transport make up about 46% of CO2 emissions from energy end use in Germany in 2050 under current policies. ⏎ The 2 models range from 44% to 48%; the figure is their median. In 2020 it was about 45%. [1]
- **mentions** electric

### dev-chat-cement turn 3/3: what model did they use?

- Wanted: ITOM
- Got (8926 ms): 43 models on IAM PARIS cover industry, GCAM, TIAM-Grantham, GEMINI-E3, MUSE and OSeMOSYS among them. ⏎ This is read from what the modelling teams recorded in the model catalogue [1]; a model can do more than its record says.
- **mentions** itom

### dev-chat-ambiguous-region turn 2/3: the country

- Wanted: Not held; offers nearest
- Got (chart, 7029 ms): Models disagree on whether CO2 emissions in Argentina rise or fall by 2050 under current policies. ⏎ E3ME goes from 192 to 208 million tonnes; GCAM goes from 239 to 206 million tonnes [1]. The low point comes earlier, around 2035. ⏎ Under NDC pledges the two give 185 to 203 million tonnes.
- **act** not unavailable

### dev-chat-deep-method turn 1/3: How do the current policies scenarios extend after 2030?

- Wanted: Constant emission intensity or carbon price
- Got (31599 ms): Our global public interface focuses on inter-model differences regarding emissions projections. ⏎ For regions without LTTs, post-2030 the applied policy targets are maintained as minimum levels beyond 2030 to avoid backtracking of achieved policies. [2]
- **mentions** intensity / carbon price

### dev-chat-brazil turn 3/3: is that good or bad for the climate

- Wanted: Links forest and land use to emissions, without preaching
- Got (chart, 12727 ms): Forest area in Brazil rises by about 2% between 2020 and 2050 under current policies. ⏎ Each figure is the result of one model. [1]
- **mentions** emission / carbon / co2

### dev-chat-gas-exit turn 2/3: and what replaces it

- Wanted: What grows: electricity, renewables, hydrogen
- Got (chart, 8934 ms): Primary energy from gas in the EU falls by about 17% between 2020 and 2050 under current policies, but models differ widely. ⏎ Across eight models, the median goes from 16 to 13 EJ a year [1]. EU-TIMES and GEMINI-E3 show a rise instead, and results for 2050 run from 9.2 (ICES) to 24 EJ (EU-TIMES).
- **mentions** renewable / wind / solar / electricity / hydrogen / biomass

### dev-chat-two-models turn 3/3: export this

- Wanted: How to download or open in the Studio
- Got (chart, 96 ms): The Download button under this answer saves these numbers as a CSV file. ⏎ To change the selection first, open it in the Studio. Every study also has its own data page with a download.
- **act** answered with a data query

### dev-chat-insight-page turn 2/3: how much of it was green

- Wanted: Low-carbon share: 62% in 2020-21
- Got (chart, 12872 ms): Global investment is between $11 and $77 trillion in 2050 under current policies. ⏎ The total this would be a share of is not published, so this shows the amount. ⏎ GEMINI-E3 gives the higher figure and ICES the lower [1]. ⏎ Under NDC pledges the picture is almost the same.
- **mentions** 62 / low-carbon

### dev-chat-insight-page turn 3/3: show me the page

- Wanted: The insight page
- Got (2741 ms): 8 studies are about Global; start with “Where is the world headed?”. ⏎ A multi-model analysis of long-term emissions and warming implications of current global mitigation efforts
- **path-missing** /datastories/insights/recovery-spending; offered /results?region=global, /results/paris-reinforce/where-is-the-world-headed/policy_questions, /results/paris-reinforce/covid-recovery-packages/policy_qu

### dev-chat-sure turn 4/4: how do I cite it

- Wanted: The citation
- Got (3163 ms): Cite “Where is the world headed?” like this: ⏎ PARIS REINFORCE project (2025). Where is the world headed? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]
- **raw-code** policy_questions

### dev-chat-definition-chain turn 3/4: which one is more ambitious?

- Wanted: NDC with long-term targets
- Got (12499 ms): The NDC_LTT scenario is more ambitious as it includes current policies, NDC targets, and long-term targets. ⏎ The cost-optimal scenario is less ambitious as it excludes current climate policies and allows models to choose the cheapest pathway. [2]
- **raw-code** NDC_LTT

### dev-chat-journalist-deadline turn 3/4: can I quote that?

- Wanted: Yes with source; it is a scenario
- Got (22043 ms): Yes, you can quote the study as: PARIS REINFORCE project (2025). ⏎ Where is the world headed [1]? IAM PARIS. https://iamparis.eu/results/paris-reinforce/where-is-the-world-headed/policy_questions [1]. The page states no licence for this study, but the full IAM PARIS dataset on Zenodo is licensed under CC BY 4.0 [1].
- **raw-code** policy_questions

### dev-chat-net-zero-europe turn 2/3: what does it take in the power sector

- Wanted: Decarbonised power sector
- Got (39583 ms): No published result measures this for the EU. The nearest are nuclear electricity generation, electricity generation and wind electricity generation.
- **headline-sentences** No published result measures this for the EU. The nearest are nuclear electricity generation, electricity generation and wind electricity generation.

### dev-chat-poland turn 3/3: put it in a chart

- Wanted: A chart
- Got (chart, 3251 ms): Primary energy from coal in Poland falls by 7 to 22% between 2015 and 2020 under current policies. ⏎ E3ME goes from 2 to 1.5 EJ; ICES goes from 2.1 to 2 EJ [1]. ⏎ Under NDC pledges the picture is almost the same.
- **same-reply-twice** 

### dev-chat-covid turn 2/3: how many jobs

- Wanted: Job-years from the study
- Got (19130 ms): No published result measures this for the EU. The nearest are energy jobs in 2025 and energy jobs in 2030.
- **headline-sentences** No published result measures this for the EU. The nearest are energy jobs in 2025 and energy jobs in 2030.
