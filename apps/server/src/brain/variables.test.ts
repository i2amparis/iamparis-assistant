import { describe, expect, it } from "vitest";
import { nearestPaths, onlyPartOf, resolveVariable, restore, splitTopics, swaps } from "./variables.ts";

/** What a wide study publishes: every quantity below next to the wider ones it could be mistaken for. */
const published = [
  "Emissions|CO2", "Emissions|CO2|Energy", "Emissions|CO2|Energy and Industrial Processes", "Emissions|CO2|AFOLU", "Emissions|CH4",
  "Emissions|CO2|Energy|Supply|Electricity", "Emissions|CO2|Energy|Demand|Residential and Commercial", "Emissions|CO2|Energy|Demand|Transportation",
  "Carbon Sequestration|CCS", "Carbon Sequestration|CCS|Biomass",
  "Primary Energy", "Primary Energy|Coal", "Primary Energy|Gas", "Primary Energy|Biomass",
  "Secondary Energy|Electricity", "Secondary Energy|Electricity|Coal", "Secondary Energy|Electricity|Gas", "Secondary Energy|Electricity|Solar", "Secondary Energy|Hydrogen",
  "Final Energy", "Final Energy|Residential and Commercial", "Final Energy|Industry", "Final Energy|Electricity",
  "Capacity|Electricity|Solar", "Capacity|Electricity|Wind", "Capacity|Electricity|Coal", "Population", "GDP|PPP", "Price|Carbon",
];
const without = (...gone: string[]) => published.filter((v) => !gone.includes(v));

describe("a quantity is never swapped for a wider or another one", () => {
  // Phrases of iam-data-chatbot (canonical_aliases.py, definitions/**), where its reading is the right one.
  it.each([
    ["CO2 stored", "Carbon Sequestration|CCS"],
    ["CO2 captured", "Carbon Sequestration|CCS"],
    ["carbon capture and storage", "Carbon Sequestration|CCS"],
    ["land-use CO2", "Emissions|CO2|AFOLU"],
    ["power sector CO2 emissions", "Emissions|CO2|Energy|Supply|Electricity"],
    ["CO2 from electricity generation", "Emissions|CO2|Energy|Supply|Electricity"],
    ["coal-fired generation", "Secondary Energy|Electricity|Coal"],
    ["gas-fired power generation", "Secondary Energy|Electricity|Gas"],
    ["coal power capacity", "Capacity|Electricity|Coal"],
    ["residential and commercial energy use", "Final Energy|Residential and Commercial"],
    ["residential and commercial CO2 emissions", "Emissions|CO2|Energy|Demand|Residential and Commercial"],
    ["primary energy from coal", "Primary Energy|Coal"],
    ["final energy", "Final Energy"],
    ["hydrogen production", "Secondary Energy|Hydrogen"],
    ["methane emissions", "Emissions|CH4"],
    ["number of people", "Population"],
    ["total CO2 emissions", "Emissions|CO2"],
  ])("%s", (topic, path) => expect(resolveVariable(topic, published)).toBe(path));

  it.each([
    ["CO2 stored", without("Carbon Sequestration|CCS", "Carbon Sequestration|CCS|Biomass")],
    ["CO2 captured", ["Emissions|CO2"]],
    ["land-use CO2", without("Emissions|CO2|AFOLU")],
    ["power sector CO2 emissions", without("Emissions|CO2|Energy|Supply|Electricity")],
    ["coal-fired generation", without("Secondary Energy|Electricity|Coal")],
    ["residential and commercial CO2 emissions", ["Emissions|CO2", "Emissions|CO2|Energy"]],
    ["energy production", published],
    ["CO2 from land-use change", published],
    ["direct air capture", published],
    ["solar PV capacity", published],
  ])("%s is not there, and nothing else is given for it", (topic, available) => expect(resolveVariable(topic, available)).toBeUndefined());

  it("names what comes nearest", () => {
    expect(nearestPaths("energy production")).toContain("Primary Energy");
    expect(nearestPaths("CO2 stored")).toContain("Carbon Capture");
    expect(nearestPaths("CO2 stored")).not.toContain("Emissions|CO2");
    expect(nearestPaths("power sector CO2 emissions")[0]).toMatch(/^Emissions\|CO2\|Energy/);
  });
  it("knows a wider quantity from the one that is named", () => {
    expect(swaps("CO2 stored", "Emissions|CO2")).toBe(true);
    expect(swaps("coal-fired generation", "Primary Energy|Coal")).toBe(true);
    expect(swaps("energy production", "Final Energy")).toBe(true);
    expect(swaps("CO2 emissions", "Emissions|CO2")).toBe(false);
    expect(swaps("Primary Energy", "Primary Energy")).toBe(false);
  });
});

describe("the words of the question", () => {
  it("brings back what a reading lost", () => {
    expect(restore("CO2", "How much CO2 is stored in 2050?")).toBe("CO2 stored");
    expect(restore("CO2 emissions", "CO2 emissions of the power sector in Spain")).toBe("CO2 emissions from the power sector");
    expect(restore("coal", "coal-fired generation in China")).toBe("electricity generation from coal");
    expect(restore("energy", "energy production in the EU")).toBe("energy production");
    expect(restore("Primary Energy", "energy production in the EU")).toBe("Primary Energy");
    expect(restore("CO2 emissions", "CO2 emissions in the EU")).toBe("CO2 emissions");
  });
  it("keeps one sector one topic", () => {
    expect(splitTopics("residential and commercial emissions")).toEqual(["residential and commercial emissions"]);
    expect(splitTopics("solar and wind capacity")).toEqual(["solar capacity", "wind capacity"]);
    expect(onlyPartOf("residential and commercial emissions", "Emissions|CO2|Energy|Demand|Residential and Commercial")).toBeUndefined();
    expect(onlyPartOf("household emissions", "Emissions|CO2|Energy|Demand|Residential and Commercial")).toBe("households");
  });
});
