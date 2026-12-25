// "When do emissions fall below X" for a country where they rise through X.
import { fresh, live, show, turn } from "./lib.ts";
for (const q of ["When do CO2 emissions in India fall below 3000 Mt?", "When do CO2 emissions in the EU fall below 2500 Mt?"]) {
  const r = await turn(fresh(), q);
  console.log(q, "\n  ", show(r), "\n  ", r.text);
  for (const row of r.plan!.rows) console.log("    ", row.modelName, row.scenario, ["2015", "2020", "2025", "2030", "2050"].map((y) => `${y}: ${Math.round(Number(row.years[y] ?? NaN))}`).join("  "));
}
process.exit(0);
