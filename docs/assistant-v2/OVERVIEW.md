# The IAM PARIS assistant: what we built and how good it is

27 December 2026, before joining it with `iam-data-chatbot`. Nothing here is merged, pushed or deployed.
**Since then the two were joined: see [HYBRID.md](HYBRID.md) for what changed and the new scores.**

## In short

A visitor asks in plain words; the assistant answers from the IAM PARIS results, studies, models and tools. It runs on our own
hardware with a small open model (`qwen3:4b`). **Code writes every number. The model only reads questions, chooses and explains.**

It is good at single questions about data and still poor at free conversation. The new agent is built but does not yet beat the
version without it, so it is switched off.

## How a question is answered

1. **Rules first.** Clicks, greetings and plain number questions are handled by code, without the model.
2. **Understanding.** The model fills in a fixed form: quantity, place, years, scenario, model. Code checks every field against real data.
3. **Numbers.** Read live from `api.iamparis.eu`. Code calculates, ranks, compares and words them, with a chart and sources.
4. **Text.** Passages from studies, models and guides are searched. Each written sentence is checked against its source or dropped.
5. **The agent (off by default).** Looks first, plans once in a fixed JSON form, runs at most three of its tools, checks the reply, then
   answers. If anything fails, the rules answer.

| Part | State |
|---|---|
| Server: rules, live data, checked text (`brain/`) | Works, tuned |
| Website panel (`i2amparis-frontend`): streaming, charts, sources, "Talking about…" | Works; tested against a stand-in server only |
| Hybrid search by words and meaning (idea from RAGFlow) | Works; used by the agent |
| Extra content: 1,453 passages, including 41 concept explanations | In; **the 41 explanations need an expert's review** |
| Memory of the subject, and a check that a reply fits its question | Works; the check catches about half of wrong replies |
| Agent, rounds 1 and 2 (ideas from AutoGPT) | Works end to end, no proven gain, off |
| AG-UI endpoint `POST /api/agui` | Works, off in the panel |

## Does the assistant "see" the screen? (AG-UI)

No. AG-UI is a message format between an assistant and a web page: "started", "step", "text", "finished", "state". It carries no
pictures and gives a model no eyes. We checked the specification, built the endpoint and tested it with the official client.

`qwen3:4b` cannot read images either: Ollama lists completion, tools and thinking, not vision. What the assistant gets is **exact page
data**: the page address and title, and for a chart its study, filters, years, type and grouping. For our own site this is better than a
screenshot: it is exact, fast and works without a GPU. It does not cover what the page does not send, such as an uploaded image.

## Scores

**Unseen questions are the honest measure.** Tuned questions were read while fixing, so they only show that known faults were repaired.

| Measure | Old assistant | v2, agent off | v2, agent on |
|---|---|---|---|
| Held-out questions right (unseen) | 26/183 (14%) | **139/183 (76%)** | not run |
| Conversations, final set, good replies (unseen) | | **43 of 100** | not run |
| Conversations, harder set, two blind judges (unseen) | | 28 and 29 of 100 | 36 and 33 of 100 (round 1) |
| Development questions (tuned) | 90/401 | **376/401** | 355 (round 1), 365 (round 2) |
| Development conversations right throughout (tuned) | 1/40 | 30/40 | 22/40, then 26/40 |
| Pathway steps with a problem | | 14 of 4,797 | not run |
| Typical reply, three runs sharing one GPU | | 2.4 to 3.6 s | 4.1 to 6.1 s (round 2) |

- The agent's gain in round 1 was 6 good replies per 100, but the plausible range is -1.5 to +13.5: not proven.
- Round 2 was stopped by a usage limit. Its last runs gave 368, 366 and 365 of 401. The goal was 372.
- New search: right passage first for 88% of 41 untuned questions, 44% before. Some of the gain comes from content written for known gaps.
- New number lookup, unseen: 46 of 61, the old route 48. New reading step: 66 of 127, the old one 68, and wrong three times as often.
- Every judge so far is an AI. **No person has scored the replies.**

## What we learned

1. Letting code state the numbers was the clearest gain: wrong stated facts fell from 28 to 0 on 254 tuned questions.
2. More wording rules stopped helping. Each round fixes what it saw; new conversations stay between 28% and 50% good.
3. The right page or data is often found and then misread by the small model. A larger model is the obvious next test.
4. A fixed JSON form works far better for this model than free tool calling: 12 of 12 choices right against 1 of 12.

## Weak spots

- Loses the subject in longer conversations, or answers a nearby question without saying so.
- Speed on the real server (no GPU) is not measured with the agent or the new search.
- Not tested: Firefox, Safari, screen readers, and the panel against the real server.

## Where everything is

| | |
|---|---|
| Server | `iamparis-assistant`, branch `assistant-v2-integrations` (pushed copy: `assistant-v2`, older) |
| Panel | `i2amparis-frontend`, branch `assistant/v2-integrations` |
| Every run with its commit | `evals/results/RUNS.jsonl`, replies beside it |
| Conversations and verdicts | `evals/conversations/`, numbers in `evals/numbers/`, reading in `evals/reading/` |
| Locked questions | `evals/blind/` (builders must not read it) |
| Research notes on RAGFlow, AG-UI, AutoGPT | `docs/assistant-v2/research/` |
| Details | `STATUS.md`, `AGENT.md`, `AG-UI.md`, `CONTRACT.md`, `case-study.md` |

**Pushing to `main` deploys to the server by itself.** Nothing goes there without the owner's agreement.
