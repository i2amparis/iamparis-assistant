# RAGFlow retrieval and ranking: what is there, and what to port

RAGFlow at 03efdff (Apache-2.0; ported code needs attribution). Assistant at branch assistant-v2-integrations.
Paths under "RAGFlow" are relative to `upstream/ragflow/internal/`; `nlp/` = `service/nlp/`.
**[measured]** = run by me here. **[estimate]** = not run. No project file was changed and no model was called.

## 0. Verdict first: the search is mostly not the fault

I ran 26 of the weak or wrong turns of `evals/conversations/unseen-4.json` (not the held-out set) straight through `searchKnowledge(text, {limit: 4})`, without the router, and read the hits. **[measured, judged by me]**

| Cause | Turns | Examples |
|---|---|---|
| Right passage already in the top 4, but the reply did not use it | 7 | c125.1/.2/.3 Kenya and Ethiopia barriers (story ranks 1, score 12.1 / 15.0 / 7.4; reply was about the EU); c139.2 DICE damages (rank 1, 41.8); c132.1 Poland pipelines (rank 1, 24.5); c135.4 meat (rank 1); c134.3 gas imports (rank 4) |
| The site or library has it, the index does not | about 6 | c124.5 MUSE repository; c125.5 Energy Access Explorer; c127.4 validation tool; c136.2 Global Solar Atlas; c139.4 CGE against partial equilibrium; c132.2 what clinker is |
| Question not in English | 2 | c130.4 German, c137.3 French: scores 2 to 4, all noise |
| Needs the conversation (subject lost) | about 4 | c122.3 "who makes them" (all stopwords, no hits), c131.3, c135.3, c136.4 |
| Wording gap or poor ranking | the rest | c122.1 "climate model", c139.1 discount rate, c134.1, c127.5, c124.2 |

So the largest gains are: **search before routing**, and **index what is missing**. Embeddings come after these.

Content gaps confirmed in the data **[measured]**:
- `i2amparis-frontend/src/lib/server/data/barriers.json` (234 KB): full text of enablers and barriers per country, sector and dimension for Kenya, Ethiopia, Ukraine and Sri Lanka. `knowledge.json` only has the story's captions. `scripts/build_knowledge.mjs` never reads this file.
- Source-code URLs: 21 models have a "Source code" fact in `knowledge.models[*].facts`; **0 of the 21 URLs are in any passage**, so neither search nor `problemWith` (address check in write.ts) can use them. MUSE's is `https://github.com/EnergySystemsModellingLab/MUSE_OS`.
- `data/apps.json`: 152 tools, not searchable next to passages.
- `data/glossary.json`: 26 terms. None for discount rate, CGE, partial equilibrium, perfect foresight, recursive-dynamic, top-down/bottom-up, damage function, abatement cost curve, learning curve, clinker, exajoule. The words do occur in model pages (partial equilibrium: 27 passages; discount rate: 12) but almost never as a definition.

Index shape: 2,440 passages (model 1,708; study 502; docs 117; story 33; project 29; glossary 26; page 25). Median 84 to 92 words for models and studies, longest 165. 173 pages. Plus 103 FAQs, 23 notes and curated findings of 11 studies.

## 1. RAGFlow mechanisms

### 1.1 Full-text query (`nlp/query_builder.go`)
- Fields and boosts (:80-88): `title_tks^2, title_sm_tks^2, important_kwd^30, important_tks^20, question_tks^20, content_ltks^2, content_sm_ltks^1`. ES runs `query_string`, `best_fields` (`engine/internal/esoscommon/chunkfuncs.go:110-116`). So LLM-made keywords and questions outweigh body text by 10 to 15 times.
- Clean-up (:273-304): lower case, half width, punctuation to space, stop and question words removed (`RmWWW` :165; restores the original text if nothing is left).
- English path (:299-428):
  - each token: `(tk^w "syn"^(w/4) ...)`, up to 8 synonyms (:363, :373)
  - each adjacent pair: `"left right"^(2*max(w_l, w_r))` (:399-411)
  - hyphenated terms: `"PPR-9087"^5` in front (:189-212)
  - TopN 100, at most 256 tokens
  - **No `minimum_should_match`**, so any one term matches (engine default 0%, chunkfuncs.go:79; stated in `engine/infinity/chunk.go:1256-1260`).
