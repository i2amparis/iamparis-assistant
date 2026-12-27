import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { streamSSE } from "hono/streaming";
import { cors } from "hono/cors";
import { z } from "zod";
import { agentOn, config } from "./config.ts";
import type { openStore } from "./db/store.ts";
import { classifierStatus } from "./jev/provider.ts";
import type { Conversation, TurnInput } from "./shared/types.ts";
import type { Results } from "./tools/results.ts";
import { answerTurn, type TurnTools } from "./brain/answer.ts";
import { complete, completeJson, modelConfigured, type Complete, type CompleteJson } from "./brain/llm.ts";
import { runAgent } from "./brain/agent/run.ts";
import { retrieve } from "./brain/retrieve/index.ts";
import { registerAgui } from "./agui.ts";

const values = z.array(z.string().max(300)).max(100).optional();
export const contextSchema = z
  .object({
    path: z.string().startsWith("/").max(500),
    title: z.string().max(200).optional(),
    chart: z
      .object({
        study: z.string().max(100).optional(),
        workspace: z.string().max(100).optional(),
        filters: z
          .object({
            variable: values,
            region: values,
            modelName: values,
            scenario: values,
            unit: values,
          })
          .default({}),
        years: z.tuple([z.number().int(), z.number().int()]).optional(),
        visualizationType: z.string().max(40).optional(),
        groupByField: z.string().max(40).optional(),
        title: z.string().max(200).optional(),
      })
      .optional(),
  })
  .optional();
const turnSchema = z.union([
  z.object({ text: z.string().trim().min(1).max(4000), context: contextSchema }).strict(),
  z
    .object({ token: z.uuid(), option: z.string().min(1).max(2000), context: contextSchema })
    .strict(),
]);
const sessionSchema = z.uuid();
export const sessionHeader = "x-iamparis-session";
export const failed = "The request could not be completed. Please retry.";
/** Turns answered at the same time, in all and for one session. */
const maxBusy = 8;
const maxBusyPerSession = Number(process.env.ASSISTANT_TURNS_PER_SESSION) || 3;
/** The reader closed the page or pressed stop. */
export class Left extends Error {
  constructor() {
    super("The reader left.");
  }
}

/** The site's panel from before version 2 shows `title` above the text and does not know `headline`. */
const titled = (conversation: Conversation): Conversation => ({
  ...conversation,
  messages: conversation.messages.map((m) =>
    m.reply?.headline && !m.reply.title ? { ...m, reply: { ...m.reply, title: m.reply.headline } } : m,
  ),
});
/** What a browser gets: how a reply came about and whose chat it is stay here, unless ASSISTANT_DEBUG=1. */
function outward(stored: Conversation) {
  const conversation = titled(stored);
  if (process.env.ASSISTANT_DEBUG === "1") return conversation;
  const { session: _session, ...rest } = conversation;
  return {
    ...rest,
    messages: rest.messages.map((m) => {
      if (!m.reply) return m;
      const { trace: _trace, ...reply } = m.reply;
      return { ...m, reply };
    }),
  };
}

/** The same function, until the reader leaves: from then on it fails instead of starting more work. */
const until =
  <A extends unknown[], R>(signal: AbortSignal, f: (...args: A) => Promise<R>) =>
  async (...args: A): Promise<R> => {
    if (signal.aborted) throw new Left();
    return f(...args);
  };

/** A turn that may run: `run` answers and saves it, `free` must follow whatever happens. */
export type Turn = {
  signal: AbortSignal;
  leave: () => void;
  run: (show?: Pick<TurnTools, "status" | "delta">) => Promise<ReturnType<typeof outward>>;
  keepQuestion: () => void;
  free: () => void;
};
export type Refusal = { error: string; status: 400 | 404 | 409 | 429 };
export type StartTurn = (id: string, session: string, input: TurnInput, arrived: Request) => Turn | Refusal;

/**
 * Create the API. Browsers may call it only from configured origins; every conversation belongs to
 * the opaque session id the calling web app sends, and turns on one chat never run concurrently.
 * A turn whose reader leaves is stopped, so that it does not keep the model from others.
 */
