import type { Results } from "../tools/results.ts";
import { workspaces } from "../tools/catalog.ts";
import { agentOn } from "../config.ts";
import { warmAgent } from "./agent/run.ts";
import { warmRetrieve } from "./retrieve/index.ts";
import { complete, completeJson, modelConfigured } from "./llm.ts";
import { understandPrompt, writePrompt } from "./prompts.ts";
import { rewritePrompt } from "./rewrite.ts";

/** Evaluate the fixed prompts and fetch each study's variables; failures are left for later. */
export async function warmUp(api: Results) {
  if (modelConfigured())
    for (const [system, user, prefill] of [
      [understandPrompt, "Message: hello", "Line:"],
      [rewritePrompt.trimEnd(), "Q: test\nA: Test.\nM: test", "Full:"],
      [writePrompt, "Passages:\n[1] Test: Test.\nQuestion: test", "Answer:"],
    ])
      await complete({ system, user, prefill, maxTokens: 1, timeout: 180_000 }).catch(() => undefined);
  if (modelConfigured() && agentOn()) {
    await warmAgent(completeJson).catch(() => undefined);
    await warmRetrieve().catch(() => undefined);
  }
  for (const { code } of workspaces)
    await api.distinct("variable", { workspace_code: [code] }).catch(() => undefined);
}
