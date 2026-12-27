# Data and science: what B1 knows that A does not

27 December 2026. A = iamparis-assistant (assistant-v2-hybrid), B1 = iam-data-chatbot (main, ba611d4).

**How it was checked.** Live lists of models, variables, regions, scenarios and units for A's 28 studies, plus the rows of 16 main
variables (34,282) from api.iamparis.eu; the YAML expanded in node. Replies marked [turn] ran A's real `answerTurn` over those saved rows,
**without a language model** (rules reading). Where the model reads the question first, I ran only `guard`, not the model itself.
The first batch sent too many calls at once and got time-outs; those results were thrown away. B1 was read, not run (no Python).
Scripts: `scratchpad/run/d_*.m*s`.

## 1. In short

- B1's main assets are rules (specific quantities, identity, exclusions, label cleaning) and 27 explanations, not bigger lists.
- Workspaces, glossary and links are already the same in A, or A has more.
- A supports more calculations than B1. Neither has cumulative totals or yearly growth rates; A answers both with something else.
- A has serious place bugs: South Africa is answered with Africa, Latin America with the United States.
- The case-twin claim is right about source ids. A never mixes their rows, but hides which one it used. The values show that some twins
  are the same model output, so "different models" is too strong.

## 2. Proven bugs in A

| # | Question | A says | Cause |
|---|---|---|---|
| 1 | CO2 emissions in South Africa in 2050 [turn] | "CO2 emissions in **Africa** rise to about 2.4 billion tonnes" | ZAF is not in `data/regions.json`; `placesIn` (understand.ts:122) matches "Africa" |
| 2 | ... in Latin America [turn]; also South, Central and North America | "in the **United States** fall to about 3.9 billion tonnes" | understand.ts:124: the word "America" means the US |
| 3 | ... in Sub-Saharan Africa, Southeast Asia [turn] | Africa; Asia | same: the longer name does not win |
| 4 | ... in the Russian Federation [turn] | the **world's** emissions, with no remark | name unknown (data says RUS, Russia and Russian Federation) |
| 5 | ... in Viet Nam [turn] | "No study here publishes CO2 emissions for Viet Nam" (VNM is published) | name unknown |
| 6 | How much CO2 is stored in the world in 2050? [turn] | "Global CO2 **emissions** rise to about 39 billion tonnes" | variables.ts `candidatePaths`: "stored" and "storage" are missing, so "co2" wins |
| 7 | Energy production in the EU [turn] | **Final** energy use | `candidatePaths`, last energy rule |
| 8 | Coal-fired generation in the world [turn]; same for gas | **Primary** energy from coal | "generation" without "power" is not read as electricity |
| 9 | Residential and commercial final energy in the EU [turn] | "Energy use in **homes**" | the sector table takes the first hit, Residential |
| 10 | World CO2 emissions from GCAM-PR [turn] | "according to GCAM" (model `gcam`, world-headed), no remark | data.ts `modelFor`: the first word is enough; names.ts:1270 labels GCAM-PR as "GCAM" |
| 11 | Total CO2 emitted by the EU between 2020 and 2050; cumulative CO2 [turn] | the change of the yearly value ("fall by about 31%") | no cumulative calculation, and no remark that it is missing |
| 12 | Average annual growth rate of EU GDP [turn] | a passage about **China's** GDP | no growth-rate calculation |

Bugs 1 to 3 do not depend on the language model: `guard` and `settle` (understand.ts:424-425) rewrite even a correct reading. Given
"Latin America", `guard` returned "United States"; given "South Africa", "Africa".

Of 272 live region names, written as A itself writes them, `placesIn` reads 37 as another place (a few harmless, such as "EU-15" as the EU)
and 42 not at all. List: `data-places-misread.json`.

Smaller, proven in the function or the data only:
- **Power-sector CO2 in net-zero loses EU-TIMES.** Its 160 rows sit under `Emissions|CO2|Energy|Supply|Electricity ` with a trailing
  space. `findData` returned ICES-XPS and NEMESIS only. 62 study-variable names carry stray spaces; 11 have a clean twin in the same study.
- **Two ways to say one percentage.** EU CO2 in 2050: "31% lower than in 2020", then on "as a percent change" "-33%" [turn]. The first
  compares medians (insight.ts), the second takes the median of each model's change (again.ts `changes`).
- **Scenario codes.** In world-headed, "business as usual" gives `Baseline` or `baseline`, "baseline" gives `PR_Baseline`: other models, other runs.
- **`modelFor` and shared first words.** With both models listed, OPEN-PROM gives OPEN-GEM, and EU-TIMES gives EU-MFA. For CO2 and final
  energy in the Germany case the answer was right, because only OPEN-PROM reports them.
