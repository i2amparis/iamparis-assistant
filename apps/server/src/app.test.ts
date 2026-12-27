import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "./app.ts";
import { openStore } from "./db/store.ts";
import type { Conversation } from "./shared/types.ts";
import type { Complete } from "./brain/llm.ts";
import type { Results } from "./tools/results.ts";
const stores: ReturnType<typeof openStore>[] = [];
const session = "6f0c1d8e-2a41-4c1b-9a51-0d6c3f6e2b10";
const json = { "Content-Type": "application/json", "X-IAMPARIS-Session": session };
const nothing: Results = { distinct: async () => [], rows: async () => [] };
function setup(results = nothing, model: Complete | null = null) {
  const store = openStore(":memory:");
  stores.push(store);
  // No model: the wording rules answer.
  return createApp(store, results, model);
}
async function create(app: ReturnType<typeof setup>, id = session) {
  const response = await app.request("http://localhost/api/conversations", {
    method: "POST",
    headers: { "X-IAMPARIS-Session": id },
  });
  return (await response.json()) as Conversation;
}
afterEach(() => {
  stores.splice(0).forEach((s) => s.close());
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
const question = "How do heat pumps change the energy use of households in rural areas?";
const post = (app: ReturnType<typeof setup>, id: string, text: string, more: { signal?: AbortSignal; stream?: boolean; session?: string } = {}) =>
  app.request(`http://localhost/api/conversations/${id}/turn`, {
    method: "POST",
    headers: { ...json, "X-IAMPARIS-Session": more.session ?? session, ...(more.stream ? { Accept: "text/event-stream" } : {}) },
    body: JSON.stringify({ text }),
    signal: more.signal,
  });
const read = async (app: ReturnType<typeof setup>, id: string) =>
  (await (await app.request(`http://localhost/api/conversations/${id}`, { headers: json })).json()) as Conversation;
/** On a busy machine the first answer can take longer than the second waitFor allows. */
const soon = (check: () => unknown) => vi.waitFor(check, { timeout: 4000 });
/** A model that never answers, and notes when it is asked and when it is told to stop. */
function hanging() {
  const seen = { asked: 0, stopped: 0 };
  const model: Complete = ({ signal }) =>
    new Promise((_, fail) => {
      seen.asked++;
      signal!.addEventListener("abort", () => (seen.stopped++, fail(signal!.reason)));
    });
  return { seen, model };
}
describe("API boundary", () => {
  it("blocks external hosts and origins", async () => {
    const app = setup();
    expect((await app.request("http://evil.example/api/status")).status).toBe(403);
    expect(
      (
        await app.request("http://localhost/api/status", {
          headers: { Origin: "https://evil.example" },
        })
      ).status,
    ).toBe(403);
  });
  it("answers CORS preflight for the web app origin", async () => {
    const response = await setup().request("http://localhost/api/conversations", {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:5173",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type,x-iamparis-session",
      },
    });
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
  });
  it("requires a session and hides other sessions' conversations", async () => {
    const app = setup();
    expect((await app.request("http://localhost/api/conversations")).status).toBe(401);
    const c = await create(app);
    const other = "0b8f8f1e-79d4-4d6f-8c1f-4f0f5d2f9c11";
    const foreign = await app.request(`http://localhost/api/conversations/${c.id}`, {
      headers: { "X-IAMPARIS-Session": other },
    });
    expect(foreign.status).toBe(404);
    const listed = await app.request("http://localhost/api/conversations", {
      headers: { "X-IAMPARIS-Session": other },
    });
    expect(await listed.json()).toEqual([]);
  });
  it("validates bodies and saves conversation state", async () => {
    const app = setup();
    const c = await create(app);
    const route = `http://localhost/api/conversations/${c.id}/turn`;
    expect(
      (await app.request(route, { method: "POST", headers: json, body: '{"text":""}' })).status,
    ).toBe(400);
    const response = await app.request(route, {
      method: "POST",
      headers: json,
      body: JSON.stringify({ text: "Help me analyse emissions", context: { path: "/analysis" } }),
    });
    expect(response.status).toBe(200);
    const saved = (await (
      await app.request(`http://localhost/api/conversations/${c.id}`, { headers: json })
    ).json()) as Conversation;
    expect(saved.messages).toHaveLength(2);
    // Nothing is published in this stub: it says so and offers a way on, never a bare menu.
    const reply = saved.messages[1].reply!;
    expect(reply.headline).toMatch(/no published results/);
    expect(reply.followups!.length).toBeGreaterThanOrEqual(2);
  });
  it("streams status and the finished conversation, and keeps the chat usable", async () => {
    const app = setup();
    const c = await create(app);
    const send = (text: string) =>
      app.request(`http://localhost/api/conversations/${c.id}/turn`, {
        method: "POST",
        headers: { ...json, Accept: "text/event-stream" },
        body: JSON.stringify({ text }),
      });
    const first = await send("coal in India");
    expect(first.headers.get("content-type")).toContain("text/event-stream");
    const events = (await first.text()).split("\n\n").filter(Boolean);
    expect(events[0]).toMatch(/^event: status/);
    expect(events.at(-1)).toMatch(/^event: done/);
    const done = JSON.parse(events.at(-1)!.split("data: ")[1]) as Conversation;
    expect(done.messages).toHaveLength(2);
    expect(await (await send("thanks")).text()).toContain("event: done");
  });
  it("rejects malformed page context", async () => {
    const app = setup();
    const c = await create(app);
    const response = await app.request(`http://localhost/api/conversations/${c.id}/turn`, {
      method: "POST",
      headers: json,
      body: JSON.stringify({ text: "hi", context: { path: "https://evil.example" } }),
    });
    expect(response.status).toBe(400);
  });
  it("rejects oversized input", async () => {
    const response = await setup().request("http://localhost/api/conversations/test/turn", {
      method: "POST",
      headers: json,
      body: JSON.stringify({ text: "a".repeat(33000) }),
    });
    expect(response.status).toBe(413);
  });
});
describe("a reader who leaves", () => {
  it.each([true, false])("stops the model, frees the chat and keeps only the question (stream: %s)", async (stream) => {
    const { seen, model } = hanging();
    const app = setup(nothing, model);
    const c = await create(app);
    const reader = new AbortController();
    const turn = Promise.resolve(post(app, c.id, question, { signal: reader.signal, stream })).then((r) => r.text(), () => "");
    await soon(() => expect(seen.asked).toBe(1));
    expect((await post(app, c.id, "hello")).status).toBe(409);
    reader.abort();
    await turn;
    await soon(async () => expect((await read(app, c.id)).messages).toHaveLength(1));
    expect(seen).toEqual({ asked: 1, stopped: 1 });
    const left = await read(app, c.id);
    expect(left.messages[0]).toMatchObject({ role: "user", text: question });
    expect(left.title).toBe(question.slice(0, 70));
    expect(left.last).toBeUndefined();
    expect((await post(app, c.id, "hello")).status).toBe(200);
    expect((await read(app, c.id)).messages.map((m) => m.role)).toEqual(["user", "user", "assistant"]);
  });
  it.each([true, false])("hears it after memory was cleaned up while the model was busy (stream: %s)", async (stream) => {
    // A request whose length is not announced is wrapped in a new one; the first must live on, or its signal goes silent.
    setFlagsFromString("--expose-gc");
    const clean = runInNewContext("gc") as () => void;
    const { seen, model } = hanging();
    const app = setup(nothing, model);
    const c = await create(app);
    const reader = new AbortController();
    const turn = Promise.resolve(post(app, c.id, question, { signal: reader.signal, stream })).then((r) => r.text(), () => "");
    await soon(() => expect(seen.asked).toBe(1));
    for (let i = 0; i < 5; i++) {
      clean();
      await new Promise((ok) => setTimeout(ok, 5));
    }
    reader.abort();
    await soon(() => expect(seen.stopped).toBe(1));
    await turn;
  });
  it("starts no more lookups, and does not repeat a question that is asked again", async () => {
    let lookups = 0;
    let answer: (v: string[]) => void = () => undefined;
    let slow = true;
    const app = setup({ ...nothing, distinct: () => (lookups++, slow ? new Promise((ok) => (answer = ok)) : Promise.resolve([])) });
    const c = await create(app);
    const reader = new AbortController();
    const turn = post(app, c.id, "coal in India", { signal: reader.signal });
    await soon(() => expect(lookups).toBeGreaterThan(0));
    reader.abort();
    await turn;
    const before = lookups;
    answer([]);
    await new Promise((ok) => setTimeout(ok, 20));
    expect(lookups).toBe(before);
    slow = false;
    await post(app, c.id, "coal in India");
    expect((await read(app, c.id)).messages.map((m) => m.role)).toEqual(["user", "assistant"]);
  });
  it("lets one session answer three questions at a time and others in", async () => {
    const { seen, model } = hanging();
    const app = setup(nothing, model);
    const reader = new AbortController();
    const chats = await Promise.all([1, 2, 3, 4].map(() => create(app)));
    const running = chats.slice(0, 3).map((c) => post(app, c.id, question, { signal: reader.signal }));
    await soon(() => expect(seen.asked).toBe(3));
    const fourth = await post(app, chats[3].id, "hello");
    expect(fourth.status).toBe(429);
    expect(((await fourth.json()) as { error: string }).error).toMatch(/Your other questions/);
    const other = "0b8f8f1e-79d4-4d6f-8c1f-4f0f5d2f9c11";
    const theirs = await create(app, other);
    expect((await post(app, theirs.id, "hello", { session: other })).status).toBe(200);
    // Whether a chat is busy is its owner's to know.
    expect((await post(app, chats[0].id, "hello", { session: other })).status).toBe(404);
    reader.abort();
    await Promise.all(running);
    expect((await post(app, chats[3].id, "hello")).status).toBe(200);
  });
});
describe("what stays on the server", () => {
  it("sends neither the trace nor the session, unless it is asked to", async () => {
    const app = setup();
    const c = await create(app);
    expect(c).not.toHaveProperty("session");
    const events = await (await post(app, c.id, "coal in India", { stream: true })).text();
    expect(events).not.toMatch(/"trace"|"session"/);
    expect(JSON.stringify(await read(app, c.id))).not.toMatch(/"trace"|"session"/);
    vi.stubEnv("ASSISTANT_DEBUG", "1");
    const all = await read(app, c.id);
    expect(all.session).toBe(session);
    expect(all.messages[1].reply!.trace.length).toBeGreaterThan(0);
  });
  it.each([true, false])("logs why a turn failed and says only that it did (stream: %s)", async (stream) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const store = openStore(":memory:");
    stores.push(store);
    const cause = new Error("disk is full at C:/data");
    let broken = false;
    const app = createApp({ ...store, save: (c) => { if (broken) throw cause; store.save(c); } }, nothing, null);
    const c = await create(app);
    broken = true;
    const said = await (await post(app, c.id, "hello", { stream })).text();
    expect(said).toContain("could not be completed");
    expect(said).not.toContain("disk");
    expect(log).toHaveBeenCalledWith(expect.any(String), cause);
    broken = false;
    expect((await post(app, c.id, "hello")).status).toBe(200);
  });
});

it("gives the first sentence as a title too, for the panel from before version 2", async () => {
  const app = setup();
  const { id } = await create(app);
  const reply = ((await (await post(app, id, "What is a carbon budget?")).json()) as Conversation).messages.at(-1)!.reply!;
  expect(reply.headline).toBeTruthy();
  expect(reply.title).toBe(reply.headline);
  expect((await read(app, id)).messages.at(-1)!.reply!.title).toBe(reply.headline);
});
