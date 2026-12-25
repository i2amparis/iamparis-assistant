# Case study: how good assistants answer

Prepared on 2026-12-25 to guide the redesign of the IAM PARIS assistant. The design it is tested against is in [CONTRACT.md](CONTRACT.md).

**How to read the evidence.** Numbers in square brackets point to the source list. **[P]** means we opened the primary page. Pages were read through a tool that extracts and summarises text, so we paraphrase and quote rarely. **[S]** means second-hand: a search summary, not the page itself. **Our inference** marks reasoning that no source states. This was desk research: we did not use the products, so the table reports what their makers document, not what we saw them do.

## The short version

1. **Answer in the first sentence, then stop.** Short and direct beats complete. Detail belongs behind follow-up buttons.
2. **Code should state the numbers.** The World Bank, Data Commons and Tableau all keep the model away from producing figures. Our contract does the same.
3. **Even correct numbers can carry a wrong conclusion.** Models quote supplied figures well and draw inferences from them badly, so rankings, trends and comparisons must also come from code.
4. **Citations do not prove an answer.** Checking only the numbers in a written answer, as the contract does, misses most ways it can be wrong.
5. **Assume, show the assumption, and let people change it.** Ask only when a wrong guess would waste the user's time.
6. **On our server, reading is a bigger cost than writing.** Few, short passages matter more than a clever prompt.
7. **Scenario ranges are not probabilities.** No product we reviewed handles this for us. It is the mistake most specific to IAM PARIS.

## What the good ones do

"Not stated" means that the pages we read do not say.

| Product | What it answers | Answer anatomy | Grounding | Clarifying and refusing | What we take |
|---|---|---|---|---|---|
| Our World in Data [1] | Search over charts, articles and short data insights; not a chat | Charts and key data points inside the results; different layouts for countries and topics | Its own published charts | Not stated | Show the evidence in the reply, with a layout that fits the question |
| Data Commons Explore [2] | Questions about public statistics | Charts chosen for the question, with sources | The model maps the question to datasets; it does not generate data | Picks the most likely reading; users cannot yet choose sources | Model understands, code answers |
| World Bank Data360 Chat [3, 4] | Development indicators | Text and charts, with marks on numbers | Each marked number is checked against its source record | An unchecked number is never shown as verified | Fail closed on numbers |
| World Bank AVA [5] | Questions about reports | Cited text linked to passages | Curated report library | Sends exact data points to the data site; gives no policy recommendations | Say what is out of scope and where to go |
| ClimateQ&A [6] | Climate and biodiversity questions | Summary, with pages and passages beside it | IPCC and IPBES reports | Politely redirects off-topic questions | Passage next to claim |
| Climate Policy Radar prototype [7] | Questions about one policy document | Cited bullets with evaluation scores | Passages from that document | Guardrails before and after generation; may give no response | Several checks, because each one leaks |
| IEA World Energy Outlook agent [8] | One flagship report and its free dataset | Not stated | That report and dataset | Asks users to name topic, region, scenario and year | Do that work for the user with chips |
| Copernicus Observia [9] | Finding and using Copernicus products | Text, thumbs up or down | Selected sources, with a claim check; open Mistral model on local infrastructure | Not stated | A public body can run a local open model |
| Databricks Genie [10, 11] | Questions over company tables | Summary, table, chart, editable filters, how it read the question, follow-ups | Generated SQL; approved queries are labelled | Clarifies or says it cannot answer; its documentation lists "why" questions as unsuitable for basic chat | Editable filters, benchmark questions |
| ThoughtSpot Spotter [12] | Questions over business data | Chart with the interpretation as editable tokens | Tokens define the query | User corrects a token; a follow-up highlights what changed | Show what changed |
| Power BI Copilot [13] | Questions over reports | Visual, summary, matched phrase, how it arrived there | Human-approved answers are tried first | Shows how the prompt was matched | Curated answers for common questions |
| Tableau Pulse [14] | Changes in followed metrics | Short written summary | Facts put into templates first, then summarised by a model | Not applicable | Templates are respectable, if they state findings |
| Hex Threads [15] | Data analysis | Live steps that collapse when done, then charts and cell references | Generated SQL, endorsed assets first | Not stated | Status while working, tidy afterwards |
| Perplexity [16] | Open web questions | One conversational answer, numbered citations | Web pages | Keeps context for follow-ups | Numbered sources |
| Stripe Dashboard assistant [17] | Help articles and the user's own payments data | Text, in a side drawer | Retrieved docs; account analytics | Confirms before acting | One panel for both help and data |
| Intercom Fin [18] | Customer support | Conversational text | Help content, retrieved and reranked | Clarifies when needed; hands over to people | Unanswered questions become a list of content gaps |

