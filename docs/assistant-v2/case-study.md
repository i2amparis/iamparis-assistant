# Case study: how good assistants answer

Prepared on 2026-12-25 to guide the redesign of the IAM PARIS assistant. The design it is tested against is [CONTRACT.md](CONTRACT.md).

**Reading the evidence.** Numbers in brackets point to the source list, which says where we read only an abstract or could not open a page. Pages were read through a tool that extracts and summarises text, so we paraphrase. This was desk research: we did not use the products, and the table reports what their makers document. "Our inference" marks reasoning that no source states.

## The short version

1. **Answer in the first sentence, then stop.** Detail belongs behind follow-up buttons.
2. **Code should state the numbers.** The World Bank, Data Commons and Tableau all limit the model's part in producing figures. Our contract does too.
3. **Correct numbers can still carry a wrong conclusion.** Rankings, trends and comparisons must also come from code.
4. **Citations do not prove an answer.** Checking only its numbers, as the contract does, misses many errors.
5. **Assume, show the assumption, and let people change it.** Ask only when a wrong guess would waste their time.
6. **On our server, reading is a bigger cost than writing.** Send few, short passages.
7. **Scenario ranges are not probabilities.** This is the mistake most specific to IAM PARIS.

## What the good ones do

"Not stated" means the pages we read do not say.

| Product | What it answers | Answer anatomy | Grounding | Clarifying, refusing | What we take |
|---|---|---|---|---|---|
| Our World in Data [1] | Search, not chat | Charts and key figures in results | Own charts | Not stated | Evidence inside the reply |
| Data Commons [2] | Public statistics | Charts with sources | Model maps question to data, never generates it | Picks the likeliest reading | Model understands, code answers |
| World Bank Data360 Chat [3, 4] | Development indicators | Text, charts, marks on numbers | Marked numbers checked against records | Unchecked numbers are never shown as verified | Fail closed |
| World Bank AVA [5] | Questions about reports | Text linked to passages | Curated reports | Sends exact data points elsewhere | Say where to go instead |
| ClimateQ&A [6] | Climate, biodiversity | Summary beside pages and passages | IPCC, IPBES | Redirects off-topic questions | Passage next to claim |
| Climate Policy Radar prototype [7] | One policy document | Cited bullets, evaluation scores | That document | Guardrails; may not respond | Several checks |
| IEA outlook agent [8] | One flagship report | Not stated | Report and free dataset | Tells users to name region, scenario, year | Do that work with chips |
| Copernicus Observia [9] | Finding Copernicus data | Text, thumbs up or down | Selected sources, local Mistral model | Not stated | Local open models are viable |
| Databricks Genie [10, 11] | Company tables | Summary, table, chart, filters, follow-ups | Generated SQL; approved queries labelled | Clarifies or says it cannot answer | Editable filters |
| ThoughtSpot Spotter [12] | Business data | Chart, interpretation as editable tokens | Tokens define the query | User corrects a token | Highlight what changed |
| Power BI Copilot [13] | Reports | Visual, summary, how it got there | Human-approved answers first | Shows the matched phrase | Curated common answers |
| Tableau Pulse [14] | Metric changes | Short summary | Templates, then a model | Not applicable | Templates that state findings |
| Hex Threads [15] | Data analysis | Live steps that collapse, charts | Generated SQL | Not stated | Status, then tidy up |
| Perplexity [16] | Web questions | One answer, numbered citations | Web pages | Not stated | Numbered sources |
| ChatGPT data analysis, Gemini [17, 18] | Uploaded files; general questions | Tables, charts, code; a sources panel | Code runs; web or files | ChatGPT advises checking its assumptions | Chart viewable as table |
| Stripe assistant [19] | Help and own payments data | Text in a drawer | Docs; account data | Confirms before acting | One panel for help and data |
| Intercom Fin [20] | Customer support | Conversational text | Help content, reranked | Clarifies; hands over to people | Unanswered questions show content gaps |

Two research systems are also relevant. ClimateGPT is a family of climate models tuned for retrieval [21]. ChatClimate compared GPT-4, a version using the IPCC report, and a hybrid; IPCC authors scored the hybrid most accurate [22]. ECMWF has announced a DestinE chatbot with short, explained answers [23]; we did not check whether it is live.