- "Chinese" path, which also takes **any query of 3 words or fewer** (`IsChinese` :130-134): `(tk OR (syns)^0.2)^w`, `"tokens"~2^1.5` proximity, segment `(...)^5 OR (synonyms)^0.7`, and `minimum_should_match = minMatch`.

### 1.2 Term weight (`nlp/term_weight.go:327-566`)
```
w(t) = (0.3*idf(freq(t), 1e7) + 0.7*idf(df(t), 1e9)) * ner(t) * pos(t);  then w /= sum(w)
idf(s, N) = log10(10 + (N - s + 0.5)/(s + 0.5))
ner: number-like 2, 1-2 letters 0.01, corp/loca/sch/stock 3, else 1        (:349)
pos: pronoun/conjunction/adverb 0.3, place/organisation 3, noun 2, else 1  (:372)
unknown alphabetic word: freq = max(10, round(300 / 2^(max(0, letters-3)/2)))   (:116)
```
The idea worth keeping: names, places and numbers weigh 2 to 3 times, filler 0.3. The IDF is from a general (mainly Chinese) dictionary; ours comes from our own corpus and is better.

### 1.3 Synonyms (`nlp/synonym.go:153`)
Own dictionary first; else WordNet for `^[a-z]+$`, all senses, sorted alphabetically, first 8. No sense choice: noisy. Synonyms weigh w/4.

### 1.4 Two-stage hybrid (`nlp/retrieval.go`)
Defaults (:393-430): knn_top_k 1024, num_candidates 2048, similarity_threshold **0.2**, vector weight **0.3**, rerank candidates **64**. Agentic search: 12 results, 0.2, keyword weight 0.7 (`agentic_rag/tool_search_chunks.go:68-74`).
1. Recall: text and vector fused in the engine. ES weights are `"0.001,1"`, deliberately almost vector only (:1030-1047). In ES the text query is also inside the kNN filter (`engine/elasticsearch/chunk.go:1249-1256`), so a passage sharing no word cannot be found by vector unless `VectorOnly` or the fallback runs. That is a design weakness; do not copy it.
2. Rescore 64 candidates (`reranker.go:857-945`):
```
sim = (1 - vw)*tsim + vw*cos + rankFeatures                          vw = 0.3
doc tokens = unique(content) + 2*title + 5*important_kwd + 6*question_tks   (:526-528)
dict(tokens): d[t_i] += 0.4*w_i ;  d[t_i t_{i+1}] += 0.6*max(w_i, w_{i+1})  (:332-358)
tsim = sum(q[k] for k in q if k in doc) / sum(q)      -> always in [0,1]      (:363-398)
```
   If all vectors are zero, sim = tsim (:291-302). `tsim` is **weighted coverage of the question**, comparable between questions. Caveats: its query tokens include the synonyms, which dilutes coverage; the repeated fields change nothing except adjacency at the joins, because only presence is tested.
3. Keep `sim >= 0.2`; no threshold if vw = 0 or vector only (:550-572). Then a page is cut.

There is no reciprocal rank fusion in nlp, engine or agentic_rag; fusion is a weighted sum everywhere.

### 1.5 Fallback when nothing matches (:1185-1298)
min_match 0.3 (0 if vw >= 0.8, :1053), cosine floor = threshold → zero hits: min_match **0.1**, cosine floor **0.17** → still zero and allowed: **dense only** at 0.17. Never an unscored listing: "unscored rows carry no relevance and were fed to an LLM as context" (:1258-1260). Our `searchKnowledge` does this when scoped: passages in reading order with score 0 (knowledge.ts, `if (!hits.length)`).