Three more names from the brief. ClimateGPT is a family of climate models designed to work with retrieval [19]. ChatClimate compared GPT-4 alone, a version limited to the IPCC report, and a hybrid; IPCC authors scored the hybrid most accurate [20]. ECMWF announced a DestinE chatbot that aims for short, explained answers, with a prototype expected in early 2026; we did not check whether it is live [21].

## Findings, and what each one decides

### F1. Lead with the answer and keep it short

**Evidence.** Nielsen Norman Group watched nine people use eight site chatbots. They typed little, expected speed and wanted to skim. The advice is to give the essential answer first and move background into suggested follow-ups. One bot put its limitation in the second paragraph, where a reader could miss it [22, P]. The study is small and qualitative.

**For IAM PARIS.** In a 420 px panel, a reply that describes the query uses the most valuable line for nothing. Short answers also suit the hardware: at 14 tokens per second, 80 tokens take about 6 seconds and 250 take about 18.

**Decision.** The headline states a finding, or says that we do not have it. Written answers stop at about 80 tokens, or three sentences. This is tighter than the contract's "one to three short paragraphs".

### F2. Code words the numbers, and the conclusions too

**Evidence.** In Google's Data Commons study, models given the data tables stated figures correctly about 99% of the time. Their inferences from those figures were wrong 6 to 20% of the time, for example leaving a country out of a top five [23, P]. Tableau found that facts written into templates first were summarised more reliably, yet its team still saw values altered, dropped or repeated during development [14, P]. The World Bank's Proof-Carrying Numbers checks each displayed figure against its record under a stated rule: exact, rounded, alias or tolerance [4, P].

**For IAM PARIS.** The contract is right, and the old templates were not wrong because they were templates. They were wrong because they reported the filter and not the finding.

**Decision.** Values, units, years, directions, rankings, counts and "about half" all come from code. The model never rewrites a data answer. Rounding rules are written down and tested.

### F3. Check claims, not only numbers

**Evidence.** An audit of four generative search engines found that 51.5% of sentences were fully supported by their citations, and 74.5% of citations supported their sentence. Citation precision was inversely correlated with perceived usefulness (r = -0.96) [24, P]. The engines tested are from 2023, so the lesson matters more than the levels. In a later study only 30% of ClimateGPT 7B's claims were supported by the passages it was given; changing the training data raised that to 57% [25, P]. Smaller models have been found to hallucinate or abstain often even when the context is sufficient [26, P].

**For IAM PARIS.** "The model uses more nuclear because policy is stricter" contains no number and would pass the contract's check. A figure that appears in a passage can also be attached to the wrong year or model.

**Decision.**
- Each written sentence must cite a passage that was retrieved in that turn. Code checks that the passage exists and that the sentence shares its key terms, including any model, region or variable names.
- A number must match together with its unit and year.
- If a sentence fails, it is dropped. If too little remains, we quote the best passage.
- If retrieval is weak, the model is not called.

Word overlap is a crude test and will miss reversed meanings. That is why faithfulness also needs human review (F8).

### F4. Never show text that may be withdrawn