## Findings, and what each one decides

### F1. Lead with the answer and keep it short

**Evidence.** Nielsen Norman Group watched nine people use eight site chatbots. They typed little, expected speed and wanted to skim. Its advice is to give the essential answer first and move background into follow-ups. One bot stated its limitation in the second paragraph, where it was easy to miss [24]. The study is small and qualitative.

**For IAM PARIS.** In a 420 px panel, describing the query wastes the best line. Length also costs time: at 14 tokens per second, 80 tokens take about 6 seconds and 250 take about 18.

**Decision.** The headline states a finding, or says we do not have it. Written answers stop at three sentences, about 80 tokens. This is tighter than the contract's "one to three short paragraphs".

### F2. Code words the numbers, and the conclusions

**Evidence.** In Google's Data Commons study, models given data tables stated figures correctly about 99% of the time, but 6 to 20% of their inferences were wrong, such as leaving a country out of a top five [25]. Tableau found that models summarised templated facts more reliably than raw ones, yet still saw values altered, dropped or repeated [14]. The World Bank's Proof-Carrying Numbers checks each displayed figure under a stated rule: exact, rounded, alias or tolerance [4].

**For IAM PARIS.** The contract is right. The old templates failed because they reported the filter instead of the finding, not because they were templates.

**Decision.** Values, units, years, directions, rankings and phrases like "about half" come from code, under written rounding rules. The model never rewrites a data answer.

### F3. Check claims, not only numbers

**Evidence.** In an audit of four 2023 generative search engines, citations fully supported 51.5% of sentences. Answers that seemed more useful tended to have less precise citations (r = -0.96) [26]. In a later study, retrieved passages supported only 30% of ClimateGPT 7B's claims; changing the training data raised that to 57% [27]. Smaller models often hallucinate or abstain even with sufficient context [28].

**For IAM PARIS.** "The model uses more nuclear because policy is stricter" contains no number, so it would pass the contract's check. A number can also be in the passage but belong to another year or model.

**Decision.**
- Every written sentence cites a passage retrieved in that turn. Code checks that the passage exists and shares the sentence's key terms and names.
- A number must match together with its unit and year.
- A failing sentence is dropped. If too little remains, we quote the best passage.
- If retrieval is weak, the model is not called.

Word overlap is a crude test and misses reversed meanings, so people must also review a sample (F8).

### F4. Never show text that may be withdrawn

**Evidence.** In a French public chatbot arena, the same stored text won 57% of decisive votes when streamed and 29% when shown at once [29]. But streamed dense text overwhelmed a participant in the Nielsen Norman study [24], and the group advises against autoscrolling [30].

**For IAM PARIS.** The contract streams `delta` events and lets `done` replace them. A reader could see an unsupported claim before it disappears.

**Decision.** Stream checked sentences, not raw tokens. Holding back a 25-token sentence costs about 2 seconds, which the status line covers. Answers worded by code appear at once. The view stays at the top of the new answer.

### F5. Assume visibly, ask rarely

**Evidence.** In one study, clarification raised GPT-3's question-answering accuracy from 22.7 to 40.8. But fewer than half of the examples benefited, and methods for deciding when to ask were only modestly better than chance [31]. Models tend to settle silently on one reading of an ambiguous question [32]. Databricks advises authors to define exact triggers for clarification [11]. Across six tasks, models scored 39% lower on average in multi-turn conversations, partly from leaning on early assumptions [33].

**For IAM PARIS.** A 4B model should not judge its own uncertainty. Code knows which fields are missing and which candidates have data.

**Decision.**
- Defaults for region, period and scenario are set in code and shown as "assumed" chips.
- We ask only when the topic is missing or two readings lead to different data, and still show something useful.
- The conversation is a typed state, not a transcript for the model to reinterpret.
- After a follow-up, the changed chip is marked. The contract has no field for this.

### F6. Talk about scenarios as scenarios

**Evidence.** Carbon Brief's guest post on IPCC scenarios warns against treating them as a statistical sample, focusing only on medians, cherry-picking, and reading a missing scenario as impossible. It calls them "what-if" stories, not forecasts [34]. A paper in npj Climate Action reportedly makes a similar point [35].

