import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  describeVariable,
  formatValue,
  modelLabel,
  regionLabel,
  scenarioName,
  scenarioPhrase,
  unitName,
  variableIn,
  variableName,
  variableParts,
} from "./names.ts";

const published = Object.keys(
  (
    JSON.parse(
      readFileSync(new URL("../../../../data/variables.json", import.meta.url), "utf8"),
    ) as { variables: Record<string, unknown> }
  ).variables,
);

describe("variable names", () => {
  it.each([
    ["Secondary Energy|Electricity|Solar", "solar electricity generation"],
    ["Secondary Energy|Electricity|Coal|w/ CCS", "electricity generation from coal with CCS"],
    ["Emissions|CO2", "CO2 emissions"],
    ["Emissions|Kyoto Gases", "greenhouse gas emissions"],
    ["Emissions|CO2|Energy|Demand|Transportation", "CO2 emissions from transport"],
    ["Emissions|CO2|AFOLU", "CO2 emissions from agriculture and land use"],
    ["Final Energy|Industry|Hydrogen", "hydrogen use in industry"],
    ["Final Energy|Residential and Commercial|Liquids", "liquid fuel use in buildings"],
    ["Final Energy|Transportation|Road|Freight|Electricity", "electricity use in road freight"],
    ["Price|Carbon", "the carbon price"],
    ["Capacity|Electricity|Wind|Offshore", "offshore wind capacity"],
    ["Capacity|Electricity|Coal", "coal power capacity"],
    ["Primary Energy|Gas", "primary energy from gas"],
    ["Investment|Energy Supply|Electricity|Solar", "investment in solar"],
  ])("%s reads as “%s”", (path, name) => expect(variableName(path)).toBe(name));

  it("names every documented variable without its path", () => {
    expect(published.length).toBeGreaterThan(300);
    for (const path of published) {
      const name = variableName(path);
      expect(name, path).not.toMatch(/\||undefined|w\/|^\s*$| {2}|\bin in\b|\bof of\b/);
      expect(name[0], `${path} → ${name}`).toMatch(/[a-zA-Z]/);
    }
  });

  it("knows which names are plural", () => {
    expect(describeVariable("Emissions|CO2").plural).toBe(true);
    expect(describeVariable("Secondary Energy|Electricity").plural).toBe(false);
  });

  it("places a variable in a region", () => {
    expect(variableIn("Emissions|CO2", "World")).toBe("global CO2 emissions");
    expect(variableIn("Emissions|CO2", "DEU")).toBe("CO2 emissions in Germany");
    expect(variableIn("Price|Carbon", "World")).toBe("the carbon price worldwide");
    expect(variableIn("Temperature|Global Mean", "World")).toBe("global mean temperature");
  });

  it("shortens variables that share a family", () => {
    const solar = "Secondary Energy|Electricity|Solar";
    const wind = "Secondary Energy|Electricity|Wind";
    const family = variableParts([solar, wind])!;
    expect(variableName(family.variable)).toBe("electricity generation");
    expect([family.parts.get(solar), family.parts.get(wind)]).toEqual(["solar", "wind"]);
    expect(variableParts([solar, "Emissions|CO2"])).toBeUndefined();
  });
});

describe("other names", () => {
  it("names regions, models and scenarios", () => {
    expect(["EU", "IND", "GBR", "World", "CZE", "THE_NETHERLANDS"].map(regionLabel)).toEqual([
      "the EU",
      "India",
      "the UK",
      "the world",
      "Czechia",
      "the Netherlands",
    ]);
    expect(
      ["TIAM_Grantham 3.2", "gcam", "GCAM 7_0", "GEM-E3_V2023", "OPEN-PROMv2.2.1"].map(modelLabel),
    ).toEqual(["TIAM", "GCAM", "GCAM", "GEM-E3", "OPEN-PROM"]);
    expect(scenarioName("NDC_LTT_limCCS")).toBe("NDC pledges with long-term targets, limited CCS");
    expect(scenarioPhrase("PR_CurPol_CP")).toBe("under current policies");
    expect(scenarioPhrase("PR_Baseline")).toBe("in the baseline scenario");
  });

  it("writes units out and picks a magnitude", () => {
    expect(unitName("Mt CO2/yr", 38000)).toMatchObject({
      long: "billion tonnes of CO2 a year",
      short: "Gt CO2/yr",
      scale: 0.001,
    });
    expect(unitName("Mt CO2/yr", 900)).toMatchObject({ short: "Mt CO2/yr", scale: 1 });
    expect(unitName("US$2010/t CO2", 5000)).toMatchObject({
      before: "$",
      after: " per tonne of CO2",
      scale: 1,
    });
    expect(unitName("million", 9000, "Population").long).toBe("billion people");
    expect(unitName("GTKM", 5).long).toBe("billion tonne-kilometres");
    expect(unitName("something new")).toMatchObject({ short: "something new", scale: 1 });
  });

  it("formats values without false precision", () => {
    expect(
      [19.463903, 2358.549, 0.00528405, -0.0000000001, 0, -12.5, 0.1 + 0.2].map((v) =>
        formatValue(v),
      ),
    ).toEqual(["19.5", "2,360", "0.00528", "0", "0", "−12.5", "0.3"]);
    expect(formatValue(Number.NaN)).toBe("no value");
  });
});