**Evidence.** Streaming is valued. In blind votes in a French public chatbot arena, the same stored text won 57% of decisive votes when streamed and 29% when shown at once [27, P]. A comparison of two answers is not the same as our panel, though. Nielsen Norman Group reports that streamed dense text overwhelmed a participant [22, P], and advises against autoscrolling, so that people can read from the top [28, P].

**For IAM PARIS.** The contract streams `delta` events and lets `done` replace them. A reader could therefore see an unsupported claim before it is removed.

**Decision.** Stream checked sentences, not raw tokens. A 25-token sentence delays the text by about 2 seconds, which the status line covers. Code-worded answers appear at once, because there is nothing to wait for. The view stays at the top of the new answer.

### F5. Assume visibly; ask rarely

**Evidence.** Clarification can help: in one study GPT-3's question-answering accuracy rose from 22.7 to 40.8. But fewer than half of the examples benefited, and methods for deciding when to ask were only modestly better than chance [29, P]. Models also tend to settle silently on one reading of an ambiguous question [30, P]. Nielsen Norman Group advises asking only when a query is ambiguous, because questions add friction [22, P]. Databricks tells authors to define exact triggers for clarification [11, P]. Across six generation tasks, models performed 39% worse on average in multi-turn, underspecified conversations, partly because they leaned on early assumptions [31, P].

**For IAM PARIS.** A 4B model should not decide whether it is uncertain. Code can, because it knows which fields are missing and whether each candidate has data.

**Decision.**
- Defaults for region, period and scenario are fixed in code and shown as chips marked "assumed".
- We ask only when the topic itself is missing or two readings lead to different data. Even then we show something useful.
- The conversation is kept as a typed state that is updated each turn, not as a transcript for the model to reinterpret.
- After a follow-up, the changed chip is marked, as in Spotter [12, P].

### F6. Talk about scenarios as scenarios

**Evidence.** Carbon Brief's guest post on IPCC scenario ensembles says not to treat them as a statistical sample, not to focus only on medians, not to cherry-pick single scenarios, and not to read a missing scenario as impossible. It describes scenarios as "what-if" stories, not forecasts [32, P]. A paper in npj Climate Action makes a similar point about the IPCC database [33, S; the page returned an error].

**For IAM PARIS.** "Emissions fall by about half" sounds like a forecast. "Most models agree" sounds like confidence. Both would be written by our own code.

**Decision.** Multi-model headlines give the range and the number of models. A median never appears alone. The words "likely", "expected" and "will" are banned from data answers. The contract adds the scenario caveat "when it matters"; we make a short label permanent on every multi-model result. "Can I trust these numbers?" gets a written, curated answer.

### F7. Design for the slow part: reading

**Evidence.** Anthropic recommends the simplest system that works, with routing and checks in code [34, P]. Its retrieval study found 20 passages better than 5 or 10, and combined contextual embeddings with keyword search to cut failed retrievals by 49% [35, P]. On constrained output, one study found that strict formats hurt reasoning, with mixed effects on classification [36, P]. A vendor rebuttal re-ran three tasks with matched prompts and found no loss [37, P]. Ollama supports schemas and suggests repeating the schema in the prompt and using temperature 0 [38, P]. It unloads idle models after five minutes by default [39, P].

On waiting, the established limits are 1 second for an unbroken train of thought and 10 seconds for attention [40, P]. In one experiment, answers that started after 2 seconds were rated less thoughtful than those after 9 or 20 [41, P]. A larger observational study linked slow replies to fewer follow-ups [27, P]. We side with speed: a data tool should not seem wiser by being slow.

**For IAM PARIS.** At about 100 uncached tokens per second:

| Passages sent | Tokens (150 each) | Reading time |
|---|---|---|
| 3 | 450 | about 4.5 s |
| 5 | 750 | about 7.5 s |
| 20 | 3,000 | about 30 s |