### 1.6 Evidence rank (:153-296; ordering only, not the reported score)
```
rank = score + 0.5 + sum over hit terms of 64/(64 + position) / number of terms
     + 3 if the whole question occurs in the body  ;  + 1 if the question contains the last word of the deepest leading heading
```
Terms: up to 8 stemmed plus raw up to 10. No lexical support: score unchanged, not dropped.

### 1.7 Model rerank (`reranker.go:44-211`)
`sim = tkW*tsim + vtW*model` on **natural text, not stems** (:95-102). Scores already in [0,1] stay; others are min-max scaled; a batch with spread < 1e-3 is clamped (:169).

### 1.8 Rank features and tags
`sim += 10 * dot(tags_q, tags_d)/(|tags_q| |tags_d|) + pagerank` (:594-700). Query tags come from the 100 best tagged examples: `0.1*(c+1)/(total+1000)/max(1e-6, background)`, top 3 (`ingestion/component/tag_query.go:238-318`, constants :49-53). Added to a [0,1] score, a factor of 10 lets tags override relevance.

### 1.9 Parent and child, neighbours
- `RetrievalByChildren` (retrieval.go:1650-1878): hits sharing `mom_id` + document become one parent carrying the parent's text; its score is the **mean** of the children that hit; it takes the place of the earliest one; sorted again unless evidence ranked. Missing parent: children stay.
- `list_chunks` (`agentic_rag/tool_list_chunks.go:68-75`): anchors plus N chunks before and after, windows merged, reading order; max 20 anchors, N max 100, default 0. It also returns the document's chunk total, so the caller knows what is unread.

### 1.10 Table of contents
The old "toc_enhance" is not in this tree (git grep: none in Go or docs settings); the feature is now "PageIndex" (docs/release_notes.md:594). `agentic_rag/tool_navigate_structure.go:91-105, 585-645`: from the roots keep the **2** best children per level by number of question terms in name + description (at least 1), depth 3, 10 nodes, 180 characters each, pull in ancestors, return chunk pointers. Query-only calls route to 3 documents first.

### 1.11 Several queries, diversity, outage
- 1 to 5 queries in parallel, merged in **query order**, duplicates dropped (`locate_search.go:69-206`).
- `diversifyDatasets` (:134): best hit of each source goes first.
- "Backend is down" is reported differently from "nothing found" (:208-237).

### 1.12 Empty response
No chunks and `empty_response` set: fixed text, **no model call** (chat_pipeline.go:1139-1177); if unset the model runs with no knowledge. Before retrieval: multi-turn question rewrite, optional translation, optional 3 LLM keywords appended (:834-900).

### 1.13 Citations (`service/citation.go:295-320`)
Cosine of sentence to chunk; threshold 0.63, times 0.8 while > 0.3 and nothing cited; chunks above 0.99*max, at most 4. Weaker than our check of each sentence against its source.

## 2. Our search today

`knowledge.ts` is already strong: BM25 (K1 1.2, B 0.55, title x3, heading x2), stems, 50-odd hand-made synonym groups at 0.4, typo repair, best wording counts once, coverage factor `0.35 + 0.65*matched/total`, page diversity 0.72^n, many kind and intent boosts. 2.7 ms per search **[measured]**.

Weak points:
1. **The score has no fixed scale.** Raw BM25 with multipliers up to 4 is compared with constants 8, 11, 12, 13, 14, 15, 25 in answer.ts (363, 532, the `explain` block, 734, 2667) and understand.ts (262, 365, 440). It grows with question length. "And Ethiopia?" gets 7.4 with the right passage first; nonsense such as "how much garbage does the EU burn" gets 6.4. Good short follow-ups fall under every gate.
2. No phrases or word order. "negative emissions" puts a cement study before the CDR glossary entry, although it is one of that entry's aliases: the 1.8 bonus tests only `tokens(passage.title)`. "just" is a stopword, so "just transition" is "transition".
3. Definitions have no priority: "what does perfect foresight mean" finds the one sentence that explains it at rank 4.
4. `pick.ts` cuts passages into single sentences by shared 6-letter stems (+1.5 first sentence, +1.5 / 0.7 first two passages), so it repeats weak point 2 and cannot see neighbours.
5. No meaning match and no other languages.

