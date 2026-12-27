# RAGFlow: everything around the answer (product, evaluation, tracing, MCP, API, sidecar)

Read at RAGFlow 03efdff (26 December 2026, image v1.1.0). Code was read, nothing was run. Our side: `iamparis-assistant` 4d0c16a and `i2amparis-frontend` f8ee5e5. Paths under "Upstream" are relative to `upstream/ragflow`.

**The backend is now Go** (`internal/`). There is no `api/apps/*.py`, `rag/` or `agentic_reasoning/`. Older descriptions of RAGFlow in Python do not match this clone.

## Summary

- None of this makes the answers better by itself. The most useful parts show *why* an answer was bad, which is what we lack at 43/100.
- Our panel already does most of what RAGFlow's chat page does, often more carefully (stop, retry, undo, only checked sentences streamed, screen reader text).
- Three gaps are real: the search behind an answer is not recorded, thumbs never leave the browser, and a citation leads to a page without showing the sentence it rests on.
- Running RAGFlow beside the assistant is possible on the 62 GB server but not worth it.

## 1. What RAGFlow has

| Feature | Upstream | What it does | Ours today |
| --- | --- | --- | --- |
| Evaluation | `internal/ingestion/service/evaluation_stub.go`, `web/src/ee-stub/pages/next-chats/chat/evaluation-button.tsx` | **Enterprise only.** The open code is an empty stub: `handleEvaluationTask` returns false | Much more: `evals/` (dev, held-out, truth, conversations, pathways) |
| Load benchmark | `test/benchmark/` (`metrics.py`, `chat.py`, `retrieval.py`) | Time to first token, total time, p50/p90/p95, failure rate apart from throughput | `evals/speed.py`, `evals/modes/load.mjs` |
| Retrieval testing page | `web/src/pages/dataset/testing/`, `internal/handler/searchbot.go` `RetrievalTest`, `docs/guides/dataset/retrieval_testing.md` | One question; passages with hybrid, term and vector score, highlights, a filter by file, changeable thresholds | `evals/content/search.ts`: ids and one total score, on the command line |
| Record of what the model was served | `internal/agentic_rag/retrieval_serve_log.go` | One log line per passage served: tool, query, ids, size, cut or not, matched query words, text. Its comment gives the reason: without it a search miss and a reasoning miss look the same, "and the two need opposite fixes" | `Reply.trace` has the passages given to the writer. Hits that were dropped or never used are not kept |
| Feedback on a message | `internal/service/chat_session.go:613` `UpdateMessageFeedback`; `web/src/components/feedback-dialog.tsx`, `next-message-item/group-button.tsx` | `PUT .../messages/{id}/feedback {thumbup, feedback?}`. Text only with a thumbs down. Updates one message, not the whole history | Yes/No buttons, saved in localStorage only (`src/lib/assistant/feedback.js`) |
| Feedback on passages | same file, lines 726 to 1000; `internal/engine/elasticsearch/chunk.go:386` | Each vote shares a budget of 1 over the cited passages by similarity and moves `pagerank_fea` between 0 and 100. Undoes the old vote when it flips. Off unless `CHUNK_FEEDBACK_ENABLED=true` | None |
| Statistics | `internal/service/stats.go`, `GET /system/stats/chat`, `stats-chart.tsx` | Per day: visits, visitors, speed, tokens, rounds, thumbs up | None |
| Tracing | `docs/administrator/monitoring/tracing.mdx`, `internal/service/langfuse*.go`, `chat_pipeline.go` | Optional Langfuse: one trace and one generation per chat with prompt, output and tokens; a delivery failure never stops the answer. Jaeger is a separate optional container. `internal/observability/stub.go`: chat turn and retrieval timing are empty in the open edition | `trace: Decision[]` per reply, richer than this, with a viewer (`apps/web/src/components/Inspector.tsx`) |
| Agent timeline | `web/src/pages/agent/log-sheet/` | Steps and tool calls of a run, in a side sheet | Inspector |
| MCP server | `internal/mcp/server.go`, `tools.json`, `internal/handler/mcp_server.go`, `mcp_retrieval_budget.go`; `docs/develop/mcp/` | Three read-only tools at `POST /api/v1/mcp`; 60 s limit; default reply at most 1,600 characters, sources stated once, `truncated` and `omitted_chunks` stated | None |
| MCP client | `internal/mcp/client/` (`mcp_ssrf.go` pins the resolved address and refuses redirects to another origin), `web/src/pages/user-setting/mcp/` | Agents call tools of other servers | None, and not needed |
| Citations | `web/src/utils/citation-utils.ts`, `web/src/components/next-markdown-content/index.tsx:404` | `[n]` as a chip; on hover the exact passage, document name and link. A marker without a passage stays plain text rather than pointing at the wrong one | `AnswerText.svelte`: `[n]` links to the page; only the title on hover |
| Source viewer | `web/src/components/pdf-drawer/`, `document-preview/`, `web/src/utils/source-locate.ts` | Opens the file at the cited place | Links to the page, not to the place |
| Thinking and progress | `markdown-content/reasoning-segment.tsx`, `use-smooth-stream-text.ts` | Folding "thinking" block; smooths bursts of text, never splits a citation mark | One status line that is replaced; whole checked sentences |
| Widget and share pages | `web/src/components/floating-chat-widget.tsx`, `embed-dialog/`, `web/src/pages/next-chats/{share,widget}/`, `example/chat_demo/widget_demo.html` | iframe plus `postMessage`; the access token is in the iframe address | Panel is part of the site |
| Search app | `web/src/pages/next-search/`, `/api/v1/searchbots/{ask,related-questions,mindmap}` | Search box, answer, documents, related questions (`internal/rag/prompts/related_question.md`), mind map | Site search hands over to the panel; follow-ups made by code |
| Mind map | `internal/ingestion/component/knowledge_compiler/mindmap/`, `mindmap-sheet.tsx` | The model writes a tree of at least four levels | None |
| HTTP API and SDK | `docs/references/http_api_reference.md`, `sdk/python/`, `internal/handler/openai_chat.go` | REST; OpenAI-compatible chat with `extra_body.reference_metadata` | `/api/conversations` JSON and SSE |
| Health | `internal/service/system.go:324`, `GET /api/v1/system/healthz` | Checks database, cache, search engine, storage and queue; each timed; 500 when one fails | `/api/status` checks Ollama only; `results: "live"` is a fixed word |
| Model answer cache | `internal/ingestion/llmcache/llmcache.go` | Keyed by a hash of all request parts; joins equal requests under way; keeps the *raw* output and runs parsing again; counts hits. Used in ingestion, not chat | Ollama's prompt cache only |
| Limits | `internal/router/request_body_limit.go`, `internal/ingestion/task/chat_rate_limit.go`, `internal/handler/agent_webhook_security.go` | Body size; shared cooldown per model; token bucket for webhooks. I found no general per-visitor limit on chat | 32 kB body, 8 turns, 3 per session, nginx 30 a minute, rest after a time-out: already as good |