**For IAM PARIS.** "Emissions fall by about half" sounds like a forecast, and "most models agree" sounds like confidence. Our own code would write both.

**Decision.** Multi-model headlines give the range and the number of models. A median never appears alone. "Likely", "expected" and "will" are banned from data answers. The contract adds the scenario caveat "when it matters"; we put a short label on every scenario result. "Can I trust these numbers?" gets a curated answer.

### F7. Design for the slow part: reading

**Evidence.** Anthropic recommends the simplest system that works, with routing and checks in code [36]. Its retrieval tests found 20 passages better than 5 or 10, and 49% fewer failed retrievals when contextual embeddings were combined with keyword search [37]. One study found that strict output formats hurt reasoning, with mixed effects on classification [38]; a vendor re-ran three tasks with matched prompts and found no loss [39]. Ollama suggests repeating the schema in the prompt and using temperature 0 [40], and by default unloads idle models after five minutes [41].

The usual limits are 1 second for uninterrupted thought and 10 seconds for attention [42]. In one experiment, answers starting after 2 seconds were rated less thoughtful than those after 9 or 20 [43]. But a large observational study linked slow replies to fewer follow-ups [29].

**For IAM PARIS.** At our measured 100 uncached tokens per second, with passages of 150 tokens:

| Passages | Tokens | Reading time |
|---|---|---|
| 3 | 450 | about 4.5 s |
| 5 | 750 | about 7.5 s |
| 20 | 3,000 | about 30 s |

These are calculations, not benchmarks, and exclude the understanding step.

**Decision.**
- Rules handle obvious messages without the model.
- Fixed prompt text comes first and the user's message last, so the cached part stays valid. The output schema is short and flat.
- Search combines keywords and embeddings, but sends at most three short passages.
- The model stays loaded. We must measure whether the answer prompt evicts the cached understanding prompt (our inference).

### F8. Measure the parts, then the conversation

**Evidence.** OpenAI advises testing early, scoring tool choice and arguments separately, and calibrating automated judges against people [44]. Strong judges agreed with human preferences over 80% of the time, but favoured certain positions, longer answers and their own output [45]. Climate Policy Radar's relevance judge reached an F1 of 75.3% against experts [7]. Averages can hide unsafe behaviour: in a home-automation study, one small model acted on 87.2% of requests for devices that were not there [46].

**For IAM PARIS.** Most of our output can be checked exactly. The 4B model must not grade itself.

**Decision.** Keep five scores: understanding (each field), data (values against rows), refusal (missed and unnecessary), written answers (claim support, sampled by a person) and whole conversations. Someone who did not write the rules writes a held-out set, which is never used for tuning.

### F9. Help people start, continue and recover

**Evidence.** Nielsen Norman Group recommends clickable suggestions at the start and after answers, without repeats, plus a clear scope and awareness of the page [30]. Google's guidebook says a failing system should explain why and offer a way forward [47]. Microsoft's 18 guidelines include efficient correction, scoping when in doubt and granular feedback [48].

**For IAM PARIS.** "Hi" should produce a sentence and real questions, not a menu. The contract has no feedback field or stop control, and does not say how the current page is used, although the code already receives it.

**Decision.** Add thumbs up or down with a reason, and a stop button. Use the page to resolve "this study" or "this model". Log unanswered questions as content gaps. Run every type of suggestion in tests.

## What we deliberately do not copy

- **An open-ended agent.** Agents suit unpredictable tasks, cost more and compound errors [36]. Our actions are known.
- **Generated SQL.** A typed request over a known catalogue removes a class of failures. We accept losing some unusual questions.
- **Web search and general knowledge.** Answers that cannot be traced to IAM PARIS weaken the reason to use it.
- **Twenty passages, rerankers, several checking models.** Sound, but too slow on this CPU.
- **Confidence scores.** We have no calibrated probability. Sources, ranges and model counts are honest substitutes.
- **Visible reasoning.** It suits analysts. Visitors need chips and one status line.
- **Deliberate delay.** Seeming thoughtful is not a reason to be trusted.