### Small probe of the RAGFlow formula **[measured]**
18 questions written by me (concepts and lay wordings), gold = a text pattern. Top 60 of our search re-sorted by `0.5*ours/top + 0.5*tsim` with 0.4/0.6 bigrams and our own IDF:

| | hit@1 | hit@4 | hit@6 |
|---|---|---|---|
| now | 11 | 15 | 16 |
| with tsim | 13 | 15 | 16 |

Better: "negative emissions" 2→1, "learning by doing" 3→1, technology costs 15→9. Worse: hydrogen and steel 5→6, coal workers 28→33. Useful but small; the set is tiny and some patterns are lenient. As a cut-off tsim alone does **not** separate cleanly: nonsense 0.12 to 0.26, "sucking carbon out of the air" (right) 0.15, file validation (right) 0.36, Ethiopia barriers 0.53. Use it together with a vector score, not instead of judgement.

## 3. What to port, ranked

CPU cost is added time per turn on the 16-core server.

### 1. Search first, then route on normalised evidence. Value very high; effort M (2 files plus call sites); cost under 10 ms, no model
RAGFlow always retrieves for a knowledge question; we let rules and the 4B reader decide first, and 7 of 26 failures had the answer at hand. Run one federated search on every turn before routing and give the router the evidence. A strong hit whose title, place or model is named in the question vetoes a reply on another subject. Where nothing supports the question, use the empty response without a model call (1.12).
Files: `brain/knowledge.ts`, `brain/answer.ts` (`explain`, the gates), `brain/understand.ts`.
```ts
export type Hit = {
  passage: Passage;
  score: number;                 // unchanged, ordering only
  coverage: number;              // 0..1, RAGFlow tsim on original words, synonyms not in the denominator
  meaning?: number;              // cosine, when embeddings are on
  matched: string[];             // question words found
};
export type Evidence = {
  query: string;
  hits: Hit[];
  unmatched: string[];           // content words no top hit says: lets us name what we do not have
  names: { places: string[]; models: string[]; studies: string[] };
  state: "strong" | "near" | "none";
  semantic: "on" | "off" | "down";   // outage is not "nothing found"
};
export function gather(query: string, options?: SearchOptions): Evidence;
/** Does the reply speak about what the evidence and the question name? */
export function onSubject(reply: { sources: Source[]; headline?: string }, evidence: Evidence): boolean;
```
`state` must be tuned on development questions; start from "all rare question words (IDF above the median) are in the hit, or meaning is high". Replace the BM25 constants with `state`; keep `score` for order.

### 2. Index what is missing (table rows, facts, tools, concepts). Value very high; effort S to M; cost nil
RAGFlow turns each table row into a text chunk "field: value" with question keywords on it. Do the same at build time:
- `barriers.json`: one passage per country, sector and dimension, enablers and barriers apart (about 200). Title of the story, heading "Kenya, Industry: barriers, geophysical feasibility".
- Model facts: one passage per model with source code, institute and geography, so that the URL is quotable and passes the address check.
- 152 tools as `kind: "tool"` for the federated search. `Source["kind"]` is a contract field: adding a value is additive, but check the panel, or map to "page".
- 25 to 30 concept entries in `data/glossary.json` (list in section 0), each with a source and read by a person. This is the only cure for "explain a method"; no ranking finds text that does not exist.
Files: `scripts/build_knowledge.mjs`, `data/glossary.json`, `apps/server/src/tools/catalog.ts`.
```ts
type Passage = /* existing */ & {
  ask?: string[];        // question wordings: RAGFlow question_tks, replaces the askedAs side map
  terms?: string[];      // aliases and key terms: RAGFlow important_kwd
  order?: number; page?: string;   // for neighbours, item 4
  facets?: { place?: string[]; sector?: string[] };
};
function rowsToPassages(rows: Row[], make: (r: Row) => Pick<Passage, "title" | "heading" | "text" | "facets">): Passage[];
```
Index `ask` and `terms` as own fields at weight 3 to 5, not 20 to 30: RAGFlow's boosts would let one alias beat the whole question. Match glossary aliases exactly for the 1.8 bonus (fixes "negative emissions").

