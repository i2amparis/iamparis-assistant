export type ProviderSettings = {
  /** `ollama`: the local model reads questions and writes answers. `manual`: wording rules only. */
  provider: "ollama" | "manual";
  model: string;
  baseURL: string;
  /** Milliseconds one request to the model may take. */
  timeout: number;
};

/**
 * Settings of the local model. `auto`, `typesafe` and `local` are values from before version 2, when
 * a hosted or local classifier could be chosen; a server still set to one of them starts and uses
 * Ollama.
 */
export function providerSettings(): ProviderSettings {
  const requested = process.env.IAM_CLASSIFIER_PROVIDER?.trim() || "ollama";
  if (!["ollama", "manual", "auto", "typesafe", "local"].includes(requested))
    throw new Error("Invalid IAM_CLASSIFIER_PROVIDER");
  const seconds = Number(process.env.OLLAMA_TIMEOUT?.trim() || 25);
  if (!Number.isFinite(seconds) || seconds < 1 || seconds > 600)
    throw new Error("Invalid OLLAMA_TIMEOUT");
  return {
    provider: requested === "manual" ? "manual" : "ollama",
    model: process.env.OLLAMA_MODEL?.trim() || "qwen3:4b",
    baseURL:
      process.env.OLLAMA_BASE_URL?.trim() ||
      process.env.LOCAL_LLM_BASE_URL?.trim() ||
      "http://127.0.0.1:11434",
    timeout: seconds * 1000,
  };
}

/** Whether the model is there, without loading it. The deploy script waits for `available`. */
export async function classifierStatus() {
  const { provider, model, baseURL } = providerSettings();
  if (provider === "manual")
    return { provider, classifier: "manual", model: null, available: false };
  let available = false;
  try {
    const response = await fetch(`${baseURL.replace(/\/$/, "")}/api/tags`, {
      signal: AbortSignal.timeout(2000),
      redirect: "error",
    });
    const body = (await response.json()) as { models?: { name?: string }[] };
    available = response.ok && Boolean(body.models?.some((m) => m.name === model));
  } catch {
    // Not running: reported as unavailable.
  }
  return { provider, classifier: available ? "ready" : "unavailable", model, available };
}
