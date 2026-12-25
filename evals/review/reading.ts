// How well a reading prompt reads the 211 sentences of reading-labels.json, after the rules that follow it (guard).
//   node --import tsx ../../evals/review/reading.ts tune|test|dev VARIANT...     (from apps/server)
// "tune" is every second sentence, "test" the others: choose on tune, look at test once. "dev" compares the
// reading of the dev questions with that of the first variant. SHOW=1 prints what is still wrong.
import { readFileSync } from "node:fs";
import { complete, type Complete } from "../../apps/server/src/brain/llm.ts";
import { lineOf, understand, type Request } from "../../apps/server/src/brain/understand.ts";
import { variants } from "./reading-variants.ts";
type Label = { in: string; text: string; act: string[]; ask?: string[]; topic?: string; places?: string[]; models?: string[] };
const labels: Label[] = JSON.parse(readFileSync(new URL("./reading-labels.json", import.meta.url), "utf8"));
const [part, ...names] = process.argv.slice(2);
// A greeting is taken off before a message is read.
const bare = (text: string) => text.replace(/^((hi|hello|hey|great|ok|thanks)[,!]? )+/i, "");
const start: Request = { act: "data", ask: "trend", topic: "CO2 emissions", places: ["EU"], models: [], scenarios: [], years: [] } as unknown as Request;
const same = (want: string[] | undefined, got: string[], free: string[] = []) => {
  if (!want) return true;
  const low = got.map((g) => g.toLowerCase());
  return want.length ? want.every((w) => low.some((g) => g.includes(w.toLowerCase()))) : low.every((g) => free.includes(g));
};
const wrong = (l: Label, r: Request) =>
  [
    !l.act.includes(r.act) && "act",
    r.act === "data" && l.ask && !l.ask.includes(r.ask ?? "") && "ask",
    l.topic && !new RegExp(l.topic, "i").test(`${r.topic} ${r.scenarios.join(" ")}`) && "topic",
    !same(l.places, r.places, ["world"]) && "places",
    !same(l.models, r.models) && "models",
  ].filter(Boolean) as string[];
async function pool<T, R>(items: T[], f: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = []; let next = 0;
  await Promise.all([1, 2, 3].map(async () => { for (;;) { const i = next++; if (i >= items.length) return; out[i] = await f(items[i]!); } }));
  return out;
}
const reader = (system: string, took: { ms: number; input: number }[]): Complete => async (o) => {
  const done = await complete(o.prefill === "Line:" ? { ...o, system } : o);
  if (o.prefill === "Line:") took.push({ ms: done.ms, input: done.tokens.input });
  return done;
};
let first: string[] | undefined;
for (const name of names) {
  const took: { ms: number; input: number }[] = [];
  const write = reader(variants[name]!, took);
  await complete({ system: variants[name]!, user: "Message: hello", prefill: "Line:", stop: ["\n"], maxTokens: 70 });
  if (part === "dev") {
    const questions: string[] = JSON.parse(readFileSync(new URL("../questions/dev.json", import.meta.url), "utf8")).questions.map((q: { text: string }) => q.text);
    const lines = (await pool(questions, (q) => understand(q, undefined, write, []))).map(lineOf);
    // The dev set names what the reply has to be; these are the acts that lead there.
    const leads: Record<string, string> = { finding: "study explain", define: "explain platform", howto: "platform explain page", trust: "platform explain", about: "platform", tools: "tool", models: "model", offtopic: "off chat", unavailable: "data study off platform explain tool", clarify: "off chat data" };
    const known: string[][] = JSON.parse(readFileSync(new URL("../questions/dev.json", import.meta.url), "utf8")).questions.map((q: { expect?: { act?: string | string[] } }) => [q.expect?.act ?? []].flat().flatMap((a) => (leads[a] ?? a).split(" ")));
    const regions: string[][] = JSON.parse(readFileSync(new URL("../questions/dev.json", import.meta.url), "utf8")).questions.map((q: { expect?: { filters?: { region?: string[] } } }) => q.expect?.filters?.region ?? []);
    const off = lines.map((l, i) => (known[i]!.length > 0 && !known[i]!.includes(l.split(" | ")[0]!)) || (l.startsWith("data") && regions[i]!.some((r) => !/^world$/i.test(r)) && l.split(" | ")[3] === "-"));
    console.log(`${name}: ${off.filter((o) => !o).length} of ${lines.length} dev questions read as an act that leads to what they expect, with their place`);
    took.sort((a, b) => a.ms - b.ms);
    console.log(`   median ${took[took.length >> 1]?.ms} ms, ${took[took.length >> 1]?.input} tokens`);
    if (process.env.SHOW) lines.forEach((l, i) => off[i] && console.log(`   ${questions[i]}\n      ${l}   [${known[i]!.join(" ")}]`));
    if (first && process.env.DIFF) { let n = 0; lines.forEach((l, i) => { if (l !== first![i]) { n++; console.log(`${questions[i]}\n   ${first![i]}\n   ${l}`); } }); console.log(`${name}: ${n} of ${questions.length} read differently`); }
    first ??= lines;
    continue;
  }
  const mine = labels.filter((_, i) => part === "all" || (i % 2 === 0) === (part === "tune"));
  const read = await pool(mine, (l) => understand(bare(l.text), l.in === "afterdata" ? start : undefined, write, []));
  const bad = mine.map((l, i) => wrong(l, read[i]!));
  const count = (f: string) => bad.filter((b) => b.includes(f)).length;
  took.sort((a, b) => a.ms - b.ms);
  console.log(`${name.padEnd(12)} right ${bad.filter((b) => !b.length).length} of ${mine.length}   wrong act ${count("act")}, ask ${count("ask")}, topic ${count("topic")}, places ${count("places")}, models ${count("models")}   prompt ${took[0]?.input} tokens, median ${took[took.length >> 1]?.ms} ms`);
  if (process.env.SHOW) mine.forEach((l, i) => bad[i]!.length && console.log(`   ${l.text}\n      ${lineOf(read[i]!)}   [${bad[i]!.join(", ")}]`));
}
process.exit(0);