### 3. Hybrid search with a small multilingual embedding model. Value high; effort M; cost about 15 to 60 ms [estimate]
Fixes the wording gap and German/French questions; no rule can. It does not fix items 1 and 2.
- Model: compare `embeddinggemma` (300M, multilingual; check the Gemma terms), `qwen3-embedding:0.6b` (Apache-2.0) and `paraphrase-multilingual` (about 280M). Not `all-minilm` or `nomic-embed-text` v1.5: English only. None is installed here (`ollama list`: only qwen3:4b), so quality is **not measured**.
- Speed: qwen3:4b reads about 100 tok/s on the server; a model about 13 times smaller should do roughly 1,000 tok/s, so a 15 to 30 token question takes 15 to 60 ms. Passages are embedded once at build time: about 300,000 tokens, some 5 minutes on that CPU, far less on a GPU.
- Search: brute force over 2,440 x 384 floats takes **2.1 ms** in plain JS **[measured]**, so no vector database and no ANN index. Storage 3.7 MB as Float32 at 384 dimensions, a quarter as int8. Keep it in a separate `data/knowledge.vec`, not in the JSON.
- Union of two **independent** lists (40 lexical, 40 dense), never vector filtered by words (see 1.4). Fuse by rank first, because our BM25 is unbounded; go to RAGFlow's 0.7/0.3 sum only once coverage and cosine are both calibrated:
```ts
export type Vectors = { model: string; dims: number; hash: string; ids: string[]; data: Float32Array }; // rows normalised
export interface Embedder { embed(text: string, as: "query" | "passage", signal?: AbortSignal): Promise<Float32Array> }
export async function searchHybrid(q: string, o?: SearchOptions & { embedder?: Embedder; timeout?: number }): Promise<Evidence>;
// rrf(d) = wL/(60 + rankLex) + wD/(60 + rankDense);  wL = 0.6, wD = 0.4 to start
// final  = rrf * kindBoost, then the existing page diversity 0.72^n
```
- POST `/api/embed` with `keep_alive: -1`; the model's own query and passage prefixes; LRU cache of 500 questions; limit 300 ms, then lexical only with `semantic: "down"`. Refuse the file when its `hash` of the passages or model differs.
- Check on the server that both models stay loaded: if Ollama unloads qwen3:4b, its warm prompt cache goes with it (llm.ts says that saves 11 of 15 s).
- `searchKnowledge` is synchronous and has about 20 callers. Keep it; do the async search once per turn in item 1 and pass `Evidence` down.
- Accept only if recall@4 improves on item 6's set.

### 4. Neighbours and one parent per section. Value medium to high; effort S; cost: up to 2 s of prompt when 150 to 200 words are added
Passages are cut at about 90 words, while c132.1 has its reason in the next passages of the same section and `nothingSaid` shows one excerpt. After ranking, group hits by page + heading, keep the best as anchor and join its neighbours in reading order up to a word budget. Score a group by **max**, not RAGFlow's mean, which punishes a section for a second, weaker hit.
Files: `knowledge.ts`, `write.ts` / `pick.ts` (`linesOf` then rejoins leaning sentences across a cut).
```ts
export function expand(hits: Hit[], o: { before?: number; after?: number; words: number }): Section[];
export type Section = { anchor: Passage; parts: Passage[]; score: number; unread: number }; // unread: passages of the page not given
```
Cost: 200 words is about 270 tokens, 2.7 s at 100 tok/s. So replace passages 3 and 4 by the neighbours of 1; do not add. For replies worded by code it is free.

