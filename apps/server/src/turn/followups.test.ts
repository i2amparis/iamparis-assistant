import { describe, expect, it } from "vitest";
import { aboutModel, corrected } from "./followups.ts";

describe("corrections", () => {
  it("reads what was meant as a change", () => {
    const cases: Record<string, string> = {
      "no I meant France": "what about France", "No, I meant France.": "what about France", "no, France": "what about France",
      "sorry, 2040": "what about 2040", "I meant GCAM": "what about GCAM", "actually wind": "what about wind",
      "sorry I meant for 2030": "for 2030", "not Germany, France": "France instead of Germany", "no, not Germany but France": "France instead of Germany",
      "I meant solar, not wind": "solar instead of wind", "no, remove MUSE": "remove MUSE", "Actually, what is net zero?": "what is net zero?",
    };
    for (const [typed, meant] of Object.entries(cases)) expect(corrected(typed), typed).toBe(meant);
  });
  it("leaves other messages alone", () => {
    for (const text of ["no GCAM", "no thanks", "no, thanks", "no", "no, that's wrong", "sorry, I don't understand", "not GCAM", "remove GCAM", "Show CO2 emissions in France", "nothing", "which countries have no data?"])
      expect(corrected(text), text).toBeUndefined();
  });
});

describe("data of the model just described", () => {
  it("names the model", () => {
    expect(aboutModel("show its CO2 emissions for China", "MUSE")).toBe("show CO2 emissions for China from MUSE");
    expect(aboutModel("what does it say about solar in India?", "MUSE")).toBe("show solar in India from MUSE");
    expect(aboutModel("show CO2 emissions from this model", "MUSE")).toBe("show CO2 emissions from MUSE");
  });
  it("leaves questions about the model itself", () => {
    for (const text of ["who made it?", "what type of energy model is it?", "does it have data for the EU?", "does it cover hydrogen?", "show CO2 emissions in China"])
      expect(aboutModel(text, "MUSE"), text).toBeUndefined();
  });
});
