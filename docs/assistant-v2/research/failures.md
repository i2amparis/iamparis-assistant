# Why v2 fails: the 57 weak or wrong turns of the final 20 conversations

Source: `evals/conversations/{judgements,transcripts}-unseen-4` (c121 to c140, 100 turns, commit d3c135d). One reader (AI) assigned the causes below. No project file was changed and no language model was run.

## Main points

1. **The content is usually there and is not reached.** 21 of 57 turns fail this way; only 1 fails mainly because the site has nothing to say.
2. **Ranking is a smaller problem than routing.** For 27 failed turns I ran the existing keyword search over everything. With the visitor's own words a useful passage is in the top 5 for 14 (rank 1 for 8). With a full question, written by me, it is in the top 5 for 21 (rank 1 for 10). The assistant often did not search there: a rule picked one route, and that route looks at one kind of content.
3. **The state holds the wrong thing.** 10 turns lose the subject. The project page is not a subject at all, and a chart's source study replaces the study the visitor was reading about.
4. **First questions fail almost as often as later ones here:** 11 of 20 (55%) against 46 of 80 (58%). Better follow-ups alone will not be enough.
5. **No single mechanism is enough.** State, tools and retrieval together are likely to reach 43 of the 57; all five reach 51.

## Counts by cause (one main cause per turn)

| Cause | Turns | Wrong | Weak | First turn | Later turns |
|---|---|---|---|---|---|
| Subject lost | 10 | 9 | 1 | 1 | 9 |
| Wrong intent | 8 | 7 | 1 | 1 | 7 |
| Nearby question answered silently | 6 | 5 | 1 | 0 | 6 |
| Content exists, retrieval missed it | 21 | 14 | 7 | 6 | 15 |
| Content does not exist | 1 | 1 | 0 | 0 | 1 |
| Wrong data request | 4 | 4 | 0 | 1 | 3 |
| Unsupported claim | 0 | 0 | 0 | 0 | 0 |
| Repetition | 0 | 0 | 0 | 0 | 0 |
| Other | 7 | 0 | 7 | 2 | 5 |
| Total | 57 | 40 | 17 | 11 | 46 |

- Unsupported claims and repetition are never the main cause here, but come along with another one. Claims: 124.2, 135.2, 135.5, 139.2. Repetition: 126.3, 131.3, 131.5, 134.5.
- "Retrieval missed it" is broad: the wrong kind of content was searched, the right passage was ranked too low, or it was found and not shown (139.1). A stored answer that was not matched counts here too.
- In 7 turns the good reply is partly "this is not here" (125.4, 126.3, 128.2, 133.5, 134.5, 135.2, 139.3). The assistant showed something else instead.
- "Other": language of the reply (130.1, 137.1), plain wording (122.2, 136.5, 140.2), half an answer (121.3), a citation cut in pieces (132.5).

## First and later turns

| Set | First turn good | Later turns good |
|---|---|---|
| unseen (c61 to c80) | 11 of 20 | 40 of 83 |
| unseen-2 (c81 to c100) | 14 of 20 | 28 of 80 |
| unseen-3 (c101 to c112) | 5 of 12 | 21 of 48 |
| unseen-4 (c121 to c140) | 9 of 20 | 34 of 80 |
| **All** | **39 of 72 (54%)** | **123 of 291 (42%)** |

Over all sets later turns are worse, but about half of the first questions fail too. Of the 11 first-turn failures, 6 are content that was missed, 1 lost subject, 1 wrong intent, 1 wrong data request and 2 other.

## What each mechanism could fix

"Likely" means that this mechanism alone, working as intended, should make the reply good. "Partly" means it needs luck or another mechanism, or gives only an honest "not here". These are my judgements from reading, not measurements. Turns count under every mechanism that could fix them, so the rows overlap.

