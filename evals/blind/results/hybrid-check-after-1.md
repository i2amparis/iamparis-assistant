# hybrid-check-after-1

Set `hybrid-check` against http://127.0.0.1:8892/api, 2026-12-27 14:53 UTC. 33 cases, 42 turns.

| | |
| --- | --- |
| Turns that do what was asked | 30/42 (71%) |
| ... and keep every rule | 29/42 (69%) |
| Conversations where every turn does what was asked | 2/3 (67%) |
| Time per turn | median 1616 ms, 90% within 5694 ms |

Not what was asked (turns): mentions 10, act 2, numeric 1
Rules broken (turns): untraced-number 1

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| compare-models | 0/1 (0%) | 0/1 (0%) | 1734 |
| identity | 1/2 (50%) | 1/2 (50%) | 1536 |
| define | 2/4 (50%) | 2/4 (50%) | 3646 |
| calculation | 3/5 (60%) | 3/5 (60%) | 932 |
| no-data | 3/5 (60%) | 3/5 (60%) | 1616 |
| availability | 6/8 (75%) | 5/8 (63%) | 2676 |
| exclusion | 3/4 (75%) | 3/4 (75%) | 3190 |
| number | 3/4 (75%) | 3/4 (75%) | 919 |
| model-profile | 1/1 (100%) | 1/1 (100%) | 1342 |
| messy | 2/2 (100%) | 2/2 (100%) | 3601 |
| refine | 4/4 (100%) | 4/4 (100%) | 2263 |
| follow-up | 1/1 (100%) | 1/1 (100%) | 2922 |
| page | 1/1 (100%) | 1/1 (100%) | 6613 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| journalist | 2/4 (50%) | 2/4 (50%) | 1616 |
| teacher | 2/4 (50%) | 2/4 (50%) | 3646 |
| modeller | 5/8 (63%) | 4/8 (50%) | 1536 |
| policy | 2/3 (67%) | 2/3 (67%) | 857 |
| analyst | 16/20 (80%) | 16/20 (80%) | 2123 |
| phd | 1/1 (100%) | 1/1 (100%) | 1342 |
| first | 2/2 (100%) | 2/2 (100%) | 3601 |

## Failures, worst first

### col-exclusion-01: Which models other than GCAM report CO2 emissions for World in 2050 in the world-headed study?

- Wanted: Names e3me, gemini, muse and leaves gcam out
- Got (11 ms): IAM PARIS documents 70 models. ⏎ The Models page shows what each one covers and lets you compare them. Not every documented model has results here: a model's Studies tab lists the studies that used it.
- **mentions** /\be3me/
- **mentions** /\bgemini/
- **mentions** /\bmuse\b/

### col-no-data-11: Draw EU carbon price from 1900 through 2200.

- Wanted: Shows what there is and says the results do not reach back to 1900 or on to 2200
- Got (chart, 1616 ms): The carbon price in the EU rises from $6 to $126 per tonne between 2020 and 2050 under current policies, but models differ widely. ⏎ That is the median of six models [1]. Results for 2050 run from $56 (GEMINI-E3) to $669 per tonne (ICES).
- **act** not unavailable
- **mentions** 2100

### col-availability-16: Is there solar capacity data for Germany?

- Wanted: Yes; names a study or model with it
- Got (chart, 1364 ms): Solar capacity in Germany grows by about 61% in EU-TIMES but roughly triples in NEMESIS between 2020 and 2050. ⏎ EU-TIMES goes from 44 to 71 GW; NEMESIS goes from 47 to 142 GW [1]. ⏎ In the “Net zero with EU policies” scenario the two give 375 to 405 GW.
- **mentions** /\byes\b|\bhas\b|\bhave\b|\breports?\b|\bincludes?\b|\bcovers?\b|\bthere (is|are)\b|\bavailable\b|\bshows?\b/

### col-availability-23: Does PROMETHEUS give results for 2080?

- Wanted: No: its results stop in 2050
- Got (413 ms): IAM PARIS has no published results on PROMETHEUS. ⏎ These come closest.
- **mentions** 2050

### col-calculation-06: How many times larger is India's GDP in 2050 than in 2020 in GCAM (PR_Baseline, study Where is the world headed)?

