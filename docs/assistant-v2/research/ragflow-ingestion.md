# RAGFlow ingestion and knowledge building: what to port, and the content gaps

RAGFlow HEAD 03efdff (26 Dec 2026); assistant 4d0c16a; panel f8ee5e5. Read-only: no project file changed.
Paths under `RF` are `upstream/ragflow/internal/`. `KC` = `RF ingestion/component/knowledge_compiler/`. `CH` = `RF ingestion/component/chunker/`.
Not opened: `evals/questions/heldout.json`, any `*heldout*` result. Failures quoted below come from `evals/conversations/*unseen-4*` (c121 to c140), which STATUS.md already treats as spent.

## 1. Summary

1. **Most named failures are not missing facts.** MUSE's repository link, the validation rules, DICE's damage function and the German chemistry study are all in `data/`. They are lost in routing, or are stored where search does not look.
2. **Three real holes**: (a) the text of the Kenya/Ethiopia/Ukraine/Sri Lanka barriers database is not in `data/` at all, only its overview; (b) there are no cards for modelling concepts (discount rate, CGE, partial equilibrium, foresight, bottom-up); (c) the 152 tools and the model fact sheets are not in the search index.
3. **All three can be filled without generated facts.** The barriers text is a file in the panel repo. Concept cards can be assembled from sentences our own model pages already contain.
4. **Worth porting from RAGFlow**: questions stored per passage in their own weighted field, the verbatim-evidence gate, the heading path in every chunk, one row per table record, and a content-hash cache. Skip the graph, RAPTOR, wiki writing and ontology service.
5. **Data alone will not fix c125.** The reader chose `act=studies` for "main barriers in Kenya", so knowledge search never ran, although it ranks the right story first. This work must land together with a retrieval-first route.

## 2. RAGFlow mechanisms