## 2. Proposals, in order

Effort is relative: S = one small change with tests, M = a few files, L = a project. All are additive to the contract. Where code is closely ported, add an Apache-2.0 notice naming RAGFlow and the file.

### P1. Evidence ledger and retrieval lab (maintainers; M) — do this first

**Why.** "Misses content the site has" can mean four things: the page is not in `knowledge.json`, the search did not find it, a rule dropped it, or the model saw it and still failed. Today a bad reply does not say which. `searchKnowledge` is called in about 20 places in `answer.ts`, `subject.ts` and `understand.ts`, and most of those calls leave no mark.

**How.** RAGFlow carries its ledger in the request context. In Node that is `AsyncLocalStorage`, so none of the call sites change.

```ts
// brain/ledger.ts
type Served = { id: string; score: number; terms: string[]; used?: "writer" | "quoted" | "cited" };
type Lookup = { by: "knowledge" | "rows" | "distinct"; query: string; options?: object; hits: Served[]; ms: number };
export const ledger = new AsyncLocalStorage<Lookup[]>();
```

- `searchKnowledge` (`brain/knowledge.ts`) appends its query, its top 10 and which query words matched; `writeAnswer` (`brain/write.ts`) marks what was used.
- Keep it out of `Conversation`: that is one JSON value, read and written whole each turn. Use a table `turns(message, conversation, at, ms, line, outcome, lookups)` in `db/store.ts`.
- Lab, as a script first: grow `evals/content/search.ts` into `evals/retrieval.ts`. Input: question and expected passage ids. Output: hit@1/3/5, MRR, and for each miss the class `not in corpus / not found / dropped / served but not used`.
- Build the expected ids from tuned sets only (dev, `questions.txt`, conversations already judged). Never from held-out.
- The same script then measures any embedding search another report proposes, without using the GPU for qwen.

