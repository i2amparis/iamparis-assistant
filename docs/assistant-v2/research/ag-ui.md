# AG-UI for the IAM PARIS assistant

Research only; no project file was changed. Paths: `U/` = `upstream/ag-ui/` (commit 803a026, 25 Dec 2026), `A/` = `iamparis-assistant/apps/server/src/`, `P/` = `i2amparis-frontend/src/lib/`. `spec/` = `U/docs/spec/1.0/`, `ts/` = `U/sdks/typescript/packages/`.

## 1. Decisions

1. **Add `POST /api/agui`, an AG-UI 1.0 producer, beside the present turn route.** Both call one shared turn function. The old route, its events and its JSON stay as they are.
2. **AG-UI does not repair the roadblock.** It moves an answer; it does not find the subject. Its one contribution there is a standard place for the conversation's focus, so the visitor can see it and correct it. The focus record itself is proposed in `ragflow-conversation.md` (P2) and `autogpt-platform.md` (1). Build that first.
3. **Take:** run lifecycle, steps, text messages, one activity per reply, state snapshots. **Later, if wanted:** frontend tools. **Leave:** JSON Patch, interrupts, reasoning, subagents, protobuf, A2UI.
4. **No runtime dependency, on either side.** We write about ten event shapes ourselves. `@ag-ui/core` and `@ag-ui/client` 1.0.8 go in as exact-version dev dependencies of the server, for types and an interoperability test.
5. **The page still acts only on a click.** The browser keeps its own whitelist.
6. **The panel changes over last**, after the server endpoint passes its tests.

## 2. What AG-UI 1.0 is

### Packages (npm, looked up 26 Dec 2026)

| Package | Version | Unpacked | Runtime dependencies |
|---|---|---|---|
| `@ag-ui/core` | 1.0.8 | 1.15 MB | none; peer `zod ^3.25.18 \|\| ^4.0.0` |
| `@ag-ui/client` | 1.0.8 | 1.41 MB | core, encoder, proto, rxjs 7.8.1, fast-json-patch, uuid, compare-versions, untruncate-json, `@types/uuid` |
| `@ag-ui/encoder` | 1.0.8 | 46 kB | core, proto |
| `@ag-ui/proto` | 1.0.8 | 1.17 MB | core, `@bufbuild/protobuf` |
| `@ag-ui/a2ui-toolkit` | 0.0.5 | 287 kB | none |

- **zod is no obstacle.** Our server has zod 4.6.7 (`pnpm-lock.yaml:1175`). Schemas import `zod/v4` (`ts/core/src/generated/schemas.ts:6`) and sit behind `@ag-ui/core/schemas`; the main entry is types and constants (`ts/core/src/index.ts:1-12`). The sources disagree on whether the zod peer is optional: `core/package.json` and the migration guide say yes, the 1.0.4 changelog says required.
- **Measured size** (esbuild, minified, browser): `HttpAgent` with zod 351 kB, **85 kB gzip**; `EventSchemas` 109 kB, 30 kB gzip; the `EventType` constants 1.2 kB, 0.4 kB gzip. `node_modules` for client and zod: 24 MB.
- The encoder's SSE output is one line: `data: <json>\n\n` after removing optional nulls (`ts/encoder/src/encoder.ts:28-30`).

### All 31 event types (`ts/core/src/generated/schemas.ts:1165-1197`)

All may also carry `timestamp`, `rawEvent`, `metadata`. Fields below are required unless marked `?`.

| Family | Events and fields | Schema lines | Ours |
|---|---|---|---|
| Run | `RUN_STARTED` threadId, runId, protocolVersion?, parentRunId?, input? · `RUN_FINISHED` threadId, runId, result?, outcome?, usage? · `RUN_ERROR` message, code?, usage? | 786, 889, 911 | yes |
| Step | `STEP_STARTED`, `STEP_FINISHED` stepName | 928, 943 | yes |
| Text | `TEXT_MESSAGE_START` messageId, role?, name? · `_CONTENT` messageId, delta · `_END` messageId · `_CHUNK` all optional | 82-147 | yes, not chunk |
| Tool | `TOOL_CALL_START` toolCallId, toolCallName, parentMessageId? · `_ARGS` toolCallId, delta · `_END` toolCallId · `_CHUNK` · `_RESULT` messageId, toolCallId, content | 153-215, 342 | later |
| State | `STATE_SNAPSHOT` snapshot · `STATE_DELTA` delta (RFC 6902) · `MESSAGES_SNAPSHOT` messages | 367, 485, 639 | snapshots |
| Activity | `ACTIVITY_SNAPSHOT` messageId, activityType, content (object), replace? · `ACTIVITY_DELTA` messageId, activityType, patch | 654, 674 | snapshot |
| Reasoning | `REASONING_START/END`, `REASONING_MESSAGE_START/CONTENT/END/CHUNK`, `REASONING_ENCRYPTED_VALUE` | 958-1070 | no |
| Subagent | `SUBAGENT_STARTED/FINISHED/ERROR` | 1080-1158 | no |
| Other | `RAW` event, source? · `CUSTOM` name, value | 692, 709 | no |

