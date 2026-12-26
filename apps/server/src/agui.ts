import { randomUUID } from "node:crypto";
import type { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { z } from "zod";
import { contextSchema, failed, Left, sessionHeader, type StartTurn } from "./app.ts";
import type { Focus, Message, Reply, ScopeChip, TurnInput } from "./shared/types.ts";

/** The activity that carries a whole reply (docs/assistant-v2/CONTRACT.md). */
export const replyActivity = "iamparis.reply";

/** The shared state after a run: a view for the page; what comes back from it is not used. */
export type SharedState = {
  version: 1;
  /** What the conversation is about now; absent until something is. */
  focus?: Focus;
  /** What it was about before, newest first. */
  earlier: Focus[];
  /** What the numbers of the last reply are about. */
  scope: ScopeChip[];
};

type TextMessage = { id: string; role: "user" | "assistant"; content: string };
/** The events of AG-UI 1.0 that this server sends. Optional fields are left out, never null. */
export type AguiEvent =
  | { type: "RUN_STARTED"; threadId: string; runId: string; protocolVersion: "1.0" }
  | { type: "STEP_STARTED" | "STEP_FINISHED"; stepName: string }
  | { type: "TEXT_MESSAGE_START"; messageId: string; role: "assistant" }
  | { type: "TEXT_MESSAGE_CONTENT"; messageId: string; delta: string }
  | { type: "TEXT_MESSAGE_END"; messageId: string }
  | { type: "MESSAGES_SNAPSHOT"; messages: TextMessage[] }
  | { type: "ACTIVITY_SNAPSHOT"; messageId: string; activityType: typeof replyActivity; content: Partial<Reply> }
  | { type: "STATE_SNAPSHOT"; snapshot: SharedState }
  | {
      type: "RUN_FINISHED";
      threadId: string;
      runId: string;
      outcome: { type: "success" };
      /** The ids under which the server keeps the two messages. */
      result: { conversationId: string; title: string; userMessageId: string; assistantMessageId: string };
    }
  | { type: "RUN_ERROR"; message: string; code: "internal" };

/** RunAgentInput, as far as it is used. Members this server does not know are no reason to refuse. */
const inputSchema = z.object({
  threadId: z.string().min(1).max(200),
  runId: z.string().min(1).max(200),
  messages: z.array(z.object({ id: z.string().min(1).max(200), role: z.string(), content: z.unknown().optional() })).min(1),
  context: z.array(z.object({ description: z.string(), value: z.string() })).nullish(),
  forwardedProps: z.unknown().optional(),
});
const choiceSchema = z.object({ token: z.uuid(), option: z.string().min(1).max(2000) });
type Input = z.infer<typeof inputSchema>;

/** The words of a message; pictures and files are skipped, as the protocol asks. */
function wordsOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.flatMap((p) => (p?.type === "text" && typeof p.text === "string" ? [p.text] : [])).join("\n");
}

/** The open page: `forwardedProps.context`, or else the context entries "path", "title" and "chart" (as JSON). */
function pageOf(input: Input, props: Record<string, unknown>): unknown {
  if (props.context != null) return props.context;
  const entry = (name: string) => input.context?.find((c) => c.description === name)?.value;
  const path = entry("path");
  if (path === undefined) return undefined;
  const chart = entry("chart");
  return { path, title: entry("title"), chart: chart === undefined ? undefined : JSON.parse(chart) };
}

/** What the client asks, or undefined when it cannot be read. */
function readInput(body: unknown): { input: Input; turn: TurnInput; questionId: string } | undefined {
  try {
    const input = inputSchema.parse(body);
    const props = (input.forwardedProps && typeof input.forwardedProps === "object" ? input.forwardedProps : {}) as Record<string, unknown>;
    const context = contextSchema.parse(pageOf(input, props));
    // Only the last message counts, and it must be the visitor's: an answered question is not answered again.
    const last = input.messages.findLast((m) => ["user", "assistant", "tool"].includes(m.role));
    if (last?.role !== "user") return undefined;
    const turn =
      props.choice != null
        ? { ...choiceSchema.parse(props.choice), context }
        : { text: z.string().trim().min(1).max(4000).parse(wordsOf(last.content)), context };
    return { input, turn, questionId: last.id };
  } catch {
    return undefined;
  }
}

/** The text of a stored message without its source marks, which only mean something beside the sources. */
function unmarked(message: Message) {
  const known = new Set(message.reply?.sources?.map((s) => String(s.n)));
  return message.text.replace(/\s*\[(\d+)\]/g, (mark, n: string) => (known.has(n) ? "" : mark)).trim();
}

/** What is still to be sent of `final`, or undefined when it does not begin with what was sent. White space does not count. */
export function remainder(sent: string, final: string): string | undefined {
  let at = 0;
  for (const letter of sent.replace(/\s+/g, "")) {
    while (/\s/.test(final[at] ?? "")) at++;
    if (!final.startsWith(letter, at)) return undefined;
    at += letter.length;
  }
  return final.slice(at).trimEnd();
}

