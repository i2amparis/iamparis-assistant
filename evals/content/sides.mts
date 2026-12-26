// Which side brain/side.ts chooses for the labelled questions, before (what the reader said) and now.
//   cd apps/server; IAM_CLASSIFIER_PROVIDER=ollama OLLAMA_MODEL=qwen3:4b node --import tsx ../../evals/content/sides.mts
import { readFileSync, writeFileSync } from "node:fs";
import { studiesNamed } from "../../apps/server/src/brain/data.ts";
import { searchKnowledge } from "../../apps/server/src/brain/knowledge.ts";
import { complete } from "../../apps/server/src/brain/llm.ts";
import { knownScenario, sideOf } from "../../apps/server/src/brain/side.ts";
import { placesIn } from "../../apps/server/src/brain/understand.ts";

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const flat = (text: string) => text.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
const score: Record<string, { n: number; before: number; now: number }> = {};
const out = [];
for (const r of read("./sides-questions.json")) {
  const act = r.act === "data" ? "data" : ["study", "explain", "studies", "off"].includes(r.act) ? "study" : undefined;
  if (!act) continue;
  const [hit] = searchKnowledge(r.text, { limit: 1, kinds: ["study", "story"] });
  const own = studiesNamed(r.text);
  const { side, by } = await sideOf(r.text, {
    act,
    named: [...r.places, ...placesIn(r.text), ...r.models, ...r.scenarios.filter(knownScenario)],
    study: own.codes?.length === 1 && (/\b(study|according)\b/i.test(r.text) || flat(r.text).includes(flat(own.name ?? "~~"))),
    best: hit && { score: hit.score, text: `${hit.passage.title} ${hit.passage.heading ?? ""} ${hit.passage.text}` },
  }, complete);
  const before = act === "data" ? "numbers" : "text";
  const row = (score[`${r.set}, ${r.label}`] ??= { n: 0, before: 0, now: 0 });
  row.n++;
  row.before += Number(r.label === "either" || before === r.label);
  row.now += Number(r.label === "either" || side === r.label);
  out.push({ text: r.text, set: r.set, label: r.label, before, now: side, by });
}
console.table(score);
writeFileSync(new URL("./results/sides.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