| Mechanism | How it works | Where | For us |
|---|---|---|---|
| QA chunks | One chunk per pair. Text holds question and answer, but only the **question** is tokenised for lexical search | `CH/qa.go:168-217` | Port the idea: `ask` as a separate field. faq.json already has it |
| Table chunks | One chunk per N rows, header and caption repeated in each | `CH/table.go:185-325` | Yes, for the barriers DB. `tableLines` in our builder already does this for HTML |
| Hierarchy/title | Builds a heading tree; each leaf is emitted with its ancestor headings. A split repeats the prefix on every piece | `CH/hierarchy.go:73,101,145,166` | Yes: we keep only parent + heading, and only for study pages |
| Manual | Same grouping as "group", after sorting PDF records by position | `CH/manual.go:38-60` | No, we have no PDFs |
| Naive/token | Merge to a target size with overlap, sentence-safe splits, optional small child chunks that point to a parent | `CH/token.go:313,954,1212,1665` | `cut()` already does 60 to 165 words at sentence ends. Parent/child is optional |
| Context at index time | `context_above + text + context_below` is what gets indexed; the shown text is unchanged. Meant for tables and images | `RF ingestion/component/schema/chunk_types.go:443`, `CH/title_media_context.go:35` | Yes: index a context line, never show it |
| Auto-keywords, auto-questions, summary | One LLM call each per chunk, temperature 0.2, cached | prompts `RF ingestion/component/extractor.go:139-190`, runs `:981,1021,1069` | Questions yes, keywords no, summary no |
| Weights of those fields | `important_kwd^30, important_tks^20, question_tks^20, title_tks^2, content_ltks^2` | `RF service/nlp/query_builder.go:73-91`; ES variant `RF engine/internal/esoscommon/chunkfuncs.go:93` | The point is a separate, strong field. Tune the numbers ourselves |
| Summary replaces body | If a summary exists, `content_ltks` is built from the summary **instead of** the text | `RF ingestion/component/tokenizer.go`, `tokenizeChunks` (:979 on) | **Do not copy**: exact terms and numbers become unfindable |
| Title in the vector | `titleWeight * title + (1 - titleWeight) * content`, default 0.1 | `tokenizer.go:744, 259` | Useful if an embedding model is added |
| Metadata | JSON schema in the prompt, "strict evidence only", then code drops undeclared keys and coerces types | `extractor.go:166-181, 1282, 1371, 1392` | The code-side filter yes. Our metadata is mostly known already |
| Tagging | First by code: IDF coverage against tagged examples, at least 55% and 2 tokens. The LLM only for the rest, from a closed tag set | `RF ingestion/component/extractor_tag.go:49-76, 177, 382, 661`; query side `tag_query.go:238` | Closed vocabulary by rules is enough here |
| RAPTOR | Cuts the ordered chunks where neighbour similarity drops (watershed), summarises each group, recurses. Default order 4 | `KC tree/raptor.go:178`, `tree/watershed.go:59` | Skip: 28 studies, 11 of them with checked findings |
| Claims with evidence | The model returns claims each with a **verbatim quote** and chunk id. Code finds the quote (whitespace-normalised substring), stores offsets, rejects the rest. `soft` (default) keeps the claim without evidence, `hard` drops it | prompt `KC tree/claims.go:75`, gate `:459`, `LocateEvidence :518`; same in `structure/evidence.go:146,216` | **Port, hard mode only.** Best fit for "never invent" |
| Entity resolution | Same normalised name merges without an LLM; else cosine candidates are judged by the LLM; aliases rewrite relation ends | `KC structure/merge.go:214, 244, 547, 985` | Only the alias table idea |
| Page index / TOC | HEAD does not extract a TOC by LLM for retrieval in the chunker. It **removes** printed TOCs and offers a `page_index` template of headings plus evidenced claims | `RF parser/parser/text_toc.go:48`, `RF ingestion/knowledge_compile/templates/page_index.yaml` | Outline by code: our headings are clean HTML |
| Wiki | Map (entities, concepts with `definition_excerpt`, claims, relations, topics), plan pages, write each page from source text plus an evidence checklist | `KC wiki/prompt.go:25-110, 203-243`, `wiki/wiki.go:345,612,700,880` | Take the *concept* record shape. The page writer has no quote gate, so skip it |
| Ontology candidates | Matches question words to declared class names, labels and aliases; "a candidate set, never a verdict" | `RF service/ontology/ontology_candidates.go:41` | Good rule for our entity linking. Nothing more |
| Governance | Draft, review, publish and diff of compiled models | `RF service/datasetartifact/governance.go:476,515,630` | Use git diff review |
| Cache | Key = task, model id, chunk id, prompt, chunk text. An edited text or prompt is a miss | `extractor.go:921-932`, `RF ingestion/chunkcache/chunkcache.go` | Port as a JSON file |

"Skills" in `RF ingestion/` appear only in versioning and memory code; I found no skill-building step in this area.

## 3. How our data is built today

`scripts/build_knowledge.mjs` imports the panel's own modules, reads the public CMS and results API, and writes 2,440 passages: model 1,708, study 502, docs 117, story 33, project 29, glossary 26, page 25. **No model is used.** faq.json (103 answers, 23 notes, findings for 11 studies) and glossary.json (26 terms) are written by hand. The build checks FAQ quotes against their source files (`build_knowledge.mjs`, "The FAQ's evidence"). `integration/` only parses an analysis hand-off; it builds no data.

Weaknesses:
- **Stories lose their rows.** The loop over `STORIES` keeps lead, subtitles, notes and figures; `tables` is used only to compute facts.
- **Questions exist only for curated answers.** `askedAs` (`knowledge.ts`) is filled from faq.json. The other 2,440 passages have no wording but the site's.
- **`ask` words count little**: +1 term frequency in the same field, against title x3 and heading x2.
- **Glossary terms cite no link** (`source: "IPCC AR6 glossary"`), and the builder drops `source` when it makes the passage, so an answer cannot show where the definition is from. The FAQ build check does not cover glossary.json.
- **Model types are free text**: 42 different strings for 64 typed models; 6 of 70 have none. "Which are general equilibrium" cannot be a clean filter.
- **Chunks that lean on their neighbour**: 114 model and 46 study passages open with "This", "It", "These", "The model" and similar; 224 of 2,440 are under 30 words.
- **Lists of papers are capped at 2 passages** (`.slice(0, options ? 2 : 12)`); 63 sections are at that cap.
- **Freshness**: studies.json is from 13 Nov, workspaces.json from 17 Sep, knowledge.json from 25 Dec.

