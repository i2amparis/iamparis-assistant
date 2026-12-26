import { describe, expect, it } from "vitest";
import type { Complete } from "./llm.ts";
import { leftOver, sideByRules, sideOf } from "./side.ts";

const data = (score = 0, text = "") => ({ act: "data" as const, named: ["EU", "Greece"], study: false, best: { score, text } });

describe("numbers or text", () => {
  it.each([
    "CO2 emissions in the EU in 2050",
    "show me the chart of solar panels in Greece",
    "which countries emit the most?",
    "Compare GCAM and TIAM on global CO2 emissions",
  ])("numbers: %s", (q) => expect(sideByRules(q, data(20, "solar panels on homes"))).toBe("numbers"));
  it("text for a reason, a judgement, or a study that is named", () => {
    expect(sideByRules("Why do emissions fall in the EU?", data(9))).toBe("text");
    expect(sideByRules("Is nuclear power needed in the EU?", data(9))).toBe("text");
    expect(sideByRules("CO2 emissions in the EU in 2050", { ...data(9), study: true })).toBe("text");
  });
  it("text when a study's passage names what the data does not have", () => {
    const q = "How much would a border charge protect steelmakers from CO2 prices?";
    expect(leftOver(q)).toEqual(expect.arrayContaining(["border", "charge", "steelmakers"]));
    expect(sideByRules(q, data(20, "A border charge keeps steelmakers in the EU."))).toBe("text");
    expect(sideByRules(q, data(20, "Homes use less heat."))).toBeUndefined();
  });
  it("asks the model only when the rules do not settle it", async () => {
    let asked = 0;
    const says = (text: string): Complete => async () => (asked++, { text, confidence: 1, ms: 1, tokens: { input: 1, output: 1 }, model: "test" });
    expect((await sideOf("CO2 emissions in the EU", data(9), says("study"))).side).toBe("numbers");
    expect(asked).toBe(0);
    const open = "Will hydrogen in the EU be green?";
    expect(await sideOf(open, data(9, "Hydrogen"), says("study"))).toMatchObject({ side: "text", by: "model" });
    expect((await sideOf(open, data(9, "Hydrogen"), says("numbers"))).side).toBe("numbers");
    expect((await sideOf(open, data(9, "Hydrogen"))).side).toBe("numbers");
  });
});

it("keeps rankings and a quantity with its place and year with the numbers", () => {
  const study = { act: "study" as const, named: ["Greece"], place: true, study: false, best: { score: 20, text: "MUSE is the most optimistic model." } };
  expect(sideByRules("Greek electricity mix 2050", { ...study, named: ["Greece", "Greek"] })).toBe("numbers");
  expect(sideByRules("Which model is most optimistic about hydrogen use in industry worldwide?", study)).toBe("numbers");
  expect(sideByRules("Why is electricity use in Greece lower in 2050?", study)).toBe("text");
  expect(sideByRules("CO2 emissions in Greece in 2050", { ...study, study: true })).toBe("text");
});