/** The stored conversation under the ids the client has for its messages, so that they are replaced and not doubled. */
function snapshotOf(stored: Message[], theirs: Input["messages"], questionId: string, messageId: string): TextMessage[] {
  const same = (text: string) => text.replace(/\s+/g, " ").trim();
  let end = theirs.findLastIndex((m) => m.id === questionId);
  const before = stored.slice(0, -2).reverse().map((m) => {
    const content = unmarked(m);
    const at = theirs.slice(0, end).findLastIndex((t) => t.role === m.role && same(wordsOf(t.content)) === same(content));
    if (at >= 0) end = at;
    return { id: at >= 0 ? theirs[at].id : m.id, role: m.role, content };
  });
  const [question, answer] = stored.slice(-2);
  return [
    ...before.reverse(),
    { id: questionId, role: "user", content: question.text },
    { id: messageId, role: "assistant", content: unmarked(answer) },
  ];
}

/** The AG-UI way to ask a question, beside POST /api/conversations/:id/turn (docs/assistant-v2/AG-UI.md). */
export function registerAgui(
  app: Hono<{ Variables: { session: string; arrived: Request } }>,
  startTurn: StartTurn,
) {
  app.post("/api/agui", async (c) => {
    const session = z.uuid().safeParse(c.req.header(sessionHeader));
    if (!session.success) return c.json({ error: "Missing assistant session." }, 401);
    if (!c.req.header("content-type")?.startsWith("application/json"))
      return c.json({ error: "Send a JSON message." }, 415);
    const read = readInput(await c.req.json().catch(() => null));
    if (!read)
      return c.json({ error: "Send an AG-UI run input that ends with a user message of up to 4,000 characters." }, 400);
    const { input, turn: asked, questionId } = read;
    const { threadId, runId } = input;
    const turn = startTurn(threadId, session.data, asked, c.get("arrived"));
    if ("error" in turn) return c.json({ error: turn.error }, turn.status);
    const { signal, leave, run, keepQuestion, free } = turn;

    // Proxies must pass each event on as it comes.
    c.header("X-Accel-Buffering", "no");
    return streamSSE(c, async (stream) => {
      stream.onAbort(leave);
      const send = async (event: AguiEvent) => {
        if (!signal.aborted) await stream.writeSSE({ data: JSON.stringify(event) }).catch(() => undefined);
      };
      // On the CPU server a step can take longer than a proxy waits for the next byte.
      const alive = setInterval(() => void stream.write(": keep-alive\n\n").catch(() => undefined), 15_000);
      const messageId = randomUUID();
      let step: string | undefined;
      let sent = "";
      const say = (delta: string) => {
        if (!delta) return;
        if (!sent) void send({ type: "TEXT_MESSAGE_START", messageId, role: "assistant" });
        sent += delta;
        void send({ type: "TEXT_MESSAGE_CONTENT", messageId, delta });
      };
      const enter = (next?: string) => {
        if (next === step) return;
        if (step) void send({ type: "STEP_FINISHED", stepName: step });
        step = next;
        if (step) void send({ type: "STEP_STARTED", stepName: step });
      };
      let headed = false;
      try {
        void send({ type: "RUN_STARTED", threadId, runId, protocolVersion: "1.0" });
        const done = await run({
          status: (words) => enter(words || undefined),
          delta: (words, headline) => {
            if (!words) return;
            say(`${!sent ? "" : headline || headed ? "\n\n" : " "}${words}`);
            headed = !!headline;
          },
        });
        enter();
        const [question, answer] = done.messages.slice(-2) as Message[];
        const rest = remainder(sent, unmarked(answer));
        if (rest) say(rest);
        if (sent) await send({ type: "TEXT_MESSAGE_END", messageId });
        // The reply became another one after its first sentences were sent: only a snapshot can take them back.
        if (rest === undefined)
          await send({ type: "MESSAGES_SNAPSHOT", messages: snapshotOf(done.messages as Message[], input.messages, questionId, messageId) });
        const reply = answer.reply!;
        await send({ type: "ACTIVITY_SNAPSHOT", messageId: `${messageId}:reply`, activityType: replyActivity, content: reply });
        const [focus, ...earlier] = [...(done.focus ?? [])].reverse();
        await send({ type: "STATE_SNAPSHOT", snapshot: { version: 1, focus, earlier, scope: reply.scope ?? [] } });
        await send({
          type: "RUN_FINISHED",
          threadId,
          runId,
          outcome: { type: "success" },
          result: { conversationId: done.id, title: done.title, userMessageId: question.id, assistantMessageId: answer.id },
        });
      } catch (error) {
        if (error instanceof Left) return keepQuestion();
        console.error("A turn failed:", error);
        await send({ type: "RUN_ERROR", message: failed, code: "internal" });
      } finally {
        clearInterval(alive);
        free();
      }
    });
  });
}