| Mechanism | Likely fixed by it alone | More, only partly or with luck | Upper limit | Only this one is likely to fix | Turns (likely) |
|---|---|---|---|---|---|
| Conversation state (S) | 11 | 2 | 13 | 11 | 123.3, 123.5, 135.1, 135.2, 135.3, 135.5, 136.3, 136.4, 137.4, 138.5, 140.3 |
| Tool loop (T) | 18 | 22 | 40 | 12 | 121.3, 122.3, 124.2, 124.5, 125.1, 125.2, 125.3, 125.5, 127.4, 130.4, 131.1, 131.4, 131.5, 132.5, 134.3, 136.2, 138.3, 139.2 |
| Hybrid retrieval over all content (R) | 20 | 6 | 26 | 9 | 122.1, 125.1, 125.2, 125.3, 127.3, 127.5, 129.5, 130.4, 131.3, 132.1, 132.3, 133.1, 134.1, 134.2, 134.3, 135.4, 137.3, 139.1, 139.2, 140.1 |
| Concept content (C) | 6 | 2 | 8 | 3 | 122.1, 122.2, 129.5, 132.2, 139.1, 139.4 |
| Answer check before sending (V) | 7 | 14 | 21 | 5 | 125.4, 126.3, 128.2, 131.3, 134.5, 137.3, 139.3 |

Likely coverage of combinations, of 57: tools + retrieval 32; state + retrieval 31; state + tools 29; **state + tools + retrieval 43**; with the answer check 48; with concept content too 51. Not reached by any: 130.1 and 137.1 (reply language), 136.5 (unit conversion), and three that are only partly reachable (128.4, 133.5, 140.2).

Reasoning per mechanism:

- **Conversation state.** One record of project, study, model, place, quantity, measure, scenario and the result on screen, filled from the page as well as from the talk, and replaced as a whole. It is the only likely fix for its 11 turns. Three of them are the IAM COMPACT page (135.1 to 135.3), two are one knock-on (136.3, 136.4).
- **Tool loop.** Needed where the answer is a lookup and not a passage: models by several facts, source-code link, citation, app library, study plus country. The size of this row assumes that qwen3:4b picks the right tool. It read the request reasonably in most of these turns (for example 124.2, 125.1, 130.4, 136.2) and code then chose the route, but its choice among tools is not tested here.
- **Hybrid retrieval.** Counted as: every question searches studies, stories, models, docs, FAQ, glossary and apps together, by words and by meaning, then reranks. A meaning-based index added behind the present routes would gain much less. Meaning-based matching itself matters most for the stored answers (122.1, 127.5, 137.3, 140.1) and tools (133.1).
- **Concept content.** Small and cheap: climate model in plain words, kinds of model (CGE, partial equilibrium), discount rate, clinker, exajoule. More would be needed for other visitors; this set has few such questions.
- **Answer check.** Alone it makes a good reply only where "we do not have this" is right or where a retry finds another route. It would stop many wrong replies from being sent, turning them into weak ones. Existing check: only a repeated headline is caught, and the text "These results do not answer that; this is what they do show" was judged wrong 7 times and weak 4 times out of 11 in unseen-2 to 4. A check has to trigger another attempt, not a notice.

**How to read the ceiling.** 43 likely turns would mean at most 86 good of 100, if every one worked and none of the 43 good turns broke. Neither will happen. If half to two thirds of them work, the result is about 65 to 72 before any losses. This range is a guess to plan with.

## Traced to the code

Read from the saved traces and the source in `apps/server/src/brain` (answer.ts unless named). Pure search and match functions were run again; whole turns were not replayed.

| Turn | Path | Cause in code |
|---|---|---|
| 123.3 | `understand` → `data` → end of `answerTurn` | Table pattern (line 2004) lacks "in a table"; the same headline then gets the "do not answer that" text |
| 124.5 | `inWhole` → `plainly` → `aboutModels` → `profileOf` | "What is the code for MUSE?" is taken as "what is MUSE"; the profile shows the first 6 short facts, "Source code" is the 11th |
| 125.1, 125.2 | `listStudies` | Filters by facets, else searches `request.topic` with `kinds: ["study"]`; the place and the stories are left out |
| 125.5 | place rule, line 2209 | "there" read as the held country; topic left over: "ok is  a map that shows who has no electricity" |
| 127.5 | `inWhole` → `platform` → `matchFaq` | Stored answer `upload-visible` not matched; the written answer was then rejected and a passage quoted |
| 129.5 | `respond` | `leansOn` skips the FAQ for 4 words or fewer after a result; the later retry requires a topic longer than 3 letters |
| 130.4 | `understand` → `eitherSide` → `data` | The model wrote "study", the request became "data"; subject mapped to all industry |
| 131.3, 131.5, 136.3 | `aboutStudy` | "Broad" pattern (find, say, about, show...) replaces the question by "What did the study ... find?" |
| 134.5 | `onLastAnswer`, line 1445 | "summary" redraws the last chart |
| 135.1 to 135.3 | `pageSubject`, line 71 | Returns study, model and tool; no project |
| 138.3 | `mixOf`, variables.ts:214 | Any "by sector" becomes the CO2 sector list |
| 138.5 | which-is-highest rule, about line 1605 | Uses the variables still held from turn 3; the chart comes from another selection |
| 139.1 | `listModels` | First 40 words of the right passage, without the sentence on discount rates |
| 139.2 | `aboutModels`, coverage part | First six letters of topic words against the coverage list: "climat" hits "Green Climate Fund" |

