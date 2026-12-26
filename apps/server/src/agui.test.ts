import type { AddressInfo } from "node:net";
import { HttpAgent, type AgentSubscriber } from "@ag-ui/client";
import { EventSchemas } from "@ag-ui/core/schemas";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerAgui, remainder, type AguiEvent, type SharedState } from "./agui.ts";
import { createApp, Left, type StartTurn } from "./app.ts";
import type { Complete } from "./brain/llm.ts";
import { openStore } from "./db/store.ts";
import type { Conversation, Reply, TurnInput } from "./shared/types.ts";
import type { Results } from "./tools/results.ts";

const session = "6f0c1d8e-2a41-4c1b-9a51-0d6c3f6e2b10";
const headers = { "Content-Type": "application/json", "X-IAMPARIS-Session": session };
const nothing: Results = { distinct: async () => [], rows: async () => [] };
const question = "What is a carbon budget?";
const cleanUp: (() => unknown)[] = [];
afterEach(async () => {
  for (const undo of cleanUp.splice(0).reverse()) await undo();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function setup(model: Complete | null = null, change = (store: ReturnType<typeof openStore>) => store) {
  const store = openStore(":memory:");
  cleanUp.push(() => store.close());
  return createApp(change(store), nothing, model);
}
/** The app behind a real local port. */
async function listen(app: Pick<Hono, "fetch">) {
  const server = await new Promise<ReturnType<typeof serve>>((ok) => {
    const s = serve({ fetch: app.fetch, hostname: "127.0.0.1", port: 0 }, () => ok(s));
  });
  cleanUp.push(() => new Promise((ok) => {
    server.close(ok);
    if ("closeAllConnections" in server) server.closeAllConnections();
  }));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}
type App = ReturnType<typeof setup>;
const create = async (app: App) =>
  ((await (await app.request("http://localhost/api/conversations", { method: "POST", headers })).json()) as Conversation).id;
const read = async (app: App, id: string) =>
  (await (await app.request(`http://localhost/api/conversations/${id}`, { headers })).json()) as Conversation;
const body = (threadId: string, text: unknown, more: object = {}) => ({ threadId, runId: "run-1", messages: [{ id: "q1", role: "user", content: text }], ...more });
const post = (app: Pick<App, "request">, sent: unknown, more: RequestInit = {}) =>
  app.request("http://localhost/api/agui", { method: "POST", headers, body: typeof sent === "string" ? sent : JSON.stringify(sent), ...more });
/** The events of a stream, each held against the official schema. */
async function eventsOf(response: Response) {
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("text/event-stream");
  const text = await response.text();
  expect(text).not.toMatch(/\r|^event:/m);
  return text.split("\n\n").filter((e) => e.startsWith("data: ")).map((e) => {
    const event = JSON.parse(e.slice(6)) as AguiEvent;
    // Loose schemas let unknown members through, so what comes out must be what went in.
    expect(EventSchemas.parse(event)).toEqual(event);
    return event;
  });
}
const types = (events: { type: string }[]) => events.map((e) => e.type);
const only = <T extends AguiEvent["type"]>(events: AguiEvent[], type: T) => events.filter((e) => e.type === type) as Extract<AguiEvent, { type: T }>[];

/** Writes the answer below, sentence by sentence checked; `hang` never comes back from the second reading of the second sentence. */
function writer(hang = false) {
  const seen = { read: 0, stopped: 0 };
  const model: Complete = ({ prefill, signal }) => {
    const say = (text: string) => Promise.resolve({ text, confidence: 1, ms: 1, tokens: { input: 1, output: 9 }, model: "test" });
    if (prefill === "Answer:")
      return say(" A carbon budget is the maximum cumulative net amount of CO2 that can be emitted globally [1]. The remaining carbon budget counts from a recent reference date [1].");
    if (prefill !== "Verdict:") return say("x");
    if (++seen.read < 2 || !hang) return say(" Supported");
    return new Promise((_, fail) => signal!.addEventListener("abort", () => (seen.stopped++, fail(signal!.reason))));
  };
  return { model, seen };
}
/** The route alone, with a turn made for the test. */
function withTurn(run: (show: { status: (t: string) => void; delta: (t: string, headline?: boolean) => void }) => Promise<Conversation>) {
  const seen = { inputs: [] as TurnInput[], kept: 0, freed: 0 };
  const app = new Hono<{ Variables: { session: string; arrived: Request } }>();
  app.use("*", async (c, next) => (c.set("arrived", c.req.raw), next()));
  const start: StartTurn = (_id, _session, input) => {
    seen.inputs.push(input);
    const left = new AbortController();
    return {
      signal: left.signal,
      leave: () => left.abort(new Left()),
      run: (show) => run(show as Parameters<typeof run>[0]),
      keepQuestion: () => void seen.kept++,
      free: () => void seen.freed++,
    };
  };
  registerAgui(app, start);
  return { app, seen };
}
const reply = (more: Partial<Reply>): Reply => ({ kind: "answer", text: "", trace: [], ...more });
const conversation = (answer: Partial<Reply>, more: Partial<Conversation> = {}): Conversation => ({
  id: "t",
  title: "T",
  ...more,
  messages: [
    ...(more.messages ?? []),
    { id: "s-q", role: "user", text: "Q" },
    { id: "s-a", role: "assistant", text: [answer.headline, answer.text].filter(Boolean).join("\n\n"), reply: reply(answer) },
  ],
});

describe("AG-UI with the published client, over a real connection", () => {
  async function client(app: App) {
    const warned = vi.spyOn(console, "warn");
    const events: AguiEvent[] = [];
    const watch: AgentSubscriber = { onEvent: ({ event }) => void events.push(event as unknown as AguiEvent) };
    const threadId = await create(app);
    const agent = new HttpAgent({ url: `${await listen(app)}/api/agui`, threadId, headers: { "X-IAMPARIS-Session": session } });
    const ask = async (content: string, more = {}) => {
      events.length = 0;
      agent.addMessage({ id: crypto.randomUUID(), role: "user", content });
      return agent.runAgent(more, watch);
    };
    return { agent, ask, events, threadId, warned };
  }
  it("streams an answer the model wrote, and goes on in the same conversation", async () => {
    const app = setup(writer().model);
    const { agent, ask, events, threadId, warned } = await client(app);
    const { result } = await ask(question, { forwardedProps: { context: { path: "/glossary" } } });
    expect(types(events)).toEqual([
      "RUN_STARTED", "STEP_STARTED", "STEP_FINISHED", "STEP_STARTED",
      "TEXT_MESSAGE_START", "TEXT_MESSAGE_CONTENT", "TEXT_MESSAGE_CONTENT", "STEP_FINISHED", "TEXT_MESSAGE_END",
      "ACTIVITY_SNAPSHOT", "STATE_SNAPSHOT", "RUN_FINISHED",
    ]);
    const saved = await read(app, threadId);
    const { reply: stored } = saved.messages[1];
    expect(agent.messages.map((m) => m.role)).toEqual(["user", "assistant", "activity"]);
    expect(agent.messages[1].content).toBe(saved.messages[1].text.replace(/ \[1\]/g, ""));
    expect(agent.messages[2]).toMatchObject({ activityType: "iamparis.reply", content: stored });
    expect(agent.state).toEqual({ version: 1, earlier: [], scope: [] });
    expect(result).toEqual({ conversationId: threadId, title: question, userMessageId: saved.messages[0].id, assistantMessageId: saved.messages[1].id });
    // The client now sends its whole history; only its last message is taken.
    await ask("thanks");
    expect(only(events, "MESSAGES_SNAPSHOT")).toEqual([]);
    expect(agent.messages.map((m) => m.role)).toEqual(["user", "assistant", "activity", "user", "assistant", "activity"]);
    expect((await read(app, threadId)).messages).toHaveLength(4);
    expect(warned).not.toHaveBeenCalled();
  });
  it("stops the model when the client stops, keeps the question and frees the chat", async () => {
    const { model, seen } = writer(true);
    const app = setup(model);
    const { agent, ask, events, threadId } = await client(app);
    const running = ask(question).catch(() => undefined);
    await vi.waitFor(() => {
      expect(types(events)).toContain("TEXT_MESSAGE_CONTENT");
      expect(seen.read).toBe(2);
    }, { timeout: 4000 });
    // Busy for both routes.
    expect((await post(app, body(threadId, "hello"))).status).toBe(409);
    expect((await app.request(`http://localhost/api/conversations/${threadId}/turn`, { method: "POST", headers, body: '{"text":"hello"}' })).status).toBe(409);
    agent.abortRun();
    await running;
    await vi.waitFor(async () => expect((await read(app, threadId)).messages).toMatchObject([{ role: "user", text: question }]), { timeout: 4000 });
    expect(seen.stopped).toBe(1);
    expect(types(events)).not.toContain("RUN_FINISHED");
    await ask("hello");
    expect(types(events).at(-1)).toBe("RUN_FINISHED");
  });
  it("reports a turn that fails with RUN_ERROR, without the cause, and can go on", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    let broken = false;
    const app = setup(null, (store) => ({ ...store, save: (c) => { if (broken) throw new Error("disk is full at C:/data"); store.save(c); } }));
    const { ask, events } = await client(app);
    broken = true;
    await ask("hello").catch(() => undefined);
    expect(events.at(-1)).toMatchObject({ type: "RUN_ERROR", code: "internal", message: expect.stringContaining("could not be completed") });
    expect(JSON.stringify(events)).not.toContain("disk");
    broken = false;
    await ask("hello");
    expect(events.at(-1)!.type).toBe("RUN_FINISHED");
  });
  it("puts right a text that changed after it was sent, without doubling earlier messages", async () => {
    const earlier: Conversation["messages"] = [
      { id: "s-1", role: "user", text: "First" },
      { id: "s-2", role: "assistant", text: "Known [1].", reply: reply({ sources: [{ n: 1, title: "S", kind: "docs" }] }) },
    ];
    const { app } = withTurn(async ({ delta }) => {
      delta("Something else.", true);
      return conversation({ headline: "The final answer." }, { messages: earlier });
    });
    const warned = vi.spyOn(console, "warn");
    const agent = new HttpAgent({
      url: `${await listen(app)}/api/agui`,
      threadId: "t",
      headers: { "X-IAMPARIS-Session": session },
      initialMessages: [
        { id: "c-1", role: "user", content: "First" },
        { id: "c-2", role: "assistant", content: "Known." },
        { id: "c-2:reply", role: "activity", activityType: "iamparis.reply", content: {} },
        { id: "c-3", role: "user", content: "Q" },
      ],
    });
    await agent.runAgent();
    expect(agent.messages.map((m) => [m.role, m.content])).toEqual([
      ["user", "First"], ["assistant", "Known."], ["activity", {}], ["user", "Q"], ["assistant", "The final answer."],
      ["activity", expect.objectContaining({ headline: "The final answer." })],
    ]);
    expect(agent.messages.slice(0, 4).map((m) => m.id)).toEqual(["c-1", "c-2", "c-2:reply", "c-3"]);
    expect(warned).not.toHaveBeenCalled();
  });
});

describe("AG-UI events", () => {
  it("sends an answer that never streamed as one text, and the same reply as the other route", async () => {
    const app = setup();
    const id = await create(app);
    const events = await eventsOf(await post(app, body(id, "coal in India")));
    expect(only(events, "TEXT_MESSAGE_CONTENT")).toHaveLength(1);
    const ours = only(events, "ACTIVITY_SNAPSHOT")[0].content;
    const other = await app.request(`http://localhost/api/conversations/${await create(app)}/turn`, { method: "POST", headers, body: '{"text":"coal in India"}' });
    const theirs = ((await other.json()) as Conversation).messages[1].reply!;
    const lasting = ({ ms: _ms, token: _token, ...rest }: Partial<Reply>) => rest;
    expect(lasting(ours)).toEqual(lasting(theirs));
    expect(JSON.stringify(events)).not.toMatch(/"trace"|"session"/);
  });
  it("carries the trace only when it is asked to, and the session never", async () => {
    vi.stubEnv("ASSISTANT_DEBUG", "1");
    const app = setup();
    const events = await eventsOf(await post(app, body(await create(app), "coal in India")));
    expect(only(events, "ACTIVITY_SNAPSHOT")[0].content.trace!.length).toBeGreaterThan(0);
    expect(JSON.stringify(events)).not.toContain(session);
  });
  it("does not repeat a step, closes the last one, and sends focus and scope", async () => {
    const focus = [{ kind: "study", title: "Old", by: "page" }, { kind: "model", title: "New", by: "visitor" }] as Conversation["focus"];
    const scope: Reply["scope"] = [{ key: "region", label: "Region", value: "EU", assumed: true }];
    const { app, seen } = withTurn(async ({ status }) => {
      for (const s of ["A", "A", "B"]) status(s);
      return conversation({ headline: "H.", text: "In [2] and [1].", scope, sources: [{ n: 1, title: "S", kind: "docs" }] }, { focus });
    });
    const events = await eventsOf(await post(app, body("t", "Q")));
    expect(events.flatMap((e) => ("stepName" in e ? [`${e.type} ${e.stepName}`] : []))).toEqual([
      "STEP_STARTED A", "STEP_FINISHED A", "STEP_STARTED B", "STEP_FINISHED B",
    ]);
    expect(only(events, "TEXT_MESSAGE_CONTENT")[0].delta).toBe("H.\n\nIn [2] and.");
    expect(only(events, "STATE_SNAPSHOT")[0].snapshot).toEqual({ version: 1, focus: focus![1], earlier: [focus![0]], scope } satisfies SharedState);
    expect(seen).toMatchObject({ kept: 0, freed: 1 });
  });
  it("sends only what is missing when the final text goes on after what was streamed", async () => {
    const { app } = withTurn(async ({ delta }) => {
      delta("H.", true);
      delta("One.");
      return conversation({ headline: "H.", text: "One. Two." });
    });
    const events = await eventsOf(await post(app, body("t", "Q")));
    expect(only(events, "TEXT_MESSAGE_CONTENT").map((e) => e.delta)).toEqual(["H.", "\n\nOne.", " Two."]);
    expect(only(events, "MESSAGES_SNAPSHOT")).toEqual([]);
  });
  it("sends no empty message when a reply has no text", async () => {
    const { app } = withTurn(async () => conversation({}));
    expect(types(await eventsOf(await post(app, body("t", "Q"))))).toEqual(["RUN_STARTED", "ACTIVITY_SNAPSHOT", "STATE_SNAPSHOT", "RUN_FINISHED"]);
  });
  it("keeps a quiet connection open", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    cleanUp.push(() => vi.useRealTimers());
    const { app } = withTurn(async () => (vi.advanceTimersByTime(31_000), conversation({ headline: "H." })));
    const text = await (await post(app, body("t", "Q"))).text();
    expect(text.match(/^: keep-alive$/gm)).toHaveLength(2);
    expect(vi.getTimerCount()).toBe(0);
  });
  it.each([
    ["", "a b", "a b"],
    ["a\n\nb", "a b c", " c"],
    ["a b", "a c", undefined],
    ["a b c", "a b", undefined],
    ["CO₂ 😀", "CO₂ 😀 x", " x"],
  ])("finds what remains of a text (%j, %j)", (sent, final, rest) => expect(remainder(sent, final)).toBe(rest));
});

