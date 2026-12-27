/**
 * How well a text question is answered from the passages the search finds: `read` (agent/read.ts)
 * beside `writeAnswer` (write.ts), on the same passages. Needs Ollama with qwen3:4b and embeddinggemma.
 *
 *   node evals/reading/run.mts --half tuning        the half that may be looked at while tuning
 *   node evals/reading/run.mts --half final --only read
 *
 * Writes evals/results/reading-<half>.json, and reading-<half>-blind.md with the two answers of each
 * question in random order, to be judged before the names are looked up in the first file.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
process.env.ASSISTANT_RETRIEVAL ??= "hybrid";
process.env.IAM_CLASSIFIER_PROVIDER ??= "ollama";
process.env.OLLAMA_MODEL ??= "qwen3:4b";
const { read } = await import("../../apps/server/src/brain/agent/read.ts");
const { passageOf } = await import("../../apps/server/src/brain/agent/cards.ts");
const { around, retrieve } = await import("../../apps/server/src/brain/retrieve/index.ts");
const { complete, completeJson } = await import("../../apps/server/src/brain/llm.ts");
const { writeAnswer } = await import("../../apps/server/src/brain/write.ts");
import type { AgentInput } from "../../apps/server/src/brain/agent/types.ts";

const { values } = parseArgs({ options: { half: { type: "string", default: "tuning" }, only: { type: "string" }, id: { type: "string" }, name: { type: "string" } } });
const { questions } = JSON.parse(readFileSync(new URL("./questions.json", import.meta.url), "utf8")) as { questions: { id: string; half: string; q: string; simple?: boolean }[] };
const out: Record<string, unknown>[] = [];
const words = (r?: { headline?: string; text?: string }) => (r ? `**${r.headline}** ${r.text}` : "(nothing)");
for (const { id, half, q, simple } of questions) {
  if (half !== values.half || (values.id && !values.id.split(",").includes(id))) continue;
  const evidence = (await retrieve(q, { limit: 10 })).filter((e) => e.kind !== "tool");
  const row: Record<string, unknown> = { id, q };
  if (values.only !== "write") {
    const trace: AgentInput["trace"] = [];
    const started = performance.now();
    const result = await read({ question: q, text: q, evidence, simple, stream: false }, { ask: completeJson, trace, status: () => {} } as unknown as AgentInput);
    row.read = { status: result.status, missing: result.missing, answer: words(result.reply?.reply), quotes: result.reply?.reply.sources?.map((s) => `${s.title}: ${s.quote}`), ms: Math.round(performance.now() - started), why: trace.map((t) => t.reason), tokens: trace[0]?.tokens };
  }
  if (values.only !== "read") {
    const trace: AgentInput["trace"] = [];
    const started = performance.now();
    // As agent/tools.ts called it: the best passage, its neighbours, then the others.
    const list = evidence.length ? [evidence[0], ...around(evidence[0], 180), ...evidence].filter((e, i, all) => all.findIndex((x) => x.id === e.id) === i).slice(0, 7) : [];
    const reply = await writeAnswer(q, list.map(passageOf), complete, trace, undefined, "never");
    row.write = { status: reply ? "ok" : "empty", answer: words(reply), ms: Math.round(performance.now() - started) };
  }
  row.passages = evidence.slice(0, 6).map((e) => `${e.id} (${e.cover.toFixed(2)}): ${e.text}`);
  out.push(row);
  console.log(`${id} ${q}\n  read ${JSON.stringify((row.read as { status: string })?.status)} ${(row.read as { answer: string })?.answer ?? ""}`);
}
const to = new URL("../results/", import.meta.url);
mkdirSync(to, { recursive: true });
const name = `reading-${values.name ?? values.half}`;
writeFileSync(new URL(`${name}.json`, to), JSON.stringify(out, null, 1));
if (!values.only) {
  const sides = out.map((row) => ({ row, swap: Math.random() < 0.5 }));
  const answer = (row: Record<string, unknown>, side: string) => (row[side] as { answer: string }).answer;
  writeFileSync(new URL(`${name}-key.json`, to), JSON.stringify(Object.fromEntries(sides.map(({ row, swap }) => [row.id, swap ? "write,read" : "read,write"]))));
  writeFileSync(new URL(`${name}-blind.md`, to), sides.map(({ row, swap }) => `## ${row.id} ${row.q}\n${(row.passages as string[]).map((p) => `- ${p}`).join("\n")}\n\nA: ${answer(row, swap ? "write" : "read")}\n\nB: ${answer(row, swap ? "read" : "write")}\n`).join("\n"));
}
const times = (side: string) => out.flatMap((r) => (r[side] ? [(r[side] as { ms: number }).ms] : [])).sort((a, b) => a - b);
for (const side of ["read", "write"]) if (times(side).length) console.log(side, "median ms", times(side)[Math.floor(times(side).length / 2)], "answered", out.filter((r) => (r[side] as { status: string }).status !== "empty").length, "of", out.length);