## Checklist for the new assistant

Thresholds marked * are our proposals, not published standards.

| # | Check | From |
|---|---|---|
| 1 | The first sentence of a data reply states a finding or says the data is missing | F1 |
| 2 | Written answers have at most three sentences* and no pleasantries | F1 |
| 3 | No raw variable path appears in a sentence | F1 |
| 4 | Every number matches the rows under a written rounding rule | F2 |
| 5 | Every ranking, direction and comparison agrees with a recomputation | F2 |
| 6 | Every written sentence cites a passage retrieved in that turn | F3 |
| 7 | Planted errors without numbers (wrong model, reversed cause) are tested and the catch rate reported | F3 |
| 8 | A correct number with the wrong year or unit is rejected | F3 |
| 9 | With no relevant passage, the model is not called and the reply says so | F3 |
| 10 | No streamed text is later removed or contradicted by `done` | F4 |
| 11 | The panel stays at the start of a new answer | F4 |
| 12 | Every unstated default is an "assumed" chip, changeable in place | F5 |
| 13 | No reply asks more than one question or contains only a question | F5 |
| 14 | "And for India?" changes only the region, and marks the change | F5 |
| 15 | A correction in turn three still holds in turn six | F5 |
| 16 | Multi-model answers give a range and model count; no median stands alone | F6 |
| 17 | Data replies avoid "likely", "expected" and "will", and carry the scenario label | F6 |
| 18 | "No scenario shows this" is never worded as "impossible" | F6 |
| 19 | On the server, at the 95th percentile: status within 1 s*, first checked sentence within 10 s* | F7 |
| 20 | At most three passages are sent, and prompt size is logged | F7 |
| 21 | With the model off, common data questions still get full answers | F7 |
| 22 | Held-out results are reported by part, separately from tuning results | F8 |
| 23 | Requests for things we do not hold are scored for false answers and false refusals | F8 |
| 24 | "Hi" and "Can I trust these numbers?" get a real reply, not a menu | F9 |
| 25 | Every follow-up works when sent, and none repeats one already used | F9 |

## Limits

Vendor pages describe intentions and are not independent evidence. Several studies used larger, older or different models, and none measured Qwen3 4B on scenario data, so our own tests must decide. We looked at the Supabase, Algolia and Notion pages too [49, 50, 51], but they say too little about answer format to compare. We did not research Vercel's assistant or Claude's data answers.

## Sources

All accessed on 2026-12-25. Each page was opened unless marked otherwise.

