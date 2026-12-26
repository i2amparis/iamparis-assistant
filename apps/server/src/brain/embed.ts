import { providerSettings } from "../jev/provider.ts";

/** Text as a vector of the embedding model, `undefined` when it cannot be had in time. Never rejects. */
export type Embed = (query: string, signal?: AbortSignal) => Promise<Float32Array | undefined>;

export const embedModel = () => process.env.OLLAMA_EMBED_MODEL?.trim() || "embeddinggemma";

/** How each family of models wants a question and a passage to be written. */
const isGemma = (model: string) => /embedding-?gemma/i.test(model);
export const asQuery = (model: string, text: string) =>
  isGemma(model)
    ? `task: search result | query: ${text}`
    : /qwen3-embedding/i.test(model)
      ? `Instruct: Given a question to a website about climate and energy models, retrieve passages that answer it\nQuery: ${text}`
      : text;
export const asPassage = (model: string, title: string, text: string) =>
  isGemma(model) ? `title: ${title || "none"} | text: ${text}` : title ? `${title}\n${text}` : text;

/** One request to Ollama. Rejects when it fails or takes too long. */
export async function requestEmbeddings(
  input: string[],
  options: { timeout: number; signal?: AbortSignal; model?: string },
): Promise<number[][]> {
  const limit = AbortSignal.timeout(options.timeout);
  const response = await fetch(`${providerSettings().baseURL.replace(/\/$/, "")}/api/embed`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    redirect: "error",
    signal: options.signal ? AbortSignal.any([limit, options.signal]) : limit,
    // One context size everywhere: another one makes Ollama load the model again.
    body: JSON.stringify({
      model: options.model ?? embedModel(),
      input,
      truncate: true,
      keep_alive: -1,
      options: { num_ctx: 2048 },
    }),
  });
  if (!response.ok) throw new Error(`The embedding model did not answer (${response.status}).`);
  const { embeddings } = (await response.json()) as { embeddings?: number[][] };
  if (embeddings?.length !== input.length) throw new Error("The embedding model did not answer.");
  return embeddings;
}

/** A question takes about 20 ms on a GPU; evals/retrieval/README.md has the time on a processor. */
const TIMEOUT = 500;
const LOADING = 60_000;
const FAILURES = 2;
const REST = 60_000;
const KEEP = 500;

/**
 * Its own circuit breaker, apart from the one in llm.ts: search without vectors still works, so a
 * slow embedder must never silence the writing model. After two failures in a row it is left alone
 * for a minute, while one patient request in the background gives it time to load.
 */
export function createEmbedder(request = requestEmbeddings, now = Date.now): Embed {
  const known = new Map<string, Float32Array>();
  let failures = 0;
  let restUntil = 0;
  let loading = false;
  const load = (model: string) => {
    if (loading) return;
    loading = true;
    request([asQuery(model, "climate")], { timeout: LOADING, model })
      .then(() => {
        failures = 0;
        restUntil = 0;
      })
      .catch(() => undefined)
      .finally(() => {
        loading = false;
      });
  };
  return async (query, signal) => {
    try {
      const model = embedModel();
      const key = `${model}\n${query}`;
      const found = known.get(key);
      if (found) {
        known.delete(key);
        known.set(key, found);
        return found;
      }
      if (signal?.aborted || now() < restUntil) return undefined;
      try {
        const [vector] = await request([asQuery(model, query)], {
          timeout: TIMEOUT,
          signal,
          model,
        });
        failures = 0;
        const out = Float32Array.from(vector);
        known.set(key, out);
        if (known.size > KEEP) known.delete(known.keys().next().value!);
        return out;
      } catch {
        // A reader who left says nothing about the model.
        if (signal?.aborted) return undefined;
        if (++failures >= FAILURES) {
          restUntil = now() + REST;
          load(model);
        }
        return undefined;
      }
    } catch {
      return undefined;
    }
  };
}
const ollama = createEmbedder();
/** With `manual` no local model is used at all. */
export const embed: Embed = async (query, signal) => {
  try {
    return providerSettings().provider === "ollama" ? await ollama(query, signal) : undefined;
  } catch {
    return undefined;
  }
};