## 4. Content gaps: exists, or not?

Search results are from running the real `searchKnowledge` / `matchFaq` on the question.

| Question (failed turn) | In the data? | Evidence | Cause |
|---|---|---|---|
| Main barriers in Kenya / Ethiopia (c125.2, .3) | **Overview yes, content no** | Overview story ranks 1st (score 15.0), with 4-country shares only. The panel's `src/lib/server/data/barriers.json` holds 22 barrier texts for Kenya, 20 for Ethiopia, 24 Ukraine, 29 Sri Lanka, plus 109 policies | Route `studies` never searched stories; and a missing import |
| Kenya and Ethiopia energy access (c125.1) | Yes | Story 1st, CLEWs Kenya and Ethiopia 2nd and 3rd; tools 478 and 521 in apps.json | Route `studies` |
| Map of who has no electricity (c125.5) | Yes, apps.json 521 | Tools are not in the search index | Route + index |
| MUSE code (c124.5) | Yes: `models["45"].facts` "Source code" = github.com/EnergySystemsModellingLab/MUSE_OS | The builder skips the "GitHub repository" section, so no passage says it. 21 models have a link | Fact outside the index |
| Failing validation, unit (c127.3) | Mostly: `docs:file-format:the-rules`, `:what-each-error-means` (10 errors) | Neither is in the top 4. No page describes a unit check beyond "Unit is required on every row" | Ranking; say plainly that units are not explained |
| Check my file first (c127.4) | Yes: tool 627 "IAM results online validation" | apps.json only | Index |
| Who sees results (c127.5) | Yes: FAQ `upload-visible` | Not in the top 4 | Wording |
| What discount rate (c139.1) | **Scattered**: TIMES-CAC 5% a year; Basque case 8%; China-MORE "3-5% typical"; EU-TIMES private + social; DICE pure time preference | 12 passages, top hit is off the point | No card, no per-model fact |
| What is a discount rate | Explained once, in TIMES-CAC's page | Not in glossary | **Missing card** |
| CGE vs partial equilibrium (c139.4) | **Parts only**: GEMINI-E3 "simulates all relevant markets"; China-MORE page "equilibrium is not assumed for all markets" | No passage contrasts them | **Missing card** |
| Kinds of models | No | `matchFaq` returns `what-is-iam` with score 1.0: a confident wrong match | **Missing card** + FAQ pattern too wide |
| DICE damages (c139.2) | Yes, ranked 1st (41.8) | Coverage branch answered "No" from a different field | Route |
| Clinker (c132.2) | Used in 13 passages, never defined | | **Missing**; needs an outside source |
| EJ (c129.5) | Yes: FAQ `units` says 1 EJ is about 278 TWh | matched at 0.77 | Answer form |
| Meat (c135.4) | Yes: `study:study-7:scenario-protocol-3`, ranked 2nd | A curated note ranks above it and omits meat | Curated note hides detail |
| German chemistry (c130.4), Post-Glasgow journal (c131.4), EU gas imports direction (c134.3) | Yes | The first two rank well; gas passage exists in eu-headed | Route / scope / ranking |
| IAM COMPACT partners, dates (c135.1, .2) | Institutes behind its models yes; partner list and dates no | Only 2 of 9 projects have a year in their passages | **Missing**: say so, link the site |

So: concepts, the barriers texts, clinker and project dates are truly thin or missing. The rest is present and not reached.

### Feasibility test (scratch copy only)

I copied `knowledge.ts` and `data/` to the scratchpad, added records, and ran the same queries. **I had seen the questions when I wrote the `ask` lines, so this shows that it can work, not how well.**

| Added | Result |
|---|---|
| 196 barrier/enabler rows, 21 code rows, 152 tools, no `ask` | Kenya and Ethiopia questions now return that country's own rows. "MUSE source code github" 1st. "Where do I get the code of MUSE" and "check my file" **still miss** |
| + `ask` on code rows and 3 tools | Code row 2nd (behind Overview, boosted x3.2). Validation tool 1st (18.9). Solar atlas 1st for "how much sun". Electricity-access map **still missed** |
| + 3 concept cards made only of site quotes | All three rank 1st (23 to 44) for their questions |

