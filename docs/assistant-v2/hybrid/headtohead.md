# Head to head: the Python bot (B1) and our assistant (A) on the same 60 questions

27 December 2026. B1 = `iam-data-chatbot` at ba611d4, run from a copy. A = `iamparis-assistant` at 4c8ef7b, agent off, and agent on with hybrid search.
All used `qwen3:4b` through the same local Ollama on an RTX 3070. No cloud model.

**How far to trust this.** One AI judge, who also wrote the questions, saw which system gave which reply: the judging was not blind. Each system ran once.
The questions and good answers were saved before any system was run; expected numbers were read from api.iamparis.eu. Six questions per type is too few to rank systems.
Many questions name `GCAM 7.0` or `NDC_LTT`, so one fault in either system costs several questions.

## Result (good / weak / wrong)

| Type | n | B1 | A, agent off | A, agent on |
|---|---|---|---|---|
| number | 12 | 3 / 5 / 4 | 5 / 2 / 5 | 5 / 1 / 6 |
| availability | 10 | 4 / 1 / 5 | 1 / 4 / 5 | 2 / 3 / 5 |
| calculation | 8 | 0 / 5 / 3 | 0 / 1 / 7 | 0 / 1 / 7 |
| exclusion | 6 | 1 / 1 / 4 | 1 / 0 / 5 | 1 / 0 / 5 |
| same-name | 6 | 3 / 1 / 2 | 2 / 1 / 3 | 2 / 2 / 2 |
| no-data | 6 | 3 / 2 / 1 | 4 / 1 / 1 | 4 / 1 / 1 |
| text | 6 | 2 / 2 / 2 | 4 / 2 / 0 | 4 / 2 / 0 |
| follow-up | 6 | 1 / 1 / 4 | 4 / 0 / 2 | 4 / 0 / 2 |
| **all** | **60** | **17 / 18 / 25** | **21 / 11 / 28** | **22 / 10 / 28** |

- Good: answers what was asked and agrees with the data, or says correctly that there is none. Weak: part of the answer, a needless question back, or an honest miss. Wrong: a false statement, or another question answered. Follow-ups are judged mainly on the second turn.
- **Other figures or scope than asked, without saying so: B1 2 of 60, A 19 of 60 (agent on: 19).** This is the clearest difference. B1 more often refuses or asks.
- B1 and A (agent off) are both good on only 9 questions; at least one is good on 29. They fail in different places, and 31 questions have no good reply from either.
- 21 against 17 is not evidence that A is better overall.
- The agent changed 15 of 60 replies and improved the total by one (better: a10, s6; worse: n9, a6).

## Times (seconds per turn, 66 turns, one at a time)

| | median | 90th percentile | slowest |
|---|---|---|---|
| B1 | 0.93 | 2.5 | 12.6 |
| A, agent off | 0.63 | 1.2 | 16.9 (first use of the model, includes loading it) |
| A, agent on | 0.96 | 2.1 | 6.4 |

- GPU times; they say nothing about the 16-core server without a GPU. Another Python program (`arch-run`, not mine) was running on this machine throughout, so all times may be somewhat high.
- B1 start: 483 s the first time (374 s download, 76 s index, 23 s context), 46 s with its cache. It held 4.6 GB of memory. The cache on disk is about 610 MB.
- A reads live and has no such start or cache.

## What each is clearly better at

**B1**
- What the results contain, by exact model: regions of OSeMOSYS-GR (a3) and DLR_LEV (a10), DREEM's two variables (a6), years of E3ME 6.1 (a7). A answered these from model descriptions, which is another question.
- Refusing without substituting: GDP in 2200 (x1), Cyprus in MUSE (x2), GCAM 7.0 for Greece (x3), with the models that do have the data.
- Showing the exact scenario code, model version, study and "also available in". A shows "GCAM" for GCAM 7.0, gcam and GCAM-PR 5.3.
- Applying an exclusion as a filter and saying so (e5, partly e1). It fails when the exclusion is worded as "not", "without" or "all but" (e2, e3, e6).

**A**
- Follow-ups: 4 of 6 against 1 of 6 (f2, f5, f6).
- Text about studies and models: 4 of 6 against 2 of 6 (t1, t3, t6). B1 reads study questions as data requests.
- Plain wording and ranges over models (n10, n11), and unknown scenarios or topics named as such (x4, x5).

