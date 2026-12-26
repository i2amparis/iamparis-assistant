// Which code a run tested: every script here adds a line to results/RUNS.jsonl when it has finished.
import { execSync } from "node:child_process";
import { appendFileSync } from "node:fs";
const git = (args) => execSync(`git ${args}`, { cwd: new URL("..", import.meta.url), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
export function version() {
  try {
    const open = git("status --porcelain -- apps data").split("\n").filter(Boolean).map((l) => l.trim().split(/\s+/).at(-1));
    return { commit: git("rev-parse --short HEAD"), ...(open.length ? { uncommitted: open } : {}) };
  } catch {
    return { commit: "unknown" };
  }
}
export const record = (name, facts = {}) => appendFileSync(new URL("./results/RUNS.jsonl", import.meta.url), `${JSON.stringify({ name, at: new Date().toISOString(), ...version(), node: process.version, model: process.env.OLLAMA_MODEL, provider: process.env.IAM_CLASSIFIER_PROVIDER, ...facts })}\n`);
