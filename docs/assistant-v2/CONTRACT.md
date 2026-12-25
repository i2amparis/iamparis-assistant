# Assistant v2: how an answer is made, and the shape it has

## Why
Until v2 the model only picked from lists and code filled templates. Replies described the *query* ("Emissions|CO2 in EU,
2005–2050: 6 series from 6 models") and never the *answer* ("Emissions fall by about half"), and anything unforeseen
returned a menu. v2 answers first, shows evidence, says what it assumed, and offers the next step.

## The pipeline
1. **Route what is plain** (`brain/answer.ts` `plainly`, `brain/pages.ts`, `data/faq.json`): page names, study and model titles,
   checked answers, and every next step this assistant itself offers. A click never depends on how the model reads it.
2. **Understand** (`brain/understand.ts`): the local model writes one line, `act | ask | topic | places | models | scenarios | years`,
   as plain text completion (this build of qwen3:4b thinks aloud in a chat template). `guard` and `settle` correct what it is known to get
   wrong; wording rules read the message when no model answers.
3. **Act**: code only. Data (`brain/data.ts`, `brain/variables.ts`), knowledge search (`brain/knowledge.ts`), studies, tools, pages, models.
   The study is chosen by who has the variable, place, models and scenarios that were named. A lookup that fails is reported as such,
   never as "not published".
4. **Answer**: numbers and rankings are worded by code from the rows (`brain/insight.ts`). Open questions are written by the model from
   at most three passages (`brain/write.ts`). Each sentence is held against the passage it cites (numbers, words), then read once more
   against it by the model; only what passes is shown. If nothing passes, the closest passage is quoted and named as such.

Rules: never a bare menu as an answer; at most one question back, and only together with something useful; no raw variable path
(`Emissions|CO2`) in a sentence, readable names instead (the path stays in `scope` and exports); say what the numbers are (model
scenarios, not forecasts) when it matters; when we do not have it, say so in one sentence and offer the nearest thing we do have.
Voice: plain, short, British spelling, sentence case, no em dashes, no marketing, no exclamation marks, never "I'm just an AI".

## The reply (additive: every old field stays for clients that do not know the new ones)
Types are in `apps/server/src/shared/types.ts`. New fields:

- `headline`  the answer in one sentence. Shown first and strongest. Optional for chat-like replies.
- `text`      the rest: one to three short paragraphs, `\n\n` between them, plain text, `[1]` marks a source. May be "" only if `headline` is set.
- `blocks`    evidence, in reading order: `stats`, `chart`, `table`, `cards`, `list` (see types).
- `scope`     what the numbers are about, as chips: `{ key, label, value, assumed, choices? }`. `assumed` means the user did not say it.
              Each choice has `label` and `text`; clicking sends `text` as the next message.
- `sources`   `{ n, title, path?, url?, kind }`; `n` matches `[n]` in the text.
- `followups` two to four next questions `{ label, text }`. Clicking sends `text`. They must work when sent.
- `notes`     short caveats ("1 model reports another unit and is left out"), shown small.

`options` + `token` remain for real questions back to the user (at most 6 featured).

## Streaming
`POST /api/conversations/:id/turn` with `Accept: text/event-stream` answers with server-sent events:
- `event: status`  `data: {"text":"Reading 6 models"}`  what is happening now; replaces the previous status
- `event: headline`  `data: {"text":"..."}`  the checked first sentence of a written answer, before any delta
- `event: delta`   `data: {"text":"…"}`  the next checked sentence of a written answer
- `event: done`    `data: <Conversation>`  the same body the JSON answer has; replaces whatever was streamed
- `event: error`   `data: {"error":"…","status":500}`
Without that header the answer is JSON as before.

## A next step always works
`evals/paths.mjs` walks every pathway and clicks every next step; `docs/assistant-v2/PATHWAYS.md` is written from it. A reply is a dead end,
and a fault, when it has no headline, no next step, no place to go, a link that does not exist, or repeats the reply before it.
