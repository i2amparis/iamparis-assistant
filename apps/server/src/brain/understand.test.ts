import { describe, expect, it, vi } from "vitest";
import type { Decision } from "../shared/types.ts";
import type { Complete } from "./llm.ts";
import { byRules, guard, isForeign, lineOf, modelsNamed, offline, onlyScope, parseLine, roughly, understand, unknownPlace, yearsIn, type Request } from "./understand.ts";
import { placesIn } from "./understand.ts";
import { onlyPartOf, resolveVariable, splitTopics } from "./variables.ts";

const line = (text: string) => parseLine(text)!;
const model =
  (text: string): Complete =>
  async () => ({ text, confidence: 0.9, ms: 1, tokens: { input: 1, output: 1 }, model: "test" });

describe("the request line", () => {
  it("reads back what it writes", () => {
    const text = "data | value | solar electricity generation | Spain, France | GCAM | - | 2050";
    expect(lineOf(line(text))).toBe(text);
  });
  it("refuses anything that is not a request line", () => {
    for (const bad of ["", "We are given a message", "nonsense | - | x | - | - | - | -", "data"])
      expect(parseLine(bad)).toBeUndefined();
  });
  it("reads years, ranges and pairs", () => {
    expect(yearsIn("in 2050")).toEqual(["2050"]);
    expect(yearsIn("from 2030 to 2033")).toEqual(["2030", "2031", "2032", "2033"]);
    expect(yearsIn("2030 and 2050")).toEqual(["2030", "2050"]);
    expect(yearsIn("no year")).toEqual([]);
  });
});

describe("what a small model makes up is dropped", () => {
  it("drops a model nobody named", () => {
    const read = guard(line("model | - | countries covered | - | GCAM | - | -"), "which countries are covered?");
    expect(read.models).toEqual([]);
  });
  it("keeps a model from the request before", () => {
    const before = line("model | - | what it is | - | GCAM | - | -");
    expect(guard(line("model | - | who developed it | - | GCAM | - | -"), "who made it?", before).models).toEqual(["GCAM"]);
  });
  it("drops a year nobody named and reads “until” as a path", () => {
    expect(guard(line("data | value | CO2 emissions | EU | - | - | 2050"), "co2 in the eu").years).toEqual([]);
    const until = guard(line("data | value | CO2 emissions | EU | - | - | 2030"), "only until 2030");
    expect(until.ask).toBe("trend");
    expect(until.years.at(-1)).toBe("2030");
    expect(until.years.length).toBeGreaterThan(5);
  });
  it("knows a project from a model", () => {
    expect(guard(line("model | - | who developed DECIPHER | - | DECIPHER | - | -"), "who is behind the DECIPHER project").act).toBe("platform");
  });
});

describe("understand", () => {
  it("falls back to wording when the model fails or writes nonsense", async () => {
    for (const write of [undefined, model("We are given a message"), vi.fn().mockRejectedValue(new Error("down"))]) {
      const trace: Decision[] = [];
      const read = await understand("CO2 emissions in Germany in 2040", undefined, write as Complete, trace);
      expect(read).toMatchObject({ act: "data", ask: "value", places: ["Germany"], years: ["2040"], by: "rules" });
      expect(trace).toHaveLength(1);
    }
  });
  it.each([
    ["which studies cover Greece", "studies"],
    ["is there a map of forest loss", "tool"],
    ["hello", "chat"],
    ["what is a carbon budget", "explain"],
    ["compare GCAM and TIAM", "model"],
    ["coal in India", "data"],
    ["how much solar power will Spain have", "data"],
  ])("reads “%s” by wording as %s", (text, act) => expect(byRules(text).act).toBe(act));
  it("changes only what a follow-up names", () => {
    const before = line("data | trend | CO2 emissions | EU | - | current policies | -");
    expect(byRules("and in India?", before)).toMatchObject({ topic: "CO2 emissions", places: ["India"], scenarios: ["current policies"] });
  });
});

