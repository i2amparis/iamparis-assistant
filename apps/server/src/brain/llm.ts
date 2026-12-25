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
};
/** Write text with the local model. Rejects when it is not reachable; callers then use rules. */
export type Complete = (options: CompleteOptions) => Promise<Completion>;

/** Whether a generating model is configured at all (`manual` turns it off). */
export const modelConfigured = () => providerSettings().provider === "ollama";

/** Text taken from outside must not end a chat turn early or start another. */
const inert = (text: string) => text.replace(/<\|/g, "< |").replace(/<\/?think>/g, "");

/**
 * Plain text completion, without a chat template: this build of qwen3:4b always thinks aloud when
 * it is addressed as a chat, even with an empty thinking block, but continues a page of worked
 * examples exactly. `system` is the part that never changes, so Ollama keeps it evaluated between
 * turns (on the CPU server that saves 11 of 15 seconds).
 */
export const complete: Complete = async (options) => {
  const settings = providerSettings();
  if (settings.provider !== "ollama") throw new Error("No local model is configured.");
  const started = performance.now();
  const timeout = AbortSignal.timeout(settings.timeout);
  const response = await fetch(`${settings.baseURL.replace(/\/$/, "")}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    redirect: "error",
    signal: options.signal ? AbortSignal.any([timeout, options.signal]) : timeout,
    body: JSON.stringify({
      model: settings.model,
      raw: true,
      stream: true,
      keep_alive: -1,
      logprobs: true,
      prompt: `${options.system}\n${inert(options.user)}\n${options.prefill ?? ""}`,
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
      error?: string;
      logprobs?: { logprob: number }[];
    };
    if (part.error) throw new Error("The local model did not answer.");
    if (!text && part.logprobs?.[0]) confidence = Math.exp(part.logprobs[0].logprob);
    if (part.response) {
      text += part.response;
      options.onText?.(part.response);
    }
    last = part;
  };
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk as Uint8Array, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop()!;
    lines.forEach(read);
  }
  read(buffer);
  return {
    text: text.trim(),
    confidence,
    ms: Math.round(performance.now() - started),
    tokens: { input: last.prompt_eval_count ?? 0, output: last.eval_count ?? 0 },
    model: last.model ?? settings.model,
  };
};