- **A bad value in the source.** GCAM, net-zero, Baseline, World, `Emissions|CO2`, 2030 is exactly -100 (40,654 in 2025, 43,979 in 2035). A turns it into
  "GCAM goes from 38 to -0.1 billion tonnes" (`findData` + `composeInsight`). It is the only -100 in the 16 variables. Report it to the data owner.

## 3. Names that differ only in case

| Name | Ids | Same values? (paths 2020-2050 with 4+ points, 16 variables) |
|---|---|---|
| GCAM net-zero / gcam world-headed | 96558 / 42088 | 16 of 53 |
| GCAM net-zero / GCAM-PR 5.3 post-glasgow | 96558 / 85032 | **52 of 53** |
| Gemini-E3 net-zero / GEMINI-E3 7.0 post-glasgow | 78470 / 73615 | **48 of 48** |
| E3ME decipher / e3me world-headed | 67280 / 63136 | 0 of 73 |
| e3me world-headed / E3ME 6.1 eu-headed | 63136 / 73466 | 10 of 11 |
| MUSE eu-headed and post-glasgow / muse world-headed | 99545 / 62625 | 3 of 10 and 16 of 772 |

ALADIN and FORECAST differ in case too (world-headed against the others); I did not compare their values.

- **The claim holds for ids:** each spelling has its own `modelId`, and no name has two ids inside one study.
- **It does not hold as "different models".** Net-zero's "GCAM" is almost certainly GCAM-PR 5.3 output. B1's `config/model_identity_map.json` is
  empty and asks for confirmation from the data provider; that is the right step. Until then: separate source series, identity unconfirmed.
- **Does A merge them?** Not the rows: each question reads one study (`findData`, data.ts), and no twin pair sits inside one study. A does
  merge the names: `modelLabel` (names.ts:1282) shows gcam, GCAM, GCAM 7.0 and GCAM-PR all as "GCAM", and `modelFor` ignores case. "What does
  GCAM say about world CO2 in 2050?" gives 38 billion tonnes from world-headed, and the headline does not say that other GCAM series exist.
- **Possible but not seen:** net-zero holds both GCAM and GCAM-PR 5.3, and both Gemini-E3 and GEMINI-E3 7.0. `answer.ts:1864` groups by label
  and would average such a pair. In the 16 variables they never share a region and scenario. The main answers keep them apart (insight.ts:187).
- A drops `modelId` and `resultId` when reading rows (results.ts `rowSchema`), so it cannot tell them apart later.

## 4. What B1 has, compared

| Asset | B1 | A | Difference |
|---|---|---|---|
| Variable definitions | 90 files, 522 templates, 9,659 names | made from the same YAML: 577 exact, 845 derived from a parent | see below |
| Region definitions | 33 files (30 of single models), 655 names | none | 84 live names match, 31 of them groups with member countries |
| Country spellings | 34 families | 97 codes | A lacks ZAF, Russian Federation, Viet Nam, Hellas |
| Variable aliases | 62 groups, 238 phrases | parts-based `candidatePaths` | 45 phrases differ in 4 studies; about 11 are A's mistakes |
| Workspaces | 28 | 28 and demo-tech-eu | none missing; `findData` skips the demo |
| Glossary | 26 | 26, identical | nothing to do |
| Explanations | 27 why/how texts with IPCC chapters | not in A | new |
| Links | 257 | 122 and generated ones, 152 apps | nothing worth taking; one app ("IAM Validation UI") is missing |
| Model profiles | 8 | 70 models | WITCH, IMAGE, MESSAGEix-GLOBIOM, REMIND-MAgPIE and GCAM-PR have no sheet in A |
| Navigation words | about 100 phrases | own routing | not needed |

**Definitions.** Of 5,844 variable names published now, 4,422 have no definition in A (it still builds a readable name). The YAML covers only 199 more: 148 with nothing today and 51 that now have
a parent's text (133 match exactly, 66 after fixing spaces, case or "&"). 133 of the 199 occur in eu_china_baseline and 51 in the Germany case, because
`build_variable_dictionary.py` reads the 21 studies in workspaces.json and skips the 7 added later. It also drops 135 notes (what the AFOLU
total includes, for example) and 116 units that come from tags. The other 4,274 are not in the YAML at all, mostly TRANSIENCE cases, and
need the study authors.

**Aliases.** A's clear mistakes: coal and gas generation (4 phrases), "residential and commercial" (5), "energy production" and "energy output" (2).
A coarser choice: "solar PV" gives all solar, though PV is published in all 4 studies (8 phrases). Matters of taste: GDP (B1 market rates, A purchasing
power), oil demand, coal plants. Several others are handled elsewhere in A (typos, energy mix, per person).

**Region groups.** Useful for "which countries are in Latin America (R5)?". The YAML has GCAM 6.0 to 7.4, GEM-E3, REMIND and others, but no PROMETHEUS,
TIAM, GEMINI-E3 or MUSE. So EMRG, EPROD, NOAM, WPAC, ATE, OE, NEU-2, EU27+1 and others stay unexplained: ask the modelling teams. A matching name
does not prove the same member list; use it only where model and version match.