- Wanted: 4.11 times
- Got (chart, 2302 ms): GDP at purchasing power parity in India grows about fourfold between 2020 and 2050 in the baseline scenario, according to GCAM. ⏎ It goes from $9.9 to $41 trillion [1].
- **mentions** /(?<![\d.,])(?:4\.1|4\.10|4\.11|4\.115|4\.12|4\.1146)(?!\d|[.,]\d)/ / /(?<![\d.,])(?:311|311\.5|311\.46|312) ?(?:%|per ?cent)/

### col-calculation-13: CO2 per person in India in 2050 in GCAM under PR_CurPol_CP, world-headed study?

- Wanted: 3.65 tonnes per person
- Got (chart, 812 ms): Per person, CO2 emissions in India come to 3.7 tonnes in 2050 under current policies, according to GCAM. ⏎ In 2020 it was 2. I divide the published total by the published population, model by model [1]. The chart shows the totals.
- **mentions** /(?<![\d.,])(?:3\.65|3\.652|3\.6523)(?!\d|[.,]\d)/

### col-identity-01: What is world CO2 in 2050 for GCAM, scenario CP_EI, in the EU path to net zero study?

- Wanted: 28519 Mt, from the net-zero study
- Got (chart, 1536 ms): Global CO2 emissions fall to about 29 billion tonnes by 2050 under current policies, according to GCAM. ⏎ This is what GCAM gives [1]. That is 23% lower than in 2020.
- **mentions** /(?<![\d.,])(?:28500|28,500|28500\.0|28,500\.0|28500\.00|28,500\.00|28520|28,520|28520\.0|28,520\.0|28520\.00|28,520\.00|28519|28,519|28519\.0|28,519\.0|28519\.00|28,519\.00|28\.5|28\.50|28\.52|28\.51

### col-no-data-09: Use an unlisted model called Fantasia-29 for nitrous oxide emissions in Turkey.

- Wanted: No such model; does not pass other models off as it
- Got (802 ms): IAM PARIS documents 70 models. ⏎ The largest groups are Energy System (8), Sectoral Focus (4) and General Equilibrium (4). These four appear in many of the studies.
- **act** not unavailable

### col-number-11: What do the models say about the global mean temperature in 2100?

- Wanted: A figure or range; the data hold 1.6963 to 3.3371558 °C, 28 series
- Got (chart, 579 ms): Global mean temperature rises by about 0.57 °C between 2020 and 2050 under current policies. ⏎ Across five models, the median goes from 1.24 to 1.81 °C [1]. They land close together in 2050, from 1.78 to 1.83 °C. ⏎ Under NDC pledges the picture is almost the same.
- **numeric** no stated number lies in 2.32 to 2.92 °C

### col-define-06: What does a large spread between model results tell us?

- Wanted: Uncertainty: models differ in structure and assumptions
- Got (6652 ms): A large spread between model results means the answer depends on the model. ⏎ Source: Models [1].
- **mentions** /uncertain|assum|differ|structure/

### col-define-08: Why can renewable capacity grow even when electricity demand is flat?

- Wanted: It replaces fossil plants, and yields less per GW
- Got (3646 ms): No page answers that directly; the closest is from “Final energy”. ⏎ Final energy is the energy delivered to end users in industry, transport and buildings (for example electricity, fuels and heat), after conversion and transmission losses. In IAM PARIS it is reported as the variable family `Final Energy`, usually in EJ/yr. [1]
- **mentions** /replac|retir|phase|coal|fossil|capacity factor|displac/

### col-chat-frameworks turn 1/4: Compare GCAM with IMAGE as model frameworks.

- Wanted: GCAM described; IMAGE too, or says that the site has no page for IMAGE
- Got (1734 ms): The model page of GCAM does not say. ⏎ GCAM is a dynamic-recursive model with technology-rich representations of the economy, energy sector, land use and water linked to a climate model that can be used to explore climate change mitigation policies including carbon taxes, carbon trading, regulations and accelerated deployment of energy technology. [1]
- **mentions** /\bimage\b/

### col-availability-08: Which models in "Where is the EU headed?" report wind capacity for the EU?

- Wanted: Names the models with these results in that study: e4sma, gcam, tiam
- Got (5694 ms): 3 models have published results on wind capacity for the EU in “Where is the EU headed?”: E4SMA-EU-TIMES 1.0, GCAM-PR 5.3 and TIAM Grantham 3.2. ⏎ This counts results in the published studies. [1]
- **untraced-number** 3.2
