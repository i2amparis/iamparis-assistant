# Asking over AG-UI

`POST /api/agui` answers one question as an [AG-UI 1.0](https://docs.ag-ui.com) run, sent as server-sent events. It runs the same turn as
`POST /api/conversations/:id/turn`, which stays as it is (CONTRACT.md). Code: `apps/server/src/agui.ts`. There is no runtime dependency; the
published `@ag-ui/client` and `@ag-ui/core` 1.0.5 are used in the tests only.

## Request
Create the conversation first with `POST /api/conversations`; its id is the `threadId`. Send `Content-Type: application/json` and
`X-IAMPARIS-Session: <uuid>`.

| Member | Use |
|---|---|
| `threadId` | The conversation id |
| `runId` | Returned as sent, 1 to 200 characters |
| `messages` | Only the last one is answered. It must be the visitor's (`role: "user"`), with 1 to 4,000 characters of text; other parts are skipped |
| `forwardedProps.context` | The open page: `{ path, title?, chart? }`, as `context` on the turn route |
| `context` | The same for clients that only have this: entries described `path`, `title` and `chart` (JSON). Read when `forwardedProps.context` is absent and there is a `path` |
| `forwardedProps.choice` | `{ token, option }`: a clicked option of the last reply |
| `state`, `tools`, `resume`, anything else | Accepted, not used |

```js
const agent = new HttpAgent({ url: "/api/agui", threadId: conversation.id, headers: { "X-IAMPARIS-Session": session } });
agent.addMessage({ id: crypto.randomUUID(), role: "user", content: "What is a carbon budget?" });
await agent.runAgent({ forwardedProps: { context: { path: "/results" } } });
```

## Events, in order
| Event | When | Holds |
|---|---|---|
| `RUN_STARTED` | first | `threadId`, `runId`, `protocolVersion: "1.0"` |
| `STEP_STARTED`, `STEP_FINISHED` | each status | `stepName`: the words to show, "Reading 6 models". One step is open at a time |
| `TEXT_MESSAGE_START`, `_CONTENT`, `_END` | sentences as they are checked, or the whole text at the end | headline, blank line, text; without `[1]` marks. May overlap with steps. Absent when the reply has no text |
| `MESSAGES_SNAPSHOT` | only when the final text is not a continuation of what was streamed | all messages of the conversation; replaces what was shown |
| `ACTIVITY_SNAPSHOT` | always | `messageId: "<text message id>:reply"`, `activityType: "iamparis.reply"`, `content`: the whole `Reply`, its text with marks |
| `STATE_SNAPSHOT` | always | `{ version: 1, focus?, earlier: Focus[], scope: ScopeChip[] }`: the subject now, earlier subjects (newest first), what the numbers are about |
| `RUN_FINISHED` | last | `outcome: { type: "success" }`, `result: { conversationId, title, userMessageId, assistantMessageId }` (the stored ids) |
| `RUN_ERROR` | last, instead, when the turn failed | `message`, `code: "internal"` |

A reply of kind `error` is still a finished run: the assistant did answer. The comment `: keep-alive` comes every 15 s.
The trace is in `content` only with `ASSISTANT_DEBUG=1`; the session is never sent.

```
data: {"type":"RUN_STARTED","threadId":"0b8f…","runId":"r1","protocolVersion":"1.0"}
data: {"type":"STEP_STARTED","stepName":"Reading what the studies and guides say"}
data: {"type":"TEXT_MESSAGE_START","messageId":"5c1e…","role":"assistant"}
data: {"type":"TEXT_MESSAGE_CONTENT","messageId":"5c1e…","delta":"A carbon budget is …"}
data: {"type":"TEXT_MESSAGE_CONTENT","messageId":"5c1e…","delta":"\n\nThe remaining carbon budget …"}
data: {"type":"STEP_FINISHED","stepName":"Reading what the studies and guides say"}
data: {"type":"TEXT_MESSAGE_END","messageId":"5c1e…"}
data: {"type":"ACTIVITY_SNAPSHOT","messageId":"5c1e…:reply","activityType":"iamparis.reply","content":{"kind":"answer","headline":"…"}}
data: {"type":"STATE_SNAPSHOT","snapshot":{"version":1,"earlier":[],"scope":[]}}
data: {"type":"RUN_FINISHED","threadId":"0b8f…","runId":"r1","outcome":{"type":"success"},"result":{"conversationId":"0b8f…", …}}
```
(Events are separated by an empty line, left out here.)

## Refusals
Before the stream, with an HTTP status and `{ "error": "…" }`: 400 unreadable input or a full conversation (200 messages), 401 no session,
403 origin, 404 no such conversation for this session, 409 the conversation is being answered (on either route), 413 too large, 415 not JSON,
429 too many questions at once.

## Limits
- **512,000 bytes a request** (32,000 on the other routes). The stock client sends the whole history and the state every time; a very long conversation can still end in 413. Better send only the last message;
  the server has the rest. With `HttpAgent`, cut `messages` in its `fetch` option.
- A client that cuts its history gets stored ids in a `MESSAGES_SNAPSHOT` for messages it did not send. It should then read the conversation
  again (`GET /api/conversations/:id`).
- Closing the connection stops the turn: the question is kept, the half answer is dropped. A broken stream cannot be resumed.

## Where this differs from the protocol
- `messages` is not taken as the complete history: the stored conversation is, since it also holds what the replies were about.
- `context` entries other than `path`, `title` and `chart` do not reach the model, and nor do `tools`.
- `state` from the client is ignored; every run ends with a snapshot from the server.
- A `threadId` the server does not know is refused, not created.
- The ids in the stream are made for the stream. The stored ids are in `RUN_FINISHED.result`.