## 5. Rules in B1 worth porting

1. **Specific quantities** (`canonical_aliases.py`, `specific_variable_request`). Storage, land-use change and power-sector CO2 are never
   replaced by the wider total; if the exact one is not published, it says so. Fixes bug 6. "Land-use change" gives all of AFOLU in A.
2. **Model identity** (`canonical_identity.py`, `resolve_model`). Exact name, then same name in other case, then a curated alias; another version
   or family is offered, never used silently. Fixes bug 10.
3. **Label cleaning** (`record_labels.py`). Joins spellings, but not when that would merge two real series. Its examples: "Interest rate" 0.2% and
   "Interest Rate" 0.002% in decipher. Confirmed live: 371 such pairs, 100 times apart (one looks like a unit slip).
4. **Exclusions** (`exclusion_guard.py`). "Without GCAM" removes GCAM before anything is calculated and keeps GCAM-PR. A compares the first word
   (answer.ts:2004), so it removes both (read in the code, not run).
5. **Renewable capacity.** B1 uses the published total or lists the technologies, and does not add them up. A finds no variable for "installed renewable capacity".
6. **Stated calculation method.** B1 reports the operation, the inputs, the formula and an explicit "not possible" for a zero start.

## 6. Calculations

| Calculation | B1 | A |
|---|---|---|
| Value, highest, lowest, change in %, direction | yes | yes |
| Absolute change as its own result | yes, exact | start and end values are shown; no separate result seen |
| Median and range over models | yes | yes |
| Average (mean) over models | yes | no, uses the median |
| Phase-out (below 5% of the start) | yes | "when" questions with a level |
| Shares, per person, sum over places, times 2020 level, unit conversion | no (shares only as a published variable) | **yes** |
| Year a level is reached, crossings, model agreement | not found | **yes** |
| Difference between scenarios in % | refused on purpose | yes, in follow-ups |
| Cumulative over years | **no** | **no** |
| Yearly growth rate | **no** | **no** |
| Average over a period | **no** | **no**: "average between 2030 and 2050" gives the change [turn] |
| CO2 per unit of GDP | no | no: gives a study passage [turn] |

B1's exact engine works on one fully named series; A works across models. Keep A's engine and take B1's strictness.
To add in A (`again.ts`): cumulative (straight lines between published years, said in the text, model by model, then the median), yearly growth
((end/start)^(1/years) - 1), period average, and intensity from two variables of the same model. Until then A should say it cannot do them.

`electricity_comparison.py` and `model_scenario_comparison.py` are strict patterns for questions A already reads. `data_metadata.py` and
`model_availability.py` list what exists for a model, region or year; A asks the live API instead. Not needed.

## 7. Origin and licence of the definitions

- They come from github.com/IAMconsortium/common-definitions. `primary-energy.yaml` is identical to upstream today; `region/common.yaml` and
  `emissions.yaml` are older copies (75 and 329 changed lines).
- Upstream licence: **CC0-1.0** (read from the repository). Attribution is not legally required.
- B1 keeps no licence file or source note, and A's `variables.json` only says "IAMC common-definitions in iam-data-chatbot".
- Suggested credit: "Variable and region definitions: IAMconsortium common-definitions (CC0 1.0), github.com/IAMconsortium/common-definitions,
  commit ...; started in the PRISMA project, Horizon Europe grant 101081604." Record the commit and refresh from upstream.
- The 27 explanations cite IPCC AR6 chapters but are B1's own wording. I did not check them against the IPCC; an expert should, as for A's 41 concepts.

## 8. Order of work

1. Places (bugs 1-5): add the missing names and B1's families, let the longest name win, treat "America" as the US only when it stands alone.
2. Quantities (bugs 6-9): B1's specific-quantity rule and the 11 phrases, with B1's 238 phrases as a regression test.
3. Models (bug 10): B1's resolution order in `modelFor`, `modelId` kept in rows, version and study shown. Ask the data team about 96558 and 78470.
4. Cumulative, yearly growth, period average.
5. Stray spaces: query both spellings, join only when no series collides.
6. The 27 explanations as evidence for the agent, after review. Overlap with A's 41 concepts is partial (CCS, BECCS, CDR, uncertainty).
7. Rebuild `variables.json` over all studies, with notes and units.
8. Region member lists, for matching models only.

## 9. Lists beside this report

- `data-places-misread.json`: 79 region names read wrongly or not at all
- `data-variable-alias-differences.json`: phrase, study, B1's variable, A's variable
- `data-definitions-gain.json`: the 199 definitions, the notes and the units
- `data-variables-undefined.json`: variables nobody defines, by study
- `data-regions.json`: codes without a name, groups with member countries