### P2. Feedback that reaches the server (maintainers, then visitors; S to M)

**Why.** Every judged conversation so far was written and read by an AI. The server already stores all real conversations with their trace; only the verdict is missing. The case study names this gap (F9).

```
POST /api/conversations/:id/messages/:message/feedback
{ helpful: true | false | null, reason?: "other-question" | "missing" | "wrong" | "unclear", note?: string(≤500) }  → 204
```

- `app.ts`: same session check as other routes; 404 when the message is not an assistant message of that chat. POST, because CORS allows only GET and POST. Null takes it back.
- `db/store.ts`: **its own table** `feedback(message PRIMARY KEY, conversation, helpful, reason, note, at, version)`. Not inside the conversation: a running turn holds the whole conversation in memory and would overwrite a vote given meanwhile.
- Panel: `assistant/feedback.js` keeps the local copy and sends; `AnswerFooter.svelte` shows the four reasons after "No", with an optional text field. "Answered something else" is the most useful one: it is our main fault. Offer it for the `assistant` backend only.
- `scripts/review.mjs`: lists thumbs down with question, line understood, scope and P1 ledger, and exports chosen turns as draft cases for the *development* set.
- Do **not** change ranking from votes automatically, see section 4.
- **Decision for the owner:** a text field collects personal data. There is no retention rule for stored conversations (`docs/project-report.md` lists it as open). The site's privacy page did not mention the assistant in my text search. Settle both before release. Without a note field most of the value remains.

### P3. Show the passage behind a citation (visitors; S to M)

**Why.** "Check important numbers against the sources" is hard when `[1]` opens a long page. This is RAGFlow's best interface idea for a site whose value is trust.

```ts
type Source = { /* as now */ quote?: string; heading?: string; passage?: string };
```

- `sourceOf` in `brain/write.ts` fills `quote`: the picked sentences, or the passage excerpt the writer was given, at most about 400 characters. For `kind: "data"` leave it out; the scope chips say which rows.
- `AnswerText.svelte`: `[n]` opens the existing `ui/popover` with title, heading, quote and "Open the page". Open on click and keyboard, not only on hover as RAGFlow does: hover does nothing on phones. Keep the link in the Sources list.
- Copy RAGFlow's rule that a mark without a passage stays plain text; ours already does.
- Optional second step: link to the sentence with `#:~:text=`. It works only on a full page load and only if the page still has the exact words, so it needs a browser test. When it does not match, the page simply opens at the top.

### P4. A read-only tool layer, offered over MCP (researchers and maintainers; M)

**Why.** `STATUS.md` says to try a stronger model that looks things up with tools before building more. One tool layer gives that experiment, serves researchers who use their own AI client, and can be what a local agent loop calls. The tool results stay worded by our code.

```
search_site   { question, kinds?, study?, limit≤10 }   → passages with id, title, url
find_series   { words, region? }                       → matching variables, studies, regions
get_results   { study?, variable, regions, scenarios?, models?, years? } → rows, unit, sentence, caveats
get_study / get_model { id }                           → brief with url
```

