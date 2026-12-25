// Reproductions, no model needed: node --import tsx evals/review/bugs.ts (from apps/server for tsx)
import { fresh, live, show, turn } from "./lib.ts";
import { smallTalk } from "../../apps/server/src/brain/talk.ts";
import { targetIn } from "../../apps/server/src/brain/answer.ts";
import { lineOf, parseLine, placesIn, yearsIn, byRules } from "../../apps/server/src/brain/understand.ts";
import { studies } from "../../apps/server/src/tools/studies.ts";
import { knownRegions } from "../../apps/server/src/tools/catalog.ts";
import { regionLabel } from "../../apps/server/src/brain/names.ts";
import { correctSpelling } from "../../apps/server/src/tools/spelling.ts";

const h = (s: string) => console.log(`\n### ${s}`);
const only = process.argv[2];
const part = async (name: string, f: () => unknown) => { if (!only || name.startsWith(only)) { h(name); try { await f(); } catch (e) { console.log("THROWS", e); } } };

await part("redos small talk", () => {
  for (const n of [10, 16, 20, 23, 26]) {
    const t = performance.now(); smallTalk("goodbye".repeat(n) + "x");
    console.log(n, "x goodbye:", Math.round(performance.now() - t), "ms");
  }
});
await part("goal polarity", async () => {
  for (const q of ["Will global warming exceed 1.5 degrees?", "Does warming stay below 1.5 degrees?", "Will the world pass 2 degrees of warming under current policies?", "What does IAM PARIS say about global temperature?", "How much warming do we get in the 2 degrees scenario?"])
    console.log(q, "\n   ", show(await turn(fresh(), q)));
});
await part("target", () => { for (const q of ["below 1,000 Mt", "below 3,500 Mt", "below 0,5 Gt"]) console.log(q, targetIn(q, "Mt CO2/yr")); });
await part("line", async () => {
  for (const r of [{ topic: "Emissions|CO2", places: ["EU"] }, { topic: "coal", years: ["2020", "2030", "2050"] }, { topic: "coal", places: ["Korea, South"] }]) {
    const line = lineOf({ act: "data", ask: "trend", topic: "", places: [], models: [], scenarios: [], years: [], by: "rules", confidence: 1, ...r } as any);
    console.log(line, "=>", JSON.stringify(parseLine(line)).slice(0, 200));
  }
  console.log("labels with commas:", knownRegions.map((r) => regionLabel(r.id)).filter((l) => /[,|]/.test(l)).slice(0, 20));
  const c = fresh();
  console.log(show(await turn(c, "Show me Emissions|CO2 for Germany"))); console.log(c.last);
  console.log(show(await turn(c, "same for France"))); console.log(c.last);
});
await part("paths", () => {
  const p = studies.map((s) => [s.code, s.path.replace(/\/policy_questions$/, "")]);
  for (const [a, pa] of p) { const hit = p.find(([, x]) => pa.startsWith(x))!; if (hit[0] !== a) console.log("page of", a, pa, "is read as", hit[0], hit[1]); }
});
await part("failed lookup", async () => {
  const flaky = { ...live, distinct: async (d: any, f: any) => { if (d === "modelName" || d === "scenario") throw new Error("down"); return live.distinct(d, f); } };
  console.log(show(await turn(fresh(), "Show me CO2 emissions in the EU", { api: flaky })));
  const slow = { ...live, rows: async () => { throw new DOMException("The operation was aborted due to timeout", "TimeoutError"); } };
  console.log(show(await turn(fresh(), "Show me CO2 emissions in the EU", { api: slow })));
  const bug = { ...live, rows: async () => { throw new RangeError("Invalid array length"); } };
  const r = await turn(fresh(), "Show me CO2 emissions in the EU", { api: bug }); console.log(show(r));
});
await part("ranking year", async () => {
  for (const q of ["Which country has the highest CO2 emissions in 2023?", "Which country has the highest CO2 emissions in 2030?", "Which countries emit the most CO2 from 2020 to 2030?"]) console.log(q, "\n   ", show(await turn(fresh(), q)));
});
await part("dropped", async () => {
  for (const q of ["Show me coal in China from GCAM", "Show me CO2 emissions in China under NDC pledges", "Show me Germany's demand for gas", "Show me how solar panels work", "Show me why coal is declining", "Show me the definition of final energy"]) {
    const r = await turn(fresh(), q); console.log(q, "\n   ", show(r), "\n    ", JSON.stringify(r.filters));
  }
});
await part("slow input", () => {
  for (const [n, s] of Object.entries({ words: "emisions co2 germny ".repeat(200), oneword: "a".repeat(4000), caps: "A ".repeat(2000), pipes: "Ab|".repeat(1300), years: "2030 ".repeat(800), the: "which " + "the ".repeat(990) })) {
    let t = performance.now(); correctSpelling(s); const a = performance.now() - t; t = performance.now(); placesIn(s); byRules(s); yearsIn(s); smallTalk(s);
    console.log(n, "spelling", Math.round(a), "rules", Math.round(performance.now() - t));
  }
});
process.exit(0);
