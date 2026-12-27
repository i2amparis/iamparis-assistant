# AutoGPT platform: ideas for the IAM PARIS assistant

Read 26 December 2026. Upstream commit 40827f0b, read only, nothing executed. `copilot/` below means `autogpt_platform/backend/backend/copilot/`; `chat UI` means `autogpt_platform/frontend/src/app/(platform)/copilot/`. I read module headers, the central functions and the tests' setup, not every line (its two chat engines alone are about 12,000 lines).

Marked **checked** = I ran or read our own code to confirm it. Marked **estimate** = arithmetic or judgement, not measured.

## Bottom line

- The platform is built on large hosted models that hold a whole conversation and choose among many tools. Its open-ended agent loop does not transfer to qwen3:4b on a CPU. What transfers is the code around the model: a protected record of the goal, one search over everything on offer, lookups that say why they found nothing, a hard limit on rounds, and scripted tests.
- Nothing upstream shows that a 4B model improves with these ideas. Proposals 1 to 3 target our roadblock and each needs a measured gate. Proposals 4 to 6 are ordinary engineering with predictable results.
- One fault in our own code turned up: if the connection drops after an answer is saved, "retry" stores the question and answer twice (**checked**, proposal 5).

## Licence: `autogpt_platform/LICENSE.md` (PolyForm Shield 1.0.0)

Not legal advice.

| It allows | It does not allow, or attaches a condition |
| --- | --- |
| Using, changing and distributing the software for any purpose that does not compete | Providing a product that competes with the software, or with any product the licensor or its affiliates provide using it |
| A patent licence for the same use | The patent licence ends if we claim in writing that the software infringes a patent |
| Fair use, unaffected | Sublicensing or transferring our licence to others |
| 32 days to put a first notified violation right | Passing on any part without the licence terms (or their URL) and any "Required Notice" lines |

- Competition is defined broadly: free products count, and so do other languages, interfaces and architectures. A climate-scenario site is probably not a substitute for an agent-building platform, but a general chat assistant is one of the things the platform provides, so this is not a question to leave open.
- Copied or closely translated code would keep these terms. We could not then relicense that part under MIT or Apache-2.0, or promise project partners unrestricted reuse. I found no licence file at the root of either of our repositories, so the outcome for our own licence is undecided.
- The licence covers the software, not general ideas. **Our rule, stricter than the licence: no code, prompts, schemas, wording, test fixtures or distinctive names from this folder.** Everything proposed below is described for our stack and should be written from this report, not with the upstream files open.
- The root `LICENSE` puts everything outside `autogpt_platform` under MIT. That does not cover anything in this report.

## What it does, and where

### Planning and calling tools
- **A bounded loop** (`backend/backend/util/`, `copilot/baseline/`). Model, tools, results, model again, until it stops asking. On the last permitted round the tools are taken away, so it has to answer. If it still says nothing, a fixed notice is shown.
- **One search over all abilities** (`copilot/capabilities/`, `copilot/tools/`). Rather than put every tool in the prompt, there is one keyword search over tools, integrations and saved procedures. It ranks first by how many of the question's concepts an entry covers, only then by secondary preferences. When a filter hid better matches of another kind it says so. The model is told to search before saying something is impossible.
- **A visible checklist** for work of three or more steps, and a goal broken into steps before a workflow is built (`copilot/tools/`).

### Recovering from failure
- Bad arguments and failed tools come back to the model as results it can react to, not as crashes. Structured output that breaks its schema gets a limited number of retries with the exact fault stated (`backend/backend/blocks/`).
- Failures are sorted by what the user can do: try again, wait, reconnect, or nothing. A waiting time is given only when the provider reported one (`copilot/`, provider failure handling).
- A turn that already did something visible or irreversible is not silently run again (`copilot/sdk/`).

### Session context and compaction
- When history is too long: summarise the old part and keep the recent messages; then shorten long tool output; then drop from the middle; only last touch the first and last messages. Messages stating the goal are never dropped (`backend/backend/util/`).
- After compaction, key context blocks are sent again in priority order, and long lists lose whole entries rather than being cut mid-text (`copilot/sdk/`).
- What the session already looked up is worked out from its stored history, not kept as separate state (`copilot/tools/`).
- Changing context goes after the fixed prompt, so the prompt cache survives. We already do this.