### Rules a producer must keep

- The first event is `RUN_STARTED` or `RUN_ERROR`; nothing follows a closed run except a new `RUN_STARTED`, or a late `RUN_ERROR` after `RUN_FINISHED` (`spec/events/lifecycle.mdx:14-18,175-188`; enforced in `ts/client/src/verify/verify.ts:228-275`).
- Messages, tool calls and steps are opened once, continued only while open, and all closed before `RUN_FINISHED` (`verify.ts:946-1022`). `RUN_ERROR` may leave things open. Two open steps may not share a name (`verify.ts:584`).
- Optional fields are left out, never `null` (`U/docs/migrating-to-1-0.mdx`, "Omit whole optional null fields"). An unknown event or field is dropped with a warning; a malformed known field kills the run (`spec/basic/processing.mdx:18-27,63-76`).
- The producer declares its own `protocolVersion: "1.0"` on `RUN_STARTED` (`spec/basic/versioning.mdx`, "Version negotiation").

### Input and transport

- `RunAgentInput`: threadId, runId, messages; optional protocolVersion, parentRunId, state, tools, context, forwardedProps, resume (`schemas.ts:764-781`). Unknown members must not cause a refusal (`spec/basic/run-input.mdx:141-145`).
- One POST, one SSE stream; each `data:` is one whole JSON event, LF endings, comments allowed as keep-alive. Refusal before the start is an HTTP status; later failure is `RUN_ERROR` (`spec/basic/transports/http-sse.mdx:11-49`).
- **A broken stream cannot be resumed** (`http-sse.mdx:51-55`). `transport.resumable` exists as a flag only. A connection cut without a last event is a truncated run, not a cancelled one (`lifecycle.mdx:111-115`).
- The stock client sends the **whole message history** every time (`ts/client/src/agent/agent.ts:642-657`), without activity messages, and `Accept: text/event-stream` (`agent/http.ts:64-79`). Our body limit is 32,000 bytes (`A/app.ts:119`), so a stock client would soon get 413.

### State, tools, interrupts, capabilities, generative UI

- **State** is any JSON value; the client sends its copy back on the next run (`spec/events/state.mdx:54-60`). Deltas apply atomically or not at all (`spec/basic/patterns/snapshots.mdx:31-68`).
- **Activity** is an object kept in the message list, never sent back to the agent (`spec/events/activity.mdx:73-78`).
- **Frontend tools** are advertised in `tools`. The agent must not answer them; the run ends as success with `pendingToolCallIds`; the result comes in the next run as a tool message. **A thread that goes on must answer every pending call first** (`spec/events/tool-calls.mdx:155-193`).
- **Interrupts** end a run with `outcome: {type:"interrupt"}`; the next run carries `resume`. The stock client **refuses any further message** until every interrupt is answered or cancelled (`agent.ts:660-683`).
- **Capabilities** have a defined shape but no defined way to fetch them (`spec/basic/capabilities.mdx`, "Retrieval").
- **AG-UI is not a generative UI format** (`U/docs/concepts/generative-ui-specs.mdx`). A2UI has the model write interface operations through an extra model call.

Reference servers read: `U/integrations/server-starter/python/examples/example_server/__init__.py:24-86` (the smallest valid run) and in `server-starter-all-features`, `human_in_the_loop.py:51-66` (a run that ends on an unanswered tool call) and `shared_state.py` (one state snapshot, no deltas).

## 3. What we have

