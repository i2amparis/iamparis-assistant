import { providerSettings } from "../jev/provider.ts";

export type Completion = {
  text: string;
  /** Probability of the first token written, a cheap measure of how sure the model was. */
  confidence: number;
  ms: number;
  tokens: { input: number; output: number };
  model: string;
};
export type CompleteOptions = {
  system: string;
  user: string;
  /** Words the reply is made to start with; not part of the result. */
  prefill?: string;
  stop?: string[];
  maxTokens?: number;
  temperature?: number;
  onText?: (piece: string) => void;
  signal?: AbortSignal;
  /** Milliseconds this call may take, instead of the configured limit. */
  timeout?: number;
};
/** Write text with the local model. Rejects when it is not reachable; callers then use rules. */
export type Complete = (options: CompleteOptions) => Promise<Completion>;

export type JsonOptions = {
  /** The fixed part first: Ollama keeps it evaluated between turns. */
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  /** JSON schema the reply is held to while it is written. */
  schema: Record<string, unknown>;
  maxTokens?: number;
  signal?: AbortSignal;
  timeout?: number;
};
/**
 * A reply in the shape of a JSON schema. Addressed as a chat this model thinks aloud, and its own
 * tool calling chose right in 1 of 12 trials; held to a schema it did in 12 of 12 (docs/assistant-v2/AGENT.md).
 * It can still garble digits ("2:50" for 2050): never take a number from it that nobody wrote.
 */
export type CompleteJson = (options: JsonOptions) => Promise<Omit<Completion, "confidence">>;

/** Whether a generating model is configured at all (`manual` turns it off). */
export const modelConfigured = () => providerSettings().provider === "ollama";

/**
 * After a call that ran out of time while no other call finished, the model is left alone for a
 * minute: people get an answer by rules at once instead of each waiting for the limit. When others
 * do finish, the model is only busy.
 */
const restMs = 60_000;
let restUntil = 0;
let lastFinished = 0;

/** Text taken from outside must not end a chat turn early or start another. */
const inert = (text: string) => text.replace(/<\|/g, "< |").replace(/<\/?think>/g, "");

/**
 * Plain text completion, without a chat template: this build of qwen3:4b always thinks aloud when
 * it is addressed as a chat, even with an empty thinking block, but continues a page of worked
 * examples exactly. `system` is the part that never changes, so Ollama keeps it evaluated between
 * turns (on the CPU server that saves 11 of 15 seconds).
 */
export const complete: Complete = async (options) => {
  return request(
    "/api/generate",
    {
      raw: true,
      logprobs: true,
      prompt: `${options.system}\n${inert(options.user)}\n${options.prefill ?? ""}`,
    },
    options,
  );
};
export const completeJson: CompleteJson = async ({ system, messages, schema, ...options }) =>
  request(
    "/api/chat",
    {
      think: false,
      format: schema,
      messages: [{ role: "system", content: system }, ...messages.map((m) => ({ ...m, content: inert(m.content) }))],
    },
    { maxTokens: 200, ...options },
  );
type RequestOptions = Pick<CompleteOptions, "stop" | "maxTokens" | "temperature" | "onText" | "signal" | "timeout">;
async function request(path: string, body: Record<string, unknown>, options: RequestOptions): Promise<Completion> {
  const settings = providerSettings();
  if (settings.provider !== "ollama") throw new Error("No local model is configured.");
  if (Date.now() < restUntil) throw new Error("The local model did not answer lately.");
  const started = performance.now();
  const begun = Date.now();
  // One controller for the time limit and for a reader who leaves. A fetch can lose its own link to
  // a signal once the reply has begun, so every read is raced against it as well.
  const limit = new AbortController();
  const stop = () => limit.abort(options.signal?.aborted ? options.signal.reason : new DOMException("The local model is too slow.", "TimeoutError"));
  const stopped = new Promise<never>((_, fail) =>
    limit.signal.addEventListener("abort", () => fail(limit.signal.reason), { once: true }),
  );
  stopped.catch(() => undefined);
  const timer = setTimeout(() => {
    if (!options.timeout && lastFinished < begun) restUntil = Date.now() + restMs;
    stop();
  }, options.timeout ?? settings.timeout);
  options.signal?.addEventListener("abort", stop, { once: true });
  if (options.signal?.aborted) stop();
  try {
    limit.signal.throwIfAborted();
    const response = await fetch(`${settings.baseURL.replace(/\/$/, "")}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      redirect: "error",
      signal: limit.signal,
      body: JSON.stringify({
        model: settings.model,
        ...body,
        stream: true,
        keep_alive: -1,
        options: {
          temperature: options.temperature ?? 0,
          num_predict: options.maxTokens ?? 60,
          num_ctx: 4096,
          stop: ["<|im_end|>", ...(options.stop ?? [])],
        },
      }),
    });
    if (!response.ok || !response.body) throw new Error("The local model did not answer.");
    let text = "";
    let confidence = 0;
    let last: { model?: string; prompt_eval_count?: number; eval_count?: number } = {};
    let buffer = "";
    const decoder = new TextDecoder();
    const read = (line: string) => {
      if (!line.trim()) return;
      const part = JSON.parse(line) as typeof last & {
        response?: string;
        message?: { content?: string };
        error?: string;
        logprobs?: { logprob: number }[];
      };
      if (part.error) throw new Error("The local model did not answer.");
      if (!text && part.logprobs?.[0]) confidence = Math.exp(part.logprobs[0].logprob);
      const piece = part.response ?? part.message?.content;
      if (piece) {
        text += piece;
        options.onText?.(piece);
      }
      last = part;
    };
    const reader = response.body.getReader();
    // Closing the connection is what makes Ollama stop writing.
    const close = () => void reader.cancel().catch(() => undefined);
    limit.signal.addEventListener("abort", close, { once: true });
    if (limit.signal.aborted) close();
    for (;;) {
      const { done, value } = await Promise.race([reader.read(), stopped]);
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      lines.forEach(read);
    }
    limit.signal.throwIfAborted();
    read(buffer);
    lastFinished = Date.now();
    return {
      text: text.trim(),
      confidence,
      ms: Math.round(performance.now() - started),
      tokens: { input: last.prompt_eval_count ?? 0, output: last.eval_count ?? 0 },
      model: last.model ?? settings.model,
    };
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", stop);
  }
}