These are calculations from our measured rates, not benchmarks. Conversation text and the understanding step come on top. Twenty passages are not possible here.

**Decision.**
- Rules answer obvious messages without the model.
- The understanding prompt puts fixed text first and the user's message last, so the cached part stays valid. Its output is a short, flat schema.
- Retrieval combines keywords and embeddings but sends at most three short passages.
- The model is kept loaded. We must measure whether the answer prompt evicts the cached understanding prompt (our inference; no source confirms it for our setup).

### F8. Measure the parts, then the conversation

**Evidence.** OpenAI advises testing early, scoring tool choice and arguments separately, and calibrating automated judges against people. It warns that judges favour longer answers and certain positions [42, P]. Strong judges reached over 80% agreement with human preferences, but with position, verbosity and self-enhancement biases [43, P]. Climate Policy Radar's relevance judge reached an F1 of 75.3% against experts, and the team combined three faithfulness checkers [7, P]. Databricks suggests saving reviewed questions as benchmarks, with varied phrasings [11, P]. A home-automation study found that good average scores can hide unsafe behaviour: one small model acted on 87.2% of requests for devices that did not exist [44, P].

**For IAM PARIS.** Most of our output can be checked exactly, so an LLM judge is a last resort. The 4B model must not grade itself. Requests for data we do not hold need their own score.

**Decision.** Five separate scores: understanding (intent and each field), data (values against the rows), refusal (both missed and unnecessary), written answers (claim support and citation precision, checked by a person on a sample), and conversations (whole task completed). A held-out set is written by someone who did not write the rules, and is not used for tuning.

### F9. Help people start, continue and recover

**Evidence.** Clickable suggestions are recommended both at the start and after answers, and should not repeat ones already passed over [28, P]. They work best when they fit the task in hand [45, P]. Chatbots should state what they cover and show awareness of the page [28, P]. When a system fails, Google's guidebook advises saying why and offering a way forward [46, P]. Microsoft's 18 guidelines include efficient correction, scoping when in doubt and granular feedback [47, P].

**For IAM PARIS.** "Hi" should produce a sentence and three real questions, not a menu. The contract has no field for feedback, no stop control and no mention of the page the user is on.

**Decision.** Add a thumbs up or down with a reason, a stop button, and the current page as context for "this study" or "this model". Log unanswered questions as a list of content gaps. Every suggestion is run in tests before it can be shown.

## What we deliberately do not copy

- **An open-ended agent.** Agents suit tasks whose steps cannot be predicted, and they cost more and compound errors [34]. Our actions are known.
- **Generated SQL.** A typed request over a known catalogue removes a whole class of failure. We lose unusual questions, and accept that.
- **Web search and general knowledge.** Answers that cannot be traced to IAM PARIS would weaken the reason to use it.
- **Twenty passages, rerankers and several checking models.** They are sound, but too slow on this CPU.
- **Confidence scores.** We have no calibrated probability to show. Sources, ranges and model counts are honest substitutes.
- **Visible reasoning.** Genie and Hex show their steps to analysts. A public visitor needs the scope chips and one status line.
- **Deliberate delay.** It may raise perceived quality, but that is not a reason to trust an answer.

## Checklist for the new assistant

Thresholds marked * are our proposals, not published standards.