- The turn route checks session, owner, busy, rate and length, then streams `status`, `headline`, `delta`, `done` or `error` (`A/app.ts:156-282`). `done` is the **whole conversation** (`app.ts:270`), so it grows with every turn.
- Stopping works by disconnect; the question is kept, the half answer dropped (`app.ts:184-240`).
- **Streamed text is not the final text.** Sentences go out without `[n]` marks (`A/brain/write.ts:243`); the reply is then renumbered and split (`write.ts:261-263`) and may be replaced altogether (`A/brain/answer.ts:2690-2701`). `done` puts that right today. AG-UI needs an explicit rule for it, see 4.3.
- Data answers send no delta: the text exists only in `done`.
- The panel's parser already handles nameless events, comments and split bytes (`P/assistant/stream.js:6-65`). `sendTurn` maps events to four callbacks (`P/utils/api/assistant.js:217-253`); `AssistantThread` holds one running turn and swaps in the finished conversation (`P/state/assistantThread.svelte.js:113-140`).
- The bridge is already a closed frontend-tool system: `pageContext()` goes with every turn, `run()` does `navigate` and `chart.apply` behind a whitelist, with undo (`P/state/assistantBridge.svelte.js:80-113,179-210`). Every action waits for a click (`A/shared/types.ts:194-200`). The outcome is not reported, but the next turn's page context shows the changed chart.
- Conversation memory is in `last`, `draft`, `brief`, `finder`, `subject`, `pending` (`shared/types.ts:325-341`).

## 4. What gives value

| Part | Value here | Verdict |
|---|---|---|
| Shared state (focus) | High, **once a focus record exists**: the subject becomes visible and correctable | Phase 2 |
| One activity per reply | Medium: blocks reach any client; only the new reply travels | Phase 1 |
| Steps | Small to medium: long waits on the CPU server show finished steps | Phase 1 |
| Strict lifecycle and a checker | Medium: catches streams that end badly | Phase 1 |
| Other AG-UI clients | Unknown: nobody has asked for one | Free with phase 1 |
| Frontend tools | Small: page context already reports most of it | Phase 3, on demand |
| Interrupts | Negative: would block "ignore the question and ask something else" | No |
| JSON Patch | None: the state is under about 1 kB | No |
| Protobuf, A2UI, reasoning, subagents | None; A2UI adds model time, and 4B-model interface code is a risk | No |

## 5. Server design

### 5.1 One turn, two writers

Move the body of the turn route into `turnFor()` in a new `A/turn/run.ts`: owner check, `busy`, limits, abort, `asked`, save, `keepQuestion`, `free`. Give it ready-made `userId` and `assistantId`, because AG-UI needs the message id before the answer exists (today it is made after, `app.ts:225-230`). `busy` must be shared by both routes. New `A/agui/events.ts` (pure: turn callbacks in, events out) and `A/agui/input.ts` (reads the input).

### 5.2 Endpoint contract

`POST /api/agui`, `Content-Type: application/json`, header `X-IAMPARIS-Session: <uuid>`. The session check now covers only `/api/conversations/*` (`app.ts:121`); add this path.

| Input | Use |
|---|---|
| `threadId` | The conversation id; must be a UUID. Owned: go on. Unknown and only one user message: create it with this id. Unknown with earlier messages: 404, so that no history is lost silently. Owned by another session: the same 404 |
| `runId` | Echoed; 1 to 200 characters |
| `messages` | Only the last one counts, and it must be a `user` message (text parts joined, 1 to 4,000 characters) or, in phase 3, `tool`. Its id is stored |
| `forwardedProps.iamparis.page` | The present `PageContext`, checked by the present `contextSchema` |
| `forwardedProps.iamparis.choice` | `{ token, option }`: a clicked option, by the present rules |
| `state` | Phase 2, see 5.4. Ignored before that |
| `tools` | Phase 3: only known names count |
| `context`, `resume`, unknown members | Accepted, not used |

**Deviation to document:** the specification treats `messages` as the complete history (`run-input.mdx:36-40`). Our stored conversation wins, because it also holds what the replies were about.

Refusals before the stream, as `{ "error": "…" }`: 400 malformed or too long a conversation, 401 no session, 403 origin, 404, 409 busy conversation, 413, 415, 429. Body limit for this path only: 512 kB. Response headers: `text/event-stream`, `X-Accel-Buffering: no`, `no-store`. Send `: keep-alive` every 15 s. Never set `event:`.

`GET /api/agui/capabilities` is optional and small: `transport.streaming`, `state.snapshots`, `state.persistentState` true; `humanInTheLoop.interrupts` and `reasoning.supported` false; `tools.clientProvided` true from phase 3.

### 5.3 Event mapping

