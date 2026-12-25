// MODEL=1: let the local model read what no rule catches, and print that answer too.
// Natural sentences that a wording rule could catch by mistake. Prints which rule answered before the message was ever read.
import { readFileSync } from "node:fs";
import { fresh, show, turn } from "./lib.ts";
import { complete } from "../../apps/server/src/brain/llm.ts";
import { pageAsked } from "../../apps/server/src/brain/pages.ts";
import { smallTalk } from "../../apps/server/src/brain/talk.ts";
import { modelIndex } from "../../apps/server/src/brain/knowledge.ts";
import { studies } from "../../apps/server/src/tools/studies.ts";
const sets: Record<string, string[]> = JSON.parse(readFileSync(new URL("./sentences.json", import.meta.url), "utf8"));
const study = studies.find((s) => s.code === "eu-headed")!;
const gcam = modelIndex().find((m) => /^gcam$/i.test(m.name))!;
const chart = { path: "/analysis", chart: { workspace: "world-headed", filters: { variable: ["Emissions|CO2"], region: ["World"], modelName: ["gcam", "tiam"], scenario: ["PR_CurPol_CP"] }, visualizationType: "line" } };
const context: Record<string, any> = { study: { path: study.path }, model: { path: `/models/${gcam.id}` }, chart };
let n = 0, plain = 0;
for (const [where, list] of Object.entries(sets)) {
  if (process.argv[2] && process.argv[2] !== where) continue;
  console.log(`\n## ${where}`);
  for (const q of list) {
    n++;
    const c = fresh();
    if (where === "afterdata") await turn(c, "How do CO2 emissions change in the EU?", { write: undefined });
    let read = false;
    const r = await turn(c, q, { context: context[where], write: async (o) => { if (o.stop?.length === 1 && o.maxTokens === 70) read = true; if (process.env.MODEL) return complete(o); throw new Error("off"); } });
    const faq = r.trace.find((t) => t.question.startsWith("Is this a question"));
    if (read) { console.log(`  read     ${q}${process.env.MODEL ? `\n             => ${r.trace.find((t) => t.subject === "request")?.options[0]?.label}\n             -> ${show(r).slice(0, 170)}` : ""}`); continue; }
    plain++;
    const by = smallTalk(q) ? "TALK" : pageAsked(q) ? "PAGE" : faq ? `FAQ:${faq.choice}` : "PLAIN";
    console.log(`${by.padEnd(10)} ${q}\n             -> ${show(r).slice(0, 170)}`);
  }
}
console.log(`\n${n} sentences, ${plain} answered before reading`);
process.exit(0);