| # | Check | From |
|---|---|---|
| 1 | The first sentence of every data reply states a finding or says the data is missing; it never describes the query | F1 |
| 2 | Written answers have at most three sentences* and no opening pleasantry | F1 |
| 3 | No raw variable path appears in a sentence | F1 |
| 4 | Every number in a data reply matches the rows under a written rounding rule | F2 |
| 5 | Every ranking, direction and comparison is recomputed from the rows in a test and agrees | F2 |
| 6 | Every written sentence cites a passage retrieved in that turn | F3 |
| 7 | Planted errors with no number in them (wrong model, reversed cause) are tested, and the catch rate is reported | F3 |
| 8 | A correct number with the wrong year or unit is rejected | F3 |
| 9 | With no relevant passage, the model is not called and the reply says so | F3 |
| 10 | No streamed text is later removed or contradicted by `done` | F4 |
| 11 | The panel does not scroll away from the start of a new answer | F4 |
| 12 | Every default the user did not state appears as an "assumed" chip that can be changed in one click | F5 |
| 13 | No reply contains more than one question, and none contains only a question | F5 |
| 14 | "And for India?" changes the region, keeps everything else, and marks what changed | F5 |
| 15 | A correction in turn three is still respected in turn six | F5 |
| 16 | Multi-model answers give a range and a model count; no median appears alone | F6 |
| 17 | "Likely", "expected" and "will" do not appear in data replies, and the scenario label always does | F6 |
| 18 | "No scenario shows this" is never worded as "this is impossible" | F6 |
| 19 | On the server: status within 1 s*, first checked sentence within 10 s*, at the 95th percentile | F7 |
| 20 | At most three passages are sent, and prompt size is logged for each turn | F7 |
| 21 | With the model switched off, common data questions still get full answers | F7 |
| 22 | Results on held-out questions are reported separately from tuning questions, by part | F8 |
| 23 | Requests for models, regions or variables we do not hold are scored for false answers and false refusals | F8 |
| 24 | "Hi" and "Can I trust these numbers?" get a real reply with working suggestions, not a menu | F9 |
| 25 | Every follow-up shown works when sent, and none repeats one already used in that conversation | F9 |

## Limits of this study

Vendor pages describe intended behaviour and are not independent evidence. Several cited studies used larger or older models, or other tasks. None measured Qwen3 4B on scenario data, so our own tests must decide. For several papers we read only the abstract; these are marked below. We did not find primary documentation on the answer format of ChatGPT, Claude or Gemini for data questions, or of the Vercel, Supabase and Algolia assistants, that was detailed enough to include. Notion's help page says that Enterprise Search cites its sources, but not how [48]. Kapa, a vendor, argues that saying "I don't know" is the strongest guard against hallucination [49].

## Sources

All accessed on 2026-12-25. Opened by us unless marked otherwise.