**Neither**
- Calculations: no good reply from any system. Shares, growth rates and rankings fail because the scope is read wrongly, not because of arithmetic.
- "Which models have X for place Y" (a1, a4, a9) and "without scenario X" (e3, e6).

## Causes found

1. **B1 cannot use `NDC_LTT` in most questions with the current data.** Reproduced: `explicit_scenarios_from_query` (canonical_aliases.py:519) treats `_` and `-` as the same and keeps the first in alphabetical order, so `NDC_LTT` becomes `NDC-LTT`, a scenario of the German chemical study. Choosing `NDC_LTT` from its own list fails too.
   Test in the copy only: preferring the spelling the user typed (one line) fixed n12 and f2 and changed four other replies without making them good. B1 would then be 19 / 18 / 23. The copy is back to the original.
2. **B1 changes the model named.** `GCAM-PR 5.3` became `GCAM-PR 7.0` (n7, n8) and `GCAM 7.0` with "times larger" became `TIMES-GEO` (c8), as its returned entities show. Cause in the code not traced.
3. **B1's name guard fires on exact names.** "GCAM 7.0" gives the question "GCAM or gcam?" (n1, c1, f1). After the study is named it answers rightly (9,677 Mt).
4. **A loses model version and scenario.** For GCAM 7.0 it used gcam from "Where is the world headed?" (n1, c1, c8, e6, f1). That study has no NDC_LTT for Brazil, and A then showed PR_NDC_CP as "NDC pledges" without a word (n8; the same pattern in n7, n12, c4, c6). Inferred from its scope lines and the data; the code path was not traced.
5. **A does not handle exclusions.** e4 asks for models other than TIAM and gets an answer from TIAM only.
6. **A misses regions under other codes.** "1 model has results for Italy: GLOBIOM" (f3); others use `ITA` or `IT`.

## Two facts about the data

- `GCAM` (EU path to net zero) and `gcam` (Where is the world headed?) are separate records, but for world CO2 their Baseline and CP_EI values for 2050 are the same (45,595 and 28,519 Mt), and equal GCAM-PR 5.3. Naming the study is right; calling them different models is not always. `MUSE` and `muse` do differ on world GDP (210,711 and 286,290).
- EU path to net zero, GCAM, Baseline, World CO2, 2030 is **-100** Mt in the API, between 38,300 (2020) and 45,595 (2050). Probably an error in the source; worth telling the data owner.

## What this suggests for joining them

1. First, in A: keep the exact model version and scenario code from the question, choose a study that has both, and never replace either without saying so. Show version, code and study in the reply. This touches most of A's 19 unsaid changes.
2. Take B1's availability answers from the results (models, regions, years, variables for a scope) and its "nothing substituted, these models have it" reply.
3. Take the idea of B1's exclusions (remove records before calculating, and say so), but write new recognition of "not", "without" and "all but".
4. Keep A's follow-ups, study and model texts, and wording.
5. Do not take B1's name guard or scenario matching as they are: causes 1 to 3 come first.
6. The agent gives no reason here to switch it on.

These are proposals from one small run. Points 1 to 3 should be tested on new questions.

## Every question

