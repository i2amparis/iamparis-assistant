// The same questions without the language model: how each was read is taken from a saved run, so only the code differs.
//   node --import tsx ../../evals/truth/replay.ts <from run> <new run> [ids]     (from apps/server; needs no server and no Ollama)
import { readFileSync, writeFileSync } from "node:fs";
import type { Conversation } from "../../apps/server/src/shared/types.ts";
import { answerTurn } from "../../apps/server/src/brain/answer.ts";
import { liveResults } from "../../apps/server/src/tools/results.ts";
import { conversations } from "./questions.mjs";

const [from, name, only] = process.argv.slice(2);
const here = new URL("./results/", import.meta.url);
const saved = JSON.parse(readFileSync(new URL(`${from}.json`, here), "utf8"));
const lines = new Map<string, string>(saved.turns.map((t: { id: string; line?: string }) => [t.id, t.line ?? ""]));
const api = liveResults();
// A run without replies ("grid") brings its own questions.
const asked: { id: string; q: string }[][] = saved.turns.some((t: { reply?: unknown; error?: string }) => t.reply || t.error) ? conversations : saved.turns.map((t: { id: string; q: string }) => [t]);
const todo = asked.filter((c: { id: string }[]) => !only || only.split(",").includes(c[0].id));
const done: Record<string, unknown>[] = [];
let next = 0;
async function worker() {
  while (next < todo.length) {
    const conversation: Conversation = { id: "replay", title: "", messages: [] };
    for (const turn of todo[next++]) {
      const out: Record<string, unknown> = { ...turn, line: lines.get(turn.id) };
      const write = async ({ prefill }: { prefill?: string }) => {
        const line = lines.get(turn.id);
        if (prefill !== "Line:" || !line) throw new Error("no model");
        return { text: line, confidence: 1, model: "saved", tokens: 0 };
      };
      try {
        const reply = await answerTurn(conversation, { text: turn.q, context: { path: "/" } }, { api, write: write as never });
        conversation.messages.push({ id: turn.id, role: "user", text: turn.q }, { id: `${turn.id}r`, role: "assistant", text: reply.text, reply });
        const { trace: _trace, plan, actions: _a, followups: _f, ...rest } = reply;
        out.reply = { ...rest, planRows: plan?.rows.length };
      } catch (error) {
        out.error = String((error as Error).stack ?? error);
      }
      done.push(out);
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
done.sort((a, b) => (String(a.id) < String(b.id) ? -1 : 1));
writeFileSync(new URL(`${name}.json`, here), JSON.stringify({ commit: "replay", from, turns: done }, null, 1));
console.log(done.length, "turns,", done.filter((d) => d.error).length, "errors");
for (const d of done.filter((d) => d.error).slice(0, 5)) console.log(d.id, d.error);
process.exit(0);