1. Our World in Data, new search. https://ourworldindata.org/introducing-new-search
2. Data Commons, FAQ. https://datacommons.org/faq
3. World Bank, AI for Data hub. https://worldbank.github.io/ai4data/hub
4. World Bank, Proof-Carrying Numbers. https://worldbank.github.io/pcn/
5. World Bank Group Institute, AVA. https://www.wbginstitute.org/ava
6. Ekimetrics, ClimateQ&A documentation. https://ekimetrics.github.io/climateqa_docs/docs/intro
7. Climate Policy Radar, Responsible RAG for climate decision making (main text read; the end of the page was cut off). https://arxiv.org/html/2410.23902v1
8. IEA, World Energy Outlook 2026 GPT. https://www.iea.org/data-and-statistics/data-tools/world-energy-outlook-2026-gpt
9. Copernicus Land, Observia AI. https://land.copernicus.eu/en/news/copernicus-observia-ai-launched-to-guide-users-through-copernicus-data
10. Databricks, Use a Genie Agent. https://learn.microsoft.com/en-us/azure/databricks/genie-agents/talk-to-genie
11. Databricks, Curate an effective Genie Agent. https://learn.microsoft.com/en-us/azure/databricks/genie-agents/best-practices
12. ThoughtSpot, Getting started with Spotter. https://docs.thoughtspot.com/cloud/latest/spotter-getting-started
13. Microsoft, Power BI verified answers. https://learn.microsoft.com/en-us/power-bi/create-reports/copilot-prepare-data-ai-verified-answers
14. Salesforce, insight summarisation for Tableau Pulse. https://www.salesforce.com/blog/tableau-pulse/
15. Hex, Threads. https://learn.hex.tech/docs/explore-data/threads
16. Perplexity, How does Perplexity work? https://www.perplexity.ai/help-center/en/articles/10352895-how-does-perplexity-work.md
17. Stripe, Dashboard assistant. https://docs.stripe.com/assistant
18. Intercom, Fin AI Agent explained. https://www.intercom.com/help/en/articles/7120684-fin-ai-agent-explained.md
19. ClimateGPT (abstract only). https://arxiv.org/abs/2401.09646
20. chatClimate (abstract only; the published Nature version returned an error). https://arxiv.org/abs/2304.05510
21. ECMWF, DestinE chatbot. https://destine.ecmwf.int/news/development-seed-to-create-a-climate-and-weather-chatbot-in-destine
22. Nielsen Norman Group, Less chat, more answer. https://www.nngroup.com/articles/less-chat-more-answer/
23. Google, Knowing When to Ask (Data Commons and language models; results sections read). https://arxiv.org/pdf/2409.13741
24. Liu et al., Evaluating Verifiability in Generative Search Engines (abstract and introduction). https://arxiv.org/pdf/2304.09848
25. Listen to the Context: faithful models for climate questions. https://arxiv.org/html/2505.15633v1
26. Sufficient Context (abstract only). https://arxiv.org/abs/2411.06037
27. Worth the Wait? Response time and streaming (abstract only). https://arxiv.org/abs/2611.33050
28. Nielsen Norman Group, 10 guidelines for site AI chatbots. https://www.nngroup.com/articles/ai-chatbots-design-guidelines/
29. Zhang and Choi, Clarify When Necessary. https://arxiv.org/html/2311.09469
30. Disambiguate First, Parse Later. https://arxiv.org/html/2502.18448v2
31. LLMs Get Lost In Multi-Turn Conversation (abstract only). https://arxiv.org/abs/2505.06120
32. Carbon Brief, How not to interpret the emissions scenarios in the IPCC report. https://www.carbonbrief.org/guest-post-how-not-to-interpret-the-emissions-scenarios-in-the-ipcc-report
33. npj Climate Action, assessment of the IPCC scenario database (**not opened**: error 503; known from a search summary). https://www.nature.com/articles/s44168-023-00050-9
34. Anthropic, Building effective agents. https://www.anthropic.com/engineering/building-effective-agents
35. Anthropic, Contextual retrieval. https://www.anthropic.com/news/contextual-retrieval
36. Tam et al., Let Me Speak Freely? https://arxiv.org/html/2408.02442v3
37. .txt, Say What You Mean (vendor rebuttal). https://blog.dottxt.ai/say-what-you-mean.html
38. Ollama, Structured outputs. https://docs.ollama.com/capabilities/structured-outputs
39. Ollama, FAQ. https://docs.ollama.com/faq
40. Nielsen Norman Group, Response times: the three limits. https://www.nngroup.com/articles/response-times-3-important-limits/
41. Response latency and task type in human-LLM interaction (abstract only). https://arxiv.org/abs/2604.06183
42. OpenAI, Evaluation best practices. https://developers.openai.com/api/docs/guides/evaluation-best-practices
43. Zheng et al., Judging LLM-as-a-Judge (abstract only). https://arxiv.org/abs/2306.05685
44. Not Every Call Needs a Frontier Model (abstract only). https://arxiv.org/abs/2610.09021
45. Nielsen Norman Group, Prompt suggestions. https://www.nngroup.com/articles/prompt-suggestions/
46. Google PAIR, Errors and graceful failure. https://pair.withgoogle.com/chapter/errors-failing/
47. Microsoft, Guidelines for human-AI interaction design. https://www.microsoft.com/en-us/research/blog/guidelines-for-human-ai-interaction-design/
48. Notion, Enterprise Search. https://www.notion.com/help/enterprise-search
49. Kapa, How to reduce hallucinations (vendor). https://www.kapa.ai/library/how-to-reduce-hallucinations-in-a-documentation-chatbot
