# Assistant v2: how an answer is made, and the shape it has

## Why
Until v2 the model only picked from lists and code filled templates. Replies described the *query* ("Emissions|CO2 in EU,
2005–2050: 6 series from 6 models") and never the *answer* ("Emissions fall by about half"), and anything unforeseen
returned a menu. v2 answers first, shows evidence, says what it assumed, and offers the next step.

## The pipeline
1. **Understand** (`apps/server/src/brain/understand.ts`): one structured call to the local model turns the message (plus the
   conversation so far) into a small typed request. Wording rules decide the obvious cases without the model, and take over when it is down.
2. **Act**: code only. Data (`turn/`, `brain/insight.ts`), knowledge search (`brain/knowledge.ts`), studies, tools, pages, models.
3. **Answer**: numbers and rankings are worded by code from the rows (`brain/insight.ts`). Open "why / how / what does it say"
   questions are written by the model from retrieved passages only, streamed, and checked: a number that is not in the passages is refused
   and the best passage is quoted instead.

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
- `event: delta`   `data: {"text":"…"}`  more of the answer text, only for written answers
- `event: done`    `data: <Conversation>`  the same body the JSON answer has; replaces whatever was streamed
- `event: error`   `data: {"error":"…","status":500}`
Without that header the answer is JSON as before.
