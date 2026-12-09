import { describe, expect, it } from "vitest";
import { curatedPick } from "../tools/curation.ts";
import { everydayVariables, uncovered } from "./everyday.ts";

const sources = ["Coal", "Oil", "Gas", "Biomass", "Fossil", "Solar", "Wind", "Hydro", "Nuclear"];
const all = [
  ...sources.flatMap((s) => [`Primary Energy|${s}`, `Secondary Energy|Electricity|${s}`, `Capacity|Electricity|${s}`]),
  "Emissions|CO2", "Emissions|CH4", "Primary Energy", "Final Energy", "Final Energy|Electricity", "Final Energy|Hydrogen",
  "Secondary Energy|Electricity", "Secondary Energy|Hydrogen", "Temperature|Global Mean", "Capacity|Electricity",
];
describe("plain names for common quantities", () => {
  it.each([
    ["Coal use in", ["Primary Energy|Coal"]],
    ["How much coal will  burn in ?", ["Primary Energy|Coal"]],
    ["oil and gas demand in", ["Primary Energy|Oil", "Primary Energy|Gas"]],
    ["natural gas consumption", ["Primary Energy|Gas"]],
    ["fossil fuel use", ["Primary Energy|Fossil"]],
    ["coal power generation", ["Secondary Energy|Electricity|Coal"]],
    ["solar and wind in", ["Secondary Energy|Electricity|Solar", "Secondary Energy|Electricity|Wind"]],
    ["hydropower in", ["Secondary Energy|Electricity|Hydro"]],
    ["gas capacity in", ["Capacity|Electricity|Gas"]],
    ["Show emissions in", ["Emissions|CO2"]],
    ["show CO2 for  from  to", ["Emissions|CO2"]],
    ["net zero emissions for", ["Emissions|CO2"]],
    ["temperature change until", ["Temperature|Global Mean"]],
    ["electricity use in", ["Final Energy|Electricity"]],
    ["hydrogen demand", ["Final Energy|Hydrogen"]],
    ["hydrogen production", ["Secondary Energy|Hydrogen"]],
    ["how much energy does  consume", ["Final Energy"]],
  ])("%s", (text, variables) => expect(everydayVariables(text, all)?.variables).toEqual(variables));
  it.each([
    "coal prices in", "coal production in", "methane emissions", "emission factors", "coal emissions", "solar and coal in",
    "GDP of", "hydrogen in", "energy in", "energy intensity of", "electric cars in", "carbon price", "renewables in", "instead of solar show nuclear", "", "show data for",
  ])("leaves “%s” to the usual question", (text) => expect(everydayVariables(text, all)).toBeUndefined());
  it("explains an ambiguous name and returns only published variables", () => {
    expect(everydayVariables("emissions", all)?.note).toContain("greenhouse gas emissions");
    expect(everydayVariables("coal use", all)?.note).toContain("primary energy");
    expect(everydayVariables("CO2 emissions", all)?.note).toBeUndefined();
    expect(everydayVariables("coal use", ["Emissions|CO2"])).toBeUndefined();
  });
});

it("notices a fuel or technology the variable leaves out", () => {
  expect(uncovered("offshore wind capacity", ["Capacity|Electricity|Wind"])).toBe("offshore");
  expect(uncovered("natural gas consumption", ["Final Energy"])).toBe("gas");
  expect(uncovered("greenhouse gas emissions", ["Emissions|Kyoto Gases"])).toBeUndefined();
  expect(uncovered("solar and wind", ["Secondary Energy|Electricity|Solar", "Secondary Energy|Electricity|Wind"])).toBeUndefined();
});

it("keeps detail that a curated phrase leaves out", () => {
  const options = ["Capacity|Electricity|Wind", "Capacity|Electricity|Wind|Offshore", "Emissions|CO2|AFOLU", "Emissions|CO2|AFOLU|Land"].map((id) => ({ id, label: id }));
  expect(curatedPick("variable", options, "offshore wind capacity")?.id).toBe("Capacity|Electricity|Wind|Offshore");
  expect(curatedPick("variable", options, "wind capacity")?.id).toBe("Capacity|Electricity|Wind");
  expect(curatedPick("variable", options, "land use emissions")?.id).toBe("Emissions|CO2|AFOLU");
});