### Streaming and resuming
- The turn runs apart from the browser's connection. Events are stored under ids; a reconnecting browser names the last event it has. If those events were trimmed it is pointed to the saved messages. Stop is a separate request, so losing the network is not the same as stopping (`copilot/`, stream handling; `backend/backend/api/features/chat/`).
- The browser treats a long silence as a dead connection, retries with growing pauses, and says so only after repeated failures. Regular keep-alive signals make that possible (`chat UI/stream/`).
- Messages carry an id chosen by the browser, so sending again cannot store one twice.
- During silence, a status line escalates in steps (`copilot/`).

### Tool results as UI
- The model fills a small closed set of cards (numbers, chart, table, timeline, options), checked against strict limits, with no markup or free links (`copilot/tools/`, `chat UI/components/RenderUI/`). Our `blocks` are the same idea and safer, since our code fills them.
- Each tool has a plain label for running, done, failed and "ran but found nothing" (`chat UI/components/ToolChain/`).

### Clarifying questions
- Asked through a tool, after looking up the real options. Choices are tappable, free text is always possible, and the open question is stored with the session (`copilot/tools/`, `chat UI/components/QuestionDock/`).

### Feedback
- Thumbs, copy, and a short closed list of reasons are stored per message and joined to that reply's trace. A new rating replaces the old one. Prompts for feedback are rationed (`copilot/`, `backend/backend/data/`).
- Automatic signals about success come only from narrow, checkable evidence; vague wording never counts (`copilot/learning/`).
- Real past searches, labelled by what was used next, form a search benchmark that is separate from the end-to-end tests (`copilot/capabilities/eval/`).

### Scripted model and journeys
- A fake provider speaks the real wire format and plays a written script, so routing, tools, storage and streaming are the real ones (`autogpt_platform/scripted_model/`). It works out which step to play from the conversation, so it holds no state. An unscripted request fails the test at once. It keeps a log of what it was asked. It can pause mid-reply until the test releases it, which makes "disconnect halfway" repeatable without sleeps.
- Journeys are browser tests of one user goal each (`autogpt_platform/frontend/src/playwright/journeys/`). They check what is true afterwards, including after a reload; any unexpected failed request or console error fails them; a known open bug is pinned to one exact check, so its repair is noticed too.
- Separate tests check that what was streamed equals what was saved (`copilot/stream_drift/`).

### Graph execution and scheduling
- Workflows are typed steps in a graph with stored runs, a simulated run mode and spending limits (`backend/backend/executor/`, `backend/backend/blocks/`).
- Scheduled chats detect duplicates, pause after repeated identical failures and tell the owner the fix (`copilot/scheduled_chats/`).

## Proposals for our stack, ranked

Effort: S up to a day, M two to four days, L a week or more, for one developer (**estimate**).

### 1. One record of what the conversation is about. Value: high. Effort: M

**Problem.** Our memory is spread over `last`, `draft`, `brief`, `finder` and `subject` in `shared/types.ts`, and `answer.ts` decides case by case which one counts. `rewrite.ts` sees only the last two exchanges. That fits the reported fault in which "this project" became the platform for five turns.

**Build.** A small typed record, updated in one place after every reply:
- the current subject: study, project, model, tool, page or data query, with its catalogue id;
- each constraint (place, years, scenario, model) and who set it: the visitor, the page, or an assumption;
- up to three earlier subjects, so "back to the steel study" works;
- the ids of items just listed, so "the second one" is exact;
- a question we are waiting on.

Rules: something the visitor said is never replaced by an assumption; a remark or side question does not change the subject; a new subject is pushed, not overwritten. Code writes the record, never the model. A line of at most about 80 tokens goes after the fixed prompt. That is under 1 s at the server's ~100 tokens/s (**estimate**).

This replaces summarising the history: a 4B summary can invent, and `num_ctx` is 4,096.

**Files.** New `brain/focus.ts` and tests; `shared/types.ts` (optional field, so old chats load); `understand.ts`, `rewrite.ts`, `subject.ts`; one write at the end of `answerTurn`. The existing scope chips can show it.
**Gate.** Label the right subject for each turn of the already used conversations (c01 to c112) and score that alone. Then judge new conversations.

### 2. One search over everything, with its own benchmark. Value: high. Effort: M

**Problem.** Knowledge, studies, models, variables, tools, checked answers and links have separate searches, and a rule picks one before anything is searched. A wrong pick looks like "we do not have it". Missed content is a known weak spot (barriers in Kenya and Ethiopia, the MUSE code link, file validation).