- New `apps/server/src/tools/mcp.ts` (the official TypeScript SDK, streamable HTTP, stateless) over `searchKnowledge`, `brain/data.ts`, `brain/insight.ts`, `studyBrief` and `modelSheet`; mounted in `app.ts` at `/mcp` behind a setting that is off by default.
- Port from `mcp_retrieval_budget.go`: a hard size limit on the whole reply, equal sources stated once, `truncated` always stated. This matters for a small model as well: at about 100 tokens a second, 1,600 characters cost roughly 4 seconds to read.
- No tool may start qwen, so outside clients cannot use up the CPU. Own nginx limit. MCP clients send no browser origin, but the Host check still applies.
- It does not help ordinary visitors directly. Rank it first if the "stronger model" experiment goes ahead.

### P5. Honest health check and daily numbers (maintainers; S)

- `GET /api/health`: SQLite `SELECT 1`; model present, resting after a time-out, seconds since the last finished call (state is already in `llm.ts`); results API answered lately (state in `results.ts`); age of the knowledge (`knowledgeBuiltAt`). Report `ok | degraded | down` for each part with its time. RAGFlow returns 500 if any part fails; ours should return 200 `degraded` while rules can still answer. Do not call the model from a health check.
- Keep `/api/status` unchanged: `deploy/iamparis-deploy` rolls back on its `available` field.
- `scripts/stats.mjs` from `turns` and `feedback`: turns per day, median and p95 time, share answered without the model, share with nothing found, thumbs by kind of question. A script, not a page.

### P6. Cache of equal model calls (visitors on the CPU server; S)

- Every model call goes through `complete()` in `brain/llm.ts` at temperature 0. Starter questions and follow-up buttons send the same text again and again.
- Port the idea of `llmcache.go`: key = SHA-256 over length-prefixed model name, prompt, prefill, stop, token limit and context size; keep the raw text, `confidence` and token counts; run guards and checks again on every hit; join equal calls under way; in memory, at most about 500 entries, empty after a restart.
- Limits: a joined call must not be cancelled because one of its readers left. A new model under the same name needs a restart. Follow-ups contain earlier text, so they rarely hit. Measure the hit rate before keeping it. Switch it off in speed tests, or they flatter.

### P7. Small things

- **Steps instead of one status line** (S): keep the last three `status` events, the earlier ones ticked, while a slow answer is made. Real steps only ("Reading 6 models"). Panel only, `assistantThread.svelte.js` and `AskAIPanel.svelte`. The AG-UI report may cover the event format.
- **Time to first words** (S): add p50/p90/p95 of first status, first sentence and end to the load script, as in `test/benchmark/metrics.py`; speed on the server is an open point in `STATUS.md`.

**Suggested order:** P1 and P2 together (they share the store change), P3, P5, then P4 or P6 depending on whether the stronger-model experiment is wanted.

**What this will not do.** None of these is shown to raise the 43/100. P1 shows where to work; P3 helps readers notice a wrong answer; P2 brings real questions.

## 3. RAGFlow as a sidecar on the production server

Server: 16 vCPU (AMD EPYC, AVX2, no AVX-512), 62 GiB, no GPU. Memory in use there was not looked at. The figures below are configured limits, not measurements.

**Services started by default** (`docker/.env`, `docker-compose.yml`, `docker-compose-base.yml`):

| Container | Memory known from the files |
| --- | --- |
| ragflow-cpu (web, API, ingestion) | no limit set |
| Elasticsearch 8.19 (or Infinity) | limit 8 GB (`MEM_LIMIT`) |
| MySQL 8 | buffer pool 1 GB, no container limit |
| Object store (MinIO-compatible), Kvrocks, NATS | no limit set |
| Embeddings: `tei-cpu` with Qwen3-Embedding-0.6B, or Ollama | depends on the model |

