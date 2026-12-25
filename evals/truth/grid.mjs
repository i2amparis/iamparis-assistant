// Every topic for every place in every form of question, already read, so no language model is needed:
//   node evals/truth/grid.mjs            writes results/grid.json, the questions
//   cd apps/server && node --import tsx ../../evals/truth/replay.ts grid grid-replies && cd ../.. && node evals/truth/check.mjs grid-replies
import { writeFileSync } from "node:fs";
const topics = [
  ["CO2 emissions", "^Emissions\\|CO2"], ["methane emissions", "^Emissions\\|CH4"], ["greenhouse gas emissions", "^Emissions\\|Kyoto"],
  ["transport CO2 emissions", "^Emissions\\|CO2.*Transportation"], ["CO2 emissions from electricity", "^Emissions\\|CO2.*Electricity"], ["land use emissions", "AFOLU"],
  ["solar electricity generation", "Electricity\\|Solar"], ["wind electricity generation", "Electricity\\|Wind"], ["nuclear power", "Electricity\\|Nuclear"], ["coal power", "Electricity\\|Coal"],
  ["electricity generation", "^Secondary Energy\\|Electricity$"], ["final energy demand", "^Final Energy$"], ["primary energy", "^Primary Energy$"], ["hydrogen production", "Hydrogen"],
  ["carbon price", "^Price\\|Carbon"], ["CO2 captured with CCS", "^Carbon Sequestration"], ["GDP", "^GDP"], ["population", "^Population"], ["solar capacity", "^Capacity\\|Electricity\\|Solar"],
];
const places = [["EU", "the EU"], ["World", "the world"], ["China", "China"], ["India", "India"], ["USA", "the USA"], ["Germany", "Germany"], ["Brazil", "Brazil"], ["Japan", "Japan"], ["Canada", "Canada"]];
const forms = [
  ["trend", (t, p) => `How does ${t} in ${p} change?`, "-", []],
  ["value", (t, p) => `${t} in ${p} in 2030`, "-", [2030]],
  ["value", (t, p) => `${t} in ${p} in 2050`, "-", [2050]],
  ["when", (t, p) => `When does ${t} in ${p} peak?`, "-", []],
  ["highest", (t, p) => `Which model gives the highest ${t} in ${p} in 2050?`, "-", [2050]],
  ["compare", (t, p) => `Compare ${t} in ${p} under current policies and NDC pledges in 2050`, "current policies, NDC pledges", [2050]],
  ["agreement", (t, p) => `Do models agree on ${t} in ${p}?`, "-", []],
];
let n = 0;
const turns = topics.flatMap(([t, variable]) => places.flatMap(([place, said]) => forms.map(([ask, q, scenario, years]) => ({
  id: `g${String(++n).padStart(4, "0")}`, q: q(t, said), variable, regions: [place], scenarios: scenario === "-" ? [] : ["cp", "ndc"], years, models: [],
  line: `data | ${ask} | ${t} | ${place} | - | ${scenario} | ${years.join("-") || "-"}`,
}))));
writeFileSync(new URL("./results/grid.json", import.meta.url), JSON.stringify({ commit: "-", turns }));
console.log(turns.length, "questions");