**Build.** One function that searches all of them and returns typed candidates, each with the question's concepts it covers and lacks. Order by coverage first, text score second. Two rules follow:
- no "not here" or "out of scope" reply until this search has run without a kind filter;
- if the best candidate lacks a concept that was asked, the headline names the substitution: "There are no figures for X; the closest is Y". `uncovered` and `speaksTo` already do part of this in some routes; make it hold for all.

An embedding score can join later as one more signal; see the RAGFlow report for that part.

**Files.** New `brain/find.ts` over `knowledge.ts`, `variables.ts`, `tools/studies.ts`, `tools/apps.ts`, `pages.ts` and `data/*.json`; `nothingFor` and the "off" case in `answer.ts`; extend `evals/content/search.ts`, which today prints hits without scoring them.
**Gate.** About 150 labelled questions from development and used sets: right item first, in the first five, or missed, per kind. No model needed, so it runs in seconds and leaves the GPU alone.

### 3. A second look, limited to two. Value: high if it works, unproven. Effort: L

**Problem.** The route is chosen before any evidence is seen. If it finds nothing, `answer.ts` tries hand-written fallbacks.

**Build.** Five or six read-only lookups with typed inputs: data, study, model, tool, page or help, concept. Each returns one of *found*, *found something near*, *nothing*, *ambiguous* or *service failed*, plus what was asked, what was matched and close alternatives.
- Clear requests keep today's fast route.
- Otherwise the model picks one lookup from the search's best candidates, sees a result of at most about 150 tokens, and says *answer*, *look once more* or *ask*. After the second lookup only *answer* or *ask* remain.
- An invalid choice falls back to the top candidate in code. No long repair loop.
- Numbers are still worded by `insight.ts`; prose still goes through `write.ts` and its checks.

**Cost.** About 200 to 300 new prompt tokens and 30 output tokens a round: roughly 4 to 5 s on the server (**estimate**). Hence the limit of two and only for unclear turns.
**Risk.** 22 variants of the reading prompt brought no gain on unseen wording. Choosing among found candidates is an easier task than free classification, but that is a hypothesis. Do 1 and 2 first; they are useful without this.
**Files.** New `brain/lookups.ts` and `brain/steps.ts`; the handlers inside `answerTurn` move out one at a time; a flag like `REWRITE`.
**Gate.** Same conversations, flag on and off, in one run. Keep only with more good turns and no more wrong ones.

### 4. A scripted model, and six journeys through the real panel. Value: high for safe change. Effort: M

**Problem.** `turn.test.ts` runs whole turns without a model. The panel's browser tests use canned replies (`tests/assistant-stub`). `evals/modes/fake-ollama.mjs` imitates a broken Ollama, not a sensible one. So nothing repeatable covers panel, API, model decisions and storage together, and proposals 1 to 3 change exactly that.

**Build.**
- In unit tests: a scripted `Complete` passed to `answerTurn`, listing the expected calls by purpose (read, rewrite, write, verify), a check on what each prompt must contain, and the reply. An unexpected or unused call fails.
- In browser tests: a scripted mode of the fake Ollama with a request log and a hold and release switch, fixed results rows, and the real server and panel.
- Journeys: (1) number, then place, then year, keeping the subject; (2) study, side question, back to the study; (3) not published, offers the nearest; (4) stop, then ask something else; (5) connection cut mid-answer, saved once; (6) results service down, then retry.
- After each: reload and compare with what was shown; fail on console errors and unexpected failed requests.

A script proves the plumbing, never answer quality. The judged conversations stay the measure.
**Files.** `brain/turn.test.ts`, new `brain/scripted.ts` for tests, `evals/modes/fake-ollama.mjs`; panel `tests/e2e/`, `playwright.config.js`.

### 5. An id for each turn. Value: medium, fixes a confirmed fault. Effort: S; resuming M

**Fault (checked).** I asked the same question twice on one in-memory conversation, as the retry button does after a lost final event. Four messages were stored: question, answer, question, answer. `asked` in `app.ts` removes a repeat only when the last message is an unanswered question.

**Build now.** The panel sends a UUID with each turn and reuses it on retry. The server stores it on the question; if that id is already answered it returns the saved conversation; the same id with different text is refused. On a lost connection the panel first reads the conversation and shows the answer if it is there.
**Mind.** The turn schema is strict, so an old server rejects the new field with 400. Ship the server first, or both together as already planned.

