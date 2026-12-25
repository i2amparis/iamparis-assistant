// Second round: which countries are ranked, lost context, long topics, a lookup that fails for one study only.
import { fresh, live, show, turn } from "./lib.ts";
import { complete } from "../../apps/server/src/brain/llm.ts";
const say = async (c: any, q: string, more: any = {}) => { const r = await turn(c, q, more); console.log("  >", q.slice(0, 80), "\n     ", show(r)); return r; };
console.log("\n# a new subject keeps the study, model and years?");
{ const c = fresh(); await say(c, "Show me coal in China"); await say(c, "only GCAM"); await say(c, "Show me solar"); console.log("     ", c.draft?.filters.modelName); }
console.log("\n# one failed lookup moves the answer to another study");
{ let lost = 0; const api = { ...live, distinct: async (d: any, f: any) => { if (d === "variable" && f.workspace_code?.[0] === "world-headed") { lost++; throw new Error("slow"); } return live.distinct(d, f); } };
  const r = await say(fresh(), "Show me CO2 emissions in India", { api }); console.log("     ", r.filters?.workspace_code, "notes", r.notes, "failed lookups", lost); }
console.log("\n# years in the future of the data, or before it");
for (const q of ["Which countries emit the most CO2 in 2024?", "Which country has the highest CO2 emissions in 2015?", "Which countries emit the most CO2 in 2033?", "CO2 emissions in the EU in 2023", "CO2 emissions in the EU in 1990"]) await say(fresh(), q);
console.log("\n# error, then the same conversation");
{ const c = fresh(); await say(c, "Show me CO2 emissions in India"); const down = { ...live, rows: async () => { throw new Error("fetch failed"); } }; const before = JSON.stringify(c.last); await say(c, "same for China", { api: down }); console.log("      state changed by the failed turn:", before !== JSON.stringify(c.last)); await say(c, "is that a lot?"); }
console.log("\n# target with a thousands separator");
{ const c = fresh(); await say(c, "When do CO2 emissions in India fall below 3,000 Mt?", { write: complete }); await say(fresh(), "When do CO2 emissions in India fall below 3000 Mt?", { write: complete }); }
console.log("\n# short and long topic before the same follow-up");
for (const n of [1, 70]) { const c = fresh(); await say(c, `Studies about ${"renewable energy in the european union and heat pumps ".repeat(n)}`, { write: complete }); const r = await say(c, "and in India?", { write: complete }); console.log("     ", r.trace.find((t) => t.subject === "request")?.reason); }
console.log("\n# the last model named on a page");
{ const r = await say(fresh(), "What did the first one find?"); }
{ const c = fresh(); await say(c, "Which studies are about Greece?"); await say(c, "Show me the second study"); await say(c, "What did the second one find?"); }
process.exit(0);