describe("topics and variables", () => {
  const published = ["Emissions|CO2", "Emissions|CO2|AFOLU", "Emissions|Kyoto Gases", "Emissions|CO2|Energy|Demand|Transportation", "Primary Energy|Coal", "Secondary Energy|Electricity", "Secondary Energy|Electricity|Solar", "Final Energy", "Final Energy|Electricity", "Final Energy|Transportation", "Final Energy|Residential and Commercial|Commercial|Heating|Water", "Final Energy|Geothermal", "Price|Carbon", "Capacity|Electricity|Wind"];
  it.each([
    ["emissions", "Emissions|CO2"],
    ["greenhouse gas emissions", "Emissions|Kyoto Gases"],
    ["coal use", "Primary Energy|Coal"],
    ["solar power", "Secondary Energy|Electricity|Solar"],
    ["electricity demand", "Final Energy|Electricity"],
    ["emissions from cars", "Emissions|CO2|Energy|Demand|Transportation"],
    ["carbon tax", "Price|Carbon"],
    ["offshore wind capacity", "Capacity|Electricity|Wind"],
    ["deforestation", "Emissions|CO2|AFOLU"],
  ])("%s is %s", (topic, variable) => expect(resolveVariable(topic, published)).toBe(variable));
  it.each(["water", "heat pumps", "energy efficiency", "food prices", "steel production"])("does not pretend to have %s", (topic) =>
    expect(resolveVariable(topic, published)).toBeUndefined(),
  );
  it("says when the variable is broader than the topic", () => {
    expect(onlyPartOf("aviation emissions", "Emissions|CO2|Energy|Demand|Transportation")).toBe("aviation");
    expect(onlyPartOf("transport emissions", "Emissions|CO2|Energy|Demand|Transportation")).toBeUndefined();
  });
  it("splits a comparison of topics", () => {
    expect(splitTopics("solar and wind electricity generation")).toEqual(["solar electricity generation", "wind electricity generation"]);
    expect(splitTopics("food and water")).toEqual(["food and water"]);
  });
});

describe("what a follow-up changes", () => {
  const before = { act: "data", ask: "trend", topic: "CO2 emissions", places: ["Spain", "Italy"], models: [], scenarios: [], years: [], by: "model", confidence: 1 } as const;
  const read = (more: object) => ({ ...before, ...more }) as unknown as Request;
  it("drops a place nobody named and no study knows", () => {
    expect(guard(read({ places: ["Port of London"] }), "how much CO2 does the port emit").places).toEqual([]);
    expect(guard(read({ places: ["Atlantis"] }), "and of Atlantis").places).toEqual(["Atlantis"]);
  });
  it("replaces the place that is taken back and keeps the rest", () => {
    expect(guard(read({ places: ["France"] }), "sorry, France not Italy", read({})).places).toEqual(["Spain", "France"]);
  });
  it("keeps the subject when only the scope changes", () => {
    expect(guard(read({ topic: "final energy", scenarios: ["current policies"] }), "now current policies", read({ topic: "Emissions|CO2|Energy" })).topic).toBe("Emissions|CO2|Energy");
    expect(onlyScope("Same for Germany")).toBe(true);
    expect(onlyScope("in 2050")).toBe(true);
    expect(onlyScope("why is India growing")).toBe(false);
    expect(onlyScope("solar in Germany")).toBe(false);
  });
  it("tells other languages from English", () => {
    for (const t of ["¿por qué?", "und in Polen?", "quante emissioni ha l'Italia?", "πόσο"]) expect(isForeign(t)).toBe(true);
    for (const t of ["CO2 emissions in Greece", "solar 2050", "En-ROADS", "per person", "and Côte d'Ivoire"]) expect(isForeign(t)).toBe(false);
  });
});