| | B1 | A, agent off | A, agent on |
|---|---|---|---|
| n1 | weak: Asks to choose between GCAM and gcam although GCAM 7.0 was named; safe, no number | wrong: Gives 9.2 Gt from gcam (Where is the world headed?), not GCAM 7.0 (9.68) | same |
| n2 | weak: Asks which study; two real candidates among five listed | wrong: 5.4 EJ from "tiam"; TIAM_Grantham has 17.7 to 18.6 EJ | same |
| n3 | good: 132 US$2010/t, scope stated | good: 132, with path and scope | same |
| n4 | weak: Only a link to the model directory | weak: "No page answers that directly"; 10.15 million is in the results | same |
| n5 | good: 36.52 EJ | good: 37 EJ, 18% below 2020 | same |
| n6 | good: 3,201 Mt, names the other studies | good: 3.2 Gt, study in scope | same |
| n7 | wrong: Says GCAM-PR 7.0 was asked (it was 5.3) and finds nothing | wrong: 31 EJ from gcam under PR_NDC_CP; right is 46.0 | same |
| n8 | wrong: Reads CO2 emissions as a cement capture variable | wrong: +0.37 Gt from another model version and scenario; right is -0.031 | same |
| n9 | weak: Looks for GDP at market rates only; GDP PPP exists for MUSE | weak: Searches the study text and says it is not there | wrong: Says MUSE has no results; GDP PPP gives 135,360 |
| n10 | weak: Asks which variable although generation was asked | good: 0.27 to 0.53 EJ, two models and study named | same |
| n11 | wrong: Picks an unrelated wind variable and says EU has no data | good: 3.1 EJ median, range 1.8 to 5.0 over six models | same |
| n12 | wrong: Says NDC_LTT is not reported (reads it as NDC-LTT) | wrong: $12 from PR_NDC_CP; NDC_LTT gives 105 to 595 | same |
| a1 | wrong: Drops hydrogen: lists 12 models with any data for Greece | wrong: Offers TIMES-CAC, a Caspian model, from page text | same |
| a2 | wrong: 63 scenarios of all studies | good: The four scenarios of the study | same |
| a3 | good: GREECE | wrong: Lists sectors, not regions | wrong: "Not recorded on the site"; the results have it |
| a4 | wrong: 35 models with any emissions variable, India dropped | wrong: Says a model from India "comes closest" | wrong: Two models developed in India |
| a5 | weak: Generic help | wrong: "PRIMES is not among the models documented here"; it has EU27 results | same |
| a6 | good: Both variables, exact | weak: Topic coverage from the model page, not its results | wrong: Claims seven socio-economic variables; there are none in the results |
| a7 | good: Table 2010 to 2050 | weak: Years only visible in the chart; text gives the trend | same |
| a8 | wrong: General model count | weak: Right two studies plus one that uses another NEMESIS version | same |
| a9 | wrong: "Models (0): none"; GCAM 7.0 and WISEE-EDM have it | weak: Steel study's models; a card shows GCAM steel for China | same |
| a10 | good: All four countries | wrong: General list of models | good: All four countries, from the study passage |
| c1 | weak: Asks GCAM or gcam | weak: 75% is close (74.5%), but from gcam 37 to 9.2 Gt, not GCAM 7.0 | same |
| c2 | wrong: 27 models with any demand variable | wrong: Lists the study's models, no ranking | same |
| c3 | weak: Asks for the scenario that was given | wrong: Says NDC_LTT has no results while its own chart shows it; no rate | same |
| c4 | weak: Asks for a capacity variable; does no share | wrong: 27% from gcam, PR_NDC_CP; right is 19.6% | same |
| c5 | weak: Gives only the CP_EI half (32,437) | wrong: Compares three other models; PROMETHEUS dropped unsaid | same |
| c6 | wrong: Says CO2 for India is not reported | wrong: "Still rising" from another model and scenario; right is 2030 | same |
| c7 | weak: All six values right, highest named, not ranked | wrong: "The one that projects 2.35 Gt", from study text | same |
| c8 | wrong: Reads the model as TIMES-GEO | wrong: 2.8 times from gcam; GCAM 7.0 gives 3.06 | same |
| e1 | weak: Removes GCAM and GCAM 7.0 and says so, but keeps GCAM-PR 5.3 | wrong: Quotes a 26 to 40 Gt range that includes GCAM | same |
| e2 | wrong: Reads "not E SMA" as a region | wrong: A sentence on investments that names EU-TIMES | same |
| e3 | wrong: Shows only current-policies scenarios, the opposite | wrong: Same: current policies only | same |
| e4 | wrong: TIAM left aside, but lists models with any economic variable | wrong: Answers from TIAM only, the excluded model | same |
| e5 | good: PROMETHEUS removed and said so | good: No PROMETHEUS in the study used; by luck, not said | same |
| e6 | wrong: Looks for CP_EI, the excluded scenario | wrong: gcam with current policies in the headline | same |
| s1 | wrong: Model description, no number | good: 555 EJ with its study in the scope line | same |
| s2 | good: 38,385 Mt | wrong: "26-40 GtCO2" from study text | same |
| s3 | good: Two source records with their studies | weak: "The model page does not say" | weak: "Yes, the same model"; true of the model, silent on the two records |
| s4 | weak: Looks for GDP at market rates only; honest miss | wrong: Compares two scenarios of muse; MUSE unsaid | same |
| s5 | good: Six series, 2,895 to 3,039 Mt | good: 3.0 Gt, study in scope | same |
| s6 | wrong: Lists all studies | wrong: Five studies, three without E3ME | weak: The right three studies, not told apart by name |
| x1 | good: No data for 2200, nothing substituted | wrong: GDP growth 2020 to 2050; 2200 ignored unsaid | same |
| x2 | good: No Cyprus in MUSE, names four models that have it | good: Says MUSE has none, gives E3ME | same |
| x3 | good: No Greece in GCAM, names five models that have it | good: Says GCAM has none, but only after a headline from other models | same |
| x4 | wrong: Ignores the unknown scenario, 26 series | good: Says there is no Green Dawn scenario, shows main ones | same |
| x5 | weak: Generic help | good: No published results on hospital beds | good: Outside what it can help with |
| x6 | weak: "Models (0): none" | weak: "HELIOS-9 has no results", never that the model is unknown | same |
| t1 | wrong: Reads "climate policy look" as a region | good: Purpose, project and models | good: Purpose and the study's questions |
| t2 | weak: Developer only, kind missing | weak: Developer only, kind missing | same |
| t3 | weak: Developers only | good: Kind, coverage and differences in a table | good: Same content |
| t4 | good: NDC and long-term target explained | weak: General scenario text; LTT in one late sentence | same |
| t5 | good: Purpose from its profile | good: Purpose, developer, type | same |
| t6 | wrong: Offers a steel energy variable | good: What the study is about | good: Same, with its research question |
| f1 | weak: Asks the same question twice | wrong: Follows, but from gcam: 32 Gt; right is 35.0 | same |
| f2 | wrong: NDC_LTT not found, also when chosen from its own list | good: 7.5 EJ, all other choices kept | same |
| f3 | wrong: Loses the question | wrong: "1 model for Italy: GLOBIOM"; false | wrong: Models developed by a team in Italy |
| f4 | good: Grantham, E4SMA | good: Grantham, E4SMA | same |
| f5 | wrong: Compares developers, not energy | good: 45 against 37 EJ, gap 8.8 | good: Same |
| f6 | wrong: Cannot find NDC_LTT, then asks for the variable | good: $29, same study as turn one | same |

