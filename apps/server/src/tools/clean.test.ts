import { describe, expect, it } from "vitest";
import type { Filters, ResultRow } from "../shared/types.ts";
import { asPublished, cleanResults, cleanVariable, oddYears } from "./clean.ts";
import type { Results } from "./results.ts";

const row = (variable: string, unit: string, values: (number | null)[], from = 2020): Pick<ResultRow, "variable" | "unit" | "years"> => ({
  variable,
  unit,
  years: Object.fromEntries(values.map((v, i) => [String(from + i * 5), v])),
});

describe("values that cannot be right", () => {
  // The cases found in the 658,336 series published on 27 December 2026.
  it.each([
    ["GCAM, net-zero, Baseline, World", row("Emissions|CO2", "Mt CO2/yr", [38299.9, 40653.9, -100, 43979.4, 45315.3, 45595], 2020), "2030"],
    ["TIAM_Grantham, study-4, NDC_LTT, China", row("Final Energy|Residential and Commercial", "EJ/yr", [25.97, 25.2, 593.72, 27.16, 26.89], 2030), "2040"],
    ["TIAM_Grantham, study-3, Australia", row("Secondary Energy|Electricity|Hydro", "EJ/yr", [0.1318, 0.1427, 6.87e-8, 0.1447, 0.1457], 2010), "2020"],
    ["the same after next to nothing became 0", row("Secondary Energy|Electricity|Hydro", "EJ/yr", [0.1318, 0.1427, 0, 0.1447, 0.1457], 2010), "2020"],
  ])("finds %s", (_, series, year) => expect(oddYears(series)).toEqual([year]));
  it.each([
    ["a path through zero", row("Emissions|CO2", "Mt CO2/yr", [3000, 1500, 200, -100, -300, -350])],
    ["net emissions around zero", row("Emissions|CO2", "Mt CO2/yr", [40, 12, -5, 8, -14, -20])],
    ["land use that swings", row("Emissions|CO2|AFOLU", "Mt CO2/yr", [160, 155, -300, 150, 160])],
    ["a shock and a recovery", row("GDP|PPP", "billion US$2010/yr", [100, 104, 60, 101, 108])],
    ["building in one period", row("Capacity Additions|Electricity|Solar", "GW/yr", [1, 1.1, 60, 1, 1.1])],
    ["a carbon price that lapses", row("Price|Carbon", "US$2010/t CO2", [1.4, 1.2, 1.5e-8, 1.3, 1.3])],
    ["a small value rounded to 0", row("Final Energy|Transportation|Road|Gases", "EJ/yr", [0.1, 0.1, 0, 0.1, 0.1])],
    ["next to nothing", row("Final Energy|Heat", "EJ/yr", [1e-7, 1e-7, 6e-6, 1e-7, 1e-7])],
    ["the last year", row("Emissions|CO2", "Mt CO2/yr", [100, 101, 102, 103, -100])],
    ["too few years", row("Emissions|CO2", "Mt CO2/yr", [100, -1, 101])],
  ])("leaves %s alone", (_, series) => expect(oddYears(series)).toEqual([]));
});

describe("names with slips", () => {
  const spaced = "Emissions|CO2|Energy|Supply|Electricity ";
  const clean = "Emissions|CO2|Energy|Supply|Electricity";
  const all = [
    { modelName: "NEMESIS", variable: clean, years: { "2030": 1 } },
    { modelName: "EU-TIMES", variable: spaced, years: { "2030": 2 } },
    { modelName: "NEMESIS", variable: spaced, years: { "2030": 9 } },
  ].map((r) => ({ scenario: "S", region: "EU", unit: "Mt CO2/yr", workspace_code: "net-zero", ...r })) as ResultRow[];
  const pass = (f: Filters) => all.filter((r) => !f.variable || f.variable.includes(r.variable));
  const api: Results = {
    distinct: async (d, f) => [...new Set(pass(f).map((r) => String(r[d])))],
    rows: async (f) => pass(f),
  };
  it("cleans a path", () => {
    expect(cleanVariable("Final Energy |Other Sector|Heat")).toBe("Final Energy|Other Sector|Heat");
    expect(cleanVariable("Investments| Mitigation Investments")).toBe("Investments|Mitigation Investments");
    expect(cleanVariable("Final Energy|Residential & Commercial")).toBe("Final Energy|Residential and Commercial");
    expect(cleanVariable("Research & Development|Energy")).toBe("Research & Development|Energy");
  });
  it("finds every model under either spelling, each series once", async () => {
    const results = cleanResults(api);
    const filters = { workspace_code: ["net-zero"], variable: [clean] };
    expect(await results.distinct("variable", { workspace_code: ["net-zero"] })).toEqual([clean]);
    expect(await results.distinct("modelName", filters)).toEqual(["NEMESIS", "EU-TIMES"]);
    expect((await results.rows(filters)).map((r) => [r.modelName, r.variable, r.years["2030"]])).toEqual([["NEMESIS", clean, 1], ["EU-TIMES", clean, 2]]);
    // A chart in the Studio asks the source, which knows only its own spelling.
    expect(asPublished(["net-zero"], [clean])).toEqual([clean, spaced]);
  });
});
