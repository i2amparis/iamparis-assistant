# The agent: how it works and who owns what

Why: on unseen conversations 43 of 100 replies were good (case-study.md). Of the 57 others, 21 missed content the site has, 10 lost the
subject and 8 were read wrongly. An early wording rule claimed the message and nothing compared its result with the question.

## A turn with `ASSISTANT_AGENT=on`
1. Clicks on offered next steps, greetings, resets: the rules, as before.
2. **Look first.** Code resolves the focus (`brain/focus.ts`) and searches everything (`brain/retrieve`), with the message and with the subject added.
3. **Plan.** One call to the model, held to a JSON schema: the message as a full question, and one or two actions. It sees the last exchanges, the
   focus and up to eight numbered candidates. Code checks and repairs it. Years and numbers come only from what the visitor or the page said:
   under a schema this model sometimes garbles digits ("2:50" for 2050).
4. **Act.** Code runs the tools. Numbers go through `native(question, request)`, which is the pipeline from before, so code still words them.
5. **Check** (`brain/relevance.ts`). Same, nearby or none. Nearby: the reply says first what is missing. A gap may cost one more action, never a loop.
6. **Answer.** Numbers by code; text by `writeAnswer` from the evidence, each sentence checked; else the best passage, quoted. A miss is said plainly.
7. Anything invalid, too slow or failing: `undefined`, and the rules answer.

Limits: 2 planning calls, 3 tool runs, no repeated action, no new planning after 12 s.

## Why a schema
qwen3:4b, 12 conversations written for the probe, temperature 0: Ollama's tool calling chose right in 1 (the others thought aloud until the
token limit); the same choice held to a JSON schema was right in 12, in about 0.5 s on an RTX 3070. A small probe, not a score.

## Frozen contracts
`brain/agent/types.ts` (Evidence, Retrieve, AgentInput, AgentOutcome, Tool, Verdict), `brain/llm.ts` (`CompleteJson`), `Focus` in `shared/types.ts`,
`StartTurn` in `app.ts`. Evidence built for the agent lives in its own files: adding passages to `data/knowledge.json` would move the scores
that steer the rules.

## Sources of the ideas
RAGFlow (Apache-2.0): hybrid search with fusion, coverage scores, neighbouring passages, full questions, bounded agentic retrieval. AutoGPT classic (MIT): plan
once then run in code, a ledger of what was shown, no-progress guard. AG-UI (MIT): the event protocol. AutoGPT platform (Polyform Shield): no code used.