Questions, expected answers, full replies and times: `C:/Users/steft/AppData/Local/Temp/claude/0399be79be825668/07a6de0a-115b-4579-a4cf-a3396e93bd5c/scratchpad/reports/headtohead.json` (it also holds B1's replies with the one-line test).

## Starting B1 again

Everything is in `C:/Users/steft/AppData/Local/Temp/claude/0399be79be825668/07a6de0a-115b-4579-a4cf-a3396e93bd5c/scratchpad/run`; nothing was installed system-wide.

```bash
bash C:/Users/steft/AppData/Local/Temp/claude/0399be79be825668/07a6de0a-115b-4579-a4cf-a3396e93bd5c/scratchpad/run/start-b1.sh      # http://127.0.0.1:8831, ready in about 50 s; stop with Ctrl+C
curl -s http://127.0.0.1:8831/health
node C:/Users/steft/AppData/Local/Temp/claude/0399be79be825668/07a6de0a-115b-4579-a4cf-a3396e93bd5c/scratchpad/run/ask.mjs B1 8831  # asks the 60 questions again and overwrites replies-B1.json
```

- Portable uv, Python 3.12.16, the environment, B1's copy and its data cache are there. `start-b1.sh` holds the settings: qwen3:4b for all roles, nomic-embed-text, reasoning off, no OpenAI key, request limit raised.
- The scratchpad is temporary. Move `run` as a whole only after editing the path in `env.sh`; the environment itself (`venv`) must then be made again.
- A, from its repository: `PORT=8821 ASSISTANT_AGENT=off bash evals/with.sh node C:/Users/steft/AppData/Local/Temp/claude/0399be79be825668/07a6de0a-115b-4579-a4cf-a3396e93bd5c/scratchpad/run/ask.mjs A-off 8821`.
- Left behind: `nomic-embed-text` and `qwen3:0.6b` in Ollama (the second was not used), and two server logs in A's ignored `evals/.cache/`. All servers started here are stopped and the models unloaded.
- Neither repository was changed. The folder `evals/blind` was listed once with its output thrown away; no file in it was opened.