describe("AG-UI input", () => {
  it("refuses before the stream starts", async () => {
    const app = setup();
    const id = await create(app);
    const status = async (sent: unknown, more?: RequestInit) => (await post(app, sent, more)).status;
    expect(await status(body(id, "hi"), { headers: { "Content-Type": "application/json" } })).toBe(401);
    expect(await status(body(id, "hi"), { headers: { ...headers, "X-IAMPARIS-Session": "me" } })).toBe(401);
    expect(await status(body(id, "hi"), { headers: { ...headers, "Content-Type": "text/plain" } })).toBe(415);
    expect(await status(body(id, "hi"), { headers: { ...headers, Origin: "https://evil.example" } })).toBe(403);
    expect(await status(body(id, "hi"), { headers: { ...headers, "X-IAMPARIS-Session": crypto.randomUUID() } })).toBe(404);
    expect(await status(body(crypto.randomUUID(), "hi"))).toBe(404);
    // Longer than the other routes take, as a history is.
    expect(await status(body(id, "a".repeat(33_000)))).toBe(400);
    expect(await status(body(id, "a".repeat(520_000)))).toBe(413);
    for (const wrong of [
      "{", "null", body(id, " "), body(id, "a".repeat(4001)), body(id, "hi", { messages: [] }), body(id, "hi", { runId: 1 }),
      body(id, "hi", { messages: [{ id: "1", role: "user", content: "hi" }, { id: "2", role: "assistant", content: "Hello." }] }),
      body(id, "hi", { forwardedProps: { context: { path: "https://evil.example" } } }),
      body(id, "hi", { context: [{ description: "path", value: "evil" }] }),
      body(id, "hi", { context: [{ description: "path", value: "/a" }, { description: "chart", value: "{" }] }),
      body(id, "hi", { forwardedProps: { choice: { token: "x", option: "y" } } }),
    ])
      expect(await status(wrong), JSON.stringify(wrong).slice(0, 200)).toBe(400);
    expect((await read(app, id)).messages).toEqual([]);
  });
  it("reads the last question, the open page and a choice, and passes over what it does not know", async () => {
    const { app, seen } = withTurn(async () => conversation({ headline: "H." }));
    const chart = { study: "s", filters: { region: ["EU"] } };
    const token = crypto.randomUUID();
    const context = [{ description: "path", value: "/a" }, { description: "title", value: "A" }, { description: "chart", value: JSON.stringify(chart) }, { description: "mood", value: "good" }];
    const parts = [{ type: "text", text: "Q" }, { type: "image", source: { type: "url", value: "https://x.example/a.png" } }];
    const long = [{ id: "1", role: "user", content: "old" }, { id: "2", role: "assistant", content: "old" }, { id: "3", role: "user", content: parts }, { id: "4", role: "system", content: "rules" }];
    for (const more of [
      { context, messages: long, tools: [], state: { version: 9 }, newMember: 1 },
      { context, forwardedProps: { context: { path: "/b" }, other: 1 } },
      { context: [{ description: "title", value: "no path" }], forwardedProps: { choice: { token, option: "o" } } },
    ])
      await eventsOf(await post(app, body("t", "Q", more)));
    expect(seen.inputs).toEqual([
      { text: "Q", context: { path: "/a", title: "A", chart } },
      { text: "Q", context: { path: "/b" } },
      { token, option: "o", context: undefined },
    ]);
  });
});