### 5. Phrase coverage and definition boost in the rescore. Value medium; effort S; cost under 3 ms
Rescore the top 60 only, with coverage from 1.4 (0.4 single, 0.6 adjacent) and the evidence rank idea (whole question or alias in the text, early position). Add for "what is / what does X mean": a sentence matching `X (is|are|means|refers to|, such that)` gets a bonus, glossary first. Weigh places, model names and numbers 2 to 3 times (1.2). Use the same score in `linesOf` in place of the bare stem count.
```ts
type Weighted = Map<string, number>;                       // words and "word word"
export function weigh(tokens: string[], weight: (t: string) => number): Weighted;   // 0.4 / 0.6
export function covered(question: Weighted, text: Set<string>): number;             // 0..1
export function defines(sentence: string, term: string): boolean;
```
Build pairs before stopwords are removed ("just transition"). Measured gain so far: hit@1 11 → 13 of 18.

### 6. A retrieval benchmark (do it before 3 and 5). Value: makes the others decidable; effort S; under 10 s, no model
80 to 100 questions with accepted page or passage ids, from the unseen-1..4 conversations and fresh1..6, half kept for the final check; report recall@4, MRR, and false "strong" on `evals/content/unrelated.txt`. RAGFlow has nothing to port here. Never use heldout.json.

### 7. Several queries merged. Value medium; effort S; cost 3 ms each
Today `explain` joins text, topic and the topic before into one string, which mixes subjects and may double weights. Run them as separate queries (question alone, rewritten question, subject + question), merge in that order without duplicates (1.11), and guarantee each named entity its best hit (`diversifyDatasets`): "difference between A and B", "Kenya and Ethiopia".

### 8. Outline of a page for "what is in this study / guide". Value low to medium; effort S
Pages have headings already. Rank headings by question words, 2 per level, return the outline and pointers (1.10). Useful as a tool result if a tool-using loop is built; otherwise items 4 and 5 cover it.

## 4. Skip

| Mechanism | Why |
|---|---|
| Elasticsearch, Infinity or another vector store | 2,440 passages: a full scan is 2 to 3 ms |
| Cross-encoder rerank | Ollama has no rerank endpoint; a second runtime for perhaps 1 to 3 s per 20 passages on CPU [estimate]. `pick` already lets the model choose sentences. Look again only if recall@20 is high and recall@4 low |
| WordNet synonyms | All senses, alphabetical cut: noise. Ours are chosen by hand for the subject |
| Dictionary IDF and POS weights | Built for another corpus and language; take only the higher weight for names, places and numbers |
| Boosts 20 to 30 on keywords | Would undo the coverage logic |
| Tag features x10, pagerank | 28 studies: tags are better used as a filter or a bonus of at most 1.2. Tags are not normalised to our scale |
| LLM keywords per question | 1 to 3 s of the 4B model [estimate] for what embeddings do in 50 ms. (LLM-made **questions per passage** at build time are plausible later: 2,440 calls offline, but must be checked, since `ask` steers the ranking) |
| Dense-only at 0.17, threshold 0.2 as constants | Depend on the embedding model; calibrate |
| Citation by cosine | Similar is not supported; keep `problemWith` and the verify call |
| Knowledge graph, RAPTOR, compiled structure | Many LLM calls to build; the site already gives studies, models and projects as structure |

## 5. Order of work
6 → 2 → 1 → 5 → 4 → 3 → 7. Items 2 and 1 answer most of the retrieval-related failures I read; 3 is decided by the benchmark.

Not checked: embedding quality and speed, memory with two models loaded, how the panel shows a new source kind.
Probe scripts: `scratchpad/ret-probe/p.mts` (searches and timings), `q.mts` (18-question comparison), `r.mts` (failed turns).
