/** The agent that reads the whole conversation (brain/agent). Read at each turn, so tests can switch it. */
export const agentOn = () => process.env.ASSISTANT_AGENT === "on";
export const config = {
  /** Healthy lookups take 0.1 s, the slowest of 224 took 1.3 s (evals/modes). */
  apiTimeout: 12000,
  maxResponseBytes: 12_000_000,
  resultsUrl: process.env.IAM_RESULTS_URL || "https://api.iamparis.eu",
  modelsUrl: process.env.IAM_MODELS_URL || "https://cms.iamparis.eu/items/models",
  /** Browser origins allowed to call the API: this app's own dev server and the IAMPARIS web app. */
  origins: list(
    process.env.ALLOWED_ORIGINS,
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174",
  ),
  /** Host header values accepted; guards against DNS rebinding while the server stays local. */
  hosts: list(process.env.ALLOWED_HOSTS, "localhost,127.0.0.1,[::1]"),
};

function list(value: string | undefined, fallback: string) {
  return new Set(
    (value || fallback)
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean),
  );
}
