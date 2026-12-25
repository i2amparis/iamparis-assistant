import { describe, expect, it, vi } from "vitest";
import type { Decision } from "../shared/types.ts";
import type { Complete } from "./llm.ts";
import { byRules, guard, lineOf, parseLine, understand, yearsIn } from "./understand.ts";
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