Two lessons. Text alone is not enough; the visitor's words must be indexed. And existing scores moved (MUSE overview 25.8 to 27.3) because IDF depends on corpus size, while `answer.ts` compares scores with fixed limits (9, 11, 12, 13, 15, 25). **Adding passages shifts routing.** Replace those limits with relative ones, or re-check them, before a large import.

## 5. Build-time enrichment plan, ranked

### Record format

Keep `knowledge.json` as pure site text. Put derived records in a new `data/enriched.json`, merged in `knowledge.ts` at load:

```json
{
  "id": "concept:discount-rate",
  "kind": "glossary",
  "title": "Discount rate",
  "text": "…shown and cited…",
  "ask": ["how are future costs valued today"],
  "context": "indexed, never shown",
  "facets": { "country": ["KEN"], "sector": ["energy"], "concept": ["discount-rate"] },
  "origin": "quoted | computed | curated | generated",
  "evidence": [{ "passage": "model:61:…-3", "quote": "exact substring", "start": 0, "end": 0, "hash": "sha256 of the passage text" }],
  "made": { "by": "script@version", "model": "qwen3:4b digest or null", "prompt": "hash", "at": "ISO date" },
  "review": { "status": "accepted", "by": "name", "at": "date" }
}
```

Rules, enforced in code:
- `quoted`: text is site sentences joined, no LLM. `computed`: code counts over rows. `curated`: a person wrote it, with evidence or an outside URL. `generated`: a model wrote it.
- **`generated` text may only be in `ask` and `context`** (search aids, never shown, never cited, never passed to the writer). This makes "never invent facts" structural instead of a matter of trust.
- Any shown text is `quoted`, `computed` or reviewed `curated`.

### Steps

| # | Step | How | LLM | Value | Effort |
|---|---|---|---|---|---|
| 1 | **Barriers DB rows** | In `build_knowledge.mjs`, for the barriers story, one passage per country x sector x dimension x (barriers or enablers), and per policy (109). Use the rows from `adaptBarriers`, already loaded as `tables`. Title carries country and sector. Add a `computed` card per country: Kenya, 22 assessments with a barrier: finance 10, technology 8, policy 8, infrastructure 7. Ethiopia, 20: finance 5, technology 5. State "keyword match, not expert coding", as the site does | No | High: a topic now absent | S |
| 2 | **Facts and tools in the index** | One row per model source link (21), and for the other sheet facts; one row per tool (152) with its library path and outside link. Needs a `tool` kind, or `page` for now | No | High | S |
| 3 | **Concept cards**, about 25 | Discount rate (private, social, implicit), cost of capital, general / partial equilibrium, macro-econometric, input-output, agent-based, system dynamics, optimisation / simulation, bottom-up / top-down, perfect foresight / myopic / recursive dynamic, damage function, carbon price as a model output, clinker, units. Each: definition (`quoted`, else `curated` with a URL a person opened), "on this site" examples, "how it changes results" only if a page says so | Finds candidate quotes only | High: methods was 3 of 14 good | M, plus human review |
| 4 | **Model method facts** | Closed fields per model: `paradigm`, `foresight`, `discount_rate`, `damage_function`, `solution`. Regex first; qwen3:4b for the rest with quote + passage id, hard gate. Unknown stays empty and is worded "its page does not say" | Yes, gated | High: answers "which models use…" as a table | M |
| 5 | **`ask` lines per passage** | 3 to 5 lay questions per study, story, docs, project, page and tool passage, and per model *section*. Own BM25 field with its own length norm; start at weight 2 to 4 and tune on dev only | Yes, search only | Medium to high; most new wording | M |
| 6 | **Context line and outline** | `Title > parent heading > heading` for all kinds, by code. For the 160 passages that open with a pronoun, also index the last sentence before. Index only | No | Medium | S |
| 7 | **Facets** | country, sector, concept, model, study, project, by rules from the names already in `regions.json`, `studies.json` facets and `names.ts`. Used as a boost and as a filter only if results remain | No | Medium: helps keep the subject | S |
| 8 | **Project status** | Start, end and partners for 9 projects, `curated` with a URL | No | Low to medium | S |
| 9 | **Embeddings** | If a small model is adopted: vectors over context + text, and `ask` separately, built offline, stored as int8 | Embedding | Belongs to the retrieval report | M |