describe("without a model", () => {
  it.each(["Monaco", "Georgia", "Thessaloniki", "Paris"])("says %s is meant, not the world", (place) => {
    expect(offline(`CO2 emissions in ${place} in 2040`)).toMatchObject({ act: "data", topic: "CO2 emissions", places: [place], years: ["2040"] });
  });
  it("finds no unknown place where there is none", () => {
    for (const text of ["emissions in Germany", "emissions in January", "goals of the Paris Agreement", "results from GCAM", "how do I log in"])
      expect(unknownPlace(text)).toBeUndefined();
  });
  it("reads China as the country", () => {
    expect(modelsNamed("China's CO2 in 2030?")).toEqual([]);
    expect(offline("Who pollutes more in 2030, China or the USA?")).toMatchObject({ act: "data", ask: "compare", topic: "CO2 emissions", models: [] });
  });
  it.each([
    ["how hot will it get by 2100", "data", "global mean temperature"],
    ["Are we on track for 1.5 degrees?", "data", "global mean temperature"],
    ["How many people will live on Earth in 2050 according to these models?", "data", "population"],
    ["do you make up numbers?", "platform", "is this reliable"],
    ["which stocks should I buy for the energy transition", "off", ""],
  ])("meets “%s”", (text, act, topic) => {
    expect(offline(text)).toMatchObject({ act, topic });
  });
  it("knows subject, place and year in other languages, or leaves the message alone", () => {
    expect(roughly("Εκπομπές της Ελλάδας το 2030")).toBe("CO2 emissions in Greece in 2030");
    expect(roughly("Πόσες θα είναι οι εκπομπές CO2 της ΕΕ το 2050;")).toBe("CO2 emissions in EU in 2050");
    expect(roughly("Wie entwickeln sich die Emissionen in Deutschland bis 2050?")).toBe("CO2 emissions in Germany until 2050");
    expect(roughly("¿Dónde está la biblioteca?")).toBe("¿Dónde está la biblioteca?");
  });
});

describe("names a model makes up", () => {
  it("drops places and scenarios that are neither known nor in the message", () => {
    for (const text of ["how much CO2 will the EU emit in 2050?", "do climate pledges cut CO2 in the EU?"]) {
      const read = guard(line("data | value | CO2 emissions | Atlantis | - | purple | 2050"), text);
      expect(read.places).not.toContain("Atlantis");
      expect(read.scenarios).not.toContain("purple");
    }
  });
});

describe("what a few words add to the talk", () => {
  const before = line("data | trend | CO2 emissions from transport | France | - | - | -");
  it("a sector after emissions means its emissions, for the same place", () => {
    const read = guard(line("data | trend | buildings | - | - | - | -"), "and buildings?", before);
    expect(read).toMatchObject({ act: "data", topic: "CO2 emissions from buildings", places: ["France"] });
  });
  it("Korea is South Korea", () => {
    expect(placesIn("and for Korea")).toEqual(["South Korea"]);
    expect(placesIn("North Korea")).toEqual(["North Korea"]);
  });
  it("today is a change of year and nothing else", () => {
    expect(onlyScope("and today?")).toBe(true);
  });
});

describe("what the message says stays in the request", () => {
  it("keeps the gases and the scenario that were named", () => {
    expect(guard(line("data | trend | CO2 emissions | EU | - | - | -"), "greenhouse gas emissions in the EU").topic).toMatch(/greenhouse gas/i);
    expect(guard(line("data | trend | CO2 emissions | EU | - | - | -"), "EU emissions under long-term targets").scenarios).toEqual(["long-term targets"]);
  });
  it("takes no sector for a scenario and no year for a model", () => {
    const read = guard(line("data | value | CO2 emissions | EU | 2030 | transport | 2030"), "CO2 emissions from transport in the EU in 2030");
    expect(read).toMatchObject({ models: [], scenarios: [] });
  });
  it("answers how the temperature changes with numbers", () => {
    expect(guard(line("explain | - | global temperature | - | - | - | -"), "How does global temperature change?")).toMatchObject({ act: "data", topic: "global mean temperature", places: ["World"] });
    expect(guard(line("study | - | temperature and health | - | - | - | -"), "How does temperature affect health?").act).toBe("study");
  });
  it("keeps the quantity when only the highest model is asked for", () => {
    const before = line("data | trend | Carbon price | EU | - | - | 2050");
    expect(guard(line("data | highest | CO2 emissions | EU | - | - | -"), "which model is the highest", before).topic).toBe("Carbon price");
  });
  it("reads a shock as the subject of a study", () => {
    expect(guard(line("data | trend | oil price | Germany | - | - | -"), "chemical recycling germany oil price shock").act).toBe("study");
  });
});