The common pattern: an early rule claims the message, nothing compares its result with the question, and no other route is tried.

## Do the other sets agree?

Their judgement files give verdicts without reasons, so I read headlines only and did not count causes. The same patterns appear:

- Subject or measure lost: 88.2 (Kenya "compared to its neighbours"), 95.2 to 95.4 (share of coal), 98.5 (EU becomes the world), 102.1 to 102.5 (jobs, five turns on CLEWs).
- Rule on a single word: 85.2 ("how expensive is that" gives the price of the site), 100.1 ("how is the data structured" gives personal data access).
- Study findings for any question: 82.2, 82.3. Nearby numbers: 93.1 (cost of green hydrogen gives production), 105.2.
- `evals/content/verdicts.md` says the same of single questions: a chart where the text answers, general findings for a subject the study does not treat, tools not found by everyday words, "the page does not say" although it does. Unsupported claims are named there more often (k.s08, n.g02).

## Limits

- 20 conversations by one writer, one run, AI verdicts and AI causes. Some turns could be filed under two causes; the order of the causes is firmer than the exact counts.
- "Exists" means the words are in data/*.json. Values in the live results service were not queried (131.5, 138.3, 140.3).
- The rank test uses passages I chose as right and, for the full questions, wording a rewriter may not reach.

## All 57 turns

"What went wrong" is the judge's reason. Mechanisms: S state, T tool loop, R retrieval, C concept content, V answer check; capital = likely alone, small = partly, - = none of these.

| Turn | Verdict | Question | What went wrong | Cause | Evidence (EXISTS / MISSING checked in data/*.json) | What would fix it | Mechanisms |
|---|---|---|---|---|---|---|---|
| c121.3 | weak | who did this study, can I quote it | Says how to quote it but not who did it; the citation is only a follow-up button. | Other | Half of a two-part question answered ("who" skipped). knowledge.json has `study:world-headed:how-to-cite-this-study`. Fixed route. | Citation tool; split compound questions | Tv |
| c122.1 | wrong | what is a climate model for school | Says it could not find an answer; the site's glossary defines these models, and turn 2 quotes it. | Content exists, retrieval missed it | EXISTS: glossary "Integrated assessment model (IAM)", faq `what-is-iam`. `matchFaq` = none; first useful passage ranks 6 behind `project:iam-compact:modelling-teams-2`. | Meaning-based search over FAQ and glossary; "climate model" entry | RCt |
| c122.2 | weak | can you say it easier | Now gives the definition, but in harder words than a 14 year old asked for. | Other | Right content, wrong register; not simpler. faq `what-is-iam` is plainer than the glossary text used. | Plain-words version per concept | C |
| c122.3 | wrong | who makes them | A paragraph about the IAM COMPACT project, not who makes models. | Content exists, retrieval missed it | EXISTS: developer field on every model, `modelling-teams` passages. Rewriting was right ("Who makes integrated assessment models?"); a second reading turned it into "who makes IAM COMPACT". | Model-facts lookup (developers); keep the rewritten question | Tr |
| c123.3 | wrong | in a table | Says the results do not answer that, and repeats the chart. No table, though the two numbers are there. | Wrong intent | The two numbers were held. The table rule (answer.ts:2004) accepts "table", "as a table", not "in a table"; then the repeat detector at the end of `answerTurn` wrote "These results do not answer that". | Treat format changes as an operation on the held result | St |
| c123.5 | wrong | Which policies are assumed in these numbers? | Describes the current-policies scenario of another study; the numbers are OPEN-PROM's Baseline. | Subject lost | Held study was `eu_china_baseline` / OPEN-PROM Baseline; answered from "Where is the world headed?". Site text on that baseline is one line, glossary has "Baseline scenario". | Resolve "these numbers" to the held study and scenario | St |
| c124.2 | wrong | which of those cover land use as well | Names only OPEN-PROM, which is not recorded as covering land use itself; GCAM, MUSE, OSeMOSYS, CLEWs and WILIAM are missed. | Content exists, retrieval missed it | EXISTS: 28 models list land use as covered, 11 of them with a GitHub/GitLab link (GCAM, MUSE, OSeMOSYS, CLEWs, WILIAM, MARIO...). Rewriting was right; answered from one passage. | List models by several facts at once | T |
| c124.5 | wrong | And where do I get the code? | A general description of MUSE. The repository link the site records is not given or mentioned. | Content exists, retrieval missed it | EXISTS: `models.45` fact "Source code" = github.com/EnergySystemsModellingLab/MUSE_OS. Subject was right. | Model-facts lookup | T |
| c125.1 | wrong | we work with communities in Kenya and Ethiopia on energy access, anything useful here? | Offers citizen solar studies on Greece and EU cities; the site has a Kenya and Ethiopia barriers story and models for both. | Content exists, retrieval missed it | EXISTS and ranks 1 in `searchKnowledge`: story "What stands in the way of mitigation in Kenya, Ethiopia..."; also CLEWs Kenya/Ethiopia, app 521. Studies route never looks at stories, models or tools. | One search over all kinds of content | RT |
| c125.2 | wrong | what are the main barriers in Kenya | 'Where is the EU headed?' for barriers in Kenya. | Content exists, retrieval missed it | EXISTS, ranks 1 for the typed words. `listStudies` searched the topic only ("energy access barriers", Kenya dropped), studies only. | Same | RT |
| c125.3 | wrong | and Ethiopia? | The same EU studies for Ethiopia. | Content exists, retrieval missed it | EXISTS, ranks 1 for the typed words. Same route; subject was carried correctly. | Same | RT |
| c125.4 | wrong | do you give funding | Answers who funds the site, not whether it gives funding. | Nearby question answered silently | `matchFaq` gives `funding` (who funds the site), score 0.8. Whether the site GIVES funding is not in data/*.json. | Check that the stored answer fits the question; add a FAQ entry | Vc |
| c125.5 | wrong | ok is there a map that shows who has no electricity | A chart of electricity generation in Ethiopia instead of an access map; Energy Access Explorer is in the library. | Wrong intent | EXISTS: app 521 Energy Access Explorer. Rule at answer.ts:2209 took "there" in "is there a map" as "that country" and asked for numbers. | Let the model choose the tool search | Tv |
| c126.3 | wrong | Which one is closest to the current ETS price? | Repeats the price range; never says it has no current ETS price. | Nearby question answered silently | No current ETS price on the site (true gap); app "ICAP Emissions Trading Systems Map" exists. The unknown part was dropped, same range shown again. | Say what is missing before showing numbers | Vt |
| c127.3 | weak | it keeps failing validation, says something about the unit | How validation works in general; nothing on units. | Content exists, retrieval missed it | EXISTS: `docs:file-format:what-each-error-means(-2)` and `the-rules` cover the Unit column. Ranks 7 typed, 3 with a full question; `validation` ranks 1. | Better ranking / more passages read | Rt |
| c127.4 | weak | can I check my file somewhere before uploading | Upload steps instead of a check beforehand; misses the online validation tool in the library. | Content exists, retrieval missed it | EXISTS: app 627 "IAM results online validation". `platform()` searches docs, project and page only. | One search over all kinds, tools included | Tr |
| c127.5 | wrong | And who can see the results once they're in? | How administrators tick and assign batches; nothing on who can see results. | Content exists, retrieval missed it | EXISTS: faq `upload-visible`. `matchFaq` finds it for "who can see the results I upload" only; passage ranks 18 typed, 3 full. | Meaning-based FAQ match | R |
| c128.2 | wrong | that's a non answer. show me one that was checked against what really happened | A count of models with world results; ignores the request for a check against reality. | Nearby question answered silently | No check against outcomes on the site (only some models calibrated on history, e.g. ATOM). Understood correctly, then listed models with world results. | Say plainly there is none | Vt |
| c128.4 | wrong | so the EU pays and the models say what the EU wants | Restates the funding, adds a Rotterdam card and does not meet the accusation. | Wrong intent | Read as "models for World". faq `neutral` and the 55%-target finding would support an answer. | Meaning-based FAQ match; a model that sees the accusation | rtv |
| c129.5 | weak | what mean EJ | 'A unit of energy' and a long source title; no sense of size. | Content exists, retrieval missed it | EXISTS: faq `units` matches (0.8) and has 278 TWh. Skipped: `leansOn` blocks FAQ for messages of 4 words or fewer after a result; the later retry needs a topic over 3 letters ("EJ" has 2). | FAQ/glossary always in the search | RCt |
| c130.1 | weak | Guten Tag, wie entwickeln sich die CO2-Emissionen in Deutschland bis 2050? | Right figures, but in English to a German question without a word about it. | Other | Right figures, answered in English without saying so. | Reply in, or name, the language | - |
| c130.4 | wrong | Gibt es auch etwas zur chemischen Industrie in Deutschland? | Energy use of all German industry; the site has a study on exactly the German chemical industry. | Wrong intent | EXISTS, ranks 1: "Circularity in the German chemical industry". The model wrote "study"; code changed it to "data" and mapped to `Final Energy\|Industry`. | Search text and data, compare fit | RTv |
| c131.1 | weak | what is this study about in two sentences | Gives findings, not what the study is about. | Wrong intent | EXISTS: the study summary. `aboutStudy` "broad" rule treats "about" as "what did it find". | Study tool with summary and findings apart | Tv |
| c131.3 | wrong | did they find it feasible? | Repeats the emission figures word for word; feasibility is not touched. | Nearby question answered silently | PARTLY EXISTS: introduction and citation title name feasibility concerns. Question replaced by "What did the study find?" (see trace), so the miss was invisible. | Search inside the study with the real question; check the reply | RVt |
| c131.4 | weak | where is it published | 'Open-access publication from van de Ven et al. (2023)' without journal, DOI or link, which the site has. | Content exists, retrieval missed it | EXISTS: `post-glasgow:how-to-cite-this-study` with journal and DOI; another sentence was picked. >50 typed, 2 with a full question. | Citation tool; full question first | Tr |
| c131.5 | wrong | show me India in that study | The same global findings a third time; India is not mentioned, not even as missing. | Nearby question answered silently | Whether the study has India was not looked up. `aboutStudy` "broad" matches the word "show", so findings came a third time (also repetition). | Data lookup held to this study | Tv |
| c132.1 | weak | why does poland spend more without the pipelines?? seems backwards | Restates that Poland spends more, with cost figures, but not the reason (cannot import cheaply, must retrofit kilns early). | Content exists, retrieval missed it | EXISTS: `...spends-more-and-produce-3` gives the reason and both amounts. Passages 1 and 2 were used, 3 ranks 6. | Read neighbouring passages / rerank | R |
| c132.2 | wrong | what do they mean by clinker | Main findings of the study instead of what clinker is. | Content does not exist | MISSING: clinker occurs in 13 passages, defined in none (closest: "clinker factor"). No glossary entry. | Concept entry | C |
| c132.3 | weak | is there the same thing for steel | One fitting study without written results; misses Industrial transformation, which has findings on steel. | Content exists, retrieval missed it | EXISTS: "Industrial transformation" ranks 2 and has steel findings. `unstated()` returned at once because the first hit had no result. | Use the next hit when the first is empty | Rt |
| c132.5 | weak | thx. how do i cite the poland one | The citation has lost its author, year and title; only site, address and status are left. | Other | Right passage found, then cut into sentences: "TRANSIENCE project (2026). Decarbonising..." lost. `cite()` skipped: it needs "this/it/that" or the full title. | Citation tool that copies the whole reference | T |
| c133.1 | wrong | I teach geography to 16 year olds. Which of these tools would work in a classroom? | One satellite emission-detection site for a school class; nothing suited to 16 year olds. | Content exists, retrieval missed it | EXISTS: En-ROADS ("educators"), C-ROADS, Shortfall; faq `weather-model` names En-ROADS for a class and ranks 3. `searchApps("classroom tools")` = nothing. | Meaning-based tool search | Rt |
| c133.5 | wrong | Could you make me a lesson plan with those two? | Offers the Circular Carbon Economy Index as a lesson plan; does not say it cannot write one. | Wrong intent | A request to write something was run as a tool search for "lesson plan"; "those two" ignored. No lesson plan on the site. | Keep both tools; say what it cannot do | svt |
| c134.1 | wrong | Is the EU going to meet its 2030 target with the policies it has? | Reads the 2030 target as net zero by 2030. The study says 39-51% cuts against 55%. | Wrong data request | EXISTS: faq note `eu-2030-target` (39-51% against 55%). "2030 target" was read as net zero by 2030 (`composeWhen`). | Text before numbers when a study answers it | Rtv |
| c134.2 | weak | That is before Fit for 55 no? What about with it | Honest that one study's text does not say, but gives nothing from EU path to net zero. | Content exists, retrieval missed it | EXISTS: "EU path to net zero" ranks 2 for Fit for 55. Only the first study was opened. | Search several studies | Rt |
| c134.3 | wrong | how dependent is Europe on gas imports in 2050 | All energy imports in dollars, $0.46 to $150 trillion, for a question on gas dependency. The study text says how gas imports go per model. | Wrong data request | EXISTS: `eu-headed:...current-policies-3` says gas imports per model (rank 4). "gas imports" mapped to `Import\|Energy`, in dollars. | Text and data together; refuse a wider variable | RTv |
| c134.5 | wrong | send me a summary by email | Ignores the email request and shows the import chart again. | Wrong intent | No e-mail function. "summary" matched the rule at answer.ts:1445, so the last chart came again. | Check before sending; list of things it cannot do | Vt |
| c135.1 | wrong | who is in this project | Lists the platform's nine projects to someone on the IAM COMPACT page. | Subject lost | Page /iam-compact ignored: `pageSubject` knows studies, models and tools, not projects. faq `projects` answered. | Project from the page as subject | S |
| c135.2 | wrong | is it still running | Says IAM PARIS is running and works on a phone. | Subject lost | Same; "it" became IAM PARIS. Project dates are not in data/*.json, so the good reply is "not stated". | Same, plus honest gap | Sv |
| c135.3 | wrong | what did it study? | Describes IAM PARIS, not IAM COMPACT's seven studies. | Subject lost | EXISTS: `project:iam-compact:studies-models-and-funding` lists the 7 studies. "it" became IAM PARIS. | Same | S |
| c135.4 | wrong | behaviour one sounds interesting. is meat in there? | Says there is no answer on the site; the study's scenario protocol names less meat consumption. | Content exists, retrieval missed it | EXISTS and ranks 1 for the typed words: `study-7:checked-behaviour` (score 26.6 for a full question). Model route with topic "food" was taken. | One search with the typed words | Rst |
| c135.5 | wrong | and how is that different from ENCLUDE | Compares ENCLUDE with the whole platform, not with IAM COMPACT or the behaviour study. | Subject lost | "that" became IAM PARIS instead of the behaviour study / IAM COMPACT. | Keep the project and study in hand | St |
| c136.2 | wrong | how much sun do we get there | Solar power output of Greece falling 55% for a question on sunshine; Global Solar Atlas is in the library. | Wrong data request | EXISTS: app 545 Global Solar Atlas. "solar radiation" mapped to `Secondary Energy\|Electricity\|Solar`. | Tool search; refuse a different quantity | Tv |
| c136.3 | wrong | what does the study say for greece | Switches to the global warming study; nothing on Greece. | Subject lost | EXISTS and ranks 1 for the typed words. The chart of turn 2 had made "Where is the world headed?" the held study. | Remember the study the visitor was shown, not the source of the last chart | Sr |
| c136.4 | wrong | is that tariff available now? | Says the global study does not mention it; the 87 €/MWh tariff was in turn 1. | Subject lost | EXISTS: 87 EUR/MWh in turn 1 and in `power-people`. Follows from 136.3. | Same | S |
| c136.5 | weak | ok. what will electricity cost in greece in 2030 | A 2030 price with scenario, but wholesale and in 2010 dollars per GJ, unreadable for a shop owner. | Other | Right row; wholesale, 2010 dollars per GJ is unreadable for this visitor. | Convert units in code | - |
| c137.1 | weak | bonjour, quelle est la part du nucléaire dans l'électricité en France en 2050 selon vos modèles ? | Right share, 49%, with range; in English to a French question without a word about it. | Other | Right share, in English without saying so. | Reply in, or name, the language | - |
| c137.3 | wrong | pourquoi les modèles ne sont pas d'accord ? | Compares nuclear with all electricity; why models disagree is not answered. | Wrong intent | EXISTS: faq `disagree`, matches "why don't the models agree?" at 1.0. `onLastAnswer` took it first and compared the two variables of the share. | FAQ before chart rules; check the reply | RVt |
| c137.4 | weak | non je voulais dire en 2030, pas 2050 | Takes the year, but gives EJ instead of the share asked about. | Subject lost | Subject and place kept, the measure (share) lost: EJ instead of %. | Keep the measure in the state | S |
| c138.3 | wrong | by sector | CO2 emissions by sector, without saying hydrogen was dropped. | Wrong data request | `Final Energy\|Industry\|Hydrogen`, `...\|Transportation\|Hydrogen` are known names in variables.json (values for this study not checked). `mixOf` (variables.ts:214) returns CO2 sectors for any "by sector". | Variable lookup by subject and sector; refuse a different quantity | Tv |
| c138.5 | wrong | which is the highest and why | CO2 from transport as the 'highest' above a hydrogen chart; not the highest model, no why. | Subject lost | Chart is hydrogen, words are CO2 by sector: the four variables of turn 3 were still held. | One held result, replaced as a whole | Sv |
| c139.1 | wrong | What discount rate do your models use? | A sentence on operating costs from EU-TIMES; no discount rate, no mention that it differs by model. | Content exists, retrieval missed it | EXISTS, ranks 1: EU-TIMES passage on discount rates; DICE, TIMES-CAC too. `listModels` showed only its first 40 words, before the relevant sentence. | Concept entry; quote the sentence that matches | CRt |
| c139.2 | wrong | does DICE include damages from climate change | Says 'No' about an unrelated policy item. DICE has a damage relationship, on its own page. | Content exists, retrieval missed it | EXISTS, ranks 1 with score 41.8: DICE has a "climate-damage relationship". `aboutModels` compared words of the coverage list ("climat" hits "Green Climate Fund") and said No. | Read the model page before the coverage list; check yes/no | RTv |
| c139.3 | weak | and GEM-E3? | What GEM-E3 covers; damages not addressed. | Nearby question answered silently | GEM-E3 page has no passage on climate damages (searched). The gap was not said. | Say the page does not say | Vt |
| c139.4 | wrong | what is the difference between a CGE model and a partial equilibrium one | A description of GEM-E3 instead of the difference. | Content exists, retrieval missed it | PARTLY EXISTS: GCAM page states partial against general equilibrium in one sentence (rank about 5). No glossary entry. | Concept entries for model types | Cr |
| c140.1 | wrong | Good morning! My grandson told me about this website. What can I do here? | Tells a pensioner about ticking pages and assigning batches. | Content exists, retrieval missed it | EXISTS: faq `where-to-start` matches "What can I do here?" at 1.0, nothing with the greeting sentence in front. | Meaning-based FAQ match per sentence | Rt |
| c140.2 | weak | He lives in Canada. Will it get much warmer there? | A Canadian figure from the site's data, but not what it is measured from, nor what +0.36 °C means. My want was mistaken in saying the site has none. | Other | Right series; what it is measured from is not explained. | Note per variable (base year of warming) | c |
| c140.3 | wrong | I see. And what do they emit, compared to us in Italy? | Italy under two scenarios; Canada is dropped without a word. | Subject lost | "they" = Canada, held from turn 2, dropped when Italy was named. | Comparison adds to the held place | St |