Do 1, 2 and 6 first: no model, no review, immediate.

### Where it lives

- `scripts/build_knowledge.mjs`: steps 1, 2, 6 (deterministic, same source reads).
- `scripts/enrich/run.mjs`: steps 4, 5. Uses Ollama on the dev box. Reads knowledge.json, writes `data/enriched.json`.
- `scripts/enrich/concepts.json`: hand-made input for step 3: term, aliases, asks, chosen quotes.
- `scripts/enrich/cache.json`, not in git: key = sha256(task + model digest + prompt + passage text). Only changed passages are run again. Production never runs any of this.

I did not time generation, so I give no run time. Measure 50 passages first. Model passages are 70% of the corpus; doing sections instead of passages cuts the work most.

### Validation (the build fails on any of these)

1. Every quote is found in its passage (whitespace-normalised, port of `LocateEvidence`) and the passage hash still matches. A changed page marks the record stale and drops it.
2. **Hard gate**: a record without valid evidence is dropped, never kept with the evidence removed. RAGFlow's default is soft: do not copy that.
3. A quote proves the words exist, not that the claim follows. So check also: numbers with units appear in the quote; the quote contains the term or an alias; negation words agree; the quote is about this model (e.g. China-MORE's page describes TIMES).
4. No `generated` text in `text`. `curated` text needs a reviewer, a date and a URL or quote.
5. `ask` lines: 4 to 20 words, no number, name or place that is absent from the passage, no duplicates. **Round trip**: the line must return its own passage in the top 5, else drop it. A line that also lands on more than 3 other pages is too general: drop it.
6. Extend the FAQ quote check to glossary.json and enriched.json.
7. Print counts per origin and a diff of added, changed and dropped records for review in git.
8. Leakage: never feed evaluation questions to the generator. Reject `ask` lines nearly equal to dev questions, or the dev score is inflated.
9. Regression: run the 401 dev questions without the model before and after each step (no GPU), and compare top-5 passages for a fixed list. Judge benefit on a **new** conversation set.

### Needed at run time

- A retrieval-first route: search all kinds before choosing `studies`, `model` or `data`; let a strong story, tool or concept hit win.
- `matchFaq`: "what kinds of models are there" must not match `what-is-iam`.
- For a concept question, pass the card first and site examples after it, both cited.
- Answer Kenya with Kenya's rows; label the 41% as the figure for all four countries.

## 6. Skip

| Skip | Why |
|---|---|
| Knowledge graph and entity merging | The CMS already gives study, model, project, scenario and region relations exactly. Extraction would add errors |
| RAPTOR summaries | Generated prose over small documents. Checked findings and study briefs do this job |
| Wiki pages, mind maps, timelines | Free writing by a 4B model; the project measured 11 false claims in 170 written answers |
| Auto-summary as index text | Replaces the body in the index; loses numbers and terms |
| Auto-keywords | Same words BM25 already sees; `ask` lines add new ones |
| LLM tagging | Closed vocabularies by rule |
| PDF, OCR, image, table-structure code | No such inputs. The papers behind studies could be a later, separate decision (licences) |
| Ontology, governance, scheduler, queues | Built for many tenants; one build script and git replace them |
| RAGFlow as an offline service | Docker has 2 GB; nothing here needs it |

## 7. Licence and limits

- Ported code (`LocateEvidence`, table row expansion, coverage scoring) is Apache-2.0: keep the notice, name the file and commit, say it was changed. Go to TypeScript trap: Go offsets are bytes, JavaScript's are UTF-16 units.
- Barriers texts cite papers and partly read alike across countries; the panel has a check for that (`repeatedAcrossCountries`). Show them as "the database records", with the story link. Some texts have editing debris ("FormularbeginnFormularende"): clean it.
- IPCC definitions: check reuse terms and add real links before showing more of them.
- Not tested: quality of qwen3:4b as question writer or fact extractor, effect on answers, held-out effect. Section 4 tests retrieval only.
- Scratch files used: `probe.mts`, `probe2.mts`, `add.mjs`, `add2.mjs`, `enrich/` in the scratchpad.
