// Which written answers the checks in write.ts keep: the texts in written-raw.txt (what qwen3:4b wrote for questions of
// evals/questions/dev.json) go through writeAnswer again, with the real model as second reader. OLD: another write.ts to compare with.
import { readFileSync } from "node:fs";
import { complete } from "../../apps/server/src/brain/llm.ts";
import { searchKnowledge } from "../../apps/server/src/brain/knowledge.ts";
import * as now from "../../apps/server/src/brain/write.ts";
const old = process.env.OLD ? ((await import(process.env.OLD)) as typeof now) : undefined;
const lines = readFileSync(new URL("./written-raw.txt", import.meta.url), "utf8").split(/\r?\n/);
const said = lines.flatMap((l, i) => (/^(SHOWN|REFUSED) /.test(l) ? [{ q: l.replace(/^\S+\s+/, ""), raw: lines[i + 1].replace(/^ *raw: /, "") }] : []));
const verdicts = new Map<string, Promise<any>>();
const run = async (w: typeof now, q: string, raw: string) => {
  const trace: any[] = [];
  const a = await w.writeAnswer(q, searchKnowledge(q, { limit: 4 }).map((h) => h.passage), (o) => {
    if (o.prefill === "Answer:") return Promise.resolve({ text: raw, confidence: 1, ms: 0, tokens: { input: 1, output: 1 }, model: "replay" });
    if (!verdicts.has(o.user)) verdicts.set(o.user, complete(o));
    return verdicts.get(o.user)!;
  }, trace, undefined, "never");
  return { out: a && `${a.headline} | ${a.text}`, why: trace[0]?.reason.split(" The model wrote")[0] };
};
let kept = 0, before = 0;
for (const { q, raw } of said.filter((x) => !process.argv[2] || x.q.includes(process.argv[2]))) {
  const b = await run(now, q, raw); if (b.out) kept++;
  const a = old && (await run(old, q, raw)); if (a?.out) before++;
  if (a && a.out !== b.out) console.log(`\n${q}\n  before: ${a.out ?? `REFUSED ${a.why}`}\n  now:    ${b.out ?? `REFUSED ${b.why}`}`);
}
console.log(`\n${said.length} written answers: ${old ? `${before} shown before, ` : ""}${kept} shown now`);
process.exit(0);