**Build later, if drops prove common.** A stop request separate from a disconnect; the turn continues about 15 s after a disconnect; events kept in memory by number for a reconnect. One process, so no Redis. The price is model time for readers who really left, on a server that cannot spare much. Today's "leaving stops the work" is a sound default. A keep-alive comment is cheap (the panel's parser ignores comments already), but the proxy's 120 s limit makes it non-urgent.
**Files.** `app.ts`, `shared/types.ts`, `app.test.ts`; panel `utils/api/assistant.js`, `state/assistantThread.svelte.js`; CONTRACT.md.

### 6. Feedback that reaches us, with how each turn ended. Value: medium now, high after release. Effort: S to M

**Problem.** Thumbs stay in the visitor's browser (`lib/assistant/feedback.js`), so no real failed question is ever seen.

**Build.** `POST /api/conversations/:id/messages/:message/feedback`, owned by the session, upserted, and removable. After "No", an optional reason: wrong subject, did not answer, wrong number, missing content, hard to understand. Store the code version; the trace is already kept with the message. Also record plain outcomes: answered, answered something near, nothing found, stopped, failed, asked again at once. These choose what a person reads; they are not labels, and nothing is learned from them automatically.

**First.** The assistant's own answer says the privacy policy does not cover it yet, and `store.ts` never deletes conversations. Settle the privacy text and a retention period with the owner, and add deletion, before collecting more.
**Files.** `db/store.ts` (new table), `app.ts`; panel `AnswerFooter.svelte`, `feedback.js`.

### 7. One good question back. Value: medium. Effort: S to M, after 1 and 2

The panel can already show options (`AnswerOptions.svelte`), but `answerTurn` always ends by clearing `pending`, and I found no current route that offers any. Ask only when the top candidates are close and lead to different answers. Offer two to four real choices from the search, together with a provisional answer, as CONTRACT.md requires. Keep the original question, so "the second" or "India" completes it, and drop it when the visitor changes subject. At most one per subject.

### 8. Say what was done, and what can be done about a failure. Value: low to medium. Effort: S

- Keep finished steps as short lines with a count: "Searched 24 studies", "Read 6 models", "No figures for Kenya". Add an optional `steps` event and leave `status` as it is.
- Give errors a type instead of matching words in messages at the end of `answerTurn`: results service down, model slow, nothing published, our fault. Offer "Try again" only where it can help.

## Scheduled runs and agents: does any of it fit a public climate-scenario site?

**For visitors, no.** Results change when a study is published, not daily. Visitors have no accounts, and email schedules would need addresses, consent and unsubscribing. Unattended model runs would compete with live readers for one CPU. A plain "new studies" feed on the site serves that need better, without an assistant.

**For the team, yes, as ordinary scheduled scripts without a model:** a nightly check of links and next steps (`evals/paths.mjs` exists), a comparison of the results service's list of studies, variables and regions with our `data/*.json`, and the scripted journeys. Report only when something changes, and once per fault. Effort S.

## Skip, and why

| Idea | Why not |
| --- | --- |
| Open-ended agent loop, sub-agents, delegating between experts | Many rounds of a strong model. We can afford about two rounds of a weak one |
| Model-written summaries of the conversation | Invention risk and slow; proposal 1 holds what matters in under 100 tokens |
| Long-term memory of the visitor, nightly learning from chats | Privacy cost, no accounts, and wrong lessons would spread silently |
| Model choosing or filling cards and charts | Our code fills them from rows; that is our clearest gain |
| Visible checklist for each answer | Our turns take one or two steps |
| Workflow builder, blocks, graph engine, marketplace | Another product, and the closest to competing with theirs |
| Queues, Redis streams, separate workers, checkpoints with digests | We run one process with SQLite. Turn ids and a memory buffer cover the need |
| Messages injected into a running turn | Turns are short; stop and ask again is clearer |
| Credits, plans, connecting accounts, approvals | No accounts, payments or actions with side effects |
| Running their scripted model in our tests | Same licence, and it imitates other providers' formats. Ours needs a small Ollama-format script |
| Asking visitors for ratings with pop-up cards | Intrusive on an information site; the quiet line under each answer is enough |

## Suggested order

1. Turn id (5, first part) and the scripted model for unit tests (part of 4).
2. The subject record and the shared search with their two benchmarks (1, 2). Both can be scored without the GPU.
3. Compare on conversations. Only then the second look (3) and the question back (7).
4. Feedback (6) before release, once privacy and retention are agreed.