| Now | AG-UI, in order |
|---|---|
| (stream opens) | `RUN_STARTED {threadId, runId, protocolVersion:"1.0"}` |
| `status {text}` | `STEP_FINISHED {stepName: previous}` if one is open, then `STEP_STARTED {stepName: text}`. The same text twice in a row: nothing |
| `headline {text}` | `TEXT_MESSAGE_START {messageId, role:"assistant"}` once, then `TEXT_MESSAGE_CONTENT {messageId, delta: text + "\n\n", metadata: {"iamparis.part":"headline"}}` |
| `delta {text}` | `TEXT_MESSAGE_CONTENT {messageId, delta: text, metadata: {"iamparis.part":"text"}}` |
| `done`: end of work | `STEP_FINISHED` for the open step |
| `done`: text not streamed yet | The rest as `TEXT_MESSAGE_CONTENT`, then `TEXT_MESSAGE_END` |
| `done`: text differs from what was streamed | `TEXT_MESSAGE_END`, then `MESSAGES_SNAPSHOT` of the stored conversation |
| `done`: the reply | `ACTIVITY_SNAPSHOT {messageId: "<messageId>:reply", activityType: "iamparis.reply", content: Reply}` without `trace`, as `outward` does (`app.ts:61-72`) |
| `done`: focus | `STATE_SNAPSHOT {snapshot}` (phase 2) |
| `done`: a requested page action | `TOOL_CALL_START`, `_ARGS`, `_END` (phase 3) |
| `done` | `RUN_FINISHED {threadId, runId, outcome:{type:"success"}, result:{conversationId, title, userMessageId, messageId}}` |
| `error {error,status}` | `RUN_ERROR {message: error, code:"internal"}` |
| Reader leaves | Nothing: the stream is gone. The question is kept as now |
| `reply.kind === "error"` | A normal finished run: the assistant did answer |

Text rule: the message text is headline, blank line, text, all **without** `[n]`; the marks and sources are in the activity. Compare after collapsing white space. If the final text starts with what was streamed, send the remainder; otherwise use the snapshot. The snapshot must hold every message of the conversation, since a client drops what is missing, except activities (`state.mdx:28-49`). Save before `RUN_FINISHED`, as now.

Why these choices: a status as an activity would stay in the history, as no event removes one; `CUSTOM` replies would not join the message list; an unknown activity type is safely ignored (`activity.mdx`, `ACTIVITY_SNAPSHOT`).

**Checked with a prototype** (scratch only, no model, empty results service): 8 real replies in one conversation were mapped to this order. All events passed the official 1.0 JSON schema loaded into our zod 4.6.7, plus a hand-written order and unknown-field check, which refused three deliberately bad streams. Limits: zod could not load the schema's `not` rules (no `null` for `rawEvent` and similar), so those were left out; no written, streamed answer was in the sample, so the `headline`, `delta` and snapshot rows are untested; the published client was not run. Size of the last turn: old `done` 22.3 kB, all AG-UI events 3.2 kB, because only the new reply travels.

### 5.4 Shared state

Sent once at the end of a run, whole, never as a delta:

```ts
type SharedState = {
  version: 1;
  revision: number;               // goes up with each saved turn
  focus?: {
    about?: { kind: "study" | "model" | "tool" | "project" | "concept" | "quantity"; id?: string; label: string };
    slots: { key: ScopeChip["key"]; label: string; value: string; exact?: string[]; by: "user" | "page" | "assumed" }[];
    earlier: { kind: string; id?: string; label: string }[];   // at most 3, for "back to the steel study"
  };
};
```

- It is a view of the server's focus record. The server stays the authority; no debugging data in it.
- The visitor may do three things: remove a slot, clear the subject, go back to an earlier subject. The panel edits its copy and sends it with the next question. The server compares it with its own, accepts only those three changes and only at the same `revision`, checks ids against the catalogue, and ignores anything else. State from a browser is untrusted (`state.mdx:89-96`).
- The page is not in the state. It is an input, sent fresh each time.
- Put the same `focus` as an optional field on the reply too, so the old route and the evaluations see it.

### 5.5 Frontend tools (phase 3)

| Tool | Arguments | Runs |
|---|---|---|
| `iamparis_open_page` | `{ path }`, a site path | `assistantBridge.run({type:"navigate"})` |
| `iamparis_apply_chart` | `{ patch: ChartPatch }` | `run({type:"chart.apply"})`, through `sanitizeChartPatch` |

- Only when the visitor asked for exactly that ("open the models page", "show it as bars") and the client advertised the tool. Ordinary offers stay in `reply.actions`. Otherwise nearly every reply would leave a call that must be answered.
- Code chooses the tool and arguments, never the model. Do not send tool descriptions to qwen3:4b.
- It appears as the present button and waits for a click. `chart.apply` with undo could run at once, but that changes a written rule, so it is the owner's decision.
- The next run starts with a tool message for each pending call: `applied`, `undone`, `opened`, `not used`, or `error`. The panel fills in `not used` itself. No model run is started just to report a result.