The README recommends at least 4 cores, 16 GB and 50 GB of disk, local models not included. My estimate is 12 to 20 GB in practice. So **memory is not the obstacle** at 62 GB.

**CPU is.** Embedding, search and any generation use the same 16 cores as qwen, and prompt speed scales with cores (136 tokens a second on 16 threads, 70 on 8, `docs/benchmark/cpu-classifier/README.md`). Embedding our corpus is a one-time job; one query embedding per question is cheap.

**Calls we would make**, retrieval only:

1. At build time: `POST /api/v1/datasets`; one document per page; `POST /api/v1/datasets/{d}/documents/{doc}/chunks` for each of our 2,440 passages, with our id in the text or tags, so its own document parsing is not used.
2. Per question: `POST /api/v1/retrieval` with `question`, `dataset_ids`, `similarity_threshold`, `vector_similarity_weight`, `knn_top_k`. Without `rerank_id` and `keyword` it should need no chat model.
3. `GET /api/v1/system/healthz`, and a fallback to our own search when it is down.

**Letting RAGFlow write the answer is ruled out:**

- It calls Ollama's `/api/chat` (`conf/models/ollama.json`). Our build of qwen3:4b thinks aloud in a chat template, which is why `llm.ts` uses raw completion.
- I found no `num_ctx` or `keep_alive` in its Ollama driver. We use `num_ctx: 4096`. Two clients with different context sizes can make Ollama reload the model between them.
- Its default is 6 passages. If those are about 3,000 tokens, that is some 30 seconds of reading before the first word.
- It knows nothing of our rules: numbers worded by code, sentences checked before they are shown.

**Upkeep and safety.** Five or more extra services to update and back up. Compose publishes the ports on all interfaces, with default passwords and open registration, so all must be changed. Reaching Ollama on the host needs `ALLOW_ANY_HOST=1`, which its own file says not to enable in production; the alternative is an Ollama container in its network or an address it accepts. The development computer (Docker with 2 GB) cannot run it, so development and production would differ.

**Verdict: no.** It would run a search cluster for 2,440 passages and 1.3 million characters, which fit in memory in our process. What we want from it is search by meaning next to BM25. A small embedding model in Ollama, vectors made at build time and a plain cosine loop over 2,440 vectors do that: at 1,024 dimensions about 10 MB. Reconsider only if the site takes in thousands of PDFs that need layout and table reading, or if editors need a screen to manage documents. Even then, use RAGFlow offline to prepare `knowledge.json`, not in the path of a visitor's question.

## 4. Skip

- **Votes that move ranking.** Few votes, open to anybody without an account, and a thumbs down usually means "wrong question understood", not "bad passage". It would punish good passages. RAGFlow itself leaves it off by default. Use votes for review.
- **Evaluation features.** Not in the open edition; ours go further.
- **Mind map.** At 14 output tokens a second a four-level tree takes most of a minute or more, unchecked, and nobody asked for it.
- **Related questions written by the model.** Ours are made by code and tested to work when clicked.
- **Langfuse or Jaeger.** Another service for what the trace, P1 and a script give. Langfuse in the cloud would also send visitors' text outside.
- **Embeddable widget.** The panel is part of the site and sees the page and chart; an iframe would lose that. Do not copy the token in the address.
- **OpenAI-compatible endpoint.** Plain text would drop blocks, scope and sources. MCP is the better door.
- **MCP client, SDK, multi-tenant keys, speech, file upload.** No use here.
- **Smooth typing effect and a "thinking" block.** We show checked sentences; showing the model's thinking would show unchecked claims.
- **RAGFlow's automatic citations** (`internal/service/citation.go`: similarity from 0.63 down to 0.3). It adds the closest source, which is not proof that the source says it. Our check is stricter.

## 5. Not verified

Nothing was run: no memory, speed or search quality of RAGFlow was measured. The sidecar estimate, the effect of votes and the cache hit rate are judgements. The enterprise edition was not available. Held-out files were not opened. No project file was changed.