1. Our World in Data, new search. https://ourworldindata.org/introducing-new-search
2. Data Commons, FAQ. https://datacommons.org/faq
3. World Bank, AI for Data hub. https://worldbank.github.io/ai4data/hub
4. World Bank, Proof-Carrying Numbers. https://worldbank.github.io/pcn/
5. World Bank Group Institute, AVA. https://www.wbginstitute.org/ava
6. Ekimetrics, ClimateQ&A documentation. https://ekimetrics.github.io/climateqa_docs/docs/intro
7. Climate Policy Radar, Responsible RAG for climate decision making (last part of the page not read). https://arxiv.org/html/2410.23902v1
8. IEA, World Energy Outlook 2026 GPT. https://www.iea.org/data-and-statistics/data-tools/world-energy-outlook-2026-gpt
9. Copernicus Land, Observia AI. https://land.copernicus.eu/en/news/copernicus-observia-ai-launched-to-guide-users-through-copernicus-data
10. Databricks, Use a Genie Agent. https://learn.microsoft.com/en-us/azure/databricks/genie-agents/talk-to-genie
11. Databricks, Curate an effective Genie Agent. https://learn.microsoft.com/en-us/azure/databricks/genie-agents/best-practices
12. ThoughtSpot, Getting started with Spotter. https://docs.thoughtspot.com/cloud/latest/spotter-getting-started
13. Microsoft, Power BI verified answers. https://learn.microsoft.com/en-us/power-bi/create-reports/copilot-prepare-data-ai-verified-answers
14. Salesforce, insight summarisation for Tableau Pulse. https://www.salesforce.com/blog/tableau-pulse/
15. Hex, Threads. https://learn.hex.tech/docs/explore-data/threads
16. Perplexity, How does Perplexity work? https://www.perplexity.ai/help-center/en/articles/10352895-how-does-perplexity-work.md
17. OpenAI, Data analysis with ChatGPT. https://help.openai.com/en/articles/8437071-data-analysis-with-chatgpt
18. Google, View related sources from Gemini Apps. https://support.google.com/gemini/answer/14143489
19. Stripe, Dashboard assistant. https://docs.stripe.com/assistant
20. Intercom, Fin AI Agent explained. https://www.intercom.com/help/en/articles/7120684-fin-ai-agent-explained.md
21. ClimateGPT (abstract only). https://arxiv.org/abs/2401.09646
22. chatClimate (abstract only; the published version at Nature returned error 503). https://arxiv.org/abs/2304.05510
23. ECMWF, DestinE chatbot. https://destine.ecmwf.int/news/development-seed-to-create-a-climate-and-weather-chatbot-in-destine
24. Nielsen Norman Group, Less chat, more answer. https://www.nngroup.com/articles/less-chat-more-answer/
25. Google, Knowing When to Ask (results sections). https://arxiv.org/pdf/2409.13741
26. Liu et al., Evaluating Verifiability in Generative Search Engines (abstract and introduction). https://arxiv.org/pdf/2304.09848
27. Listen to the Context: faithful models for climate questions. https://arxiv.org/html/2505.15633v1
28. Sufficient Context (abstract only). https://arxiv.org/abs/2411.06037
29. Worth the Wait? Response time and streaming (abstract only). https://arxiv.org/abs/2611.33050
30. Nielsen Norman Group, 10 guidelines for site AI chatbots. https://www.nngroup.com/articles/ai-chatbots-design-guidelines/
31. Zhang and Choi, Clarify When Necessary. https://arxiv.org/html/2311.09469
32. Disambiguate First, Parse Later. https://arxiv.org/html/2502.18448v2
33. LLMs Get Lost In Multi-Turn Conversation (abstract only). https://arxiv.org/abs/2505.06120
34. Carbon Brief, How not to interpret the emissions scenarios in the IPCC report. https://www.carbonbrief.org/guest-post-how-not-to-interpret-the-emissions-scenarios-in-the-ipcc-report
35. npj Climate Action, assessment of the IPCC scenario database. **Second-hand: not opened (error 503), known only from a search summary.** https://www.nature.com/articles/s44168-023-00050-9
36. Anthropic, Building effective agents. https://www.anthropic.com/engineering/building-effective-agents
37. Anthropic, Contextual retrieval. https://www.anthropic.com/news/contextual-retrieval
38. Tam et al., Let Me Speak Freely? https://arxiv.org/html/2408.02442v3
39. .txt, Say What You Mean (vendor rebuttal). https://blog.dottxt.ai/say-what-you-mean.html
40. Ollama, Structured outputs. https://docs.ollama.com/capabilities/structured-outputs
41. Ollama, FAQ. https://docs.ollama.com/faq
42. Nielsen Norman Group, Response times: the three limits. https://www.nngroup.com/articles/response-times-3-important-limits/
43. Response latency and task type in human-LLM interaction (abstract only). https://arxiv.org/abs/2604.06183
44. OpenAI, Evaluation best practices. https://developers.openai.com/api/docs/guides/evaluation-best-practices
45. Zheng et al., Judging LLM-as-a-Judge (abstract only). https://arxiv.org/abs/2306.05685
46. Not Every Call Needs a Frontier Model (abstract only). https://arxiv.org/abs/2610.09021
47. Google PAIR, Errors and graceful failure. https://pair.withgoogle.com/chapter/errors-failing/
48. Microsoft, Guidelines for human-AI interaction design. https://www.microsoft.com/en-us/research/blog/guidelines-for-human-ai-interaction-design/
49. Supabase, docs assistant launch post (2023). https://supabase.com/blog/chatgpt-supabase-docs
50. Algolia, Ask AI. https://www.algolia.com/doc/guides/algolia-ai/askai.md
51. Notion, Enterprise Search. https://www.notion.com/help/enterprise-search