export function createApp(
  store: ReturnType<typeof openStore>,
  results: Results,
  /** The local model; `null` answers by wording rules only. */
  model: Complete | null = complete,
  /** The same model held to a JSON schema, for the agent. */
  ask: CompleteJson | null = model === complete ? completeJson : null,
) {
  const app = new Hono<{ Variables: { session: string; arrived: Request } }>();
  /** Conversations being answered, and the session each belongs to. */
  const busy = new Map<string, string>();
  const originAllowed = (origin: string, self: string) =>
    origin === self || config.origins.has(origin);
  app.use("*", async (c, next) => {
    c.set("arrived", c.req.raw);
    const url = new URL(c.req.url);
    const origin = c.req.header("origin");
    if (!config.hosts.has(url.hostname) || (origin && !originAllowed(origin, url.origin)))
      return c.json({ error: "This origin is not allowed to use the assistant." }, 403);
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Cache-Control", "no-store");
    await next();
  });
  app.use(
    "/api/*",
    cors({
      origin: (origin) => (config.origins.has(origin) ? origin : null),
      allowHeaders: ["Content-Type", "X-IAMPARIS-Session"],
      allowMethods: ["GET", "POST"],
      maxAge: 600,
    }),
  );
  const limited = (maxSize: number) =>
    bodyLimit({ maxSize, onError: (c) => c.json({ error: "Message is too large." }, 413) });
  // AG-UI clients send the whole history with every question; only its last message is used.
  const [short, long] = [limited(32_000), limited(512_000)];
  app.use("/api/*", (c, next) => (c.req.path === "/api/agui" ? long : short)(c, next));
  app.use("/api/conversations/*", async (c, next) => {
    const session = sessionSchema.safeParse(c.req.header(sessionHeader));
    if (!session.success) return c.json({ error: "Missing assistant session." }, 401);
    c.set("session", session.data);
    await next();
  });
  /** Conversations from other sessions are reported as missing, never as forbidden. */
  function owned(id: string, session: string) {
    const conversation = store.get(id);
    return conversation?.session === session ? conversation : undefined;
  }
  app.get("/api/status", async (c) =>
    c.json({
      ...(await classifierStatus()),
      results: "live",
      mode: "local",
    }),
  );
  app.get("/api/conversations", (c) => c.json(store.list(c.get("session"))));
  app.post("/api/conversations", (c) => {
    const conversation: Conversation = {
      id: randomUUID(),
      session: c.get("session"),
      title: "New conversation",
      messages: [],
    };
    store.save(conversation);
    return c.json(outward(conversation), 201);
  });
  app.get("/api/conversations/:id", (c) => {
    const conversation = owned(c.req.param("id"), c.get("session"));
    return conversation
      ? c.json(outward(conversation))
      : c.json({ error: "Conversation not found." }, 404);
  });
  app.post("/api/conversations/:id/turn", async (c) => {
    if (!c.req.header("content-type")?.startsWith("application/json"))
      return c.json({ error: "Send a JSON message." }, 415);
    const parsed = turnSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success)
      return c.json(
        { error: "Enter a message of up to 4,000 characters or choose a current option." },
        400,
      );
    const turn = startTurn(c.req.param("id"), c.get("session"), parsed.data, c.get("arrived"));
    if ("error" in turn) return c.json({ error: turn.error }, turn.status);
    const { signal, leave, run, keepQuestion, free } = turn;
    if (!c.req.header("accept")?.includes("text/event-stream"))
      try {
        return c.json(await run());
      } catch (error) {
        if (!(error instanceof Left)) throw error;
        keepQuestion();
        return c.body(null, 499 as 400);
      } finally {
        free();
      }
    // Proxies must pass each event on as it comes.
    c.header("X-Accel-Buffering", "no");
    return streamSSE(c, async (stream) => {
      stream.onAbort(leave);
      const send = (event: string, data: unknown) => {
        if (!signal.aborted)
          void stream.writeSSE({ event, data: JSON.stringify(data) }).catch(() => undefined);
      };
      try {
        const done = await run({
          status: (words) => send("status", { text: words }),
          delta: (words, headline) =>
            send(headline ? "headline" : "delta", { text: headline ? words : `${words} ` }),
        });
        await stream.writeSSE({ event: "done", data: JSON.stringify(done) });
      } catch (error) {
        if (error instanceof Left) return keepQuestion();
        console.error("A turn failed:", error);
        await stream.writeSSE({
          event: "error",
          data: JSON.stringify({ error: failed, status: 500 }),
        });
      } finally {
        free();
      }
    });
  });
  /** Check that a turn may run and claim the conversation for it. */
  function startTurn(...[id, session, input, arrived]: Parameters<StartTurn>): Turn | Refusal {
    const conversation = owned(id, session);
    if (!conversation) return { error: "Conversation not found.", status: 404 };
    if (busy.has(id))
      return { error: "This conversation is already processing a turn.", status: 409 };
    // One person with many open chats must not keep everyone else out.
    if ([...busy.values()].filter((s) => s === session).length >= maxBusyPerSession)
      return { error: "Your other questions are still being answered. Try again shortly.", status: 429 };
    if (busy.size >= maxBusy)
      return { error: "The assistant is busy. Try again shortly.", status: 429 };
    if (conversation.messages.length >= 200)
      return { error: "Start a new conversation to continue.", status: 400 };
    const text =
      "text" in input
        ? input.text
        : (conversation.pending?.options.find((o) => o.id === input.option)?.label ??
          "Expired choice");
    const left = new AbortController();
    const leave = () => left.abort(new Left());
    const { signal } = left;
    const gone = new Promise<never>((_, fail) =>
      signal.addEventListener("abort", () => fail(signal.reason), { once: true }),
    );
    gone.catch(() => undefined);
    // The body limit wraps a request of unannounced length in a new one. When the first is cleaned up from
    // memory the new one no longer hears the reader leave, so the first is listened to and held until the end.
    if (arrived.signal.aborted) leave();
    else arrived.signal.addEventListener("abort", leave, { once: true });

    const question = { id: randomUUID(), role: "user" as const, text };
    /** Add the question; one that was left unanswered and is asked again takes the place of the first. */
    const asked = (to: Conversation) => {
      if (!to.messages.length) to.title = text.slice(0, 70);
      const last = to.messages.at(-1);
      if (last?.role === "user" && last.text === text) to.messages.pop();
      to.messages.push(question);
    };
    const run = async (show: Pick<TurnTools, "status" | "delta"> = {}) => {
      const reply = await Promise.race([
        gone,
        answerTurn(conversation, input, {
          api: {
            distinct: until(signal, results.distinct.bind(results)),
            rows: until(signal, results.rows.bind(results)),
            models: results.models && until(signal, results.models.bind(results)),
          },
          write:
            model && modelConfigured()
              ? until(signal, (o) =>
                  model({ ...o, signal: o.signal ? AbortSignal.any([signal, o.signal]) : signal }),
                )
              : undefined,
          ...(ask && modelConfigured() && agentOn()
            ? {
                ask: until(signal, (o) =>
                  ask({ ...o, signal: o.signal ? AbortSignal.any([signal, o.signal]) : signal }),
                ),
                agent: runAgent,
                retrieve,
              }
            : {}),
          ...show,
        }),
      ]);
      if (signal.aborted) throw signal.reason;
      asked(conversation);
      conversation.messages.push({
        id: randomUUID(),
        role: "assistant",
        text: [reply.headline, reply.text].filter(Boolean).join("\n\n"),
        reply,
      });
      store.save(conversation);
      return outward(conversation);
    };
    /** The answer is dropped, the question kept. What the half-made answer noted down is not: the chat is read again. */
    const keepQuestion = () => {
      const before = store.get(id);
      if (!before || !("text" in input)) return;
      asked(before);
      store.save(before);
    };
    const free = () => {
      arrived.signal.removeEventListener("abort", leave);
      busy.delete(id);
    };
    busy.set(id, session);
    return { signal, leave, run, keepQuestion, free };
  }
  registerAgui(app, startTurn);
  app.onError((error, c) => {
    console.error("A request failed:", error);
    return c.json({ error: failed }, 500);
  });
  return app;
}
