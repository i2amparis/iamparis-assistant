/** The numbers behind three findings of the second round, straight from the results service. */
import { live } from "./lib.ts";
import { changes, levels, perHead } from "../../apps/server/src/brain/again.ts";
const study = { workspace_code: ["world-headed"] };
const scenario = ["PR_CurPol_CP"];
const peak = (r: any) => { const v = Object.entries(r.years).filter(([, x]) => x !== null) as [string, number][]; const top = v.reduce((a, b) => (b[1] > a[1] ? b : a)); return `${r.modelName} ends ${v.at(-1)![0]}, highest ${top[1].toFixed(2)} in ${top[0]}, 2050 ${r.years["2050"]}`; };
const names = await live.distinct("variable", study);
const temp = names.filter((v) => /^Temperature/.test(v));
console.log("temperature", temp, "\n ", (await live.rows({ ...study, variable: temp.slice(0, 1), region: ["World"], scenario })).map(peak).join("\n  "));
const regions = (await live.distinct("region", { ...study, variable: ["Emissions|CO2"] })).filter((r) => /^[A-Z]{3}$/.test(r));
const [rows, people] = await Promise.all([live.rows({ ...study, variable: ["Emissions|CO2"], region: regions, scenario }), live.rows({ ...study, variable: ["Population"], region: regions })]);
for (const y of ["2050"]) { const f = perHead(rows as any, people as any, regions, y)!.figures.sort((a, b) => b.value - a.value).map((x) => `${x.of} ${x.value.toFixed(1)} (${x.models})`); console.log(`\nCO2 per person ${y}, all ${f.length} countries: highest`, f.slice(0, 10).join(", "), "| lowest", f.slice(-6).join(", ")); }
const c = changes(rows as any, "region", "2020", "2050").sort((a, b) => a.value - b.value); console.log("\nlargest cuts 2020-2050", c.slice(0, 8).map((x) => `${x.of} ${x.value.toFixed(0)}% (${x.models})`).join(", "));
const eu = await live.rows({ ...study, variable: ["Emissions|CO2"], region: ["EU", "DEU"], scenario }); console.log("\nGermany and EU", eu.map((r: any) => `${r.modelName} ${r.region} ${r.years["2050"]}`).join(" | "), levels(eu as any, "region", "2050"));