### 5.6 Options

A clarifying question stays a successful run with `reply.options`. A click sends the label as a user message plus `forwardedProps.iamparis.choice`. Typing something else always works, as now.

## 6. Panel changes

1. `P/assistant/agui.js` (new): turns parsed AG-UI events into the four present callbacks and one result. It checks that the run ended. About 100 lines; `stream.js` stays.
2. `P/utils/api/assistant.js`: `sendTurn` posts to `/api/agui`. Keep the 409 wait, the abort and the error words. Build the finished conversation by adding the user and assistant messages (reply from the activity) to the one held; if a `MESSAGES_SNAPSHOT` came, read the conversation again with `GET /conversations/:id`. It therefore needs the current conversation, or a small wrapper in `AssistantThread`.
3. `AssistantThread`: `steps: string[]` beside `status` (finished ones ticked), and `state` per conversation.
4. `AskAIPanel.svelte`: at most the last three steps. Phase 2: one line "About: …" with a clear button, in the existing chip style. Saved conversations need the focus from `GET /conversations/:id`.
5. `tests/assistant-stub/server.mjs` speaks both formats.
6. The bridge, `AnswerActions` and the chatbot client do not change.

The two repositories ship together (`STATUS.md`), so no protocol detection is needed. The old route stays for `apps/web`, `evals/run.mjs`, `talk.mjs`, `paths.mjs`, `followups.mjs`.

## 7. Dependency decision

- **Server at runtime: none.** hono already writes SSE; the events are plain objects. The encoder would bring protobuf for one line of code.
- **Panel: none.** 85 kB gzip and rxjs would replace a parser and thread state that exist and are tested. Its history resending does not suit a server that keeps the conversation.
- **Server tests: `@ag-ui/core` and `@ag-ui/client`, `devDependencies`, exactly 1.0.8.** Use `import type` only outside tests. Seven maintenance releases came between 5 Oct and 24 Dec, so pin and update on purpose. The server is installed with all dependencies (`deploy/iamparis-deploy:27`), so they also land there, about 20 MB, unused.
- Licence MIT: no notice needed while we copy no code. If the JSON schema is copied for tests, keep the licence text beside it.

## 8. Test plan

**Server, `A/agui/*.test.ts`**
1. Mapping, pure: status only; repeated status; headline with deltas; no deltas; final text longer; final text different (snapshot); error reply; thrown error; no headline.
2. Every produced stream passes `EventSchemas` and an order check; no optional `null`, no `event:` line, LF only, no `trace` or session.
3. Endpoint: each refusal in 5.2; another session's thread looks missing; unknown thread with history is 404; 100 kB of history passes; extra input fields pass; options by token; an expired token.
4. Both routes share `busy`: a turn on one gives 409 on the other. Repeat the tests on leaving (`app.test.ts:150-225`) here.
5. Interoperability: the real `HttpAgent`, with `fetch` pointed at `app.request`, holds a conversation of three turns, one refused and one failed; messages, activities and state are right afterwards.
6. Same question on both routes gives the same reply, apart from ids, times and tokens.
7. The present 608 tests pass unchanged: the old bytes are not touched.
8. Phase 2: each of the three edits; an old `revision`; an invented id; oversized or wrong state.

**Panel**
- `agui.js`: order, split bytes, truncated run, `RUN_ERROR`, unknown events ignored.
- `client.test.js` and `assistantThread.svelte.test.js` for the new route: stop, retry, 404 recovery, 409 wait.
- `tests/e2e/assistant.spec.js` against the stub: ask, stop, steps, option, chart action with undo.
- Firefox and Safari, still open in `STATUS.md`.

**Measure.** Phase 1 must not change any answer, so test 6 is enough and no model evaluation is needed. For phase 2, compare conversations with the focus record alone; the protocol should add nothing to the score.

## 9. Order and size

| Phase | Work | Size | Condition |
|---|---|---|---|
| 1a | `turnFor`, mapping, endpoint, server tests | M | Can start now; low risk |
| 1b | Panel on the new route, steps | S to M | After 1a |
| 2 | Shared focus, shown and editable | M | After the focus record |
| 3 | Two frontend tools | S to M | Only if the owner wants results reported or actions without a click |

If time is short, do the focus record and leave 1b: sending `focus` on the present `done` reaches the visitor sooner.

## 10. Open points for the owner

- May a chart change that the visitor explicitly asked for run at once, with undo, or must it stay a click? Default: click.
- Is another AG-UI client planned? If not, the value is the focus line, the steps and the smaller messages, not interoperability.
